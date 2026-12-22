// 2D detections (tools/data/c_*.json) -> 3D joints in court feet -> src/mocap.js
// 1. choose one consistent detection chain per player (Viterbi), 2. fuse agreeing attempts, 3. fit a fixed-length
// skeleton to all frames at once: reprojection + depth prior + bone lengths + smoothness + floor + planted feet.
import fs from 'fs';
import { ACTORS, GRIPS } from '../src/tracks.js';
import { CAM_POS, project, rayAt, hit, camAt } from '../src/broadcast.js';
import { REST } from '../src/human.js';
import { legacyJoints, track } from './gait.mjs';
import { FIX } from './fixes.mjs';

export const F = 76, tf = (f) => Math.min(4.99, f / 15 + 0.004);
// joint order used everywhere: see JN in human.js
export const JN = ['pel', 'neck', 'head', 'nose', 'shL', 'elL', 'wrL', 'fiL', 'shR', 'elR', 'wrR', 'fiR', 'hiL', 'knL', 'anL', 'toL', 'hiR', 'knR', 'anR', 'toR'];
const J = Object.fromEntries(JN.map((n, i) => [n, i])), NJ = JN.length;
const MP = { nose: [0], head: [7, 8], shL: [11], elL: [13], wrL: [15], fiL: [17, 19], shR: [12], elR: [14], wrR: [16], fiR: [18, 20], hiL: [23], knL: [25], anL: [27], toL: [31], hiR: [24], knR: [26], anR: [28], toR: [32], pel: [23, 24], neck: [11, 12] };
const mean = (P, ix) => ix.reduce((s, i) => s.map((v, k) => v + P[i][k] / ix.length), P[0].map(() => 0));
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const CORE = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28], boxes = JSON.parse(fs.readFileSync('tools/data/boxes.json'));
const box = (id, t) => { const s = Math.min(t * 5, 24.999), a = Math.floor(s), k = s - a, K = boxes[id]; return K[a].map((u, n) => u + (K[a + 1][n] - u) * k); };
const camBasis = (t, P) => { const f = nrm(sub(P, CAM_POS)), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f); return (w) => add(add(r.map((v) => v * w[0]), u, -w[1]), f, w[2]); };

function chain(a, tr) {
  const file = `tools/data/c_${a.id}.json`; if (!fs.existsSync(file)) return null; const C = JSON.parse(fs.readFileSync(file)), K = JSON.parse(fs.readFileSync(`tools/data/k_${a.id}.json`)), fr = Object.keys(C).map(Number).sort((x, y) => x - y), fx = FIX[a.id] || {};
  const L = fr.map((f) => { const t = tf(f), b = box(a.id, t), S = tr.at(t), W = camBasis(t, [S.x, 3, S.z]);
    let c = C[f].map((r, ci) => { const q = r.p.map((p) => [(p[0] - b[0]) / b[2], (p[1] - b[1]) / b[2]]), an = mean(q, [27, 28]), hd = mean(q, [0, 7, 8]), sh = W(sub(r.w[11], r.w[12])), hp = W(sub(r.w[23], r.w[24])); let v = add(sh, hp); const l = Math.hypot(v[0], v[2]) || 1, d = S.d;
      // left-to-right vector v; facing = up x v => (v.z, -v.x)... compare with the heading noted from the jersey
      const fac = [v[2] / l * 1, -v[0] / l], hd2 = [Math.cos(d), Math.sin(d)], cs = -(fac[0] * hd2[0] + fac[1] * hd2[1]);
      let u = 14 * Math.hypot(an[0] - 0.5, (an[1] - 0.893) * 1.2) + 5 * Math.hypot(hd[0] - 0.5, hd[1] - 0.2) + (cs < 0 ? -cs * 2.2 : 0) + (r.tr ? -0.1 : 0) + 3.2 * Math.max(0, 0.75 - K[f][ci]); return { r, q, u, cs }; });
    for (const x of c) { let n = 0; for (const y of c) { let e = 0; for (const i of CORE) e += Math.hypot(x.q[i][0] - y.q[i][0], x.q[i][1] - y.q[i][1]); if (e / 12 < 0.03) n++; } x.n = n; x.u -= 1.6 * Math.min(1, n / 8); }
    return c.filter((x) => x.u < (fx.maxU || 2.6)); });
  let prev = null; const bt = []; const use = [];
  L.forEach((c, i) => { if (!c.length) return; const f = fr[i]; c.forEach((x) => { x.c = x.u; x.b = -1; if (prev) { let best = 1e9; prev.c.forEach((y, k) => { let e = 0; for (const j of CORE) e += Math.hypot(x.q[j][0] - y.q[j][0], x.q[j][1] - y.q[j][1]); const s = y.c + (e / 12) * 14 / Math.sqrt(f - prev.f); if (s < best) { best = s; x.b = k; } }); x.c += best; } }); prev = { c, f }; use.push(prev); });
  if (!use.length) return null; let k = use.at(-1).c.reduce((m, x, i, A) => (x.c < A[m].c ? i : m), 0); const O = Array(F).fill(null);
  for (let i = use.length - 1; i >= 0; i--) { const x = use[i].c[k], f = use[i].f, G = use[i].c.filter((y) => { let e = 0; for (const j of CORE) e += Math.hypot(x.q[j][0] - y.q[j][0], x.q[j][1] - y.q[j][1]); return e / 12 < 0.035; });
    const med = (v) => v.sort((p, q) => p - q)[v.length >> 1], p = x.r.p.map((_, j) => { const u = med(G.map((y) => y.r.p[j][0])), v = med(G.map((y) => y.r.p[j][1])), sp = G.reduce((s, y) => s + Math.hypot(y.r.p[j][0] - u, y.r.p[j][1] - v), 0) / G.length; return [u, v, x.r.p[j][2] * Math.min(1, 0.35 + G.length / 7) / (1 + sp / 4)]; }), w = x.r.w.map((_, j) => [0, 1, 2].map((d) => med(G.map((y) => y.r.w[j][d]))));
    O[f] = { p, w, cs: x.cs, n: G.length, u: x.u }; k = x.b; }
  for (const [f0, f1] of fx.drop || []) for (let f = f0; f <= f1; f++) O[f] = null;
  return O;
}

