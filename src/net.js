// Basketball net: knotted cords simulated once with position-based dynamics against the ball's real path,
// stored per frame, so it plays, pauses, slows down and scrubs exactly like everything else.
import * as THREE from 'three';
const N = 12, ROWS = 8, FPS = 90, SUB = 5, C = [41.75, 9.95, 0], R = [0.75, 0.735, 0.68, 0.61, 0.545, 0.49, 0.455, 0.435, 0.44], Y = [0, 0.13, 0.32, 0.52, 0.72, 0.92, 1.11, 1.29, 1.46], BR = 0.392;

export function createNet(scene, ballAt, duration) {
  const id = (r, k) => r * N + ((k + N) % N), M = (ROWS + 1) * N, P = new Float32Array(M * 3), Q = new Float32Array(M * 3), links = [], hash = (i) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
  for (let r = 0; r <= ROWS; r++) for (let k = 0; k < N; k++) { const a = ((k + (r % 2) * 0.5) / N) * Math.PI * 2, i = id(r, k) * 3, w = r ? 0.012 : 0; P.set([Math.cos(a) * R[r] + (hash(i) - 0.5) * w, -Y[r] + (hash(i + 1) - 0.5) * w, Math.sin(a) * R[r] + (hash(i + 2) - 0.5) * w], i); }
  const link = (a, b, st, slack) => links.push([a, b, Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) * slack, st]);
  const cords = []; for (let r = 0; r < ROWS; r++) for (let k = 0; k < N; k++) for (const o of r % 2 ? [0, 1] : [0, -1]) { link(id(r, k), id(r + 1, k + o), 1, 1 + 0.035 * hash(r * 50 + k)); cords.push([id(r, k), id(r + 1, k + o)]); }
  const solid = links.length; for (let r = 1; r <= ROWS; r++) for (let k = 0; k < N; k++) link(id(r, k), id(r, k + 1), r > 5 ? 0.05 : 0.025, 1); // cord stiffness keeps the diamonds open
  Q.set(P); const F = Math.round(duration * FPS) + 1, out = new Float32Array(F * M * 3), h = 1 / (FPS * SUB), b = [0, 0, 0], pb = [0, 0, 0], v = [0, 0, 0], anchor = P.slice(0, N * 3);
  // hits on the rim shake the ring: when, how hard
  const hits = [[1.68, 0.035], [2.1, 0.02], [2.52, 0.045], [2.88, 0.03]], shake = (t) => hits.reduce((s, [t0, a]) => (t > t0 ? s + a * Math.exp(-(t - t0) * 5) * Math.sin((t - t0) * 38) : s), 0);
  const step = (t, ball) => {
    const q = shake(t); for (let k = 0; k < N; k++) { P[k * 3] = Q[k * 3] = anchor[k * 3]; P[k * 3 + 2] = Q[k * 3 + 2] = anchor[k * 3 + 2]; P[k * 3 + 1] = Q[k * 3 + 1] = anchor[k * 3 + 1] + q * (0.6 - anchor[k * 3] / 0.75) * 0.6; }
    for (let i = N; i < M; i++) for (let a = 0; a < 3; a++) { const j = i * 3 + a, d = (P[j] - Q[j]) * 0.9955; Q[j] = P[j]; P[j] += Math.max(-0.12, Math.min(0.12, d)) - (a === 1 ? 32.2 * h * h : 0); }
    for (let it = 0; it < 7; it++) {
      for (let l = 0; l < links.length; l++) { const [i, j, L, s] = links[l], x = P[j * 3] - P[i * 3], y = P[j * 3 + 1] - P[i * 3 + 1], z = P[j * 3 + 2] - P[i * 3 + 2], d = Math.hypot(x, y, z) || 1e-6; if (l < solid && d < L * 0.86) continue; const e = l < solid && d < L ? 0.06 : s, wi = i < N ? 0 : 1, k = (e * (d - L)) / d / (wi + 1); if (wi) { P[i * 3] += x * k; P[i * 3 + 1] += y * k; P[i * 3 + 2] += z * k; } P[j * 3] -= x * k; P[j * 3 + 1] -= y * k; P[j * 3 + 2] -= z * k; }
      if (ball) for (let i = N; i < M; i++) { const j = i * 3, x = P[j] - b[0], y = P[j + 1] - b[1], z = P[j + 2] - b[2], d = Math.hypot(x, y, z), r = BR + 0.022; if (d < r && d > 1e-5) { const k = r / d; P[j] = b[0] + x * k; P[j + 1] = b[1] + y * k; P[j + 2] = b[2] + z * k; for (let a = 0; a < 3; a++) P[j + a] += v[a] * 0.035; } } // leather drags the cord with it
    }
  };
  for (let i = 0; i < 2 * FPS * SUB; i++) step(-1, false);
  for (let f = 0; f < F; f++) { out.set(P, f * M * 3); for (let s = 1; s <= SUB; s++) { const t = f / FPS + s * h, p = ballAt(Math.min(duration, t)); for (let a = 0; a < 3; a++) { pb[a] = b[a]; b[a] = p[a] - C[a]; v[a] = f || s > 1 ? b[a] - pb[a] : 0; } step(t, Math.abs(b[0]) < 2 && Math.abs(b[2]) < 2 && b[1] < 1 && b[1] > -3); } }

  // ---- cords drawn as twisted rope ----
  const mat = new THREE.MeshStandardMaterial({ color: '#efece6', roughness: 0.92 }); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat tw=abs(fract(vC.y*7.+vC.x*2.)-.5)*2.; diffuseColor.rgb*=.62+.42*smoothstep(0.,.6,tw);'); };
  const cyl = new THREE.CylinderGeometry(0.0165, 0.0165, 1, 7, 1, true), knot = new THREE.IcosahedronGeometry(0.03, 1), up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const hoop = (sx) => { const g = new THREE.Group(), L = new THREE.InstancedMesh(cyl, mat, cords.length), K = new THREE.InstancedMesh(knot, mat, M); g.position.set(C[0] * sx, C[1], C[2]); g.rotation.y = sx < 0 ? Math.PI : 0; for (const o of [L, K]) { o.castShadow = true; o.frustumCulled = false; g.add(o); } scene.add(g); return (at) => {
    for (let i = 0; i < cords.length; i++) { const [x, y] = cords[i]; at(a, x); at(c, y); d.subVectors(c, a); const l = d.length(); q.setFromUnitVectors(up, d.divideScalar(l)); m.compose(a.add(c).multiplyScalar(0.5), q, c.set(1, l + 0.01, 1)); L.setMatrixAt(i, m); }
    for (let i = 0; i < M; i++) { at(a, i); m.compose(a, q.identity(), one); K.setMatrixAt(i, m); } L.instanceMatrix.needsUpdate = K.instanceMatrix.needsUpdate = true; }; };
  hoop(-1)((o, i) => o.fromArray(out, i * 3)); const draw = hoop(1); let last = -1;
  return { frames: out, nodes: M, update(t) { if (t === last) return; last = t; const f = Math.max(0, Math.min(F - 1.001, t * FPS)), i = Math.floor(f), k = f - i, o0 = i * M * 3, o1 = o0 + M * 3; draw((o, n) => { const j = n * 3; o.set(out[o0 + j] + (out[o1 + j] - out[o0 + j]) * k, out[o0 + j + 1] + (out[o1 + j + 1] - out[o0 + j + 1]) * k, out[o0 + j + 2] + (out[o1 + j + 2] - out[o0 + j + 2]) * k); }); } };
}
