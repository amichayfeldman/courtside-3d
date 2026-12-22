// ~12,000 spectators. Six body poses x three detail levels, drawn as instanced meshes. Only people inside
// the view are submitted, and each gets a detail level based on its size on screen.
import * as THREE from 'three';
import { humanGroups, buildGeometry, solvePose, makePose, B } from './human.js';
import { hit } from './broadcast.js';

const seat = { drop: 1.62, push: -0.15, footL: [0.42, 0, 1.45, 0, 0.1], footR: [-0.42, 0, 1.4, 0, -0.1], elbL: [0.6, -0.4, -1], elbR: [-0.6, -0.4, -1] }, up = { drop: 0.03, footL: [0.36, 0, 0.05, 0, 0.2], footR: [-0.36, 0, -0.05, 0, -0.2] };
const POSE = {
  sitLap: { ...seat, lean: 0.12, handL: [0.3, 2.45, 1.05], handR: [-0.3, 2.45, 1.05] }, sitLean: { ...seat, lean: 0.42, handL: [0.12, 2.75, 1.65], handR: [-0.12, 2.75, 1.65] }, sitPhone: { ...seat, lean: 0.03, handL: [0.35, 2.5, 1.0], handR: [-0.3, 4.6, 1.15] },
  stand: { ...up, lean: 0.02, handL: [0.82, 3.2, 0.18], handR: [-0.82, 3.2, 0.18] }, clap: { ...up, lean: 0.05, handL: [0.09, 4.55, 0.98], handR: [-0.09, 4.6, 0.98] }, hips: { ...up, lean: 0, handL: [0.2, 4.1, 0.62], handR: [-0.24, 4.2, 0.6], elbL: [1, -0.3, -0.2], elbR: [-1, -0.3, -0.2] },
  head: { ...up, lean: 0, handL: [0.85, 3.2, 0.1], handR: [-0.22, 6.45, -0.05], elbR: [-1, 0.6, 0] }, floor: { drop: 2.75, push: 0, lean: 0.25, footL: [-0.35, 0.05, 1.1, 0.3, 0.9], footR: [0.35, 0.05, 1.0, 0.3, -0.9], handL: [0.22, 3.0, 1.2], handR: [-0.18, 3.05, 1.2] },
};
const PN = Object.keys(POSE), HN = ['short', 'long', 'cap', 'beanie', 'bald', 'curly', 'hood'], Q = [1.5, 3.1, 5.6];
let seed = 20261221; const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(R() * a.length)];
const SKIN = ['#e3b797', '#d8a582', '#c68c66', '#a36e4c', '#7c4f35', '#5b3826', '#e9c3a6', '#b98560'], HAIR = ['#17110e', '#221813', '#3a271b', '#5a3d27', '#1a1412', '#6b4f30', '#94774f', '#8d8b88'];
const DARK = ['#1d1d22', '#232329', '#292a33', '#1a1a1e', '#303138', '#252a38', '#342e2b'], GREY = ['#5b5d63', '#7a7c80', '#94959a', '#44464d'], WHITE = ['#d9d9da', '#c9c6c0'], GOLD = ['#e6bd1c', '#dfae16', '#efc92e'], PUR = ['#3d2873', '#48307c', '#33215c'], EARTH = ['#6d5d43', '#7f6b4b', '#55573d', '#8d7a62', '#a08a6e'], COL = ['#7a1f26', '#23467e', '#a53026', '#2f6a83', '#c8602a'];
const shirt = () => { const k = R(); return pick(k < 0.56 ? DARK : k < 0.7 ? GREY : k < 0.77 ? WHITE : k < 0.84 ? GOLD : k < 0.88 ? PUR : k < 0.965 ? EARTH : COL); }, pants = () => pick(['#15161b', '#1b1d26', '#24304a', '#2c3a57', '#111114', '#3b3a3a', '#5e574b']);

