// The playing surface: everything painted on the floor, drawn in feet at the positions measured from the
// footage, plus a blurred planar reflection for the hardwood gloss.
import * as THREE from 'three';
export const FLOOR = { x0: -62, x1: 62, z0: -33, z1: 34 };
const PURPLE = '#3f2378', YEL = '#f0cc12', NAVY = '#16264f';
const LAK = 'italic 900 1px "Avenir Next Condensed","Arial Narrow","Roboto Condensed",sans-serif', SANS = '"Avenir Next","Montserrat","Helvetica Neue",Arial,sans-serif';

export function lakersMark(g, cx, cz, r, opts = {}) {
  // ball + wordmark, centred at cx,cz, drawn in feet
  g.save(); g.translate(cx, cz); g.fillStyle = '#f3cd2a'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#1d1430'; g.lineWidth = r * 0.02; g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.lineWidth = r * 0.022; g.beginPath(); g.moveTo(-r, -r * 0.1); g.quadraticCurveTo(0, -r * 0.62, r, -r * 0.42); g.moveTo(-r, r * 0.55); g.quadraticCurveTo(0, r * 0.35, r, r * 0.7); g.moveTo(-r * 0.2, -r); g.quadraticCurveTo(r * 0.25, 0, -r * 0.1, r); g.moveTo(-r * 0.8, -r * 0.7); g.quadraticCurveTo(-r * 0.3, 0, -r * 0.75, r * 0.8); g.moveTo(r * 0.75, -r * 0.7); g.quadraticCurveTo(r * 0.35, 0, r * 0.75, r * 0.75); g.stroke(); g.restore();
  g.save(); g.transform(1, 0, -0.12, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = LAK.replace('1px', r * 1.02 + 'px'); g.scale(0.99, 1);
  const w = (s, x, y, lw) => { g.strokeStyle = opts.edge || '#efe2c6'; g.lineWidth = r * lw; g.strokeText(s, x, y); g.fillStyle = '#432474'; g.fillText(s, x, y); }; w('LAKERS', r * 0.03, r * 0.1, 0.07);
  for (let i = 0; i < 5; i++) { g.strokeStyle = '#432474'; g.lineWidth = r * 0.025; g.beginPath(); g.moveTo(-r * (1.25 + i * 0.05), r * (-0.18 + i * 0.12)); g.lineTo(-r * 1.0, r * (-0.18 + i * 0.12)); g.stroke(); }
  g.font = `italic 800 ${r * 0.27}px ${SANS}`; g.fillStyle = '#432474'; g.strokeStyle = opts.edge || '#efe2c6'; g.lineWidth = r * 0.05; const s = 'LOS ANGELES'; [...s].forEach((c, i) => { const x = r * (-0.72 + i * 0.185); g.strokeText(c, x, -r * 0.52); g.fillText(c, x, -r * 0.52); }); g.restore();
  g.strokeStyle = '#432474'; g.lineWidth = r * 0.03; g.beginPath(); g.moveTo(r * 0.5, r * 0.55); g.quadraticCurveTo(r * 1.35, r * 0.6, r * 1.72, r * 0.16); g.stroke(); g.restore();
}
function lMark(g, cx, cz) { g.save(); g.translate(cx, cz); g.fillStyle = '#f3cd2a'; g.strokeStyle = '#33205f'; g.lineWidth = 0.09; g.beginPath(); g.arc(0.75, -0.25, 2.15, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-1.2, -1); g.quadraticCurveTo(1, -2, 2.8, -1); g.moveTo(-1.3, 0.3); g.quadraticCurveTo(1, -0.4, 2.9, 0.4); g.moveTo(0.9, -2.4); g.quadraticCurveTo(1.5, 0, 0.9, 1.9); g.stroke(); g.fillStyle = '#432581'; g.strokeStyle = '#efe2c6'; g.lineWidth = 0.22; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-1.7, -2.9); g.lineTo(1.5, -2.9); g.lineTo(1.2, -2.3); g.lineTo(0.35, -2.2); g.lineTo(-0.55, 1.35); g.lineTo(2.2, 1.35); g.quadraticCurveTo(3, 1.1, 3.6, 0.2); g.lineTo(2.9, 2.9); g.lineTo(-3.5, 2.9); g.lineTo(-3.2, 2.25); g.lineTo(-2.35, 2.1); g.lineTo(-1.25, -2.1); g.lineTo(-1.95, -2.25); g.closePath(); g.stroke(); g.fill(); g.restore(); }
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

