import * as THREE from 'three';
import { CAM_POS, hit, project } from './broadcast.js';
import { ACTORS, BALL, GRIPS } from './tracks.js';
import { MOCAP, JOINTS, FPS, FRAMES } from './mocap.js';
import { B, buildGeometry, kitUV, PART } from './human.js';
import { createDynamics } from './dynamics.js';
import { X, NBONES, arenaEnv, body, clothMaterial, coarse, extend, tailor, hairMaterial, hairShell, headband, info, isEye, skinMaterial, without } from './people.js';
import { athleteGroups, uniformGroups, poseFromJoints, edgeDistance, hair } from './athlete.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const FONT = '"Arial Narrow","Helvetica Neue Condensed","Roboto Condensed",Impact,sans-serif';
function kitTexture(a) {
  const [c, g] = cv(1536, 1536); g.scale(1.5, 1.5); const F = 256, K = 768, Y = (y) => (1 - (y - 3.2) / 2.5) * 512, YS = (y) => 512 + (1 - (y - 1.95) / 2) * 512; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = (s, x, y, size, col, out, ow, sx = 1) => { g.save(); g.translate(x, y); g.scale(sx, 1); g.font = `900 ${size}px ${FONT}`; g.lineJoin = 'round'; if (out) { g.strokeStyle = out; g.lineWidth = ow; g.strokeText(s, 0, 0); } g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); };
  if (a.team === 'IND') {
    g.fillStyle = '#f3e02a'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = 'rgba(205,165,10,.55)'; g.lineWidth = 2; for (let x = 8; x < 1024; x += 17) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
    for (const x of [512, 0, 1024]) { g.fillStyle = '#17233f'; g.fillRect(x - 13, Y(4.5), 26, 512); g.fillStyle = '#f7f1cf'; g.fillRect(x - 4, Y(4.5), 8, 512); }
    g.fillStyle = '#17181f'; g.fillRect(0, 512, 1024, YS(3.74) - 512);
    txt('INDIANA', F, Y(4.98), 46, '#1a2747', null, 0, 1); txt(a.num, F, Y(4.55), 118, '#1a2747', '#fff6c9', 7, 1.05);
    if (a.name) txt(a.name, K, Y(5.12), 40, '#1a2747'); txt(a.num, K, Y(4.62), 142, '#1a2747', '#fff6c9', 8, 1.05);
    g.strokeStyle = '#17233f'; g.lineWidth = 9; for (const x of [512, 0, 1024]) { g.beginPath(); g.ellipse(x, YS(2.22), 74, 66, 0, Math.PI, 0); g.stroke(); } g.fillStyle = '#17233f'; g.fillRect(0, YS(2.29), 1024, 14);
  } else if (a.team === 'LAL') {
    g.fillStyle = '#29262f'; g.fillRect(0, 0, 1024, 1024);
    for (const x of [512, 0, 1024]) { const q = g.createLinearGradient(x - 130, 0, x + 130, 0); q.addColorStop(0, 'rgba(70,40,130,0)'); q.addColorStop(0.5, 'rgba(84,54,148,.8)'); q.addColorStop(1, 'rgba(70,40,130,0)'); g.fillStyle = q; g.fillRect(x - 130, Y(4.75), 260, 1024); g.strokeStyle = '#a8892f'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 60, Y(4.9)); g.quadraticCurveTo(x + s * 120, Y(3.8), x + s * 60, 512); g.lineTo(x + s * 84, 1024); g.stroke(); } }
    g.fillStyle = '#1c1922'; g.fillRect(0, 512, 1024, YS(3.74) - 512); txt('LAKERS', F, Y(4.98), 46, '#d8b13a'); txt(a.num, F, Y(4.52), 118, '#1a1522', '#d8b13a', 9, 1.05);
    txt(a.num, K, Y(4.78), 142, '#1a1522', '#d8b13a', 10, 1.05); if (a.name) txt(a.name, K, Y(4.24), 38, '#d8b13a'); g.fillStyle = '#d8b13a'; g.fillRect(0, YS(2.28), 1024, 5);
  } else if (a.team === 'REF') {
    g.fillStyle = '#b9bbc0'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#17171a'; g.fillRect(0, 0, 1024, Y(5.18)); for (const x of [512, 0, 1024]) { g.beginPath(); g.moveTo(x - 150, 0); g.quadraticCurveTo(x - 40, Y(4.6), x - 84, 512); g.lineTo(x + 84, 512); g.quadraticCurveTo(x + 40, Y(4.6), x + 150, 0); g.fill(); }
    g.fillRect(0, Y(3.66), 1024, 200); txt(a.num, K, Y(4.88), 92, '#111'); g.fillStyle = '#c3262f'; g.fillRect(K - 44, Y(4.52) - 13, 88, 28); txt('Emirates', K, Y(4.52) + 1, 19, '#fff'); g.fillStyle = '#b01f35'; g.fillRect(F + 26, Y(4.95), 16, 24); g.fillStyle = '#1d428a'; g.fillRect(F + 34, Y(4.95), 8, 24);
  } else {
    g.fillStyle = '#1b2947'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#f2d21b'; g.fillRect(0, Y(3.75), 1024, 200); g.beginPath(); g.arc(K, Y(4.75), 62, 0, 7); g.fill(); txt('P', K, Y(4.74), 110, '#1b2947');
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}