// skeleton: [parent, child] and rest lengths scaled to the player
const R3 = { ...REST }, mir = (p) => [-p[0], p[1], p[2]], rp = { pel: REST.pelvis, neck: [0, 5.42, -0.03], head: [0, 6.02, -0.03], nose: [0, 6.0, 0.36], shL: R3.sh, elL: R3.elbow, wrL: R3.wrist, fiL: add(R3.wrist, nrm(sub(R3.wrist, R3.elbow)), 0.45), hiL: R3.hip, knL: R3.knee, anL: R3.ankle, toL: [R3.ankle[0] + 0.03, 0.1, 0.6] };
for (const n of ['sh', 'el', 'wr', 'fi', 'hi', 'kn', 'an', 'to']) rp[n + 'R'] = mir(rp[n + 'L']);
const BONES = [['pel', 'neck', 3], ['neck', 'head', 6], ['head', 'nose', 6], ['neck', 'shL', 4], ['neck', 'shR', 4], ['shL', 'shR', 5], ['pel', 'hiL', 8], ['pel', 'hiR', 8], ['hiL', 'hiR', 8], ['shL', 'elL', 12], ['elL', 'wrL', 12], ['wrL', 'fiL', 8], ['shR', 'elR', 12], ['elR', 'wrR', 12], ['wrR', 'fiR', 8], ['hiL', 'knL', 12], ['knL', 'anL', 12], ['anL', 'toL', 8], ['hiR', 'knR', 12], ['knR', 'anR', 12], ['anR', 'toR', 8], ['hiL', 'shL', 1.2], ['hiR', 'shR', 1.2], ['hiL', 'shR', 1.2], ['hiR', 'shL', 1.2]].map(([a, b, w]) => ({ a: J[a], b: J[b], w, l: len(sub(rp[a], rp[b])) }));
const TREE = [['pel', 'neck'], ['neck', 'head'], ['head', 'nose'], ['neck', 'shL'], ['neck', 'shR'], ['pel', 'hiL'], ['pel', 'hiR'], ['shL', 'elL'], ['elL', 'wrL'], ['wrL', 'fiL'], ['shR', 'elR'], ['elR', 'wrR'], ['wrR', 'fiR'], ['hiL', 'knL'], ['knL', 'anL'], ['anL', 'toL'], ['hiR', 'knR'], ['knR', 'anR'], ['anR', 'toR']].map(([a, b]) => [J[a], J[b], len(sub(rp[a], rp[b]))]);
const W2 = { pel: 0.3, neck: 0.2, head: 0.8, nose: 0.6, sh: 1, el: 1, wr: 1, fi: 0.4, hi: 0.7, kn: 1, an: 1.2, to: 0.7 }, SM = { wr: 0.1, fi: 0.1, el: 0.15, an: 0.07, to: 0.07, kn: 0.12, hi: 0.5, sh: 0.4 };
const key = (n) => n.replace(/[LR]$/, '');

