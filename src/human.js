// Procedural human: a body described as smooth-blended round cones (signed distance field),
// meshed with surface nets and skinned automatically. No model files.
// Rest pose: facing +z, left side = +x, 6.5 ft tall, feet on y=0.
import * as THREE from 'three';

export const B = { pelvis: 0, chest: 1, head: 2, uaL: 3, faL: 4, haL: 5, uaR: 6, faR: 7, haR: 8, thL: 9, shL: 10, ftL: 11, thR: 12, shR: 13, ftR: 14 };
export const BONES = 15;
const A = 35 * Math.PI / 180, UP = 1.1, FO = 0.94;
export const REST = {
  pelvis: [0, 3.45, 0], chest: [0, 4.3, 0], neck: [0, 5.42, -0.03],
  sh: [0.66, 5.2, -0.02], hip: [0.3, 3.4, 0], knee: [0.34, 1.86, 0.03], ankle: [0.36, 0.32, -0.04],
};
REST.elbow = [REST.sh[0] + UP * Math.sin(A), REST.sh[1] - UP * Math.cos(A), REST.sh[2]];
REST.wrist = [REST.elbow[0] + FO * Math.sin(A), REST.elbow[1] - FO * Math.cos(A), REST.sh[2]];
export const LEN = { up: UP, fo: FO, th: Math.hypot(0.04, 1.54, 0.03), sh: Math.hypot(0.02, 1.54, 0.07) };

export const PART = { skin: 0, shirt: 1, pants: 2, shoe: 3, hair: 4, band: 5, eye: 6, lip: 7, sleeveL: 8, sleeveR: 9, legL: 10, legR: 11, beard: 12, sole: 13, white: 14, calfL: 15, calfR: 16, sock: 17 };
const P = PART;
const pr = (a, b, ra, rb, ba, part, bb = ba) => ({ a, b, ra, rb, ba, bb, part });
const mir = (p, s) => [p[0] * s, p[1], p[2]];
const along = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);

