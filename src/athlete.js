// Detailed athlete: anatomy built from round cones, a loose sleeveless kit with folds, and a skeleton
// driven directly by captured joints (src/mocap.js). Same rest pose and bone ids as human.js.
import * as THREE from 'three';
import { B, REST, PART as P, BONES } from './human.js';

const A = 35 * Math.PI / 180, pr = (a, b, ra, rb, ba, part, bb = ba) => ({ a, b, ra, rb, ba, bb, part });
const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), mir = (p, s) => [p[0] * s, p[1], p[2]];

function head(o) {
  const h = B.head, S = P.skin, soft = [
    pr([0, 5.22, -0.09], [0, 5.8, -0.03], 0.205, 0.17, B.chest, S, h),
    pr([0, 6.19, -0.1], [0, 6.18, 0.035], 0.29, 0.265, h, S), pr([0, 6.03, 0.05], [0, 5.87, 0.125], 0.225, 0.145, h, S),
  ];
  for (const s of [1, -1]) soft.push(pr([0.175 * s, 6.0, -0.02], [0.075 * s, 5.8, 0.15], 0.085, 0.07, h, S), pr([0.09 * s, 6.02, 0.2], [0.165 * s, 6.05, 0.1], 0.07, 0.075, h, S), pr([0.09 * s, 5.4, 0.06], [0.13 * s, 5.95, -0.09], 0.06, 0.07, B.chest, S, h));
  soft.push(pr([-0.03, 5.785, 0.195], [0.03, 5.785, 0.195], 0.068, 0.068, h, S), pr([-0.115, 6.155, 0.225], [0.115, 6.155, 0.225], 0.06, 0.06, h, S));
  const det = [pr([0, 6.13, 0.27], [0, 6.0, 0.34], 0.03, 0.042, h, S), pr([-0.042, 5.985, 0.305], [0.042, 5.985, 0.305], 0.034, 0.034, h, S), pr([-0.055, 5.902, 0.262], [0.055, 5.902, 0.262], 0.023, 0.023, h, P.lip), pr([-0.045, 5.872, 0.262], [0.045, 5.872, 0.262], 0.026, 0.026, h, P.lip)], sub = [];
  for (const s of [1, -1]) {
    sub.push(pr([0.07 * s, 6.085, 0.325], [0.125 * s, 6.085, 0.31], 0.042, 0.042, h, S));
    det.push(pr([0.085 * s, 6.085, 0.245], [0.115 * s, 6.085, 0.235], 0.036, 0.034, h, P.white), pr([0.1 * s, 6.085, 0.27], [0.1 * s, 6.085, 0.272], 0.018, 0.018, h, P.eye), pr([0.058 * s, 6.108, 0.27], [0.142 * s, 6.106, 0.245], 0.015, 0.015, h, S));
    det.push(pr([0.05 * s, 6.158, 0.285], [0.155 * s, 6.165, 0.24], 0.017, 0.012, h, P.hair), pr([0.275 * s, 6.11, -0.05], [0.262 * s, 5.985, -0.015], 0.05, 0.032, h, S), pr([0.295 * s, 6.1, -0.075], [0.3 * s, 6.12, -0.07], 0.035, 0.03, h, S));
  }
  return { soft, det, sub };
}
export function hair(style) {
  const h = B.head, H = P.hair, r = [], cap = (g) => r.push(pr([0, 6.225, -0.125], [0, 6.245, 0.005], 0.29 + g, 0.25 + g, h, H), pr([0, 6.04, -0.16], [0, 6.14, -0.13], 0.195 + g, 0.27 + g, h, H));
  const tuft = (n, g, ra) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - (i / n) * 1.35, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 0.35 && y < 0.62) continue; const p = [x * (0.29 + g), 6.17 + y * (0.3 + g), z * (0.33 + g) - 0.07]; r.push(pr(p, [p[0] * 1.06, p[1] + 0.02, p[2] * 1.06], ra, ra * 0.8, h, H)); } };
  if (style === 'short') cap(0.012); if (style === 'fade') r.push(pr([0, 6.24, -0.12], [0, 6.255, -0.01], 0.28, 0.24, h, H));
  if (style === 'curly') { cap(0.03); tuft(90, 0.035, 0.05); }
  if (style === 'locs' || style === 'locsUp') {
    cap(0.018); const up = style === 'locsUp', n = up ? 26 : 46;
    for (let i = 0; i < n; i++) { const a = -0.35 + (((i * 0.618) % 1)) * (Math.PI + 0.7), x = Math.cos(a), z = -Math.sin(a), l = 0.75 + 0.25 * Math.sin(i * 7.3), k = (i % 3) * 0.035;
      if (up) { const e = [x * 0.1, 6.42 + (i % 5) * 0.03, -0.46 - (i % 4) * 0.05]; r.push(pr([x * 0.27, 6.3, z * 0.28 - 0.06], [x * 0.12, 6.4, -0.36], 0.034, 0.034, h, H), pr([x * 0.12, 6.4, -0.36], e, 0.034, 0.03, h, H), pr(e, [e[0] * 2.4 + Math.sin(i) * 0.05, 6.25 - (i % 3) * 0.07, e[2] - 0.12], 0.03, 0.024, h, H)); }
      else { const m = [x * (0.335 + k), 6.08, z * (0.33 + k) - 0.07]; r.push(pr([x * 0.2, 6.4, z * 0.2 - 0.06], m, 0.04, 0.036, h, H), pr(m, [x * (0.36 + k), 5.98 - 0.42 * l, z * (0.34 + k) - 0.1], 0.036, 0.026, h, H)); } }
  }
  return r;
}
const band = () => Array.from({ length: 28 }, (_, i) => { const f = (k) => { const a = (k / 28) * Math.PI * 2; return [Math.cos(a) * 0.288, 6.275 + Math.cos(a - Math.PI / 2) * 0.02, Math.sin(a) * 0.345 - 0.085]; }; return [pr(f(i), f(i + 1), 0.05, 0.05, B.head, P.band), pr(f(i).map((v, q) => v + (q === 1 ? 0.045 : 0)), f(i + 1).map((v, q) => v + (q === 1 ? 0.045 : 0)), 0.045, 0.045, B.head, P.band)]; }).flat();

