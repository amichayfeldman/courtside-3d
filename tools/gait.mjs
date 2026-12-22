// Hand-made gait used only while a player is outside the broadcast picture (nothing to capture there).
import * as THREE from 'three';
import { hit } from '../src/broadcast.js';
import { solvePose, makePose, REST, B } from '../src/human.js';
const sym = (x, y, z) => ({ handL: [x, y, z], handR: [-x, y, z] });
const P0 = { drop: 0.05, lean: 0.03, width: 0.42, stag: 0.1, elb: 0.5, run: 0, look: 0, ...sym(0.86, 3.15, 0.2) };
const POSES = {
  stand: P0, jog: { ...P0, drop: 0.1, lean: 0.1, run: 0.75 }, run: { ...P0, drop: 0.2, lean: 0.24, run: 1 }, lunge: { ...P0, drop: 0.35, lean: 0.4, width: 0.6, stag: 0.7, run: 0.6 },
  ready: { ...P0, drop: 0.28, lean: 0.22, width: 0.66, stag: 0.25, ...sym(0.95, 3.5, 0.75) }, wide: { ...P0, drop: 0.22, lean: 0.14, width: 0.72, stag: 0.2, ...sym(1.95, 4.35, 0.6) },
  wideUp: { ...P0, drop: 0.12, lean: 0.05, width: 0.6, handL: [1.4, 4.8, 1.0], handR: [-1.55, 6.3, 0.5] }, reachF: { ...P0, drop: 0.2, lean: 0.15, width: 0.6, stag: 0.4, handL: [0.55, 4.3, 1.75], handR: [-0.85, 3.8, 0.9] },
  box: { ...P0, drop: 0.36, lean: 0.24, width: 0.78, stag: 0.35, ...sym(1.05, 4.35, 1.15) }, dive: { ...P0, drop: 0.85, lean: 0.85, width: 0.4, stag: 1.5, handL: [0.7, 3.3, 2.3], handR: [-0.8, 3.0, 1.9] },
  gather: { ...P0, drop: 0.62, lean: 0.12, width: 0.42, stag: 0.15, look: -0.2, ...sym(0.22, 6.2, 0.6) }, aim: { ...P0, drop: 0.25, lean: 0.02, width: 0.36, look: -0.25, ...sym(0.2, 6.9, 0.65) },
  release: { ...P0, drop: 0, lean: -0.05, width: 0.32, look: -0.3, toe: 0.7, handL: [0.35, 7.0, 0.8], handR: [-0.2, 7.5, 0.85] }, follow: { ...P0, drop: 0.12, lean: 0.03, width: 0.42, look: -0.25, handL: [0.55, 6.1, 1.0], handR: [-0.25, 7.2, 1.05] },
  contest: { ...P0, drop: 0.05, lean: 0.12, width: 0.5, stag: 1.3, toe: 0.6, handL: [1.2, 4.6, 0.9], handR: [-0.5, 7.4, 1.0] }, crouch: { ...P0, drop: 0.6, lean: 0.35, width: 0.6, stag: 0.4, ...sym(1.0, 3.7, 0.5) },
  tip: { ...P0, drop: 0, lean: 0.08, width: 0.36, stag: 0.4, toe: 0.7, look: -0.4, handL: [0.7, 5.3, 1.1], handR: [-0.35, 7.8, 0.8] }, catch: { ...P0, drop: 0.2, lean: 0.12, width: 0.6, ...sym(0.5, 4.3, 1.2) }, hold: { ...P0, drop: 0.08, lean: 0.06, width: 0.46, ...sym(0.35, 3.7, 0.95) },
};
const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k), ss = (k) => k * k * (3 - 2 * k);
function mixPose(a, b, k) { const o = {}; for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) o[q] = lerp(a[q] ?? 0, b[q] ?? 0, k); return o; }

/** Turn tracked pixels into smooth court motion, sampled at 120 Hz so scrubbing is exact. */
export const RATE = 120, N = 5 * RATE + 1;
export function compile(a) {
  const keys = a.k.map(([t, u, v, h, d, pose]) => { const [x, , z] = hit(t, u, v); return { t, x, z, h, d, pose }; });
  for (let i = 1; i < keys.length; i++) { while (keys[i].d - keys[i - 1].d > 180) keys[i].d -= 360; while (keys[i].d - keys[i - 1].d < -180) keys[i].d += 360; }
  const m = (i, q) => { const a1 = keys[Math.max(0, i - 1)], b = keys[Math.min(keys.length - 1, i + 1)]; return b.t === a1.t ? 0 : (b[q] - a1[q]) / (b.t - a1.t); };
  const S = { x: new Float32Array(N), z: new Float32Array(N), h: new Float32Array(N), d: new Float32Array(N), ph: new Float32Array(N), vx: new Float32Array(N), vz: new Float32Array(N), sp: new Float32Array(N), pose: [] };
  for (let n = 0, i = 0; n < N; n++) {
    const t = n / RATE; while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
    const a1 = keys[i], b = keys[i + 1], dt = b.t - a1.t, k = Math.max(0, Math.min(1, (t - a1.t) / dt)), H = (q) => { const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a1[q] + (k3 - 2 * k2 + k) * dt * m(i, q) + (-2 * k3 + 3 * k2) * b[q] + (k3 - k2) * dt * m(i + 1, q); };
    S.x[n] = H('x'); S.z[n] = H('z'); S.h[n] = Math.max(0, a1.h + (b.h - a1.h) * k + (a1.h + b.h > 0 ? 16 * (k * dt) * (dt - k * dt) * 0.8 : 0)); S.d[n] = lerp(a1.d, b.d, ss(k)); S.pose.push([a1.pose, b.pose, ss(k)]);
  }
  for (const q of ['x', 'z']) { for (let r = 0; r < 3; r++) { const c = S[q].slice(); for (let n = 6; n < N - 6; n++) { let s = 0; for (let j = -6; j <= 6; j++) s += c[n + j]; S[q][n] = s / 13; } } }
  let ph = (a.id.charCodeAt(1) * 0.37) % 1;
  for (let n = 0; n < N; n++) { const i = Math.max(1, Math.min(N - 2, n)); S.vx[n] = (S.x[i + 1] - S.x[i - 1]) * RATE / 2; S.vz[n] = (S.z[i + 1] - S.z[i - 1]) * RATE / 2; S.sp[n] = Math.hypot(S.vx[n], S.vz[n]); ph += S.sp[n] / RATE / (3 + 0.42 * S.sp[n]); S.ph[n] = ph; }
  return S;
}