function headPrims(o) {
  const h = B.head, out = [
    pr([0, 5.3, -0.08], [0, 5.74, -0.02], 0.215, 0.19, B.chest, P.skin, B.head),
    pr([0, 6.13, -0.08], [0, 6.12, 0.06], 0.325, 0.305, h, P.skin),
    pr([0, 5.88, 0.1], [0, 5.79, 0.17], 0.235, 0.15, h, P.skin),
    pr([-0.13, 5.97, 0.2], [0.13, 5.97, 0.2], 0.13, 0.13, h, P.skin),
  ];
  const det = [
    pr([0, 6.07, 0.33], [0, 5.965, 0.4], 0.035, 0.055, h, P.skin),
    pr([-0.045, 5.955, 0.36], [0.045, 5.955, 0.36], 0.04, 0.04, h, P.skin),
  ];
  for (const s of [1, -1]) {
    det.push(pr([0.325 * s, 6.05, -0.03], [0.32 * s, 5.95, 0], 0.065, 0.045, h, P.skin));
    det.push(pr([0.065 * s, 6.155, 0.345], [0.185 * s, 6.165, 0.29], 0.026, 0.02, h, P.hair));
    det.push(pr([0.095 * s, 6.075, 0.315], [0.15 * s, 6.075, 0.3], 0.028, 0.026, h, P.white));
    det.push(pr([0.123 * s, 6.075, 0.331], [0.123 * s, 6.075, 0.328], 0.02, 0.02, h, P.eye));
  }
  det.push(pr([-0.075, 5.845, 0.3], [0.075, 5.845, 0.3], 0.03, 0.03, h, P.lip));
  return { base: out, det };
}
function hairPrims(style) {
  const h = B.head, r = [], H = P.hair;
  const cap = (grow, back = 0) => {
    r.push(pr([0, 6.19, -0.1], [0, 6.22, 0.05], 0.325 + grow, 0.275 + grow, h, H));
    r.push(pr([0, 6.02, -0.17], [0, 6.1, -0.13], 0.24 + grow + back, 0.29 + grow, h, H));
  };
  if (style === 'short') cap(0.012);
  if (style === 'curly') { cap(0.05); for (let i = 0; i < 34; i++) { const a = i * 2.399, y = 1 - i / 38, q = Math.sqrt(1 - y * y * 0.8); r.push(pr([Math.cos(a) * q * 0.33, 6.13 + y * 0.32, Math.sin(a) * q * 0.33 - 0.08], [Math.cos(a) * q * 0.36, 6.15 + y * 0.35, Math.sin(a) * q * 0.36 - 0.08], 0.085, 0.07, h, H)); } r.splice(2, r.length, ...r.slice(2).filter((p) => p.a[2] < 0.2 || p.a[1] > 6.32)); }
  if (style === 'locs') { cap(0.03); for (let i = 0; i < 30; i++) { const a = -0.2 + ((i >> 1) / 14) * (Math.PI + 0.4), n = i % 2; const x = Math.cos(a), z = -Math.sin(a); r.push(pr([x * 0.3, 6.32, z * 0.28 - 0.04], [x * (0.36 + n * 0.09), 5.78 - n * 0.16 + Math.sin(i * 7) * 0.08, z * (0.33 + n * 0.08) - 0.06], 0.052, 0.036, h, H)); } }
  if (style === 'bun') { cap(0.02); r.push(pr([0, 6.3, -0.4], [0, 6.32, -0.47], 0.13, 0.12, h, H)); }
  if (style === 'long') { cap(0.045); for (let i = 0; i < 9; i++) { const a = -0.15 + (i / 8) * (Math.PI + 0.3), x = Math.cos(a), z = -Math.sin(a); r.push(pr([x * 0.29, 6.1, z * 0.24 - 0.04], [x * 0.34, 5.2, z * 0.24 - 0.12], 0.12, 0.09, h, H)); } }
  if (style === 'cap') { cap(0.035); r.push(pr([-0.13, 6.24, 0.36], [0.13, 6.24, 0.36], 0.05, 0.05, h, H), pr([-0.12, 6.22, 0.52], [0.12, 6.22, 0.52], 0.035, 0.035, h, H), pr([-0.1, 6.24, 0.3], [0.1, 6.23, 0.5], 0.05, 0.05, h, H)); }
  if (style === 'beanie') { cap(0.055); r.push(pr([0, 6.35, -0.06], [0, 6.42, -0.06], 0.27, 0.2, h, H)); }
  if (style === 'hood') { cap(0.09, 0.05); r.push(pr([0, 5.5, -0.2], [0, 6, -0.18], 0.32, 0.33, h, H)); }
  return r;
}
const bandPrims = () => { const r = []; for (let i = 0; i < 20; i++) { const f = (k) => { const a = (k / 20) * Math.PI * 2; return [Math.cos(a) * 0.312, 6.255 + Math.sin(a) * 0.02, Math.sin(a) * 0.35 - 0.02]; }; r.push(pr(f(i), f(i + 1), 0.062, 0.062, B.head, P.band)); } return r; };