function paint(W) {
  const c = document.createElement('canvas'), pf = W / (FLOOR.x1 - FLOOR.x0), H = Math.round(pf * (FLOOR.z1 - FLOOR.z0)); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#2a2a2f'; g.fillRect(0, 0, W, H); g.setTransform(pf, 0, 0, pf, -FLOOR.x0 * pf, -FLOOR.z0 * pf);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = YEL; g.fillRect(-60, -30.2, 120, 63.6);
  g.fillStyle = '#dfc7a6'; g.fillRect(-47, -25, 94, 50); const PW = 0.19;
  for (let z = -25; z < 25; z += PW) for (let x = -47 - rnd() * 6; x < 47;) { const l = 2.5 + rnd() * 6, a = Math.max(-47, x), b = Math.min(47, x + l), v = rnd(); g.fillStyle = v < 0.5 ? `rgba(150,105,60,${v * 0.24})` : `rgba(255,236,205,${(v - 0.5) * 0.3})`; if (b > a) g.fillRect(a, z, b - a, PW); x += l; }
  g.strokeStyle = 'rgba(110,70,35,.13)'; g.lineWidth = 0.014; for (let z = -25; z <= 25; z += PW) { g.beginPath(); g.moveTo(-47, z); g.lineTo(47, z); g.stroke(); }
  // light 4x8 ft portable panels
  for (let x = -47; x < 47; x += 8) for (let z = -25; z < 25; z += 4) { g.fillStyle = `rgba(${rnd() < 0.5 ? '120,80,40' : '255,240,215'},${rnd() * 0.05})`; g.fillRect(x, z, 8, 4); }
  lakersMark(g, 0, 0.7, 6.3);
  g.fillStyle = '#432474'; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 + 0.16; if (Math.abs(Math.sin(a)) < 0.42) continue; star(g, Math.cos(a) * 8.1, 0.7 + Math.sin(a) * 7.7, 0.52); }
  g.strokeStyle = PURPLE; g.lineWidth = 0.17; g.beginPath(); g.moveTo(0, -25); g.lineTo(0, -8.4); g.moveTo(0, 9.6); g.lineTo(0, 25); g.stroke();
  for (const s of [1, -1]) {
    g.save(); g.scale(s, 1); const wt = '#f4efe6';
    g.fillStyle = PURPLE; g.fillRect(28, -8, 19, 16); g.strokeStyle = wt; g.lineWidth = 0.17; g.strokeRect(28.08, -7.92, 18.92, 15.84);
    g.beginPath(); g.arc(28, 0, 6, Math.PI / 2, Math.PI * 1.5); g.stroke(); g.setLineDash([1.29, 1.29]); g.beginPath(); g.arc(28, 0, 6, -Math.PI / 2 + 0.05, Math.PI / 2); g.stroke(); g.setLineDash([]); for (const z of [-6, 6]) { g.beginPath(); g.moveTo(28, z); g.lineTo(29.4, z); g.stroke(); }
    g.beginPath(); g.moveTo(43, -4); g.lineTo(41.75, -4); g.arc(41.75, 0, 4, -Math.PI / 2, Math.PI / 2, true); g.lineTo(43, 4); g.stroke();
    for (const d of [7, 8, 11, 14]) for (const z of [-8.3, 8.3]) { g.beginPath(); g.moveTo(47 - d, z - 0.22); g.lineTo(47 - d, z + 0.22); g.stroke(); } for (const z of [-3, 3]) { g.beginPath(); g.moveTo(34, z - 0.3); g.lineTo(34, z + 0.3); g.stroke(); }
    g.strokeStyle = '#4b2c86'; const a = Math.asin(22 / 23.75); g.beginPath(); g.moveTo(47, -22); g.lineTo(41.75 - 23.75 * Math.cos(a), -22); g.arc(41.75, 0, 23.75, Math.PI + a, Math.PI - a, true); g.lineTo(47, 22); g.stroke();
    g.strokeStyle = wt; for (const z of [-25, 22]) { g.beginPath(); g.moveTo(19, z); g.lineTo(19, z + 3); g.stroke(); } g.beginPath(); g.moveTo(4, -27.5); g.lineTo(4, -25); g.stroke(); for (const z of [-11, 11]) { g.beginPath(); g.moveTo(46.5, z); g.lineTo(47, z); g.stroke(); }
    // photographer boxes on the apron
    g.lineWidth = 0.12; g.strokeStyle = '#f7ecb0'; for (const z of [-8.2, 8.2]) { g.beginPath(); g.moveTo(59, z); g.lineTo(54, z); g.lineTo(54, z + (z < 0 ? -3.6 : 3.6)); g.stroke(); } g.beginPath(); g.moveTo(54, -26); g.lineTo(54, -16.5); g.lineTo(58.5, -16.5); g.stroke();
    g.restore();
    // baseline wordmark, read from inside the court
    for (const z of [17.8, -17.8]) { if (s > 0 && z < 0) continue; g.save(); g.translate(51.2 * s, z); g.rotate(s * Math.PI / 2); g.transform(1, 0, -0.14, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = LAK.replace('1px', '5.2px'); g.scale(1.1, 1); g.strokeStyle = '#432474'; g.lineWidth = 0.42; g.strokeText('LAKERS', 0, 0.2); g.fillStyle = YEL; g.fillText('LAKERS', 0, 0.2); g.restore(); }
  }
  g.strokeStyle = '#f4efe6'; g.lineWidth = 0.2; g.strokeRect(-47, -25, 94, 50);
  lMark(g, 39.3, -15.6); lMark(g, -39.3, 15.6);
  for (const s of [1, -1]) { // crypto.com ARENA (both halves)
    g.save(); if (s < 0) g.translate(-19.4, 0); g.fillStyle = NAVY; g.beginPath(); [[2.0, 18.3], [2.9, 16.2], [6.1, 16.2], [7.0, 18.6], [6.1, 21], [2.9, 21]].forEach((p) => g.lineTo(...p)); g.fill(); g.fillStyle = '#fff'; g.beginPath(); [[3.5, 16.9], [5.5, 16.9], [5.9, 18.1], [5.1, 18.3], [4.95, 18.9], [4.05, 18.9], [3.9, 18.3], [3.1, 18.1]].forEach((p) => g.lineTo(...p)); g.fill(); g.beginPath(); [[2.75, 19], [3.5, 18.8], [4.1, 19.5], [4.1, 20.3], [3.3, 20.5]].forEach((p) => g.lineTo(...p)); g.fill(); g.beginPath(); [[6.25, 19], [5.5, 18.8], [4.9, 19.5], [4.9, 20.3], [5.7, 20.5]].forEach((p) => g.lineTo(...p)); g.fill();
    g.fillStyle = NAVY; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const fit = (t, x, y, w, size, wt) => { g.save(); g.font = `${wt} 10px ${SANS}`; const m = g.measureText(t).width; g.translate(x, y); g.scale(w / m, size / 10); g.fillText(t, 0, 0); g.restore(); }; fit('crypto.com', 7.75, 18.3, 9.7, 2.5, 600); fit('ARENA', 7.8, 19.95, 5.5, 1.75, 800); g.restore();
  }
  for (const s of [1, -1]) { g.save(); g.scale(1, 1); const x0 = s > 0 ? 27.4 : -31.2; g.fillStyle = '#111'; g.fillRect(x0, -28.5, 3.8, 2.3); g.strokeStyle = '#d9b51c'; g.lineWidth = 0.14; for (const [rx, ry, y] of [[1.15, 0.78, 0], [0.42, 0.75, 0], [0.8, 0.3, -0.35]]) { g.beginPath(); g.ellipse(x0 + 1.9, -27.35 + y, rx, ry, 0, 0, 7); g.stroke(); } g.fillStyle = '#17120a'; g.font = `900 1.5px ${SANS}`; g.textBaseline = 'middle'; 'TOYOTA'.split('').forEach((ch, i) => g.fillText(ch, x0 + 5.6 + i * 1.45, -27.5)); g.restore(); }
  return c;
}