export function person(o) { return { pose: 'sitLap', hair: pick(['short', 'short', 'short', 'long', 'long', 'cap', 'cap', 'beanie', 'bald', 'curly', 'hood']), y: 0, h: 5.4 + R() * 0.8, shirt: shirt(), pants: pants(), skin: pick(SKIN), hairC: null, light: 1, ...o }; }

/** Spectators placed one by one, from what is visible in the clip. */
function featured(L) {
  const nx = (px, y = 3.9, z = 29.6) => hit(2.4, px, 0, [0, 0, 1], z)[0], N = Math.PI, row = (list, z, y0, f) => list.forEach(([px, sh, hair, hc, ex]) => L.push(person({ x: hit(2.4, px, y0, [0, 0, 1], z)[0], z, face: f, shirt: sh, hair, hairC: hc, light: z < 35 ? 0.8 : z < 42 ? 0.55 : 0.4, h: 5.1 + R() * 0.6, pose: pick(['sitLap', 'sitLean', 'sitLap']), ...ex })));
  // courtside, camera side (backs to us)
  row([[-10, '#6b655c', 'short'], [47, '#17171a', 'bald', '#c9a48a'], [105, '#131316', 'short', '#17120f'], [162, '#e9bf1f', 'short', '#17120f'], [217, '#6f9ccb', 'short', '#2a1d15', { pose: 'sitPhone' }], [265, '#26272b', 'bald', '#b88d70'], [315, '#141417', 'curly', '#17120f', { pose: 'sitPhone' }], [373, '#1d1a1c', 'long', '#1f1512'], [412, '#131316', 'cap', '#131316'], [452, '#1a1a1e', 'short', '#15100d'], [482, '#b9b7b3', 'short', '#17120f'], [518, '#3a2b27', 'long', '#1d1411'], [564, '#1b1b1f', 'cap', '#26262a'], [617, '#202024', 'cap', '#d8d6d2'], [669, '#121215', 'cap', '#dcdad6'], [708, '#17171b', 'cap', '#1c1c20', { h: 4.6 }], [770, '#b08a72', 'long', '#3f2519'], [807, '#878d92', 'short', '#221813'], [850, '#1b1818', 'long', '#77502e'], [902, '#c9cacc', 'hood', '#c9cacc'], [958, '#cfcfd1', 'cap', '#6e7075'], [996, '#c8a988', 'long', '#a8703a'], [1045, '#25232a', 'long', '#cba86a', { pose: 'sitPhone' }], [1080, '#1f4b72', 'cap', '#20262f'], [1145, '#6d1524', 'short', '#8b8783'], [1192, '#1a1a1e', 'long', '#cdb48a'], [1224, '#dcdcdc', 'long', '#17110f'], [1272, '#5d5f64', 'short', '#6b5b4b']], 31.8, 570, N);
  row([[90, '#17171b', 'cap', '#8d8f94'], [150, '#1f4a80', 'curly', '#5a3b27'], [207, '#17171b', 'long', '#8a6538', { pose: 'sitPhone' }], [265, '#45268a', 'cap', '#5a33a8'], [313, '#17181c', 'cap', '#3c3e44'], [345, '#17181c', 'short'], [378, '#e4b81c', 'cap', '#8d8168'], [425, '#17171b', 'short'], [470, '#1c1c20', 'cap', '#b9a688', { pose: 'sitPhone' }], [515, '#e4b81c', 'short', '#70512f', { h: 4.6 }], [548, '#111114', 'short', '#141010'], [747, '#15151a', 'short', '#8f8d8a'], [802, '#3d5877', 'short', '#1a1310'], [877, '#131317', 'short', '#29201b'], [965, '#5b5a4b', 'short', '#17120f'], [1022, '#17171b', 'short'], [1080, '#1c1d22', 'long'], [1140, '#4d2c8e', 'curly'], [1200, '#c9c9cb', 'long'], [1255, '#7d8087', 'short']], 38.5, 640, N);
  row([[1152, '#1b1b20', 'beanie', '#6a3fae'], [1215, '#1b1b20', 'beanie', '#e0b32a'], [1066, '#2a2b30', 'beanie', '#d9a92b'], [903, '#e0b51d', 'beanie', '#a5562a'], [957, '#a9b2b5', 'curly', '#7d6a55'], [1015, '#17171b', 'bald', '#b88d70'], [785, '#17171b', 'short'], [848, '#15151a', 'short'], [690, '#1d1d22', 'short'], [585, '#1b1b1f', 'long']], 46, 690, N);
  // security in red, facing the crowd, and the seated steward beside them
  L.push(person({ x: nx(538, 0, 34.5), z: 34.8, face: 0.1, shirt: '#c21a24', pants: '#131316', hair: 'short', hairC: '#17120f', skin: '#c68c66', pose: 'sitLap', light: 0.95 }), person({ x: nx(618, 0, 35), z: 35.6, face: -1.2, shirt: '#5e6066', hair: 'long', hairC: '#17120f', pose: 'sitLap', light: 0.85 }));
  // far side: scorer's-table end seats, coaches, standing Pacers bench
  const F = (px, z, o) => L.push(person({ x: hit(2.4, px, 200, [0, 0, 1], z)[0], z, face: 0, light: 0.95, ...o }));
  F(257, -32.4, { shirt: '#17181b', pants: '#28334a', hair: 'short', hairC: '#17120f', pose: 'sitLean' }); F(292, -32.4, { shirt: '#1b1c1f', pants: '#77736c', hair: 'short', hairC: '#17120f', pose: 'sitLean' }); F(322, -32.2, { shirt: '#8d8f93', pants: '#b9b2a8', hair: 'long', hairC: '#4a2f1e', h: 4.3 }); F(348, -32.2, { shirt: '#b7b3aa', pants: '#a49c8c', hair: 'short', hairC: '#2a1b13', h: 4.1 }); F(379, -32.4, { shirt: '#8b8175', pants: '#141417', hair: 'long', hairC: '#c7a263' }); F(411, -32.4, { shirt: '#1a1a1d', pants: '#6e7f92', hair: 'long', hairC: '#1c1310' });
  for (const [px, sk, ha] of [[552, '#5b3826', 'short'], [585, '#e3b797', 'bald'], [609, '#e0b494', 'long'], [643, '#ddb092', 'bald'], [671, '#e3b797', 'short']]) F(px, -32.8, { shirt: '#141418', pants: '#131317', skin: sk, hair: ha, hairC: ha === 'bald' ? sk : ha === 'long' ? '#c3a067' : '#17120f', pose: 'sitLean', h: 6.2 });
  const nv = '#1b2740', y = '#e5bd1c'; for (const [px, o] of [[733, { shirt: '#2b2716', pose: 'head', hair: 'curly', hairC: '#2a1a12', skin: '#a36e4c' }], [758, { shirt: nv, hair: 'beanie', hairC: '#eeeeee', skin: '#c68c66' }], [796, { shirt: nv, pants: y, hair: 'curly', hairC: '#17120f', skin: '#5b3826', h: 6.2 }], [823, { shirt: '#22304b', pants: y, hair: 'curly', hairC: '#8a6538', skin: '#e3b797' }], [856, { shirt: nv, hair: 'curly', hairC: '#17120f', skin: '#5b3826', h: 6.4 }], [887, { shirt: nv, hair: 'short', hairC: '#17120f', skin: '#7c4f35' }], [913, { shirt: '#b8941a', pants: y, hair: 'hood', hairC: '#3b3114', skin: '#7c4f35' }]]) F(px, -29.3, { pants: '#121b31', pose: 'stand', h: 6.75, light: 1, ...o });
  for (let x = -12; x < 13; x += 2.3) L.push(person({ x, z: -33, face: 0, light: 0.95, shirt: pick(['#22242a', '#5d6d8c', '#c9c9c9', '#4d4f55', '#3b2a63']) }));
  for (let x = -52; x < -16; x += 2.4) L.push(person({ x, z: -32.8, face: 0, light: 0.95, pose: 'sitLean', shirt: x > -40 ? '#4b2c8e' : '#17171b', h: 6.4 }));
  for (let x = -55; x < -3; x += 2.1) L.push(person({ x, z: 31.8, face: N, light: 0.75 })); for (let x = -55; x < 21; x += 2.1) L.push(person({ x: x + R() * 0.4, z: 42.4, face: N, light: 0.48 })); for (let x = -55; x < 58; x += 2.2) if (x < -3 || x > 47) L.push(person({ x, z: 38.5, face: N, light: 0.7 }));
  for (const [x, z, f] of [[56.6, -22.6, -1.4], [56.2, -18, -1.5], [56.2, -10.2, -1.6]]) L.push(person({ x, z, face: f, pose: 'floor', shirt: '#27272c', pants: '#222226', hair: 'bald', hairC: '#7c4f35', skin: '#a36e4c', h: 6 }));
  for (const [x, z, f] of [[-56.4, -14, 1.5], [-56.4, 10, 1.5], [56.5, 11, -1.6]]) L.push(person({ x, z, face: f, pose: 'floor', shirt: '#121215', pants: '#141417', h: 6 }));
  for (const s of [1, -1]) for (const [x, r] of [[61.5, 0], [64.7, 0.5]]) for (let z = -28; z < 29; z += 2.15) if (Math.abs(z) > 4) L.push(person({ x: x * s, y: r, z, face: -s * N / 2, light: 0.75 - r * 0.15, shirt: R() < 0.12 ? pick(PUR) : shirt() }));
}

