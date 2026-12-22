// Builds src/people.bin: one anatomical body per player and referee, morphed from the MakeHuman base mesh
// (github.com/makehumancommunity/makehuman, CC0) and fitted to the rest skeleton in src/human.js.
// Usage: node tools/people.mjs <folder that contains makehuman/data>
import fs from 'node:fs';
import { REST, B } from '../src/human.js';
const D = process.argv[2] + '/makehuman/data/', T = D + 'targets/';

// ---- general build and face traits per person (not likenesses) ----
const F = (o) => Object.entries(o).flatMap(([k, v]) => { const p = k.split('/'); return /^(eyes|ears|cheek)\//.test(k) ? [[`${p[0]}/l-${p[1]}`, v], [`${p[0]}/r-${p[1]}`, v]] : [[k, v]]; });
const base = { 'chin/chin-jaw-drop-incr': 0.15 };
const LOOK = {
  L77: { af: 0, mus: 0.45, wt: 0.42, f: { 'head/head-round': 0.4, 'head/head-fat-incr': 0.3, 'nose/nose-width2-incr': 0.3, 'chin/chin-width-incr': 0.3, 'eyes/eye-bag-incr': 0.4, 'eyes/eye-height2-decr': 0.3 } },
  P13: { af: 0.6, mus: 0.7, wt: 0, f: { 'head/head-oval': 0.4, 'nose/nose-width3-incr': 0.2, 'cheek/cheek-bones-incr': 0.4 } },
  L5: { af: 0.05, mus: 0.7, wt: 0.15, f: { 'head/head-rectangular': 0.5, 'nose/nose-scale-vert-incr': 0.4, 'nose/nose-hump-incr': 0.3, 'chin/chin-prominent-incr': 0.3 } },
  P40: { af: 0, mus: 0.75, wt: 0.28, f: { 'head/head-rectangular': 0.7, 'chin/chin-width-incr': 0.5, 'nose/nose-scale-depth-incr': 0.4, 'forehead/forehead-trans-forward': 0.2, 'neck/neck-scale-horiz-incr': 0.4 } },
  P2: { af: 0.8, mus: 0.65, wt: 0.05, f: { 'head/head-oval': 0.5, 'chin/chin-height-incr': 0.2, 'mouth/mouth-scale-horiz-incr': 0.2 } },
  P43: { af: 1, mus: 0.65, wt: -0.2, f: { 'head/head-diamond': 0.4, 'head/head-scale-vert-incr': 0.4, 'cheek/cheek-bones-incr': 0.6, 'cheek/cheek-volume-decr': 0.4, 'forehead/forehead-temple-decr': 0.2 } },
  P23: { af: 1, mus: 0.8, wt: 0.12, f: { 'head/head-square': 0.4, 'chin/chin-width-incr': 0.3, 'nose/nose-width3-incr': 0.2 } },
  L12: { af: 0, mus: 0.6, wt: 0, f: { 'head/head-oval': 0.5, 'chin/chin-prominent-incr': 0.2, 'nose/nose-point-width-decr': 0.4, 'forehead/forehead-scale-vert-incr': 0.3 } },
  L4: { af: 0.95, mus: 0.7, wt: 0, f: { 'head/head-oval': 0.3, 'cheek/cheek-volume-incr': 0.2, 'mouth/mouth-scale-vert-incr': 0.2 } },
  L15: { af: 0, mus: 0.5, wt: -0.12, f: { 'head/head-triangular': 0.3, 'nose/nose-scale-depth-incr': 0.2, 'chin/chin-triangle': 0.3 } },
  R34: { af: 0.7, mus: 0.35, wt: 0.3, f: { 'head/head-age-incr': 0.8, 'head/head-fat-incr': 0.2, 'mouth/mouth-laugh-lines-in': 0.6, 'eyes/eye-bag-incr': 0.6 } },
  Rfar: { af: 0.9, mus: 0.4, wt: 0.2, f: { 'head/head-age-incr': 0.5, 'head/head-round': 0.4 } },
  Rbase: { af: 0.8, mus: 0.4, wt: 0.15, f: { 'head/head-square': 0.3 } },
  warm: { af: 0.9, mus: 0.6, wt: 0, f: { 'head/head-oval': 0.4 } },
};

// ---- base mesh ----
const V0 = [], G = {}; let cur;
for (const l of fs.readFileSync(D + '3dobjs/base.obj', 'utf8').split('\n')) { if (l.startsWith('v ')) V0.push(...l.slice(2).trim().split(/\s+/).map(Number)); else if (l.startsWith('g ')) cur = G[l.slice(2).trim()] ||= []; else if (l.startsWith('f ')) cur.push(l.slice(2).trim().split(/\s+/).map((s) => parseInt(s) - 1)); }
const cache = {}, target = (n) => (cache[n] ||= fs.readFileSync(T + n + '.target', 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split(/\s+/).map(Number)));
const apply = (V, n, w) => { if (w) for (const [i, x, y, z] of target(n)) { V[i * 3] += x * w; V[i * 3 + 1] += y * w; V[i * 3 + 2] += z * w; } };
const verts = (g) => [...new Set(G[g].flat())], bodyV = verts('body'), eyeV = [...verts('helper-l-eye'), ...verts('helper-r-eye')], keep = [...bodyV, ...eyeV], NB = bodyV.length, N = keep.length, re = new Map(keep.map((v, i) => [v, i]));
const tris = []; for (const g of ['body', 'helper-l-eye', 'helper-r-eye']) for (const f of G[g]) { const q = f.map((v) => re.get(v)); tris.push(q[0], q[1], q[2]); if (q.length > 3) tris.push(q[0], q[2], q[3]); }

// ---- skin weights: ~160 MakeHuman bones -> 21 of ours ----
export const X = { neck: 15, uaL: 16, uaR: 17, thL: 18, thR: 19, waist: 20 };
const W = JSON.parse(fs.readFileSync(D + 'rigs/default_weights.mhw')).weights, S = [];
for (const [b, l] of Object.entries(W)) {
  const s = b.endsWith('.L') ? 'L' : 'R', n = b.replace(/\.[LR]$/, ''); let to;
  if (/^(root|pelvis)/.test(n)) to = [[B.pelvis, 1]]; else if (/^spine0?5/.test(n)) to = [[B.pelvis, 0.6], [X.waist, 0.4]]; else if (/^spine0?4/.test(n)) to = [[X.waist, 1]]; else if (/^spine0?3/.test(n)) to = [[X.waist, 0.4], [B.chest, 0.6]]; else if (/^(spine|breast)/.test(n)) to = [[B.chest, 1]];
  else if (/^clavicle/.test(n)) to = [[B.chest, 0.93], [X['ua' + s], 0.07]]; else if (/^shoulder01/.test(n)) to = [[B.chest, 0.45], [X['ua' + s], 0.55]]; else if (/^upperarm01/.test(n)) to = [[X['ua' + s], 1]]; else if (/^upperarm02/.test(n)) to = [[B['ua' + s], 1]]; else if (/^lowerarm/.test(n)) to = [[B['fa' + s], 1]];
  else if (/^(wrist|metacarpal|finger)/.test(n)) to = [[B['ha' + s], 1]]; else if (/^neck01/.test(n)) to = [[B.chest, 0.55], [X.neck, 0.45]]; else if (/^neck02/.test(n)) to = [[X.neck, 1]]; else if (/^neck03/.test(n)) to = [[X.neck, 0.45], [B.head, 0.55]];
  else if (/^upperleg01/.test(n)) to = [[X['th' + s], 1]]; else if (/^upperleg02/.test(n)) to = [[B['th' + s], 1]]; else if (/^lowerleg/.test(n)) to = [[B['sh' + s], 1]]; else if (/^(foot|toe)/.test(n)) to = [[B['ft' + s], 1]]; else to = [[B.head, 1]];
  for (const [v, w] of l) { const i = re.get(v); if (i === undefined) continue; const o = (S[i] ||= {}); for (const [k, q] of to) o[k] = (o[k] || 0) + w * q; }
}
const sk = []; for (let i = 0; i < N; i++) { const o = i >= NB || !S[i] ? { [B.head]: 1 } : S[i], e = Object.entries(o).map(([k, w]) => [+k, w]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((a, b) => a + b[1], 0); while (e.length < 4) e.push([0, 0]); sk.push(e.map(([k, w]) => [k, w / t])); }

// ---- small vector helpers ----
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rot = (v, k, c, s) => add(add(v.map((x) => x * c), cross(k, v), s), k, dot(k, v) * (1 - c)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

function person(o, { curl = 1, blink = 0, mouth = 0 } = {}) {
  const V = Float64Array.from(V0), mu = o.mus, w = Math.abs(o.wt), side = o.wt < 0 ? 'min' : 'max';
  apply(V, 'macrodetails/caucasian-male-young', 1 - o.af); apply(V, 'macrodetails/african-male-young', o.af);
  for (const [m, k] of [['maxmuscle', mu], ['averagemuscle', 1 - mu]]) { apply(V, `macrodetails/universal-male-young-${m}-averageweight`, k * (1 - w)); apply(V, `macrodetails/universal-male-young-${m}-${side}weight`, k * w); apply(V, `macrodetails/proportions/male-young-${m}-averageweight-idealproportions`, k * 0.6); }
  for (const [n, k] of [...F(base), ...F(o.f)]) apply(V, n, k);
  if (blink) for (const s of ['left', 'right']) apply(V, `expression/units/caucasian/eye-${s}-closure`, blink); if (mouth) apply(V, 'expression/units/caucasian/mouth-open', mouth);
  const at = (i) => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], jt = (g) => { const l = verts('joint-' + g), c = [0, 0, 0]; for (const i of l) for (let q = 0; q < 3; q++) c[q] += V[i * 3 + q] / l.length; return c; };
  // relaxed fingers: bend each joint about the knuckle axis before anything else
  for (const s of ['l', 'r']) for (let f = 1; f <= 5; f++) for (let k = 3; k >= 1; k--) {
    const J = jt(`${s}-finger-${f}-${k}`), a = nrm(sub(jt(`${s}-finger-2-1`), jt(`${s}-finger-5-1`))), d = nrm(sub(jt(`${s}-finger-${f}-4`), J)), up = nrm(cross(a, nrm(sub(jt(`${s}-finger-3-1`), jt(`${s}-hand`))))); let ax = f === 1 ? nrm(cross(d, a)) : a; const palm = up[1] > 0 ? up.map((v) => -v) : up; let an = (f === 1 ? 0.1 : [0, 0.1, 0.2, 0.26, 0.3, 0.34][f]) * curl; if (dot(cross(ax, d), f === 1 ? palm : palm) < 0) an = -an;
    const set = new Map(); for (let q = k; q <= 3; q++) for (const [v, w2] of W[`finger${f}-${q}.${s.toUpperCase()}`] || []) set.set(v, (set.get(v) || 0) + w2); for (let q = k + 1; q <= 4; q++) for (const v of verts(`joint-${s}-finger-${f}-${q}`)) set.set(v, 1);
    for (const [v, w2] of set) { const p = add(J, rot(sub(at(v), J), ax, Math.cos(an * w2), Math.sin(an * w2))); for (let q = 0; q < 3; q++) V[v * 3 + q] = p[q]; }
  }
  let lo = 1e9, hi = -1e9; for (const i of bodyV) { lo = Math.min(lo, V[i * 3 + 1]); hi = Math.max(hi, V[i * 3 + 1]); }
  const sc = 6.42 / (hi - lo); for (let i = 0; i < V.length; i++) V[i] = i % 3 === 1 ? (V[i] - lo) * sc + 0.06 : V[i] * sc;
  // fit to our rest joints: bones are turned and stretched only along their own axis
  const mj = { hip: jt('l-upper-leg'), knee: jt('l-knee'), ankle: jt('l-ankle'), sh: jt('l-shoulder'), elbow: jt('l-elbow'), wrist: jt('l-hand') }, bm = {};
  const seg = (a, b, A, C, stretch = true) => { const u = sub(b, a), U = sub(C, A), d = nrm(u), E = nrm(U), k = stretch ? len(U) / len(u) - 1 : 0, ax = cross(d, E), s = len(ax), c = dot(d, E), n = s > 1e-6 ? nrm(ax) : [1, 0, 0]; return (p) => { let q = sub(p, a); q = add(q, d, dot(q, d) * k); return add(rot(q, n, c, s), A); }; };
  const m = (p, s) => [p[0] * s, p[1], p[2]], hy = mj.hip[1], sy = mj.sh[1], RY = REST.hip[1], SY = REST.sh[1], ky = (SY - RY) / (sy - hy);
  const torso = (p) => { const k = clamp((p[1] - hy) / (sy - hy)), up = p[1] > sy ? 1 : 0; const y = p[1] < hy ? RY + p[1] - hy : up ? SY + p[1] - sy : RY + (p[1] - hy) * ky, head = ss(0, 0.35, p[1] - sy - 0.05), xs = (REST.hip[0] / mj.hip[0]) * (1 - k) + (REST.sh[0] / mj.sh[0]) * k, z0 = mj.hip[2] * (1 - k) + mj.sh[2] * k, hz = mj.sh[2]; return [p[0] * (1 + (xs - 1) * 0.85 * (1 - head)), y, p[2] - z0 * (1 - head) - hz * head - 0.07 * head]; };
  for (const [s, q] of [['L', 1], ['R', -1]]) { const M = (k) => m(mj[k], q), R = (k) => m(REST[k], q); bm[B['ua' + s]] = bm[X['ua' + s]] = seg(M('sh'), M('elbow'), R('sh'), R('elbow')); bm[B['fa' + s]] = seg(M('elbow'), M('wrist'), R('elbow'), R('wrist')); const h = seg(M('elbow'), M('wrist'), R('elbow'), R('wrist'), false), hw = h(M('wrist')), off = sub(R('wrist'), hw); bm[B['ha' + s]] = (p) => add(h(p), off); bm[B['th' + s]] = bm[X['th' + s]] = seg(M('hip'), M('knee'), R('hip'), R('knee')); bm[B['sh' + s]] = seg(M('knee'), M('ankle'), R('knee'), R('ankle')); bm[B['ft' + s]] = (p) => add(sub(p, M('ankle')), R('ankle')); }
  const P = new Float32Array(N * 3); keep.forEach((v, i) => { const p = at(v), r = [0, 0, 0]; for (const [k, w2] of sk[i]) if (w2) { const q = (bm[k] || torso)(p); for (let a = 0; a < 3; a++) r[a] += q[a] * w2; } P.set(r, i * 3); }); return P;
}
const ids = Object.keys(LOOK), bodies = ids.map((k) => person(LOOK[k])), avg = new Float32Array(N * 3); for (const b of bodies) for (let i = 0; i < avg.length; i++) avg[i] += b[i] / bodies.length;

// ---- masks: which part of the skin is lip, brow, beard, scalp... measured on the average face ----
const A = (i) => [avg[i * 3], avg[i * 3 + 1], avg[i * 3 + 2]], ne = eyeV.length / 2, eye = [0, 1].map((e) => { const c = [0, 0, 0]; for (let i = 0; i < ne; i++) for (let q = 0; q < 3; q++) c[q] += avg[(NB + e * ne + i) * 3 + q] / ne; return c; }), er = Math.max(...Array.from({ length: ne }, (_, i) => len(sub(A(NB + i), eye[0]))));
const mag = (...n) => { const o = new Float32Array(N); let mx = 0; for (const t of n) for (const [v, x, y, z] of target(t)) { const i = re.get(v); if (i !== undefined) mx = Math.max(mx, (o[i] = Math.max(o[i], Math.hypot(x, y, z)))); } return o.map((v) => v / mx); };
const lipU = mag('mouth/mouth-upperlip-volume-incr'), lipL = mag('mouth/mouth-lowerlip-volume-incr'), earM = mag('ears/l-ear-scale-incr', 'ears/r-ear-scale-incr'), noseM = mag('nose/nose-point-width-incr', 'nose/nose-flaring-incr'), cheekM = mag('cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr'), lidM = mag('eyes/l-eye-scale-incr', 'eyes/r-eye-scale-incr');
const lp = [0, 0, 0, 0]; for (let i = 0; i < NB; i++) if (lipU[i] + lipL[i] > 0.5) { const p = A(i); for (let q = 0; q < 3; q++) lp[q] += p[q]; lp[3]++; } const mouth = lp.slice(0, 3).map((v) => v / lp[3]);
let crown = 0, chin = 9, earY = [0, 0], earZ = 0; for (let i = 0; i < NB; i++) { const p = A(i); crown = Math.max(crown, p[1]); if (Math.abs(p[0]) < 0.05 && p[2] > mouth[2] - 0.12 && p[1] < mouth[1] && p[1] > mouth[1] - 0.25) chin = Math.min(chin, p[1]); if (earM[i] > 0.3) { earY[0] += p[1]; earZ += p[2]; earY[1]++; } } const eY = earY[0] / earY[1], eZ = earZ / earY[1];
console.log({ N, tris: tris.length / 3, eye: eye[0], er, mouth, crown, chin, eY, eZ });
const eb = [9, -9, 9, -9]; for (let i = 0; i < NB; i++) if (earM[i] > 0.55) { const p = A(i); eb[0] = Math.min(eb[0], p[1]); eb[1] = Math.max(eb[1], p[1]); eb[2] = Math.min(eb[2], p[2]); eb[3] = Math.max(eb[3], p[2]); } console.log('ear box', eb);
const earOut = (p) => ss(0.95, 1.2, Math.hypot((p[1] - (eb[0] + eb[1]) / 2) / ((eb[1] - eb[0]) / 2), (p[2] - (eb[2] + eb[3]) / 2) / ((eb[3] - eb[2]) / 2)));
const seg2 = (x, y, l) => { let m = 9; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay, aw] = l[i], [bx, by, bw] = l[i + 1], dx = bx - ax, dy = by - ay, h = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); m = Math.min(m, Math.hypot(x - ax - dx * h, y - ay - dy * h) / (aw + (bw - aw) * h)); } return m; };
const m1 = new Uint8Array(N * 4), m2 = new Uint8Array(N * 4), u8 = (v) => Math.round(clamp(v) * 255), EX = eye[0][0], EY = eye[0][1];
for (let i = 0; i < N; i++) {
  const p = A(i), x = Math.abs(p[0]), y = p[1], z = p[2], hd = sk[i].reduce((a, [k, w]) => a + (k === B.head || k === X.neck ? w : 0), 0);
  if (i >= NB) { const c = eye[i - NB < ne ? 0 : 1], d = nrm(sub(p, c)); m1.set([u8(d[0] * 0.5 + 0.5), u8(d[1] * 0.5 + 0.5), u8(d[2] * 0.5 + 0.5), 0], i * 4); m2.set([0, 0, 0, 255], i * 4); continue; }
  if (hd < 0.3) continue; const front = z > eye[0][2] - 0.06;
  const brow = front ? clamp(1.75 - seg2(x, y, [[EX - 0.058, EY + 0.078, 0.0125], [EX - 0.01, EY + 0.09, 0.013], [EX + 0.045, EY + 0.092, 0.01], [EX + 0.09, EY + 0.066, 0.005]])) : 0;
  const jaw = ss(chin - 0.16, chin - 0.02, y - Math.max(0, x - 0.05) * 0.35), lineY = mouth[1] + 0.075 + ss(0.08, 0.24, x) * (0.02) - ss(0.075, 0.13, x) * (1 - ss(0.19, 0.24, x)) * 0.1 + ss(0.215, 0.26, x) * 0.25, beard = z > eZ - 0.01 ? jaw * (1 - ss(-0.075, 0.02, y - lineY)) * ss(eZ - 0.02, eZ + 0.05, z) : 0;
  const an = Math.atan2(x, z - (eZ + 0.02)), hair0 = an < 1.05 ? crown - 0.215 - 0.05 * ss(0.55, 1.05, an) : an < 1.5 ? crown - 0.265 - (crown - 0.265 - eY + 0.06) * ss(1.05, 1.3, an) : an < 2.1 ? eY - 0.06 - 0.11 * ss(1.7, 2.1, an) : eY - 0.17 - 0.08 * ss(2.1, 2.6, an), scalp = clamp(0.5 + (y - hair0) / 0.09) * earOut(p);
  m1.set([u8(Math.max(lipU[i], lipL[i])), u8(brow), u8(beard * earOut(p)), u8(scalp)], i * 4); m2.set([u8(Math.max(noseM[i], earM[i] * 0.8, cheekM[i] * 0.6)), u8(lidM[i]), 0, 0], i * 4);
}
// soften the hair and beard borders across neighbouring vertices
{ const nb = Array.from({ length: N }, () => new Set()); for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) { nb[tris[i + k]].add(tris[i + (k + 1) % 3]); nb[tris[i + (k + 1) % 3]].add(tris[i + k]); } for (let r = 0; r < 2; r++) { const o = m1.slice(); for (let i = 0; i < NB; i++) for (const k of [2, 3]) { let s = 0; for (const q of nb[i]) s += o[q * 4 + k]; m1[i * 4 + k] = Math.round(o[i * 4 + k] * 0.5 + (0.5 * s) / nb[i].size); } } }
// ---- ambient occlusion on the average body: rays against a triangle grid ----
{
  const C = 0.07, g = new Map(), key = (x, y, z) => ((x + 512) << 20) | ((y + 512) << 10) | (z + 512), nT = tris.length / 3, no = new Float32Array(N * 3), tv = []; for (let t = 0; t < nT; t++) { const q = [A(tris[t * 3]), A(tris[t * 3 + 1]), A(tris[t * 3 + 2])]; const n = cross(sub(q[1], q[0]), sub(q[2], q[0])); for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) no[tris[t * 3 + k] * 3 + a] += n[a]; tv.push([q[0], sub(q[1], q[0]), sub(q[2], q[0])]); const l = [0, 1, 2].map((a) => Math.floor(Math.min(q[0][a], q[1][a], q[2][a]) / C)), h = [0, 1, 2].map((a) => Math.floor(Math.max(q[0][a], q[1][a], q[2][a]) / C)); for (let x = l[0]; x <= h[0]; x++) for (let y = l[1]; y <= h[1]; y++) for (let z = l[2]; z <= h[2]; z++) { const k = key(x, y, z); g.has(k) ? g.get(k).push(t) : g.set(k, [t]); } }
  const dirs = Array.from({ length: 40 }, (_, i) => { const y = 1 - (i + 0.5) / 20, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const hit = (o, d) => { let last; for (let s = 0; s < 0.55; s += 0.03) { const k = key(...[0, 1, 2].map((a) => Math.floor((o[a] + d[a] * s) / C))); if (k === last) continue; last = k; for (const t of g.get(k) || []) { const [a, e1, e2] = tv[t], p = cross(d, e2), de = dot(e1, p); if (Math.abs(de) < 1e-9) continue; const q = sub(o, a), u = dot(q, p) / de; if (u < 0 || u > 1) continue; const r = cross(q, e1), v = dot(d, r) / de; if (v < 0 || u + v > 1) continue; const l = dot(e2, r) / de; if (l > 0.004 && l < 0.55) return 1 - l / 0.7; } } return 0; };
  for (let i = 0; i < N; i++) { const n = nrm([no[i * 3], no[i * 3 + 1], no[i * 3 + 2]]), o = add(A(i), n, 0.004); let s = 0, w = 0; for (const d of dirs) { const c = dot(d, n); if (c > 0.05) { w += c; s += c * hit(o, d); } } m2[i * 4 + 2] = u8(1 - s / w); }
}
// ---- movement shapes: eyelids and fingers (dA), jaw (dB), as offsets from the resting body ----
const MO = { af: 0.5, mus: 0.6, wt: 0, f: {} }, P0 = person(MO), diff = (a, b) => { const o = new Int16Array(N * 4); for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.round((a[i * 3 + q] + (b ? b[i * 3 + q] - P0[i * 3 + q] : 0) - P0[i * 3 + q]) * 4000); return o; };
// ---- write: header JSON, then arrays ----
const Q = 1 / 4000, parts = [], head = { ids, N, NB, Q, eye, er, mouth, crown, chin, earY: eY, earZ: eZ, arrays: {} }; let off = 0; const put = (n, a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); head.arrays[n] = [a.constructor.name, off, a.length]; parts.push(b, pad); off += b.length + pad.length; };
put('index', Uint16Array.from(tris)); put('si', Uint8Array.from(sk.flatMap((e) => e.map((q) => q[0])))); put('sw', Uint8Array.from(sk.flatMap((e) => { const w = e.map((q) => Math.round(q[1] * 255)); w[0] += 255 - w.reduce((a, b) => a + b, 0); return w; }))); put('dA', diff(person(MO, { blink: 1 }), person(MO, { curl: 3 }))); put('dB', diff(person(MO, { mouth: 1 }))); put('m1', m1); put('m2', m2);
bodies.forEach((b, k) => { const e = Int16Array.from(b, (v, i) => Math.round((v - avg[i]) / Q)); put('d' + k, e); }); put('avg', Int16Array.from(avg, (v) => Math.round(v / Q)));
let hj = JSON.stringify(head); hj += ' '.repeat((4 - ((hj.length + 4) % 4)) % 4); const hb = Buffer.alloc(4); hb.writeUInt32LE(hj.length); fs.writeFileSync('src/people.bin', Buffer.concat([hb, Buffer.from(hj), ...parts])); console.log('people.bin', (fs.statSync('src/people.bin').size / 1e6).toFixed(2), 'MB');