function limb(o) {
  // o.clothed: long sleeves and trousers (crowd, staff); otherwise bare limbs (players)
  const c = o.clothed, arms = [], legs = [], hands = [], shoes = [];
  for (const s of [1, -1]) {
    const L = s > 0, g = (k) => B[k + (L ? 'L' : 'R')];
    const S = mir(REST.sh, s), E = mir(REST.elbow, s), W = mir(REST.wrist, s);
    const short = o.shortSleeve, up = c ? P.shirt : P.skin, fo = c && !short ? P.shirt : (c ? P.skin : (L ? P.sleeveL : P.sleeveR)), t = c ? (short ? 0.015 : 0.045) : 0;
    arms.push(pr(S, along(S, E, 0.3), 0.215 + t, 0.185 + t, g('ua'), up), pr(along(S, E, 0.25), E, 0.175 + t, 0.128 + t, g('ua'), c ? up : fo),
      pr(E, along(E, W, 0.35), 0.13 + (short ? 0 : t), 0.142 + (short ? 0 : t), g('fa'), fo), pr(along(E, W, 0.3), W, 0.14 + (short ? 0 : t), 0.085 + (short ? 0 : t * 0.7), g('fa'), fo));
    const d = [Math.sin(A) * s, -Math.cos(A), 0], at = (k, z, off = 0) => [W[0] + d[0] * k + Math.cos(A) * s * off, W[1] + d[1] * k + Math.sin(A) * off, W[2] + z];
    const ha = g('ha');
    hands.push(pr(at(0, 0), at(0.1, 0), 0.08, 0.085, ha, P.skin), pr(at(0.14, -0.07), at(0.3, -0.09), 0.062, 0.05, ha, P.skin), pr(at(0.14, 0.05), at(0.3, 0.09), 0.066, 0.052, ha, P.skin), pr(at(0.2, 0), at(0.3, 0), 0.07, 0.055, ha, P.skin));
    for (let i = 0; i < 4; i++) { const z = 0.105 - i * 0.068, l = [0.6, 0.65, 0.62, 0.54][i]; hands.push(pr(at(0.3, z), at(l, z * 1.35), 0.04, 0.03, ha, P.skin)); }
    hands.push(pr(at(0.1, 0.09), at(0.36, 0.22), 0.05, 0.034, ha, P.skin));
    const Hp = mir(REST.hip, s), K = mir(REST.knee, s), An = mir(REST.ankle, s);
    const th = c ? P.pants : (L ? P.legL : P.legR), sh = c ? P.pants : (L ? P.calfL : P.calfR), tt = c ? 0.055 : 0;
    legs.push(pr(Hp, along(Hp, K, 0.5), 0.33, 0.27 + tt * 0.5, g('th'), th), pr(along(Hp, K, 0.45), K, 0.275 + tt * 0.5, 0.185 + tt, g('th'), th),
      pr(K, [K[0], 1.45, -0.05], 0.18 + tt, 0.205 + tt * 0.8, g('sh'), sh), pr([K[0], 1.45, -0.06], [An[0], 0.62, -0.04], 0.2 + tt, 0.118 + tt * 1.9, g('sh'), sh),
      pr([An[0], 0.66, -0.04], [An[0], 0.3, -0.04], 0.118 + tt * 1.9, 0.12 + tt * 1.5, g('sh'), c ? P.pants : P.sock));
    const f = g('ft'), x = An[0];
    shoes.push(pr([x, 0.4, -0.06], [x, 0.24, -0.02], 0.165, 0.185, f, P.shoe), pr([x, 0.24, 0], [x + 0.03 * s, 0.17, 0.42], 0.175, 0.15, f, P.shoe), pr([x, 0.16, -0.16], [x, 0.15, 0.1], 0.155, 0.155, f, P.shoe), pr([x + 0.03 * s, 0.13, 0.4], [x + 0.03 * s, 0.12, 0.62], 0.15, 0.115, f, P.shoe),
      pr([x, 0.05, -0.18], [x + 0.03 * s, 0.05, 0.62], 0.13, 0.12, f, P.sole));
  }
  return { arms, legs, hands, shoes };
}
function torso(part, g = 0) {
  const r = [
    pr([-0.17, 3.5, -0.03], [0.17, 3.5, -0.03], 0.36 + g, 0.36 + g, B.pelvis, part),
    pr([-0.13, 3.95, 0], [0.13, 3.95, 0], 0.33 + g, 0.33 + g, B.pelvis, part, B.pelvis),
    pr([0, 3.75, 0], [0, 4.6, 0.02], 0.36 + g, 0.4 + g, B.pelvis, part, B.chest),
    pr([-0.25, 4.45, 0], [0.25, 4.45, 0], 0.35 + g, 0.35 + g, B.chest, part),
    pr([-0.33, 4.85, 0.01], [0.33, 4.85, 0.01], 0.385 + g, 0.385 + g, B.chest, part),
  ];
  for (const s of [1, -1]) r.push(pr([0.08 * s, 5.34, -0.06], [0.52 * s, 5.2, -0.03], 0.17 + g, 0.17 + g, B.chest, part));
  return r;
}