function torsoSkin(part, g) {
  const c = B.chest, r = [pr([-0.17, 3.5, -0.04], [0.17, 3.5, -0.04], 0.33 + g, 0.33 + g, B.pelvis, part), pr([-0.15, 3.95, 0], [0.15, 3.95, 0], 0.29 + g, 0.29 + g, B.pelvis, part), pr([-0.2, 4.35, 0], [0.2, 4.35, 0], 0.3 + g, 0.3 + g, c, part, c), pr([-0.27, 4.85, 0], [0.27, 4.85, 0], 0.345 + g, 0.345 + g, c, part)];
  for (const s of [1, -1]) r.push(pr([0.06 * s, 5.4, -0.1], [0.5 * s, 5.27, -0.06], 0.125 + g * 0.6, 0.13 + g * 0.6, c, part), pr([0.14 * s, 4.95, 0.19], [0.42 * s, 5.05, 0.13], 0.185 + g, 0.17 + g, c, part), pr([0.3 * s, 4.95, -0.16], [0.42 * s, 4.5, -0.08], 0.2 + g, 0.17 + g, c, part));
  return r;
}
function arm(s, o) {
  const L = s > 0, g = (k) => B[k + (L ? 'L' : 'R')], S = mir(REST.sh, s), E = mir(REST.elbow, s), W = mir(REST.wrist, s), up = P.skin, fo = L ? P.sleeveL : P.sleeveR, out = [Math.cos(A) * s, Math.sin(A), 0];
  const at = (p, q, k, z = 0, x = 0) => mix(p, q, k).map((v, i) => v + out[i] * x + (i === 2 ? z : 0)), u = g('ua'), f = g('fa'), c = B.chest, m = o.sleeveTop ? fo : up;
  return [pr(at(S, E, -0.06, 0, -0.04), at(S, E, 0.3, 0, 0.045), 0.2, 0.135, u, up), pr(at(S, E, 0, 0.07, -0.02), at(S, E, 0.34, 0.03, 0.03), 0.145, 0.11, u, up), pr(at(S, E, 0, -0.08, -0.02), at(S, E, 0.32, -0.04, 0.03), 0.14, 0.11, u, up),
    pr(mix([0.3 * s, 5.02, 0.12], S, 0.2), at(S, E, 0.22, 0.05, -0.03), 0.15, 0.1, c, up, u), pr([0.36 * s, 4.75, -0.12], at(S, E, 0.22, -0.05, -0.05), 0.15, 0.1, c, up, u),
    pr(at(S, E, 0.2), at(S, E, 0.4), 0.135, 0.125, u, up), pr(at(S, E, 0.4), E, 0.125, 0.105, u, m), pr(at(S, E, 0.42, 0.055), at(S, E, 0.6, 0.066), 0.1, 0.122, u, m), pr(at(S, E, 0.6, 0.066), at(S, E, 0.92, 0.03), 0.12, 0.08, u, m),
    pr(at(S, E, 0.3, -0.065, 0.01), at(S, E, 0.52, -0.07, 0.01), 0.1, 0.12, u, m), pr(at(S, E, 0.52, -0.07, 0.01), at(S, E, 0.95, -0.035), 0.118, 0.07, u, m), pr(at(S, E, 0.97, -0.03), at(E, W, 0.04, -0.03), 0.085, 0.08, u, fo, f),
    pr(E, at(E, W, 0.28, 0.02, 0.02), 0.1, 0.128, f, fo), pr(at(E, W, 0.28, 0.02, 0.02), at(E, W, 0.7), 0.128, 0.088, f, fo), pr(at(E, W, 0.18, -0.035), at(E, W, 0.5, -0.025), 0.1, 0.095, f, fo), pr(at(E, W, 0.68, 0.02), at(E, W, 1, 0.025), 0.072, 0.062, f, fo), pr(at(E, W, 0.68, -0.02), at(E, W, 1, -0.025), 0.072, 0.062, f, fo)];
}
function hand(s) {
  const W = mir(REST.wrist, s), d = [Math.sin(A) * s, -Math.cos(A), 0], ha = B['ha' + (s > 0 ? 'L' : 'R')], at = (k, z, off = 0) => [W[0] + d[0] * k + Math.cos(A) * s * off, W[1] + d[1] * k + Math.sin(A) * off, W[2] + z], S = P.skin;
  const r = [pr(at(-0.03, 0.022), at(0.1, 0.04), 0.062, 0.062, ha, S), pr(at(-0.03, -0.022), at(0.1, -0.045), 0.062, 0.058, ha, S), pr(at(0.1, -0.075), at(0.31, -0.1), 0.052, 0.043, ha, S), pr(at(0.1, 0.05), at(0.31, 0.095), 0.056, 0.046, ha, S), pr(at(0.12, 0), at(0.32, 0), 0.056, 0.046, ha, S)];
  for (let i = 0; i < 4; i++) { const z = 0.108 - i * 0.07, l = [0.64, 0.7, 0.66, 0.56][i], m = 0.31 + (l - 0.31) * 0.5; r.push(pr(at(0.31, z), at(m, z * 1.12, -0.015), 0.037, 0.034, ha, S), pr(at(m, z * 1.12, -0.015), at(l, z * 1.18, -0.05), 0.034, 0.026, ha, S)); }
  r.push(pr(at(0.06, 0.07), at(0.24, 0.17, -0.02), 0.052, 0.042, ha, S), pr(at(0.24, 0.17, -0.02), at(0.4, 0.2, -0.045), 0.04, 0.029, ha, S)); return r;
}
function leg(s) {
  const L = s > 0, g = (k) => B[k + (L ? 'L' : 'R')], H = mir(REST.hip, s), K = mir(REST.knee, s), N = mir(REST.ankle, s), t = L ? P.legL : P.legR, c = L ? P.calfL : P.calfR, th = g('th'), sh = g('sh');
  const at = (p, q, k, z = 0, x = 0) => mix(p, q, k).map((v, i) => v + (i === 0 ? x * s : i === 2 ? z : 0));
  return [pr(H, K, 0.25, 0.15, th, t), pr(at(H, K, 0.12, 0.08, 0.03), at(H, K, 0.5, 0.08, 0.03), 0.2, 0.205, th, t), pr(at(H, K, 0.5, 0.08, 0.03), at(H, K, 0.93, 0.045), 0.2, 0.115, th, t), pr(at(H, K, 0.74, 0.07, -0.075), at(H, K, 0.92, 0.055, -0.06), 0.115, 0.09, th, t), pr(at(H, K, 0.65, 0.05, 0.09), at(H, K, 0.88, 0.05, 0.065), 0.11, 0.085, th, t),
    pr(at(H, K, 0.1, -0.09), at(H, K, 0.55, -0.075), 0.2, 0.165, th, t), pr(at(H, K, 0.55, -0.075), at(H, K, 0.98, -0.05), 0.16, 0.1, th, t), pr(at(H, K, 0.97, 0.085), at(K, N, 0.03, 0.09), 0.095, 0.09, th, t, sh), pr(at(H, K, 0.98), at(K, N, 0.05), 0.145, 0.138, th, t, sh),
    pr(at(K, N, 0.02), N, 0.128, 0.078, sh, c), pr(at(K, N, 0.08, -0.06, -0.06), at(K, N, 0.28, -0.09, -0.065), 0.09, 0.128, sh, c), pr(at(K, N, 0.28, -0.09, -0.065), at(K, N, 0.6, -0.06, -0.02), 0.128, 0.068, sh, c), pr(at(K, N, 0.08, -0.06, 0.06), at(K, N, 0.25, -0.085, 0.065), 0.088, 0.118, sh, c), pr(at(K, N, 0.25, -0.085, 0.065), at(K, N, 0.55, -0.06, 0.02), 0.118, 0.065, sh, c),
    pr(at(K, N, 0.5, -0.05), at(K, N, 0.98, -0.055), 0.066, 0.045, sh, c), pr(at(K, N, 0.1, 0.05), at(K, N, 0.55, 0.02, 0.01), 0.085, 0.07, sh, c)];
}
const sock = (s, hi) => { const N = mir(REST.ankle, s), sh = B['sh' + (s > 0 ? 'L' : 'R')], top = hi; return [pr([N[0], top, -0.055], [N[0], 0.34, -0.045], 0.112 + (top - 0.5) * 0.03, 0.1, sh, P.sock)]; };
function shoe(s) {
  const x = REST.ankle[0] * s, f = B['ft' + (s > 0 ? 'L' : 'R')], T = P.shoe, u = P.sole;
  return [pr([x, 0.44, -0.075], [x, 0.3, -0.05], 0.13, 0.145, f, T), pr([x, 0.24, -0.15], [x, 0.22, 0.05], 0.135, 0.14, f, T), pr([x, 0.32, 0], [x + 0.015 * s, 0.2, 0.3], 0.125, 0.115, f, T), pr([x - 0.03 * s, 0.19, 0.2], [x - 0.02 * s, 0.15, 0.55], 0.12, 0.09, f, T), pr([x + 0.05 * s, 0.17, 0.2], [x + 0.06 * s, 0.14, 0.48], 0.11, 0.09, f, T),
    pr([x, 0.065, -0.2], [x, 0.065, 0.1], 0.105, 0.1, f, u), pr([x - 0.03 * s, 0.065, 0.15], [x - 0.02 * s, 0.075, 0.62], 0.1, 0.075, f, u), pr([x + 0.05 * s, 0.065, 0.15], [x + 0.06 * s, 0.07, 0.52], 0.1, 0.075, f, u)];
}

