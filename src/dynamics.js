// Secondary motion: things that lag, swing and settle because the body under them moves.
// Springs are run once over the whole clip and stored, so scrubbing and slow motion stay exact.
import * as THREE from 'three';
import { B } from './human.js';
const V = () => new THREE.Vector3(), HZ = 120, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
//            point on the body                                             stiffness damping drag  limit (ft)
const SPRINGS = {
  hemL: [(j, o) => o.copy(j.hiL).lerp(j.knL, 0.75), 15, 0.32, 1.6, 0.21], hemR: [(j, o) => o.copy(j.hiR).lerp(j.knR, 0.75), 15, 0.32, 1.6, 0.21],
  body: [(j, o) => o.copy(j.pel).lerp(j.neck, 0.45), 17, 0.36, 1.5, 0.15], head: [(j, o) => o.copy(j.head), 13, 0.28, 1.2, 0.3],
  haL: [(j, o) => o.copy(j.wrL), 17, 0.42, 0.9, 0.24], haR: [(j, o) => o.copy(j.wrR), 17, 0.42, 0.9, 0.24],
};
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, wob = (t, s) => 0.5 + 0.28 * Math.sin(t * 1.7 + s * 9) + 0.22 * Math.sin(t * 3.9 + s * 23);

export function createDynamics(at, duration, seed) {
  const keys = Object.keys(SPRINGS), F = Math.round(duration * HZ) + 2, D = new Float32Array(F * keys.length * 3), P = new Float32Array(F * keys.length * 3), S = new Float32Array(F), q = V(); let j;
  for (let f = 0; f < F; f++) { j = at(Math.min(duration, f / HZ)); keys.forEach((k, i) => { SPRINGS[k][0](j, q); q.toArray(P, (f * keys.length + i) * 3); }); }
  keys.forEach((k, i) => { const [, w, z, drag, lim] = SPRINGS[k], h = 1 / HZ; for (let a = 0; a < 3; a++) { let x = 0, v = 0; const p = (f) => P[(clamp(f, 0, F - 1) * keys.length + i) * 3 + a]; for (let f = 0; f < F; f++) { const vel = (p(f + 4) - p(f - 4)) / (8 * h), acc = (p(f + 5) - 2 * p(f) + p(f - 5)) / (25 * h * h); v += (-clamp(acc, -160, 160) - drag * vel - w * w * x - 2 * z * w * v) * h; x += v * h; D[(f * keys.length + i) * 3 + a] = x; } } for (let f = 0; f < F; f++) { const o = (f * keys.length + i) * 3, l = Math.hypot(D[o], D[o + 1], D[o + 2]), g = 1 / (1 + l / lim); for (let a = 0; a < 3; a++) D[o + a] *= g; } });
  for (let f = 0; f < F; f++) { const o = (clamp(f + 3, 0, F - 1) * keys.length + 2) * 3, b = (clamp(f - 3, 0, F - 1) * keys.length + 2) * 3; S[f] = Math.hypot(P[o] - P[b], P[o + 1] - P[b + 1], P[o + 2] - P[b + 2]) / (6 / HZ); }
  const u = { uHemL: { value: V() }, uHemR: { value: V() }, uBody: { value: V() }, uHead: { value: V() }, uT: { value: 0 }, uSpeed: { value: 0 }, uBreath: { value: 0 }, uFace: { value: new THREE.Vector4() }, uGaze: { value: new THREE.Vector2() }, uToe: { value: new THREE.Vector2() } }, r = {}; for (const k of keys) r[k] = V();
  const inv = new THREE.Matrix4(), g = V();
  return {
    u, r,
    /** before posing: read springs and loosen the wrists */
    sample(t, j, grip, sc) {
      const f = clamp(t * HZ, 0, F - 1.001), i = Math.floor(f), m = f - i; keys.forEach((k, n) => { const a = (i * keys.length + n) * 3, b = a + keys.length * 3; r[k].set(D[a] + (D[b] - D[a]) * m, D[a + 1] + (D[b + 1] - D[a + 1]) * m, D[a + 2] + (D[b + 2] - D[a + 2]) * m); });
      u.uHemL.value.copy(r.hemL); u.uHemR.value.copy(r.hemR); u.uBody.value.copy(r.body); u.uHead.value.copy(r.head); u.uT.value = t + seed * 7; const sp = S[i]; u.uSpeed.value = Math.min(1, sp / 14); u.uBreath.value = Math.sin(t * (4.6 + seed * 1.5) + seed * 6);
      for (const d of ['L', 'R']) if (!grip[d]) j['fi' + d].addScaledVector(r['ha' + d], 1.5 * sc);
      const bl = (t * (0.42 + seed * 0.2) + seed * 3.7) % 1, bt = bl / (0.42 + seed * 0.2), blink = bt < 0.2 ? Math.sin((bt / 0.2) * Math.PI) ** 0.7 : 0, curl = (d, s) => (grip[d] ? 0.3 : clamp(0.15 + 0.75 * wob(t, seed * 5 + s) * ss(1.2, -0.6, j['wr' + d].y - j['sh' + d].y) - 0.35 * ss(-0.2, 1, j['wr' + d].y - j['sh' + d].y), -0.35, 1));
      u.uFace.value.set(blink, 0.1 + 0.5 * wob(t * 1.4, seed * 3 + 1) * (0.4 + 0.6 * u.uSpeed.value), curl('L', 0), curl('R', 1));
    },
    /** after posing: eyes on the ball, shoes bend at the toe when the heel lifts */
    settle(t, pose, ball) {
      inv.copy(pose[B.head]).invert(); g.copy(ball).applyMatrix4(inv).sub(q.set(0, 6.08, 0.3)); const l = g.length() || 1, on = ss(-0.1, 0.5, g.z / l), k = Math.floor(t * 2.2 + seed * 5); u.uGaze.value.set(clamp((g.x / l) * on, -0.42, 0.42) + (hash(k + seed * 50) - 0.5) * 0.1, clamp((g.y / l) * on, -0.26, 0.26) + (hash(k + 9 + seed * 50) - 0.5) * 0.06);
      const toe = (b, x) => { const e = pose[b].elements, s = Math.hypot(e[8], e[9], e[10]); q.set(x, 0.1, 0.55).applyMatrix4(pose[b]); return clamp(Math.asin(clamp(-e[9] / s, -1, 1)), 0, 0.75) * (1 - ss(0.25, 0.6, q.y)); }; u.uToe.value.set(toe(B.ftL, 0.36), toe(B.ftR, -0.36));
    },
  };
}