function solve(a) {
  const tr = track(a), sc = a.h / 6.5, O = chain(a, tr), X = new Float64Array(F * NJ * 3), at = (f, j) => (f * NJ + j) * 3, D = [], P2 = [], obs = [], leg = Array.from({ length: F }, (_, f) => legacyJoints(a, tr, tf(f)));
  for (let f = 0; f < F; f++) {
    const t = tf(f), S = tr.at(t), o = O?.[f], base = leg[f]; obs.push(!!o); D.push([]); P2.push([]);
    if (!o) { for (let j = 0; j < NJ; j++) for (let d = 0; d < 3; d++) X[at(f, j) + d] = base[j][d]; for (const [p, c, l] of TREE) D[f].push(nrm(sub(base[c], base[p])).map((v) => v * l * sc)); continue; }
    const W = camBasis(t, [S.x, 3, S.z]), w = JN.map((n) => W(mean(o.w, MP[n]))), Y = []; Y[0] = [0, 0, 0];
    w[J.head] = add(w[J.head], [0, 0.03, 0]);
    for (const [p, c, l] of TREE) { let dir = nrm(sub(w[c], w[p])); if (c === J.head) dir = nrm(add(dir, nrm(sub(w[J.neck], w[J.pel])), 0.8)); const v = dir.map((q) => q * l * sc); D[f].push(v); Y[c] = add(Y[p], v); }
    const lo = Math.min(Y[J.anL][1], Y[J.anR][1]), off = [S.x - (Y[J.anL][0] + Y[J.anR][0]) / 2, 0.3 * sc - lo + S.h, S.z - (Y[J.anL][2] + Y[J.anR][2]) / 2];
    for (let j = 0; j < NJ; j++) { const v = add(Y[j], off); for (let d = 0; d < 3; d++) X[at(f, j) + d] = v[d]; const m = mean(o.p, MP[JN[j]]); P2[f][j] = [m[0], m[1], Math.pow(m[2], 1.5) * W2[key(JN[j])]]; }
  }
  // joints marked by eye: exact pixels, depth from the bone length with the sign suggested by the rough pose
  for (const [k, po] of Object.entries(FIX[a.id]?.pose || {})) { const f = +k, t = tf(f), b = box(a.id, t), fresh = !obs[f], S = tr.at(t), z = len(sub([S.x, 3, S.z], CAM_POS)), ft = camAt(t)[2] / z, R = camBasis(t, [S.x, 3, S.z]), rx = R([1, 0, 0]), dn = R([0, 1, 0]), fw = R([0, 0, 1]);
    for (const [n, [x, y]] of Object.entries(po)) P2[f][J[n]] = [b[0] + (15 + x / 160 * 150) / 180 * b[2], b[1] + (y / 160 + 0.1) / 1.2 * b[2], 1.4];
    TREE.forEach(([p, c, l], i) => { const u = P2[f][p], v = P2[f][c]; if (!u || !v || !(po[JN[p]] || po[JN[c]])) return; let dx = (v[0] - u[0]) / ft, dy = (v[1] - u[1]) / ft; const L = l * sc, m = Math.hypot(dx, dy); if (m > L) { dx *= L / m; dy *= L / m; } const s = Math.sign(dot(D[f][i], fw)) || 1; D[f][i] = add(add(rx.map((q) => q * dx), dn, dy), fw, s * Math.sqrt(Math.max(0, L * L - dx * dx - dy * dy)) * (/^(nec|hea)/.test(JN[c]) ? 0.3 : 1)); });
    if (fresh) obs[f] = 2; }
  // short holes between known frames: blend the neighbours' limb directions
  const kn = obs.map((v, f) => (v ? f : -1)).filter((v) => v >= 0), hole = Array(F).fill(false); for (let f = 0; f < F; f++) if (!obs[f] && kn.length) { const p = kn.filter((v) => v < f).at(-1), q = kn.find((v) => v > f); if (p === undefined && q - f > 2 || q === undefined && f - p > 2 || q - p > 16) continue; const A0 = p ?? q, B0 = q ?? p, k = p === undefined || q === undefined ? 0 : (f - p) / (q - p); D[f] = D[A0].map((v, i) => nrm(add(v.map((x) => x * (1 - k)), D[B0][i], k)).map((x) => x * TREE[i][2] * sc)); hole[f] = true; }
  const M = new Float64Array(X.length), V = new Float64Array(X.length), G = new Float64Array(X.length), g = (f, j, v, k) => { const i = at(f, j); G[i] += v[0] * k; G[i + 1] += v[1] * k; G[i + 2] += v[2] * k; }, x3 = (f, j) => { const i = at(f, j); return [X[i], X[i + 1], X[i + 2]]; };
  const cams = Array.from({ length: F }, (_, f) => { const t = tf(f), o = CAM_POS, E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; const c0 = rayAt(t, 640, 360), fw = nrm(c0), rx = nrm(sub(rayAt(t, 740, 360), c0)), uy = nrm(sub(rayAt(t, 640, 260), c0)); return { fw, rx, uy, fl: camAt(t)[2] }; });
  const ITER = 1400; for (let it = 1; it <= ITER; it++) {
    G.fill(0); const late = it > 500, lr = 0.06 * (it < 900 ? 1 : 1 - (it - 900) / 520);
    for (let f = 0; f < F; f++) {
      const c = cams[f], S = tr.at(tf(f));
      if (obs[f]) for (let j = 0; j < NJ; j++) { const p = P2[f][j]; if (!p) continue; const q = sub(x3(f, j), CAM_POS), z = dot(q, c.fw), u = dot(q, c.rx), v = dot(q, c.uy), ex = (640 + c.fl * u / z - p[0]) / 22, ey = (360 - c.fl * v / z - p[1]) / 22, r = Math.hypot(ex, ey), rob = 1 / (1 + (r / 0.5) ** 2), k = 2 * p[2] * rob * c.fl / 22 / z; g(f, j, sub(c.rx, c.fw.map((n) => n * u / z)), ex * k); g(f, j, sub(c.uy, c.fw.map((n) => n * v / z)), -ey * k); }
      TREE.forEach(([p, ch], i) => { const e = sub(sub(x3(f, ch), x3(f, p)), D[f][i]), k = obs[f] || hole[f] ? 0.3 : 1.5; g(f, ch, e, k); g(f, p, e, -k); });
      for (const b of BONES) { const e = sub(x3(f, b.b), x3(f, b.a)), l = len(e) || 1e-3, k = 2 * b.w * (l - b.l * sc) / l * Math.min(1, it / 200 + 0.2); g(f, b.b, e, k); g(f, b.a, e, -k); }
      const m = [0, 1, 2].map((d) => (x3(f, J.anL)[d] + x3(f, J.anR)[d]) / 2), rk = obs[f] ? 0.02 : hole[f] ? 0.03 : 0.6; for (const j of [J.anL, J.anR]) g(f, j, [m[0] - S.x, 0, m[2] - S.z], rk);
      for (const [an, to] of [[J.anL, J.toL], [J.anR, J.toR]]) { const y = X[at(f, an) + 1] - 0.3 * sc, y2 = X[at(f, to) + 1] - 0.09 * sc; if (y < 0) G[at(f, an) + 1] += 20 * y; if (y2 < 0) G[at(f, to) + 1] += 20 * y2; }
      // someone is on the floor unless the player is in the air
      if (!(FIX[a.id]?.air || []).some(([p, q]) => f >= p && f <= q) && (S.h < 0.05 || FIX[a.id]?.air)) { const j = X[at(f, J.toL) + 1] < X[at(f, J.toR) + 1] ? J.toL : J.toR; const y = X[at(f, j) + 1] - 0.09 * sc; if (y > 0) G[at(f, j) + 1] += 3 * y; }
      if (f > 0 && late) for (const j of [J.anL, J.toL, J.anR, J.toR]) { const e = sub(x3(f, j), x3(f - 1, j)), h = Math.max(X[at(f, j) + 1], X[at(f - 1, j) + 1]) - (j === J.anL || j === J.anR ? 0.3 : 0.09) * sc, r = len(e) / 0.22, k = 5 * Math.exp(-Math.pow(Math.max(0, h) / 0.16, 2)) / (1 + r * r) ** 2; g(f, j, e, k); g(f - 1, j, e, -k); }
      // a knee only bends toward the toes
      for (const s of ['L', 'R']) { const h = x3(f, J['hi' + s]), k = x3(f, J['kn' + s]), an = x3(f, J['an' + s]), to = x3(f, J['to' + s]), fx = to[0] - an[0], fz = to[2] - an[2], l = Math.hypot(fx, fz) || 1, u = [fx / l, 0, fz / l], b = (k[0] - (h[0] + an[0]) / 2) * u[0] + (k[2] - (h[2] + an[2]) / 2) * u[2]; if (b < 0.04) { const e = 0.04 - b; g(f, J['kn' + s], u, -4 * e); g(f, J['hi' + s], u, 2 * e); g(f, J['an' + s], u, 2 * e); } }
      if (f > 0 && f < F - 1) for (let j = 0; j < NJ; j++) { const e = add(add(x3(f - 1, j), x3(f + 1, j)), x3(f, j), -2), k = 0.9 * (SM[key(JN[j])] || 1) * (FIX[a.id]?.smooth || 1); g(f - 1, j, e, k); g(f + 1, j, e, k); g(f, j, e, -2 * k); }
    }
    for (let i = 0; i < X.length; i++) { M[i] = 0.9 * M[i] + 0.1 * G[i]; V[i] = 0.99 * V[i] + 0.01 * G[i] * G[i]; X[i] -= lr * (M[i] / (1 - 0.9 ** it)) / (Math.sqrt(V[i] / (1 - 0.99 ** it)) + 1e-6); }
  }
  let e = 0, n = 0, be = 0, bn = 0; const per = []; for (let f = 0; f < F; f++) { if (obs[f]) { let s = 0, m = 0; for (let j = 0; j < NJ; j++) if (P2[f][j] && P2[f][j][2] > 0.3) { const q = project(tf(f), x3(f, j)), r = Math.hypot(q[0] - P2[f][j][0], q[1] - P2[f][j][1]); s += r; m++; } e += s; n += m; per.push(m ? s / m : 0); } else per.push(null); for (const b of BONES.slice(9, 21)) { be += Math.abs(len(sub(x3(f, b.b), x3(f, b.a))) / (b.l * sc) - 1); bn++; } }
  const back = O ? O.map((o, f) => (o && o.cs < 0 ? f : null)).filter((v) => v !== null) : [];
  console.log(a.id.padEnd(6), 'seen', obs.filter(Boolean).length, 'px err', n ? (e / n).toFixed(2) : '-', 'bone err %', (100 * be / bn).toFixed(2), 'facing-doubt', back.join(','), '| worst', per.map((v, f) => [v, f]).filter((v) => v[0] > 4).map(([v, f]) => f + ':' + v.toFixed(0)).join(' '), '| gaps', obs.map((v, f) => (v ? null : f)).filter((v) => v !== null).join(','));
  return { X, P2, obs };
}
const only = process.argv.slice(2), out = {}, dbg = {};
if (fs.existsSync('tools/data/solved.json') && only.length) Object.assign(out, JSON.parse(fs.readFileSync('tools/data/solved.json')));
for (const a of ACTORS) { if (only.length && !only.includes(a.id)) continue; const r = solve(a); out[a.id] = [...r.X].map((v) => Math.round(v * 100)); dbg[a.id] = r.P2; }
fs.writeFileSync('tools/data/solved.json', JSON.stringify(out));
fs.writeFileSync('src/mocap.js', `// Motion captured from the footage: ${F} samples at 15 per second, ${NJ} joints per player, court feet x100.\n// Generated by tools/solve.mjs; edit tools/fixes.mjs and rerun instead of editing this file.\nexport const FPS = 15, FRAMES = ${F}, JOINTS = ${JSON.stringify(JN)};\nexport const MOCAP = {\n${Object.entries(out).map(([k, v]) => `  ${k}: [${v.join(',')}],`).join('\n')}\n};\n`);