/** Skin, hair, hands, socks and shoes. */
export function athleteGroups(o) {
  const hd = head(o), G = [{ prims: hd.soft, hard: hd.det, sub: hd.sub, k: 0.07, cell: 0.0195, over: [...hair(o.hair), ...(o.band ? band() : [])], beard: o.beard ? 'new' : null }];
  const arms = [...arm(1, o), ...arm(-1, o)];
  if (o.clothed) {
    const c = (list, part, g) => list.map((p) => ({ ...p, ra: p.ra + g, rb: p.rb + g, part }));
    const sl = arms.filter((p) => o.ref ? [B.uaL, B.uaR, B.chest].includes(p.ba) && ![B.faL, B.faR].includes(p.bb) : true), fold = (x, y, z) => 0.016 * Math.sin(y * 9 + x * 5 + Math.sin(z * 7) * 1.5) + 0.01 * Math.sin(x * 17 - y * 11);
    G.push({ prims: arms, k: 0.06, cell: 0.034 });
    if (!o.ref) G.push({ prims: [...torsoSkin(P.shirt, 0.07), ...c(sl, P.shirt, 0.05)], k: 0.12, cell: 0.042, disp: fold });
    const tr = (s) => { const L = s > 0, H = mir(REST.hip, s), K = mir(REST.knee, s), N = mir(REST.ankle, s), th = B[L ? 'thL' : 'thR'], sh = B[L ? 'shL' : 'shR']; return [pr(H, K, 0.335, 0.225, th, P.pants), pr(mix(H, K, 0.97), mix(K, N, 0.06), 0.222, 0.222, th, P.pants, sh), pr(K, [N[0], 0.42, -0.04], 0.222, 0.185, sh, P.pants)]; };
    G.push({ prims: [pr([-0.17, 3.52, -0.04], [0.17, 3.52, -0.04], 0.375, 0.375, B.pelvis, P.pants), ...tr(1), ...tr(-1)], k: 0.09, cell: 0.042, cut: [[0, 1, 0, 3.86]], disp: (x, y, z) => { const a = Math.atan2(z, Math.abs(x) - 0.33); return 0.008 * Math.sin(y * 4.3 + a * 3 + Math.sin(y * 7)) + 0.012 * Math.max(0, 1 - Math.abs(y - 0.75) / 0.5) * Math.sin(y * 17 + a * 2) + 0.007 * Math.max(0, 1 - Math.abs(y - 1.9) / 0.4) * Math.sin(y * 19 + a); } });
  } else {
    G.push({ prims: [...torsoSkin(P.skin, 0).slice(2), ...arms], k: 0.055, cell: 0.032 }, { prims: [...leg(1), ...leg(-1)], k: 0.055, cell: 0.034, cut: [[0, 1, 0, 2.75]] });
    G.push({ prims: [...sock(1, o.sockTop || 0.78), ...sock(-1, o.sockTop || 0.78)], k: 0.03, cell: 0.034 });
  }
  G.push({ prims: [...hand(1), ...hand(-1)], k: 0.028, cell: 0.0235 }, { prims: [...shoe(1), ...shoe(-1)], k: 0.045, cell: 0.03 });
  return G;
}
/** Uniform pieces. */
export function uniformGroups(ref) { 
  const S = REST.sh, hole = (s) => pr([S[0] * s * 0.99, S[1] - 0.02, S[2]], [1.15 * s, 4.75, -0.02], 0.265, 0.3, B.chest, P.shirt);
  const fold = (x, y, z) => { const a = Math.atan2(x, z), w = Math.max(0, 1 - Math.abs(y - 4.0) / 0.55); return 0.017 * Math.sin(a * 5 + y * 6.5 + Math.sin(y * 4)) * (0.5 + w) + 0.012 * w * Math.sin(y * 24 + Math.sin(a * 3) * 2) + 0.008 * Math.sin(a * 11 - y * 9); };
  const jersey = { prims: torsoSkin(P.shirt, ref ? 0.075 : 0.065), k: 0.13, cell: 0.036, disp: fold, cut: [[0, -1, 0, ref ? -3.35 : -3.66]], sub: [hole(1), hole(-1), pr([0, 5.6, -0.14], [0, 5.54, 0.2], 0.27, 0.28, B.chest, P.shirt)], subK: 0.02 }; if (!ref) jersey.cut.push([0, 1, 0, 5.5]);
  if (ref) { jersey.sub = [pr([0, 5.62, -0.1], [0, 5.62, 0.16], 0.21, 0.21, B.chest, P.shirt)]; for (const s of [1, -1]) jersey.prims.push(...arm(s, {}).slice(0, 7).map((p) => ({ ...p, ra: p.ra + 0.055, rb: p.rb + 0.06, part: P.shirt }))); jersey.cut.push([Math.sin(A), -Math.cos(A), 0, 9]); }
  const sh = [pr([-0.17, 3.52, -0.05], [0.17, 3.52, -0.05], 0.415, 0.415, B.pelvis, P.pants), pr([-0.16, 3.78, -0.02], [0.16, 3.78, -0.02], 0.41, 0.405, B.pelvis, P.pants)], inner = [];
  for (const s of [1, -1]) { const th = s > 0 ? B.thL : B.thR; sh.push(pr([0.22 * s, 3.4, -0.02], [0.31 * s, 2.8, 0], 0.35, 0.33, B.pelvis, P.pants, th), pr([0.31 * s, 2.8, 0], [0.38 * s, 1.7, 0.02], 0.33, 0.35, th, P.pants)); inner.push(pr([0.34 * s, 2.35, 0.01], [0.38 * s, 1.6, 0.02], 0.2, 0.275, th, P.pants)); }
  const shorts = { prims: sh, k: 0.07, cell: 0.036, cut: [[0, -1, 0, -2.2], [0, 1, 0, 3.86]], sub: inner, subK: 0.01, disp: (x, y, z) => { const a = Math.atan2(x - 0.34 * Math.sign(x), z), d = Math.min(1, Math.max(0, (3.6 - y) / 1.2)); return 0.026 * d * Math.sin(a * 5 + y * 1.7 + Math.sign(x)) + 0.012 * Math.sin(y * 12 + a * 3); } };
  return { jersey, shorts };
}