/** Groups of primitives; each group is meshed on its own and then merged. */
export function humanGroups(o = {}) {
  const q = o.q || 1, L = limb(o), hd = headPrims(o), G = [];
  if (o.head !== false) {
    G.push({ prims: hd.base, hard: q < 2.5 ? hd.det : [], k: 0.1, cell: 0.036 * q, over: [...hairPrims(o.hair || 'short'), ...(o.band ? bandPrims() : [])], beard: o.beard });
  }
  if (o.body !== false) {
    if (o.clothed) {
      const extra = []; if (o.hoodie) extra.push(pr([-0.18, 5.42, -0.2], [0.18, 5.42, -0.2], 0.2, 0.2, B.chest, P.shirt));
      G.push({ prims: [...torso(P.shirt, 0.05), ...extra, ...L.arms], k: 0.16, cell: 0.055 * q });
      G.push({ prims: [pr([-0.16, 3.45, -0.03], [0.16, 3.45, -0.03], 0.39, 0.39, B.pelvis, P.pants), ...L.legs], k: 0.12, cell: 0.055 * q });
    } else {
      G.push({ prims: [...L.arms], k: 0.1, cell: 0.042 * q }, { prims: [...L.legs], k: 0.1, cell: 0.045 * q, cut: [[0, 1, 0, 2.55]] });
    }
    G.push({ prims: L.hands, k: 0.03, cell: Math.min(0.026 * q, 0.075) });
    G.push({ prims: L.shoes, k: 0.06, cell: 0.04 * q });
  }
  return G;
}
export function kitGroups() {
  const jersey = { prims: torso(P.shirt, 0.035), k: 0.2, cell: 0.05, cut: [[0, -1, 0, -3.2]] };
  const sh = [pr([-0.19, 3.45, -0.03], [0.19, 3.45, -0.03], 0.42, 0.42, B.pelvis, P.pants), pr([-0.15, 3.75, -0.02], [0.15, 3.75, -0.02], 0.37, 0.37, B.pelvis, P.pants)];
  for (const s of [1, -1]) { const th = s > 0 ? B.thL : B.thR; sh.push(pr([0.24 * s, 3.4, -0.01], [0.33 * s, 2.75, 0.01], 0.385, 0.365, B.pelvis, P.pants, th), pr([0.33 * s, 2.75, 0.01], [0.42 * s, 1.75, 0.03], 0.36, 0.335, th, P.pants)); }
  return { jersey, shorts: { prims: sh, k: 0.08, cell: 0.05, cut: [[0, -1, 0, -2.05], [0, 1, 0, 3.86]] } };
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function primDist(p, x, y, z, out) {
  const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], ax = x - p.a[0], ay = y - p.a[1], az = z - p.a[2];
  const l = bx * bx + by * by + bz * bz; let h = l > 1e-9 ? (ax * bx + ay * by + az * bz) / l : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
  if (out) out.h = h;
  const dx = ax - bx * h, dy = ay - by * h, dz = az - bz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.ra + (p.rb - p.ra) * h);
}

