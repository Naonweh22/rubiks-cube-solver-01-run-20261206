[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Naonweh22/rubiks-cube-solver-01-run-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/Naonweh22/rubiks-cube-solver-01-run-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

# Rubik's Cube solver

A solver for make.fun's [Build the best Rubik's Cube solver, 6 December 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206): one program answers a set of 10 scrambled 3x3x3 cubes with move strings as short as possible in the half-turn metric, inside one 60-second wall budget for the whole set.

## How it works

Herbert Kociemba's two-phase algorithm, as cubejs 1.3.2 implements it (`twophase.mjs`, MIT), with two improvements:

- **An extra phase-1 pruning table.** Besides the usual slice/flip and slice/twist tables, the solver builds the combined (flip, twist) distance table at startup. Taking the max of the three tightens the phase-1 lower bound, so the search reaches deeper phase-1 depths within a fixed node budget and finds shorter solutions.
- **All three axes.** The two-phase subgroup is tied to the U/D axis, so a solution that passes through that subgroup can be longer than one passing through another axis's subgroup. The solver rotates each cube (`rot.mjs`) so that the R/L axis and the F/B axis take the U/D role in turn, solves all three, and keeps the shortest solution.

Each axis gets a fixed node budget (8,000,000 search nodes), so the run is deterministic: it counts nodes, never the clock, and two executions write the same bytes. The solver runs in two passes: pass 1 solves every cube under the three axes, and pass 2 takes every cube still at 20 moves and re-solves it on the first axis that found that 20, with 48,000,000 nodes — deep enough to reach the phase-1 depth-13 solutions with a 6-move phase 2 that a pass-1 budget does not reach. If no axis finds a solution within its budget, the solver falls back to the house baseline's own first solution of at most 22 moves, so every instance is always answered.

On the kit's practice set the solver finds 18–20-move solutions (practice score **702,863**, vs **585,405** for the house baseline's two-phase 1.0.0) in about 27 seconds.

## Files

- `main.ts` — the entrypoint: reads `/input/<id>/cube.txt`, writes `/output/<id>/solution.txt`.
- `twophase.mjs` — the two-phase search with the extra (flip, twist) pruning table.
- `cube.mjs` — the cubie model and the 18 moves (from the kit, as cubejs implements it).
- `rot.mjs` — whole-cube rotations, for solving under all three axes.
- `LICENSE` — MIT.

## Run it locally

Node 22 runs `main.ts` directly (TypeScript types are stripped natively):

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Score the output with the kit's scorer:

```sh
MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=<kit>/practice/reference \
  MAKEFUN_SCORES_DIR=scores node <kit>/program/scorer/score.ts
```
