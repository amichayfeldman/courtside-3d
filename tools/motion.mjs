// Motion sanity check: sliding of planted feet, sudden joint jumps, feet below the floor, elbow/knee angles.
import { MOCAP, JOINTS, FPS, FRAMES } from '../src/mocap.js';
const J = Object.fromEntries(JOINTS.map((k, i) => [k, i]));
for (const id in MOCAP) {
  const D = MOCAP[id], p = (f, j) => [0, 1, 2].map((c) => D[(f * 20 + J[j]) * 3 + c] / 100), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let slide = [], jump = [], low = 0, back = [];
  for (let f = 0; f < FRAMES; f++) {
    for (const s of ['L', 'R']) {
      low = Math.min(low, p(f, 'to' + s)[1], p(f, 'an' + s)[1]);
      if (f) { const a = p(f - 1, 'to' + s), b = p(f, 'to' + s), o = s === 'L' ? 'R' : 'L'; if (a[1] < 0.2 && b[1] < 0.2 && a[1] <= p(f - 1, 'to' + o)[1]) slide.push(Math.hypot(a[0] - b[0], a[2] - b[2]) * FPS); }
      // knee must bend forward relative to the toes
      const h = p(f, 'hi' + s), k = p(f, 'kn' + s), a = p(f, 'an' + s), t = p(f, 'to' + s), m = k.map((v, i) => v - (h[i] + a[i]) / 2), ft = t.map((v, i) => v - a[i]), dot = m[0] * ft[0] + m[2] * ft[2]; if (Math.hypot(...m) > 0.35 && dot < -0.08) back.push(f + s);
    }
    if (f > 0 && f < FRAMES - 1) for (const j of JOINTS) { const a = p(f - 1, j), b = p(f, j), c = p(f + 1, j), ac = Math.hypot(...b.map((v, i) => a[i] + c[i] - 2 * v)); if (ac > 1.1) jump.push(`${f}${j}:${ac.toFixed(1)}`); }
  }
  slide.sort((a, b) => a - b);
  console.log(id.padEnd(6), 'planted-foot speed ft/s median', (slide[slide.length >> 1] || 0).toFixed(1), '| lowest', low.toFixed(2), '| jumps', jump.length, jump.slice(0, 8).join(' '), '| knees reversed', back.length, back.slice(0, 10).join(' '));
}