/** Captured joints at any time: smooth curve through the 15 Hz samples. */
function sampler(id) {
  const D = MOCAP[id], n = JOINTS.length * 3, P = (f, i) => D[Math.max(0, Math.min(FRAMES - 1, f)) * n + i] / 100, J = Object.fromEntries(JOINTS.map((k) => [k, V()]));
  return (t) => {
    const f = Math.max(0, Math.min(FRAMES - 1.001, (t - 0.004) * FPS)), i = Math.floor(f), k = f - i, k2 = k * k, k3 = k2 * k;
    JOINTS.forEach((q, j) => { const v = [0, 1, 2].map((c) => { const o = j * 3 + c, a = P(i, o), b = P(i + 1, o), m0 = (b - P(i - 1, o)) / 2, m1 = (P(i + 2, o) - a) / 2; return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b + (k3 - k2) * m1; }); J[q].fromArray(v); });
    return J;
  };
}
/** Bend the arm so the wrist reaches T, keeping the captured elbow side. */
function reach(J, d, T, g) {
  const s = J['sh' + d], e = J['el' + d], w = J['wr' + d], f = J['fi' + d], l1 = s.distanceTo(e), l2 = e.distanceTo(w), hand = f.clone().sub(w), to = w.clone().lerp(T, g).sub(s), L = Math.min(to.length(), (l1 + l2) * 0.995); to.normalize();
  const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), po = e.clone().sub(s); po.addScaledVector(to, -po.dot(to)).normalize(); e.copy(s).addScaledVector(to, k).addScaledVector(po, h); w.copy(s).addScaledVector(to, L); f.copy(w).add(hand);
}