export function createCrowd(scene, seats) {
  const L = []; featured(L); for (const s of seats) if (R() < s.fill) L.push(person({ ...s, pose: R() < s.standP ? pick(['stand', 'clap', 'hips', 'stand', 'hips']) : pick(['sitLap', 'sitLap', 'sitLean', 'sitPhone']) }));
  const n = L.length, M = new Float32Array(n * 16), HM = new Float32Array(n * 16), cols = new Uint8Array(n * 16), pose = {}, m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), c = new THREE.Color();
  for (const k of PN) pose[k] = solvePose(POSE[k], makePose()); const pi = new Uint8Array(n), hi = new Uint8Array(n);
  L.forEach((p, i) => {
    const sit = p.pose.startsWith('sit'), s = p.h / 6.5, f = p.face + (R() - 0.5) * (sit ? 0.25 : 0.4); m.makeRotationY(f).scale(new THREE.Vector3(s * (0.95 + R() * 0.14), s, s)); m.setPosition(p.x, p.y - (sit ? 0 : 0), p.z); m.toArray(M, i * 16);
    m2.makeTranslation(0, 5.45, 0).multiply(new THREE.Matrix4().makeRotationY((R() - 0.5) * 0.7)).multiply(new THREE.Matrix4().makeTranslation(0, -5.45, 0)); m2.premultiply(pose[p.pose][B.head]).premultiply(m).toArray(HM, i * 16);
    const put = (h, o, a) => { c.set(h); c.convertLinearToSRGB(); cols[i * 16 + o] = c.r * 255; cols[i * 16 + o + 1] = c.g * 255; cols[i * 16 + o + 2] = c.b * 255; cols[i * 16 + o + 3] = a * 255; };
    put(p.shirt, 0, Math.min(1, p.light)); put(p.pants, 4, R()); put(p.skin, 8, R()); put(p.hair === 'bald' ? p.skin : p.hairC || (['cap', 'beanie', 'hood'].includes(p.hair) ? shirt() : pick(HAIR)), 12, 1); pi[i] = PN.indexOf(p.pose); hi[i] = HN.indexOf(p.hair);
  });
  const uT = { value: 0 }, mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; attribute vec4 iShirt,iPants,iSkin,iHair; uniform float uT; varying vec3 vC;').replace('#include <begin_vertex>', `#include <begin_vertex>
    int p=int(part+.5); vec3 k=p==1?iShirt.rgb:p==2?iPants.rgb:p==3?mix(vec3(.08),vec3(.8),step(.6,iSkin.a)):p==4?iHair.rgb:p==6?vec3(.06):p==7?iSkin.rgb*.72:p==14?vec3(.85):p==13?vec3(.5):iSkin.rgb;
    vC=pow(k,vec3(2.2))*iShirt.a; float w=smoothstep(1.5,6.,transformed.y), ph=iPants.a*6.2832; transformed.x+=sin(uT*(1.1+iSkin.a)+ph)*.055*w; transformed.z+=sin(uT*(.8+iPants.a)+ph*2.)*.05*w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vC;'); };
  const CAP = [500, 2600, 14000], mk = (geo, cap) => { const I = new THREE.InstancedMesh(geo, mat, cap); I.frustumCulled = false; I.count = 0; I.layers.set(2); const at = ['iShirt', 'iPants', 'iSkin', 'iHair'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Uint8Array(cap * 4), 4, true); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.userData = { at, cap, n: 0 }; scene.add(I); return I; };
  const cnt = (arr, k) => arr.reduce((s, v) => s + (v === k ? 1 : 0), 0);
  const body = PN.map((k, a) => Q.map((q, l) => mk(buildGeometry(humanGroups({ clothed: true, head: false, q }), pose[k], false), Math.max(1, Math.min(CAP[l], cnt(pi, a))))));
  const head = HN.map((k, a) => Q.map((q, l) => mk(buildGeometry(humanGroups({ clothed: true, body: false, hair: k, q: q * (l ? 1.15 : 0.95) }), null, false), Math.max(1, Math.min(CAP[l], cnt(hi, a))))));
  const all = [...body.flat(), ...head.flat()], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 3.6); let last = '';
  const put = (I, src, i) => { const d = I.userData; if (d.n >= d.cap) return; const o = d.n * 16; const A = I.instanceMatrix.array; for (let k = 0; k < 16; k++) A[o + k] = src[i * 16 + k]; for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) d.at[q].array[d.n * 4 + k] = cols[i * 16 + q * 4 + k]; d.n++; };
  const stats = { total: n, visible: 0, lod: [0, 0, 0] };
  function update(t, cam, h, bias = 1) {
    uT.value = t; const e = cam.matrixWorld.elements, key = [e[12], e[13], e[14], e[8], e[9], e[10], cam.projectionMatrix.elements[5], h, bias].map((v) => v.toFixed(3)).join(); if (key === last) return; last = key;
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const f = cam.projectionMatrix.elements[5] * h * 0.5 * bias, cp = cam.position; for (const I of all) I.userData.n = 0; stats.visible = 0; stats.lod = [0, 0, 0];
    for (let i = 0; i < n; i++) { const x = M[i * 16 + 12], y = M[i * 16 + 13], z = M[i * 16 + 14]; sph.center.set(x, y + 3, z); if (!fr.intersectsSphere(sph)) continue; const px = f / Math.max(1, Math.hypot(x - cp.x, y + 3 - cp.y, z - cp.z)); const l = px > 62 ? 0 : px > 12 ? 1 : 2; stats.visible++; stats.lod[l]++; put(body[pi[i]][l], M, i); put(head[hi[i]][l], HM, i); }
    for (const I of all) { const d = I.userData; I.count = d.n; I.visible = d.n > 0; if (d.n) { I.instanceMatrix.clearUpdateRanges(); I.instanceMatrix.addUpdateRange(0, d.n * 16); I.instanceMatrix.needsUpdate = true; for (const a of d.at) { a.clearUpdateRanges(); a.addUpdateRange(0, d.n * 4); a.needsUpdate = true; } } }
  }
  return { update, stats };
}