/** Drop skin that the kit always covers, so it can never poke through the cloth. */
export function hideCovered(g, clothed) {
  const p = g.attributes.position, hid = (i) => { const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i); if (y > 5.7) return false; if (z < -0.12 && y < 5.27 && y > 4 && x < 0.5) return true; if (clothed) return false; return (x < 0.48 && y < 5.0 && y > 3) || (x < 0.75 && y < 4.62 && y > 2.9) || (y > 2.5 && y < 3.4 && x < 0.7); };
  const s = g.index.array, o = []; for (let i = 0; i < s.length; i += 3) if (!(hid(s[i]) && hid(s[i + 1]) && hid(s[i + 2]))) o.push(s[i], s[i + 1], s[i + 2]); g.setIndex(o); return g;
}
/** Distance from each vertex to the nearest opening, for crisp trim along neck and armholes. */
export function edgeDistance(g, sub) {
  const p = g.attributes.position, e = new Float32Array(p.count), q = V(), a = V(), b = V();
  for (let i = 0; i < p.count; i++) { let m = 9; q.fromBufferAttribute(p, i); for (const s of sub) { a.fromArray(s.a); b.fromArray(s.b).sub(a); const h = Math.max(0, Math.min(1, t0.subVectors(q, a).dot(b) / b.lengthSq())); m = Math.min(m, t0.addScaledVector(b, -h).length() - (s.ra + (s.rb - s.ra) * h)); } e[i] = m; }
  g.setAttribute('edge', new THREE.BufferAttribute(e, 1)); return g;
}

