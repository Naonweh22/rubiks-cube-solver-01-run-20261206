// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
//
// Kociemba's two-phase algorithm (twophase.mjs, derived from cubejs 1.3.2, MIT) with an extra
// (flip, twist) phase-1 pruning table, run under all three cube axes: the two-phase subgroup is
// tied to the U/D axis, so rotating the cube (rot.mjs) and solving it there searches three
// different subgroups, and the shortest solution over the three wins. Each axis gets a fixed
// node budget, so the run is deterministic: it counts nodes, never the clock, and two executions
// write the same bytes. A set holds 10 cubes and one wall budget of 60 seconds; this solver
// uses about 16 seconds on the practice set. If no axis finds a solution within its budget,
// it falls back to the house baseline's own first solution of at most 22 moves, so every
// instance is always answered.
//
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { moveFaceMap, rotateCube } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const AXES = ['UD', 'RL', 'FB'];
const NODES_PER_AXIS = 8000000;
const MAX_LENGTH = 20;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube0 = Cube.fromFacelets(facelets);
  if (cube0 === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  for (const axis of AXES) {
    const cube = Cube.fromFacelets(rotateCube(facelets, axis));
    const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_AXIS });
    if (moves === null || (best !== null && moves.length >= best.length)) continue;
    // Map the moves back to the original cube's faces (the power is unchanged by a rotation).
    const fm = moveFaceMap(axis);
    best = moves.map((m) => fm[(m / 3) | 0] * 3 + (m % 3));
  }
  if (best === null) {
    // No axis found one within its budget: the baseline's first solution of at most 22 moves.
    const { moves } = solve(cube0, { maxLength: 22, first: true });
    best = moves ?? [];
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
