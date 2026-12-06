// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261206.
//
// Kociemba's two-phase algorithm (twophase.mjs, derived from cubejs 1.3.2, MIT) with an extra
// (flip, twist) phase-1 pruning table, run under all three cube axes: the two-phase subgroup is
// tied to the U/D axis, so rotating the cube (rot.mjs) and solving it there searches three
// different subgroups, and the shortest solution over the three wins. Each axis gets a fixed
// node budget, so the run is deterministic: it counts nodes, never the clock, and two executions
// write the same bytes. A set holds 10 cubes and one wall budget of 60 seconds; this solver
// uses about 27 seconds on the practice set.
//
// Two passes. Pass 1 solves every cube under the three axes (8,000,000 nodes each). The
// two-phase search finds its first solution quickly and then spends the rest of the budget
// looking for a shorter one; the shorter ones it does find sit at phase-1 depth 13 with a
// 6-move phase 2, which a pass-1 budget does not reach. So pass 2 takes every cube still at
// 20 moves after pass 1 and re-solves it on the first axis that found that 20, with
// 48,000,000 nodes — deep enough to reach the depth-13 solutions. If no axis finds a solution
// within its budget, the solver falls back to the house baseline's own first solution of at
// most 22 moves, so every instance is always answered.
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
const NODES_PASS2 = 48000000;
const MAX_LENGTH = 20;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube0 = Cube.fromFacelets(facelets);
  if (cube0 === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  const perAxis = {};
  for (const axis of AXES) {
    const cube = Cube.fromFacelets(rotateCube(facelets, axis));
    const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_AXIS });
    perAxis[axis] = moves;
    if (moves === null || (best !== null && moves.length >= best.length)) continue;
    // Map the moves back to the original cube's faces (the power is unchanged by a rotation).
    const fm = moveFaceMap(axis);
    best = moves.map((m) => fm[(m / 3) | 0] * 3 + (m % 3));
  }
  if (best === null) {
    // No axis found one within its budget: the baseline's first solution of at most 22 moves.
    const { moves } = solve(cube0, { maxLength: 22, first: true });
    best = moves ?? [];
  } else if (best.length === 20) {
    // Still at 20: a deep re-solve on the first axis that found that 20, where the
    // depth-13 phase-1 solutions with a 6-move phase 2 live.
    const axis = AXES.find((a) => perAxis[a] !== null && perAxis[a].length === 20);
    if (axis !== undefined) {
      const cube = Cube.fromFacelets(rotateCube(facelets, axis));
      const { moves } = solve(cube, { maxLength: MAX_LENGTH, nodes: NODES_PASS2 });
      if (moves !== null && moves.length < best.length) {
        const fm = moveFaceMap(axis);
        best = moves.map((m) => fm[(m / 3) | 0] * 3 + (m % 3));
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