export function createCourt(renderer) {
  const W = renderer.capabilities.maxTextureSize >= 8192 ? 6144 : 4096, tex = new THREE.CanvasTexture(paint(W)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const rt = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
  const u = { tRefl: { value: rt.texture }, uRefl: { value: new THREE.Matrix4() }, uOn: { value: 1 } }, mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uRefl; varying vec4 vR; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp=modelMatrix*vec4(transformed,1.); vW=wp.xyz; vR=uRefl*wp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform float uOn; varying vec4 vR; varying vec3 vW;')
      .replace('#include <opaque_fragment>', `
        vec2 ruv=vR.xy/vR.w; vec3 rc=vec3(0.); float ws=0.;
        for(int i=-3;i<=3;i++) for(int j=-1;j<=1;j++){ float w=exp(-float(i*i)*.16-float(j*j)*.5); rc+=w*min(textureLod(tRefl,ruv+vec2(float(j)*.0022,float(i)*.0048),2.0).rgb,vec3(2.)); ws+=w; }
        vec3 vd=normalize(cameraPosition-vW); float fr=.10+.55*pow(1.-clamp(vd.y,0.,1.),3.5);
        outgoingLight=outgoingLight*(1.-fr*.35*uOn)+rc/ws*fr*uOn;
        #include <opaque_fragment>`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.x1 - FLOOR.x0, FLOOR.z1 - FLOOR.z0), mat); m.rotation.x = -Math.PI / 2; m.position.set((FLOOR.x0 + FLOOR.x1) / 2, 0, (FLOOR.z0 + FLOOR.z1) / 2); m.receiveShadow = true; m.layers.set(1); m.name = 'court';
  // mirrored camera
  const cam = new THREE.PerspectiveCamera(), look = new THREE.Vector3(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const tiny = new THREE.WebGLRenderTarget(1, 1);
  // Also refreshes the shadow map, because the light stand-ins that cast player shadows are only visible to this camera.
  function reflect(scene, camera) { camera.getWorldDirection(look); cam.position.copy(camera.position); cam.position.y *= -1; look.add(camera.position); look.y *= -1; cam.up.set(0, 1, 0); cam.lookAt(look);
    cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cam.layers.set(0); cam.layers.enable(3); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    u.uRefl.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(u.uOn.value ? rt : tiny); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.toneMapping = tm;
  }
  return { mesh: m, reflect, setReflection: (v) => { u.uOn.value = v ? 1 : 0; } };
}