export function track(a) { const S = compile(a); return { S, at: (t) => { const f = Math.max(0, Math.min(N - 1.001, t * RATE)), n = Math.floor(f), k = f - n, L = (q) => S[q][n] + (S[q][n + 1] - S[q][n]) * k; return { n, x: L('x'), z: L('z'), h: L('h'), d: L('d') * Math.PI / 180, L, pose: S.pose[n] }; } }; }
const pose = makePose(), root = new THREE.Object3D();
export function legacyJoints(a, tr, t) {
  const q0 = tr.at(t), L = q0.L, [pa, pb, pk] = q0.pose, P = mixPose(POSES[pa], POSES[pb], pk), h = L('h'), yaw = Math.PI / 2 - q0.d, x = { scale: a.h / 6.5, root: { id: 1 } };
  root.position.set(q0.x, h, q0.z); root.rotation.y = yaw; root.scale.setScalar(x.scale); root.updateMatrixWorld(true);
      const sp = L('sp') / x.scale, c = Math.cos(yaw), s = Math.sin(yaw), vx = (L('vx') * c - L('vz') * s) / x.scale, vz = (L('vx') * s + L('vz') * c) / x.scale, w = ss(Math.min(1, Math.max(0, (sp - 0.8) / 3.2))) * (h > 0.05 ? 0 : 1), ph = L('ph'), D = sp > 0.01 ? [vx / sp, vz / sp] : [0, 1], stride = 3 + 0.42 * sp, stF = lerp(0.62, 0.36, Math.min(1, sp / 16)), run = Math.min(1, sp / 15);
      const st = { drop: P.drop + w * 0.1, lean: P.lean * (1 - w * 0.3) + w * run * 0.16, look: [Math.sin(t * 1.3 + x.root.id) * 0.12, P.look], hipYaw: 0, twist: 0, roll: 0 };
      for (const [sd, m, o] of [['L', 1, 0], ['R', -1, 0.5]]) {
        const q = (ph + o) % 1, half = (stride * stF) / 2; let fz, fy = 0, pi = 0; if (q < stF) { fz = half - (q / stF) * 2 * half; pi = q / stF > 0.7 ? (q / stF - 0.7) * 1.6 : 0; } else { const r = (q - stF) / (1 - stF); fz = -half + ss(r) * 2 * half; fy = Math.sin(Math.PI * Math.pow(r, 0.8)) * (0.35 + run * 1.15); pi = (1 - r) * (0.6 + run * 0.7) - 0.25 * r; }
        const rx = 0.24 * m + D[0] * fz, rz = D[1] * fz, sx = P.width * m, sz = P.stag * m * -0.6;
        st['foot' + sd] = [lerp(sx, rx, w), lerp(0, fy, w) + (h > 0.05 ? 0.12 : 0), lerp(sz, rz, w), lerp(P.toe || 0, pi, w), (1 - w) * 0.25 * m];
        const sw = Math.sin((ph + o) * Math.PI * 2 + Math.PI * 0.9) * w, A = run * 0.7 + 0.3, rh = [0.78 * m - Math.max(0, sw) * 0.35 * m, 3.55 + run * 0.55 + sw * 0.6 * A, 0.35 + sw * 1.25 * A]; st['hand' + sd] = lerp(P['hand' + sd], rh, w * P.run); if (m > 0) st.twist = -sw * 0.22 * A;
      }
  solvePose(st, pose);
  const J = (b, p, s = 1) => new THREE.Vector3(p[0] * s, p[1], p[2]).applyMatrix4(pose[B[b]]).applyMatrix4(root.matrixWorld).toArray(), R = REST, ex = () => { const d = [0, 1, 2].map((i) => R.wrist[i] - R.elbow[i]), l = Math.hypot(...d); return R.wrist.map((v, i) => v + d[i] / l * 0.45); };
  const o = [J('pelvis', R.pelvis), J('chest', [0, 5.42, -0.03]), J('head', [0, 6.02, -0.03]), J('head', [0, 6, 0.36])]; for (const [sd, s] of [['L', 1], ['R', -1]]) o.push(J('ua' + sd, R.sh, s), J('fa' + sd, R.elbow, s), J('ha' + sd, R.wrist, s), J('ha' + sd, ex(), s)); for (const [sd, s] of [['L', 1], ['R', -1]]) o.push(J('th' + sd, R.hip, s), J('sh' + sd, R.knee, s), J('ft' + sd, R.ankle, s), J('ft' + sd, [R.ankle[0] + 0.03, 0.1, 0.6], s));
  return o;
}