/** Surface-nets mesh of a primitive group. pose: optional list of bone matrices baked in. */
function meshGroup(g, pose) {
  const tf = (p) => { if (!pose) return p; const v = new THREE.Vector3(), w = new THREE.Vector3(); v.fromArray(p.a).applyMatrix4(pose[p.ba]); w.fromArray(p.b).applyMatrix4(pose[p.bb]); return { ...p, a: v.toArray(), b: w.toArray() }; };
  const soft = g.prims.map(tf), hard = (g.hard || []).map(tf), over = (g.over || []).map(tf), all = [...soft, ...hard, ...over], c = g.cell;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of all) for (let i = 0; i < 3; i++) { const r = Math.max(p.ra, p.rb) + c * 3 + g.k * 0.5; lo[i] = Math.min(lo[i], p.a[i] - r, p.b[i] - r); hi[i] = Math.max(hi[i], p.a[i] + r, p.b[i] + r); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / c) + 1), sx = 1, sy = n[0], sz = n[0] * n[1], F = new Float32Array(n[0] * n[1] * n[2]).fill(9);
  const stamp = (p, k) => {
    const m = Math.max(p.ra, p.rb) + c * 3 + k, r = [0, 1, 2].map((i) => [Math.max(0, Math.floor((Math.min(p.a[i], p.b[i]) - m - lo[i]) / c)), Math.min(n[i] - 1, Math.ceil((Math.max(p.a[i], p.b[i]) + m - lo[i]) / c))]);
    for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) { const i = x + y * sy + z * sz, d = primDist(p, lo[0] + x * c, lo[1] + y * c, lo[2] + z * c); F[i] = smin(F[i], d, k); }
  };
  for (const p of soft) stamp(p, g.k); for (const p of hard) stamp(p, 0.025); for (const p of over) stamp(p, 0.03);
  if (g.sub) { const K = F, D = new Float32Array(F.length).fill(9); for (const p of g.sub) { const m = Math.max(p.ra, p.rb) + c * 3 + g.k, r = [0, 1, 2].map((i) => [Math.max(0, Math.floor((Math.min(p.a[i], p.b[i]) - m - lo[i]) / c)), Math.min(n[i] - 1, Math.ceil((Math.max(p.a[i], p.b[i]) + m - lo[i]) / c))]); for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) { const i = x + y * sy + z * sz; D[i] = Math.min(D[i], primDist(p, lo[0] + x * c, lo[1] + y * c, lo[2] + z * c)); } } for (let i = 0; i < K.length; i++) if (D[i] < 8) K[i] = -smin(-K[i], D[i], g.subK || 0.03); for (const p of hard) stamp(p, 0.012); }
  if (g.disp) for (let z = 0, i = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) if (F[i] < 1) F[i] -= g.disp(lo[0] + x * c, lo[1] + y * c, lo[2] + z * c);
  if (g.cut) for (const [a, b, d, e] of g.cut) for (let z = 0, i = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) F[i] = Math.max(F[i], a * (lo[0] + x * c) + b * (lo[1] + y * c) + d * (lo[2] + z * c) - e);
  const id = new Int32Array(F.length).fill(-1), pos = [], nor = [], idx = [], part = [], si = [], sw = [], ao = [], o = {}, field = (X, Y, Z) => { const q = [(X - lo[0]) / c, (Y - lo[1]) / c, (Z - lo[2]) / c].map((v, i) => Math.max(0, Math.min(n[i] - 1, Math.round(v)))); return Math.min(1, F[q[0] + q[1] * sy + q[2] * sz]); };
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const i = x + y * sy + z * sz; let m = 0; const v = [];
    for (let k = 0; k < 8; k++) { const f = F[i + (k & 1) + ((k >> 1) & 1) * sy + ((k >> 2) & 1) * sz]; v.push(f); if (f < 0) m |= 1 << k; }
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, e = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const q = a | b; if ((v[a] < 0) !== (v[q] < 0)) { const t = v[a] / (v[a] - v[q]); px += (a & 1) + (b === 1 ? t : 0); py += ((a >> 1) & 1) + (b === 2 ? t : 0); pz += ((a >> 2) & 1) + (b === 4 ? t : 0); e++; } }
    px /= e; py /= e; pz /= e; id[i] = pos.length / 3;
    const L = (a, b, t) => a + (b - a) * t;
    const gx = L(L(v[1] - v[0], v[3] - v[2], py), L(v[5] - v[4], v[7] - v[6], py), pz), gy = L(L(v[2] - v[0], v[3] - v[1], px), L(v[6] - v[4], v[7] - v[5], px), pz), gz = L(L(v[4] - v[0], v[5] - v[1], px), L(v[6] - v[2], v[7] - v[3], px), py), gl = Math.hypot(gx, gy, gz) || 1;
    const X = lo[0] + (x + px) * c, Y = lo[1] + (y + py) * c, Z = lo[2] + (z + pz) * c; pos.push(X, Y, Z); nor.push(gx / gl, gy / gl, gz / gl);
    let best = 1e9, bp = 0; const W = new Float32Array(BONES), ds = [];
    for (const p of all) { const d = primDist(p, X, Y, Z, o); ds.push([d, p, o.h]); if (d < best) { best = d; bp = p.part; } }
    for (const [d, p, h] of ds) { const w = Math.exp(-(d - best) * 16); W[p.ba] += w * (1 - h); W[p.bb] += w * h; }
    const by = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4), s = by.reduce((a, b) => a + W[b], 0);
    if (g.beard === true && bp === P.skin && Y < 5.93 && Y > 5.66 && Z > 0.02 && !(Math.abs(X) < 0.1 && Y > 5.8 && Y < 5.89)) bp = P.beard;
    if (g.beard === 'new' && bp === P.skin && Y < 5.985 - Math.min(0.06, Math.abs(X) * 0.1) && Y > 5.68 && Z > -0.04 && !(Math.abs(X) < 0.075 && Y > 5.845 && Y < 5.925) && !(Y > 5.95 && Math.abs(X) < 0.16)) bp = P.beard;
    { const [a, b, d] = nor.slice(-3); ao.push(Math.max(0.35, Math.min(1, 0.45 * Math.max(0, field(X + a * 0.09, Y + b * 0.09, Z + d * 0.09)) / 0.09 + 0.55 * Math.max(0, field(X + a * 0.22, Y + b * 0.22, Z + d * 0.22)) / 0.22))); }
    part.push(bp); si.push(...by); sw.push(...by.map((b) => W[b] / s));
  }
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const i = x + y * sy + z * sz, a = F[i] < 0;
    const quad = (b, c1, d) => { const q = [id[i], id[i - c1], id[i - c1 - d], id[i - d]]; if (q.some((k) => k < 0)) return; a ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); };
    if (a !== F[i + sx] < 0) quad(sx, sy, sz); if (a !== F[i + sy] < 0) quad(sy, sz, sx); if (a !== F[i + sz] < 0) quad(sz, sx, sy);
  }
  return { pos, nor, idx, part, si, sw, ao };
}
export function buildGeometry(groups, pose, skinned = true) {
  const R = { pos: [], nor: [], idx: [], part: [], si: [], sw: [], ao: [] };
  for (const g of groups) { const m = meshGroup(g, pose), o = R.pos.length / 3; for (const k of ['pos', 'nor', 'part', 'si', 'sw', 'ao']) for (const v of m[k]) R[k].push(v); for (const v of m.idx) R.idx.push(v + o); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(R.pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(R.nor, 3)); G.setIndex(R.idx);
  G.setAttribute('part', new THREE.Float32BufferAttribute(R.part, 1)); if (skinned) G.setAttribute('ao', new THREE.Float32BufferAttribute(R.ao, 1));
  if (skinned) { G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(R.si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(R.sw, 4)); }
  return G;
}
/** Cylindrical UVs for the uniform: front centred at u=.25, back at u=.75. */
export function kitUV(g, y0, y1, v0, v1) {
  const p = g.attributes.position, n = p.count, uv = []; for (let i = 0; i < n; i++) { let u = (Math.atan2(p.getX(i) * 0.55, p.getZ(i)) + Math.PI / 2) / (2 * Math.PI); if (u < 0) u += 1; uv.push(u, v0 + ((p.getY(i) - y0) / (y1 - y0)) * (v1 - v0)); }
  const extra = {}, src = []; const ix = [...g.index.array];
  for (let i = 0; i < ix.length; i += 3) { const us = [0, 1, 2].map((k) => uv[ix[i + k] * 2]); if (Math.max(...us) - Math.min(...us) > 0.5) for (let k = 0; k < 3; k++) if (us[k] < 0.5) { const o = ix[i + k]; if (extra[o] === undefined) { extra[o] = n + src.length; src.push(o); uv.push(uv[o * 2] + 1, uv[o * 2 + 1]); } ix[i + k] = extra[o]; } }
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], s = a.itemSize, arr = new a.array.constructor((n + src.length) * s); arr.set(a.array); src.forEach((o, j) => { for (let q = 0; q < s; q++) arr[(n + j) * s + q] = a.array[o * s + q]; }); g.setAttribute(k, new THREE.BufferAttribute(arr, s)); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}

