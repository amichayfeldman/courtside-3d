import * as THREE from 'three';
import { CAM_POS, CAM_ROLL, DURATION, camAt, hit } from './broadcast.js';
import { createCourt } from './court.js';
import { createArena } from './arena.js';
import { createCrowd } from './crowd.js';
import { createPlayers } from './players.js';
import { createNet } from './net.js';
import { loadPeople } from './people.js';
import { createCompare } from './compare.js';

const $ = (s) => document.querySelector(s), canvas = $('#c'), q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#060609');
// layer 0: seen by camera and floor reflection, 1: floor, 2: camera only
const camera = new THREE.PerspectiveCamera(14, 16 / 9, 0.3, 420); camera.rotation.order = 'YXZ'; camera.layers.enable(1); camera.layers.enable(2);

const hemi = new THREE.HemisphereLight('#f4f3ff', '#b3a28e', 1.5), key = new THREE.DirectionalLight('#fff8ee', 2.2), fill = new THREE.DirectionalLight('#eef1ff', 0.75);
key.position.set(-14, 90, 34); fill.position.set(30, 60, -50); key.castShadow = true; key.shadow.mapSize.set(4096, 2048); Object.assign(key.shadow.camera, { left: -64, right: 64, top: 36, bottom: -36, near: 20, far: 130 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 5; key.shadow.intensity = 0.62; key.shadow.autoUpdate = false; for (const l of [hemi, key, fill]) l.layers.enableAll(); scene.add(hemi, key, fill);

await loadPeople();
const arena = createArena(scene), court = createCourt(renderer); scene.add(court.mesh); const players = createPlayers(scene, renderer), crowd = createCrowd(scene, arena.seats), net = createNet(scene, players.ballAt, DURATION);

// ---- state ----
const S = { t: 0, playing: true, speed: 1, mode: 'broadcast', zoom: 1 };
const D = Math.PI / 180, goal = { p: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 50, on: false };
function look(from, to, fov) { const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)); return { p: from, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), fov }; }
const VIEWS = {
  Broadcast: 'broadcast', Courtside: look([30, 4.6, 26], [38, 5, -4], 52), 'Under basket': look([52, 4.2, 9.5], [36, 5.6, -6], 62), 'Behind glass': look([47.5, 14.2, 5.2], [34, 2, -2], 62), Baseline: look([49, 5.5, -20], [36, 5, 2], 50), 'Opposite side': look([24, 20, -56], [33, 3, 0], 40), Overhead: look([33, 62, 0.4], [33, 0, 0], 42), 'Far end': look([-78, 30, 4], [30, 0, 0], 34), 'Follow ball': 'ball',
};
function broadcast(t) { const [yaw, pit, f] = camAt(t); camera.position.set(...CAM_POS); camera.rotation.set(-pit, -yaw, -CAM_ROLL); const a = camera.aspect, h = a < 16 / 9 ? 1280 / a : 720; camera.fov = (2 * Math.atan(h / 2 / f)) / D / S.zoom; }
function setMode(m) {
  if (m === S.mode) return; if (m === 'free') { goal.p.copy(camera.position); goal.yaw = camera.rotation.y; goal.pitch = camera.rotation.x; goal.fov = camera.fov; } S.mode = m; S.zoom = 1;
  document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.dataset.m === m)); $('#bug').classList.toggle('on', m === 'broadcast');
}
function go(name) { const v = VIEWS[name]; if (typeof v === 'string') { setMode(v); return; } setMode('free'); goal.p.set(...v.p); goal.yaw = v.yaw; goal.pitch = v.pitch; goal.fov = v.fov; while (goal.yaw - camera.rotation.y > Math.PI) goal.yaw -= 2 * Math.PI; while (goal.yaw - camera.rotation.y < -Math.PI) goal.yaw += 2 * Math.PI; document.querySelectorAll('#views button').forEach((b) => b.classList.toggle('on', b.textContent === name)); }
for (const n of Object.keys(VIEWS)) { const b = document.createElement('button'); b.textContent = n; b.dataset.m = typeof VIEWS[n] === 'string' ? VIEWS[n] : ''; b.onclick = () => go(n); $('#views').append(b); }

