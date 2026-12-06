// Whole-cube rotation helpers (3D facelet coordinates, Kociemba facelet order U,R,F,D,L,B).
export const FACES = 'URFDLB';

function faceletPos(face, r, c) {
  if (face === 0) return [c - 1, 1, r - 1];       // U
  if (face === 1) return [1, 1 - r, 1 - c];       // R
  if (face === 2) return [c - 1, 1 - r, 1];       // F
  if (face === 3) return [c - 1, -1, 1 - r];      // D
  if (face === 4) return [-1, 1 - r, c - 1];      // L
  return [1 - c, 1 - r, -1];                      // B
}
function faceNormal(face) {
  return [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]][face];
}
const key = (p, n) => p.join(',') + '|' + n.join(',');

/** Facelet-index permutation for rotation R (a function on [x,y,z]). perm[i] = destination index of facelet i. */
export function rotationPerm(R) {
  const byKey = new Map();
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    byKey.set(key(faceletPos(f, r, c), faceNormal(f)), f * 9 + r * 3 + c);
  }
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = f * 9 + r * 3 + c;
    const j = byKey.get(key(R(faceletPos(f, r, c)), R(faceNormal(f))));
    if (j === undefined) throw new Error('rotation maps a facelet off the cube');
    perm[i] = j;
  }
  return perm;
}
/** Rotate a facelet string by perm: out[perm[i]] = s[i]. */
export function applyPerm(s, perm) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[perm[i]] = s[i];
  return out.join('');
}
export function invertPerm(perm) {
  const inv = new Array(54);
  for (let i = 0; i < 54; i++) inv[perm[i]] = i;
  return inv;
}
/** Face mapping of rotation R: face f's outward normal goes to face faceMap[f]. */
export function faceMapOf(R) {
  const normals = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const map = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n = R(normals[f]);
    map[f] = normals.findIndex((m) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2]);
  }
  return map;
}
const INV = {
  'UD': ([x, y, z]) => [x, y, z],
  'RL': ([x, y, z]) => [-y, x, z],
  'FB': ([x, y, z]) => [x, z, -y],
};
/** map[rotatedFace] = originalFace, for converting a solution on the rotated cube back to the original. */
export function moveFaceMap(axis) {
  const Rinv = INV[axis];
  const normals = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const map = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n = Rinv(normals[f]);
    map[f] = normals.findIndex((m) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2]);
  }
  return map;
}
export const AXIS_ROT = {
  'UD': ([x, y, z]) => [x, y, z],
  'RL': ([x, y, z]) => [y, -x, z],
  'FB': ([x, y, z]) => [x, -z, y],
};
/** Rotate + relabel a facelet string so the result is a valid cube with standard centres. */
export function rotateCube(facelets, axis) {
  const R = AXIS_ROT[axis];
  const perm = rotationPerm(R);
  const fm = faceMapOf(R);
  return applyPerm(facelets, perm).split('').map((ch) => FACES[fm[FACES.indexOf(ch)]]).join('');
}
/** Convert a move string found on the rotated cube back to the original cube's faces. */
export function unrotateMoves(movesText, axis) {
  const fm = moveFaceMap(axis);
  return movesText.split(' ').map((tok) => FACES[fm[FACES.indexOf(tok[0])]] + tok.slice(1)).join(' ');
}