// ---- captured joints -> bone matrices ----
const V = () => new THREE.Vector3(), t0 = V(), t1 = V(), t2 = V(), x_ = V(), y_ = V(), z_ = V();
function frame(m, y, pole, sc) { y_.copy(y).normalize(); z_.copy(pole).addScaledVector(y_, -pole.dot(y_)); if (z_.lengthSq() < 1e-8) z_.set(0.01, 0.02, 1).addScaledVector(y_, -y_.z); z_.normalize(); x_.crossVectors(y_, z_); return m.makeBasis(x_, y_, z_); }
const fromTo = (a, b) => V().subVectors(b, a), R = (n, s = 1) => V().set(REST[n][0] * s, REST[n][1], REST[n][2]), inv = {}, S0 = new THREE.Matrix4(), M = new THREE.Matrix4();
const rest = (k, d, p) => (inv[k] ||= frame(new THREE.Matrix4(), d, p).clone().invert());
function put(out, key, restDir, restPole, restAt, dir, pole, at, sc) { frame(out, dir, pole).multiply(rest(key, restDir, restPole)).multiply(S0.makeScale(sc, sc, sc)); t0.copy(restAt).applyMatrix4(out); out.setPosition(at.x - t0.x, at.y - t0.y, at.z - t0.z); }
const UPv = V().set(0, 1, 0), FW = V().set(0, 0, 1), BK = V().set(0, 0, -1), NECK = V().set(0, 5.42, -0.03), HEAD = V().set(0, 6.02, -0.03), SP = V().set(0, 3.95, 0), HN = V().set(0, 5.55, -0.05);
/** j: joints as Vector3 by name (world feet); sc: player scale; thumb: optional thumb directions {L,R} */
export function poseFromJoints(j, sc, out, thumb = {}) {
  const hx = fromTo(j.hiR, j.hiL).normalize(), sx = fromTo(j.shR, j.shL).normalize(), spine = fromTo(j.pel, j.neck).normalize();
  const hipMid = t1.addVectors(j.hiL, j.hiR).multiplyScalar(0.5).clone(), pf = V().crossVectors(hx, spine).normalize(), cf = V().crossVectors(sx, spine).normalize();
  // hips stay more upright than the chest when bending; that leaves the bend at the waist
  put(out[B.pelvis], 'pel', UPv, FW, R('hip').setX(0), spine, pf, hipMid, sc);
  const cy = V().crossVectors(cf, sx).normalize(); if (cy.dot(spine) < 0) cy.negate(); cy.lerp(spine, 0.4).normalize();
  const sm = t1.addVectors(j.shL, j.shR).multiplyScalar(0.5).clone(); put(out[B.chest], 'pel', UPv, FW, R('sh').setX(0), cy, cf, sm, sc);
  const hf = fromTo(j.head, j.nose).normalize(), hu = fromTo(j.neck, j.head).normalize().lerp(cy, 0.25); hu.addScaledVector(hf, -hf.dot(hu) * 0.92).normalize(); hf.addScaledVector(hu, -hf.dot(hu)).normalize();
  const hn = HN.clone().applyMatrix4(out[B.chest]); put(out[B.head], 'pel', UPv, FW, HN, hu, hf, hn, sc);
  for (const [d, m] of [['L', 1], ['R', -1]]) {
    const s = j['sh' + d], e = j['el' + d], w = j['wr' + d], f = j['fi' + d], bend = e.clone().addScaledVector(s, -0.5).addScaledVector(w, -0.5), pole = bend.multiplyScalar(1 / sc).addScaledVector(cf, -0.07);
    const rd = fromTo(R('sh', m), R('elbow', m)); put(out[B['ua' + d]], 'arm' + d, rd, BK, R('sh', m), fromTo(s, e), pole, s, sc); put(out[B['fa' + d]], 'arm' + d, rd, BK, R('elbow', m), fromTo(e, w), pole, e, sc);
    const hd = fromTo(w, f).normalize().lerp(fromTo(e, w).normalize(), 0.35); put(out[B['ha' + d]], 'ha' + d, rd, FW, R('wrist', m), hd, thumb[d] || pole.clone().negate(), w, sc);
    const h = j['hi' + d], k = j['kn' + d], a = j['an' + d], t = j['to' + d], kp = k.clone().addScaledVector(h, -0.5).addScaledVector(a, -0.5).multiplyScalar(1 / sc).addScaledVector(pf, 0.12).addScaledVector(t2.subVectors(t, a), 0.06);
    put(out[B['th' + d]], 'th' + d, fromTo(R('hip', m), R('knee', m)), FW, R('hip', m), fromTo(h, k), kp, h, sc); put(out[B['sh' + d]], 'sk' + d, fromTo(R('knee', m), R('ankle', m)), FW, R('knee', m), fromTo(k, a), kp, k, sc);
    const rf = V().set(0.03 * m, 0.1 - REST.ankle[1], 0.6 - REST.ankle[2]), up = fromTo(a, k).normalize().lerp(UPv, 0.5); put(out[B['ft' + d]], 'ft' + d, rf, UPv, R('ankle', m), fromTo(a, t), up, a, sc);
  }
  return out;
}