// ---- numeric camera entry ----
const F = [['X (ft)', 'x'], ['Height', 'y'], ['Z (ft)', 'z'], ['Turn °', 'yaw'], ['Tilt °', 'pitch'], ['Lens °', 'fov']], inp = {};
for (const [l, k] of F) { const e = document.createElement('label'); e.textContent = l; const i = document.createElement('input'); i.type = 'number'; i.step = 'any'; e.append(i); $('#nums').append(e); inp[k] = i; i.onchange = () => { const v = +i.value; if (!Number.isFinite(v)) return; setMode('free'); if (k === 'x' || k === 'y' || k === 'z') goal.p[k] = v; else if (k === 'fov') goal.fov = Math.min(100, Math.max(3, v)); else goal[k] = (k === 'yaw' ? -v : v) * D; clampGoal(); }; }
const clampGoal = () => { goal.p.y = Math.max(0.4, Math.min(100, goal.p.y)); goal.p.x = Math.max(-135, Math.min(135, goal.p.x)); goal.p.z = Math.max(-125, Math.min(145, goal.p.z)); goal.pitch = Math.max(-1.56, Math.min(1.56, goal.pitch)); };

// ---- input ----
const keys = new Set(), ptr = new Map(); addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' && e.target.type === 'number') return; const k = e.key.toLowerCase(); if (k === ' ') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); } return; } if (e.metaKey || e.ctrlKey || e.altKey) return; if ('wasdqe'.includes(k) || (k.startsWith('arrow') && e.target.id !== 'seek')) { keys.add(k); setMode('free'); } if (k === 'shift') keys.add(k); }); addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); document.activeElement?.blur?.(); });
canvas.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (ptr.size === 2) { const o = [...ptr.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); setMode('free'); fly(0, 0, (b - a) * 0.12); } else if (dx || dy) { setMode('free'); const k = (camera.fov * D) / st.h; if (e.buttons & 2 || e.shiftKey) fly(-dx * 0.05, dy * 0.05, 0); else { goal.yaw += dx * k; goal.pitch += dy * k; } clampGoal(); } ptr.set(e.pointerId, [e.clientX, e.clientY]); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => ptr.delete(e.pointerId)); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const k = Math.exp(-e.deltaY * 0.0012); if (S.mode === 'free') goal.fov = Math.min(95, Math.max(3, goal.fov / k)); else S.zoom = Math.min(6, Math.max(0.35, S.zoom * k)); }, { passive: false });
const right = new THREE.Vector3(), fwd = new THREE.Vector3(); function fly(r, u, f) { camera.getWorldDirection(fwd); right.crossVectors(fwd, camera.up).normalize(); goal.p.addScaledVector(right, r).addScaledVector(fwd, f); goal.p.y += u; clampGoal(); }
const rc = new THREE.Raycaster(), gp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hp = new THREE.Vector3(); canvas.addEventListener('dblclick', (e) => { rc.setFromCamera(new THREE.Vector2(((e.clientX - st.x) / st.w) * 2 - 1, 1 - ((e.clientY - st.y) / st.h) * 2), camera); if (!rc.ray.intersectPlane(gp, hp) || Math.abs(hp.x) > 60 || Math.abs(hp.z) > 32) return; setMode('free'); goal.p.set(hp.x, 6, hp.z); goal.pitch = -0.04; goal.fov = 60; });

// ---- playback ----
function setPlaying(p) { S.playing = p; $('#play').textContent = S.playing ? '❚❚' : '▶'; $('#play').setAttribute('aria-label', S.playing ? 'Pause' : 'Play'); }
function toggle() { setPlaying(!S.playing); cmp.play(S.playing); } $('#play').onclick = toggle;
$('#seek').oninput = (e) => { S.t = +e.target.value; if (S.playing) toggle(); cmp.seek(S.t); }; for (const v of [0.25, 0.5, 1]) { const b = document.createElement('button'); b.textContent = v + '×'; b.className = v === 1 ? 'on' : ''; b.onclick = () => { S.speed = v; cmp.speed(v); document.querySelectorAll('#speed button').forEach((x) => x.classList.toggle('on', x === b)); }; $('#speed').append(b); }
const fold = (v) => { const m = $('#panel').classList.toggle('min', v); $('#fold').textContent = m ? '+' : '–'; $('#fold').setAttribute('aria-expanded', !m); }; $('#fold').onclick = () => fold(); $('#refl').onchange = (e) => court.setReflection(e.target.checked);
const at = (t, l) => l.reduce((r, [k, v]) => (t >= k ? v : r), l[0][1]);
function clock(t) { const g = at(t, [[0, '11:45'], [0.9, '11:44'], [1.9, '11:43'], [2.9, '11:42'], [3.8, '11:41'], [4.8, '11:40']]), s = at(t, [[0, '10'], [0.65, '09'], [1.75, '08'], [2.05, '24']]); arena.clocks.set(g, s); $('#gc').textContent = g; $('#sc').textContent = ':' + s; $('#ls').textContent = t > 4.2 ? '2' : '0'; }