const JMIN = (y) => 0.028 + 0.017 * ss((y - 5) / 0.2), JMAX = (y) => 0.075 + 0.06 * ss((4.9 - y) / 1);
const FLAT = (g) => { const n = g.attributes.ao.count; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => 0.55 + 0.45 * g.attributes.ao.getX(Math.floor(i / 3))), 3)); return g; };
const hairShell2 = (g, sel, len, hi, lo) => [hairShell(g, sel, len, hi), hairShell(g, sel, len, lo)];
const LEGS = [B.thL, B.thR, X.thL, X.thR], SHINS = [B.shL, B.shR], FEET = [B.ftL, B.ftR], ARMS = [B.uaL, B.uaR, X.uaL, X.uaR, B.faL, B.faR, B.haL, B.haR];
export function createPlayers(scene, renderer) {
  const env = arenaEnv(renderer), U = uniformGroups(false), jersey = edgeDistance(buildGeometry([U.jersey]), U.jersey.sub), shorts = buildGeometry([U.shorts]), refTop = buildGeometry([uniformGroups(true).jersey]), wear = {};   const avg = body(), AI = avg.attributes.skinIndex, ad = (i) => AI.getX(i), torso = (i) => !ARMS.includes(ad(i)) && !SHINS.includes(ad(i)), lower = (i) => !ARMS.includes(ad(i)) && ad(i) !== B.head, any = () => true, cuts = {}, cover = new Int8Array(AI.count), covered = (i) => cover[i] === 1, cut = (k, cloth, G, use, min, max) => (cuts[k] ||= tailor(cloth, avg, use, min, max))(G);
  // skin that lies well inside the jersey never needs drawing
  { const g = (cuts.jersey = tailor(jersey, avg, torso, JMIN, JMAX))(avg), p = g.attributes.position, e = g.attributes.edge, q = avg.attributes.position; for (let i = 0; i < q.count; i++) { if (isEye(i) || q.getY(i) < 3.6 || q.getY(i) > 5.6) continue; let b = 0.03, j = -1; for (let v = 0; v < p.count; v++) { const dx = p.getX(v) - q.getX(i), dy = p.getY(v) - q.getY(i), dz = p.getZ(v) - q.getZ(i), d = dx * dx + dy * dy + dz * dz; if (d < b) { b = d; j = v; } } if (j >= 0 && e.getX(j) > 0.075) cover[i] = 1; } }
    const actors = ACTORS.map((a) => {
    const at = sampler(a.id), dyn = createDynamics(at, 5, (ACTORS.indexOf(a) * 0.618 + 0.21) % 1), ref = a.team === 'REF', warm = a.team === 'WARM', clothed = ref || warm, C = (h) => new THREE.Color(h), bald = a.hair === 'bald';
    const bones = Array.from({ length: NBONES }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), skel = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), root = new THREE.Group(); root.add(...bones);
    const near = [], far = [], add = (g, m, solid = true) => { const s = new THREE.SkinnedMesh(g, m); s.bind(skel, new THREE.Matrix4()); s.receiveShadow = true; s.frustumCulled = false; s.layers.set(2); root.add(s); if (solid) { const md = new THREE.SkinnedMesh(coarse(g, 0.036), m); md.bind(skel, new THREE.Matrix4()); md.receiveShadow = true; md.frustumCulled = false; md.layers.set(2); root.add(md); near.push(s); far.push(md); const l = new THREE.SkinnedMesh(coarse(g), m); l.bind(skel, new THREE.Matrix4()); l.castShadow = true; l.receiveShadow = true; l.frustumCulled = false; l.layers.set(3); root.add(l); } return s; };
    // (layer 3: simplified copies, drawn only into shadows and floor reflections)
    // full strand layers close up, a few when the player is small on screen
    const hairs = ([hi, lo], m) => { near.push(add(hi, m, false)); far.push(add(lo, m, false)); };
    // ---- body, without the skin that clothes and shoes always cover ----
    const G = body(a.id), P = G.attributes.position, SI = G.attributes.skinIndex, dom = (i) => SI.getX(i), M1 = G.attributes.m1.array;
    const hid = (i) => { const d = dom(i), x = Math.abs(P.getX(i)), y = P.getY(i), z = P.getZ(i); if (isEye(i)) return false; if (FEET.includes(d) || (SHINS.includes(d) && y < 0.36)) return true; if (d === B.pelvis || d === X.waist) return true; if (LEGS.includes(d)) return clothed || y > 2.42; if (SHINS.includes(d)) return clothed && y > 0.5; if (!clothed && (d === B.chest || d === X.uaL || d === X.uaR) && covered(i)) return true; if (d === B.chest) return (x < 0.42 && y < 5.0) || (z < -0.12 && y < 5.2 && x < 0.4) || (warm && y < 5.3); return warm && ARMS.includes(d) && d !== B.haL && d !== B.haR; };
    add(without(G, hid), skinMaterial(a, env, bald, dyn.u));
    // ---- hair and beard ----
    const mask = (k) => (v) => (isEye(v) ? 0 : M1[v * 4 + k] / 255), long = { curly: 0.095, locs: 0.05, locsUp: 0.035 }[a.hair] || (a.skin > '#b' ? 0.045 : 0.026), by0 = info().crown - 0.205;
    if (!bald) { hairs(hairShell2(G, mask(3), (x, y, z, w) => { const band = a.band ? ss((Math.abs(y - by0 - 0.1 * (z - 0.07)) - 0.05) / 0.05) : 1; return (0.006 + long * ss(w * 1.3) * (a.hair === 'curly' ? 1 : 0.55 + 0.45 * ss((y - 6.1) / 0.25))) * (0.15 + 0.85 * band); }, a.hair === 'curly' ? 16 : 11, a.hair === 'curly' ? 5 : 4), hairMaterial(a.hairC, env, { freq: a.hair === 'curly' ? 58 : 150, curl: a.hair === 'curly' ? 1 : 0.35 }), false); }
    if (a.beard > 0.65) hairs(hairShell2(G, mask(2), (x, y, z, w) => 0.001 + 0.009 * w * w, 4, 2), hairMaterial(C(a.hairC).lerp(C(a.skin), 0.12), env, { freq: 300, cover: 0.34 }), false);
    if (a.hair === 'locs' || a.hair === 'locsUp') add(wear[a.hair] ||= buildGeometry([{ prims: hair(a.hair).slice(2).map((p) => ({ ...p, ra: p.ra * 0.8, rb: p.rb * 0.75, a: [p.a[0], p.a[1], p.a[2] + 0.06], b: [p.b[0], p.b[1], p.b[2] + 0.06] })), k: 0.012, cell: 0.019 }]), clothMaterial(new THREE.MeshStandardMaterial({ color: C(a.hairC).multiplyScalar(1.3), roughness: 0.8 }), 0.5, { kind: 'locs', dyn: dyn.u }));
    if (a.band) add(headband(G), clothMaterial(new THREE.MeshStandardMaterial({ color: a.band, roughness: 0.95, side: THREE.DoubleSide }), 0.8));
    // ---- clothes, pushed out over this person's own body ----
    const parts = athleteGroups({ hair: 'bald', clothed, ref }), pick = (...ids) => (wear[[clothed, ref, ...ids]] ||= buildGeometry(parts.filter((g) => ids.includes(g.prims[0].part)))), solid = (c, r = 0.8, o = { kind: 'loose', dyn: dyn.u, crease: 0.03 }) => clothMaterial(new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide, vertexColors: true }), 1, o);
    const shoe = pick(PART.shoe).clone(), sp = shoe.attributes.part, sc = C(a.shoe), so = sc.clone().lerp(C('#ffffff'), 0.5), col = new Float32Array(sp.count * 3); for (let i = 0; i < sp.count; i++) (sp.getX(i) === PART.sole ? so : sc).toArray(col, i * 3); shoe.setAttribute('color', new THREE.BufferAttribute(col, 3)); add(shoe, clothMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMap: env, envMapIntensity: 0.5 }), 0.4, { kind: 'shoe', dyn: dyn.u }));
    if (!clothed) add(FLAT(cut('sock', pick(PART.sock), G, (i) => SHINS.includes(ad(i)), () => 0.014, () => 0.03)), solid(a.sock || '#eeeeee', 0.95, {}));
    if (clothed) add(FLAT(cut('pants' + ref, pick(PART.pants), G, lower, (y) => 0.03 + 0.04 * ss((y - 3.3) / 0.2))), solid(ref ? '#131316' : '#1b2947'));
    if (warm) add(FLAT(cut('shirt', pick(PART.shirt), G, any, () => 0.025)), solid('#1b2947'));
    if (!warm) {
      const map = kitTexture(a), cloth = () => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.25 });
      if (ref) add(FLAT(kitUV(cut('ref', refTop, G, any, () => 0.03), 3.2, 5.7, 0.5, 1)), clothMaterial(cloth(), 1, { kind: 'jersey', dyn: dyn.u, crease: 0.03 }));
      else {
        const trim = clothMaterial(cloth(), 1, { kind: 'jersey', dyn: dyn.u, crease: 0.034, trim: C(a.team === 'IND' ? '#17233f' : '#c9a233') });
        add(FLAT(kitUV(cut('jersey', jersey, G, torso, JMIN, JMAX), 3.2, 5.7, 0.5, 1)), trim); add(FLAT(kitUV(cut('shorts', shorts, G, lower, (y) => 0.06 - 0.01 * ss((y - 3.5) / 0.3)), 1.95, 3.95, 0, 0.5)), clothMaterial(cloth(), 1, { kind: 'shorts', dyn: dyn.u, crease: 0.045 }));
      }
    }
    root.name = a.id; scene.add(root); return { a, near, far, at, dyn, root, bones, pose: Array.from({ length: NBONES }, () => new THREE.Matrix4()), scale: a.h / 6.5 };
  });
    const by = Object.fromEntries(actors.map((x) => [x.a.id, x]));

  // ---- ball ----
  const [bc, bg] = cv(512, 256); bg.fillStyle = '#b5602c'; bg.fillRect(0, 0, 512, 256); for (let i = 0; i < 9000; i++) { bg.fillStyle = `rgba(${Math.random() < 0.5 ? '70,30,10' : '220,140,80'},.16)`; bg.fillRect(Math.random() * 512, Math.random() * 256, 1.6, 1.6); }
  bg.strokeStyle = '#1c130f'; bg.lineWidth = 4; for (const x of [0, 128, 256, 384, 512]) { bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, 256); bg.stroke(); } bg.beginPath(); bg.moveTo(0, 128); bg.lineTo(512, 128); bg.stroke(); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.392, 32, 20), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.62 })); ball.castShadow = true; ball.name = 'ball'; scene.add(ball);
  // the ball sits on the pixel it has in the footage; its depth comes from the hands holding it, or from the shot plane
  const s0 = by.L77.at(0.25).pel.clone(), dx = 41.75 - s0.x, dz = -s0.z, nl = Math.hypot(dx, dz), sn = [dz / nl, 0, -dx / nl];
  const inHands = (id, t, u, v) => { const j = by[id].at(t), m = j.wrL.clone().add(j.wrR).add(j.fiL).add(j.fiR).multiplyScalar(0.25), n = V(...CAM_POS).sub(m).normalize(); return hit(t, u, v, n.toArray(), n.dot(m)); };
  const BK = BALL.map(([t, u, v, rule, fly]) => ({ t, fly, p: rule === 'shot' ? hit(t, u, v, sn, sn[0] * 41.75) : rule.who ? inHands(rule.who, t, u, v) : hit(t, u, v, [0, 0, 1], rule) }));
  const ballAt = (t) => { let i = 0; while (i < BK.length - 2 && t >= BK[i + 1].t) i++; const a = BK[i], b = BK[i + 1], dt = b.t - a.t, k = Math.max(0, Math.min(1, (t - a.t) / dt)), p = lerp(a.p, b.p, k); if (a.fly) p[1] += 16.1 * (k * dt) * (dt - k * dt); return p; };

  const bp = V(), ax = V(), T = V();
  function update(t) {
    bp.fromArray(ballAt(t)); ball.position.copy(bp); ball.rotation.set(t * -9, t * 3, 0);
    for (const x of actors) {
      const j = x.at(t), grip = {}; for (const [id, t0, t1, hs] of GRIPS) if (id === x.a.id && t > t0 - 0.12 && t < t1 + 0.1) for (const d of hs) grip[d] = true; x.dyn.sample(t, j, grip, x.scale);
      for (const [id, t0, t1, hs] of GRIPS) if (id === x.a.id) {
        const g = Math.min(ss((t - t0 + 0.12) / 0.12), ss((t1 + 0.1 - t) / 0.1)); if (g <= 0) continue; ax.subVectors(j.shL, j.shR).normalize();
        for (const d of hs) { const m = d === 'L' ? 1 : -1, w = j['wr' + d], f = j['fi' + d], hd = f.clone().sub(w).normalize(), side = ax.clone().multiplyScalar(hs === 'LR' ? m : 0).addScaledVector(w.clone().sub(bp).normalize(), 0.6); side.addScaledVector(hd, -side.dot(hd)).normalize(); T.copy(bp).addScaledVector(side, 0.45).addScaledVector(hd, -0.3 * x.scale); reach(j, d, T, g); }
      }
      poseFromJoints(j, x.scale, x.pose); extend(x.pose); x.dyn.settle(t, x.pose, ball.position); for (let i = 0; i < NBONES; i++) x.bones[i].matrix.copy(x.pose[i]); x.root.updateMatrixWorld(true);
    }
  }
  const lod = (camera, h) => { for (const x of actors) { const px = h * 0.9 / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(0.5, T.set(0, 6, 0).applyMatrix4(x.bones[B.head].matrix).distanceTo(camera.position))), big = px > 60; for (const m of x.near) m.visible = big; for (const m of x.far) m.visible = !big; } };
  return { update, lod, actors, by, ball, ballAt, project };
}
