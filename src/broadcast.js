// Broadcast camera, solved from the footage by tracking 42 fixed landmarks over 51 frames
// (mean reprojection error ~0.5px at 1280x720). Units: feet. x: along the court (0 = half
// court, +47 = baseline), y: up, z: across the court (+ = toward the broadcast camera).
export const CAM_POS = [-0.03316, 35.21442, 123.79564];
export const CAM_ROLL = -0.00105;
// yaw, pitch, focal length in px (for a 1280x720 frame), every 0.1s from t=0
export const CAM_TRACK = [[0.22161,0.26163,3138.3],[0.22179,0.26158,3138.7],[0.22196,0.26159,3138.5],[0.22221,0.26145,3138.7],[0.22247,0.26128,3138.7],[0.22272,0.2611,3138.2],[0.22309,0.26089,3138.8],[0.22385,0.2605,3137.3],[0.22475,0.25945,3137.3],[0.22552,0.25817,3136],[0.22607,0.25727,3125.8],[0.22635,0.25674,3101.6],[0.22632,0.25629,3076.3],[0.22608,0.25556,3052.2],[0.22591,0.25496,3035.2],[0.22572,0.25499,3032.3],[0.22549,0.25547,3031.4],[0.22503,0.25616,3030.3],[0.2245,0.25666,3031.5],[0.22416,0.25697,3030.9],[0.22427,0.25673,3031],[0.2246,0.25555,3030.3],[0.22473,0.25478,3030.2],[0.22496,0.25464,3030.3],[0.22499,0.25463,3030.2],[0.22487,0.25499,3030.4],[0.22458,0.25591,3030.4],[0.22413,0.25738,3031.6],[0.22391,0.25897,3032.1],[0.2239,0.25981,3033.3],[0.22394,0.25952,3034],[0.22394,0.25948,3034.7],[0.22395,0.25991,3037.3],[0.22391,0.26054,3047.1],[0.22391,0.26154,3065.1],[0.22401,0.26255,3089.4],[0.22404,0.26326,3114.7],[0.22419,0.2636,3139.8],[0.22443,0.26362,3165.1],[0.22484,0.26368,3190.6],[0.22536,0.2639,3220.3],[0.22577,0.26402,3243.3],[0.22677,0.26405,3273.8],[0.22793,0.26402,3298.2],[0.22902,0.26384,3321.9],[0.22982,0.26355,3330.7],[0.23044,0.2632,3334.5],[0.23069,0.26276,3333.2],[0.23099,0.26248,3331.4],[0.23103,0.26236,3337.2],[0.23096,0.2624,3336.5]];
export const DURATION = 5;

export function camAt(t) {
  const s = Math.max(0, Math.min(49.9999, t * 10)), i = Math.floor(s), k = s - i;
  const g = (j) => CAM_TRACK[Math.max(0, Math.min(50, j))];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k ** 3));
}
// world point -> pixel in the 1280x720 broadcast frame at time t
export function project(t, P) {
  const [yaw, pit, f] = camAt(t), dx = P[0] - CAM_POS[0], dy = P[1] - CAM_POS[1], dz = P[2] - CAM_POS[2];
  const x = Math.cos(yaw) * dx + Math.sin(yaw) * dz, z = Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  const d = Math.cos(pit) * z - Math.sin(pit) * dy, u = Math.sin(pit) * z + Math.cos(pit) * dy;
  const c = Math.cos(CAM_ROLL), s = Math.sin(CAM_ROLL);
  return [640 + f * (c * x + s * u) / d, 360 - f * (-s * x + c * u) / d];
}
// pixel -> world ray direction
export function rayAt(t, px, py) {
  const [yaw, pit, f] = camAt(t), a = (px - 640) / f, b = (360 - py) / f;
  const c = Math.cos(CAM_ROLL), s = Math.sin(CAM_ROLL), x = c * a - s * b, u = s * a + c * b;
  const z = Math.cos(pit) + Math.sin(pit) * u, dy = -Math.sin(pit) + Math.cos(pit) * u;
  return [Math.cos(yaw) * x + Math.sin(yaw) * z, dy, Math.sin(yaw) * x - Math.cos(yaw) * z];
}
// pixel -> world point on the plane n.p = d
export function hit(t, px, py, n = [0, 1, 0], d = 0) {
  const r = rayAt(t, px, py), nr = n[0] * r[0] + n[1] * r[1] + n[2] * r[2];
  const k = (d - (n[0] * CAM_POS[0] + n[1] * CAM_POS[1] + n[2] * CAM_POS[2])) / nr;
  return [0, 1, 2].map((i) => CAM_POS[i] + k * r[i]);
}