// ---- render loop with adaptive resolution ----
let pr = Math.min(devicePixelRatio, 2), avg = 16, slow = 0; const fixedPR = q.get('pr'); if (fixedPR) pr = +fixedPR;
let st = null; const cmp = createCompare(S, DURATION, setPlaying, () => { resize(); if (cmp.on) { fold(true); setMode('broadcast'); } });
function resize() { st = cmp.stage(); for (const [k, v] of [['x', st.x], ['y', st.y], ['w', st.w], ['h', st.h]]) document.documentElement.style.setProperty('--s' + k, v + 'px'); renderer.setPixelRatio(pr); renderer.setSize(st.w, st.h, false); camera.aspect = st.w / st.h; } addEventListener('resize', resize); resize();
const focus = new THREE.Vector3(38, 5, 0), ballCam = new THREE.Vector3(); let last = performance.now(), uiT = 0, wall = 0;
function render(dt) {
  players.update(S.t); clock(S.t); net.update(S.t);
  if (S.mode === 'broadcast') broadcast(S.t);
  else if (S.mode === 'ball') { focus.lerp(players.ball.position, 1 - Math.exp(-dt * 5)); ballCam.set(focus.x - 13, Math.max(7, focus.y + 3), focus.z + 17); camera.position.lerp(ballCam, 1 - Math.exp(-dt * 4)); const r = look(camera.position.toArray(), focus.toArray(), 50); camera.rotation.set(r.pitch, r.yaw, 0); camera.fov = 50 / S.zoom; }
  else { const v = dt * (keys.has('shift') ? 60 : 22), k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); if (keys.size) fly((k('d', 'arrowright') - k('a', 'arrowleft')) * v, (k('e', 'e') - k('q', 'q')) * v, (k('w', 'arrowup') - k('s', 'arrowdown')) * v); const e = 1 - Math.exp(-dt * 9); camera.position.lerp(goal.p, e); camera.rotation.set(camera.rotation.x + (goal.pitch - camera.rotation.x) * e, camera.rotation.y + (goal.yaw - camera.rotation.y) * e, 0); camera.fov += (goal.fov - camera.fov) * e; }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); crowd.update(wall, camera, st.h * Math.min(pr, 1.5)); players.lod(camera, st.h * pr); key.shadow.needsUpdate = true; court.reflect(scene, camera); /* also draws this frame's shadow map */ renderer.render(scene, camera);
}
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last, dt = Math.max(0, Math.min(0.1, raw / 1000)); last = now; wall += dt; if (S.playing && !cmp.on) { S.t += dt * S.speed; if (S.t >= DURATION) S.t = 0; } else if (cmp.on && S.playing) cmp.step(dt); render(dt);
  if (raw < 200) avg += (raw - avg) * 0.05; if (!fixedPR && !document.hidden) { slow = avg > 24 ? slow + 1 : avg < 13 ? slow - 0.25 : 0; if (slow > 60 && pr > 0.8) { pr = Math.max(0.8, pr * 0.85); slow = 0; resize(); } }
  if (now - uiT > 90) { uiT = now; $('#seek').value = S.t; $('#time').textContent = S.t.toFixed(2) + ' s'; const c = camera, v = { x: c.position.x, y: c.position.y, z: c.position.z, yaw: -c.rotation.y / D, pitch: c.rotation.x / D, fov: c.fov }; for (const k in inp) if (document.activeElement !== inp[k]) inp[k].value = v[k].toFixed(1); $('#stat').textContent = `${Math.round(1000 / avg)} fps · ${(renderer.info.render.triangles / 1e6).toFixed(1)}M triangles · ${crowd.stats.visible.toLocaleString()} of ${crowd.stats.total.toLocaleString()} fans in view`; }
}
$('#bug').classList.add('on'); document.querySelector('#views button').classList.add('on');
window.__app = { S, cmp, go, setMode, goal, camera, players, net, crowd, renderer, render, still(t, view) { if (S.playing) toggle(); S.t = t; if (view) { go(view); if (S.mode === 'free') { camera.position.copy(goal.p); camera.rotation.set(goal.pitch, goal.yaw, 0); camera.fov = goal.fov; } } render(1); return [renderer.info.render.calls, renderer.info.render.triangles, crowd.stats]; } };
if (q.has('t')) window.__app.still(+q.get('t'), q.get('view') || 'Broadcast'); if (q.has('compare')) cmp.set(true); if (q.has('shot')) document.body.classList.add('shot');
render(0.016); $('#load').classList.add('off'); requestAnimationFrame(frame);