// ---- Pose solver: joint targets -> 15 bone matrices (two-bone IK for arms and legs) ----
const V = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c), Vf = (a, s = 1) => V(a[0] * s, a[1], a[2]);
function basis(dir, pole) { const y = dir.clone().normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y)); if (z.lengthSq() < 1e-6) z.set(0.01, 0.02, 1).addScaledVector(y, -y.z); z.normalize(); return new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z); }
const restInv = {}; const restB = (k, dir, pole) => (restInv[k] ||= basis(dir, pole).invert());
function boneMat(out, key, a0, d0, pole0, a1, d1, pole1) { out.copy(basis(d1, pole1)).multiply(restB(key, d0, pole0)); const p = a0.clone().applyMatrix4(out); out.setPosition(a1.x - p.x, a1.y - p.y, a1.z - p.z); }
function ik(a, t, l1, l2, pole) {
  const d = t.clone().sub(a); let L = d.length(); const mx = (l1 + l2) * 0.997; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } if (L < 0.25) { L = 0.25; d.setLength(L); }
  const u = d.clone().normalize(), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(u, -pole.dot(u)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  return [a.clone().addScaledVector(u, k).addScaledVector(p, h), a.clone().add(d), p];
}
export const makePose = () => Array.from({ length: BONES }, () => new THREE.Matrix4());
/** s: {drop, sway, lean, roll, twist, hipYaw, handL/R:[x,y,z], elbL/R (pole), footL/R:[x,y,z,pitch], look:[yaw,pitch], palm} */
export function solvePose(s, out) {
  const e = new THREE.Euler(), M = V(REST.pelvis[0], REST.pelvis[1], REST.pelvis[2]);
  const pp = V(s.sway || 0, REST.pelvis[1] - (s.drop || 0), s.push || 0);
  const pel = new THREE.Matrix4().makeRotationFromEuler(e.set((s.lean || 0) * 0.45, s.hipYaw || 0, (s.roll || 0) * 0.5, 'YXZ')); let q = M.clone().applyMatrix4(pel); pel.setPosition(pp.clone().sub(q)); out[B.pelvis].copy(pel);
  const cc = V(0, 3.95, 0), c1 = cc.clone().applyMatrix4(pel), ch = out[B.chest].makeRotationFromEuler(e.set(s.lean || 0, (s.hipYaw || 0) + (s.twist || 0), s.roll || 0, 'YXZ')); q = cc.clone().applyMatrix4(ch); ch.setPosition(c1.sub(q));
  const nk = V(0, 5.5, -0.04), n1 = nk.clone().applyMatrix4(ch), lk = s.look || [0, 0], hm = out[B.head].makeRotationFromEuler(e.set(lk[1] + (s.lean || 0) * 0.25, lk[0] + (s.twist || 0) * 0.4 + (s.hipYaw || 0), 0, 'YXZ')); q = nk.clone().applyMatrix4(hm); hm.setPosition(n1.sub(q));
  for (const [sd, m] of [['L', 1], ['R', -1]]) {
    const S0 = Vf(REST.sh, m), E0 = Vf(REST.elbow, m), W0 = Vf(REST.wrist, m), dA = E0.clone().sub(S0), back = V(0, 0, -1), S1 = S0.clone().applyMatrix4(ch), T = V(...s['hand' + sd]);
    if (T.y > S1.y + 0.4) S1.y += Math.min(0.22, (T.y - S1.y) * 0.12);
    const [E1, W1, po] = ik(S1, T, LEN.up, LEN.fo, V(...(s['elb' + sd] || [0.5 * m, -0.6, -1])));
    boneMat(out[B['ua' + sd]], 'ua' + sd, S0, dA, back, S1, E1.clone().sub(S1), po); boneMat(out[B['fa' + sd]], 'ua' + sd, E0, dA, back, E1, W1.clone().sub(E1), po);
    const hd = W1.clone().sub(E1).normalize(); if (s['hdir' + sd]) hd.lerp(V(...s['hdir' + sd]), 0.7).normalize(); boneMat(out[B['ha' + sd]], 'ha' + sd, W0, dA, V(0, 0, 1), W1, hd, V(...(s['thumb' + sd] || [-0.4 * m, 0.3, 1])));
    const H0 = Vf(REST.hip, m), K0 = Vf(REST.knee, m), A0 = Vf(REST.ankle, m), H1 = H0.clone().applyMatrix4(pel), f = s['foot' + sd], F = V(f[0], f[1] + REST.ankle[1], f[2]);
    const fy = f[4] || 0, kp = V(Math.sin(fy) + 0.12 * m, 0, Math.cos(fy)); const [K1, A1, kpo] = ik(H1, F, LEN.th, LEN.sh, kp);
    boneMat(out[B['th' + sd]], 'th' + sd, H0, K0.clone().sub(H0), V(0, 0, 1), H1, K1.clone().sub(H1), kpo); boneMat(out[B['sh' + sd]], 'sh' + sd, K0, A0.clone().sub(K0), V(0, 0, 1), K1, A1.clone().sub(K1), kpo);
    const fm = out[B['ft' + sd]].makeRotationFromEuler(e.set(f[3] || 0, fy, 0, 'YXZ')); q = A0.clone().applyMatrix4(fm); fm.setPosition(A1.sub(q));
  }
  return out;
}
