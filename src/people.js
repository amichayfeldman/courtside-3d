// Realistic bodies: per-person anatomy from people.bin (built by tools/people.mjs from the CC0 MakeHuman mesh),
// plus skin, eye and hair shading, cloth fitting and twist-free joints.
import * as THREE from 'three';
import url from './people.bin?url';
import { B, REST } from './human.js';

export const X = { neck: 15, uaL: 16, uaR: 17, thL: 18, thR: 19, waist: 20 }, NBONES = 21;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
let H, buf, base; const T = { Uint8Array, Uint16Array, Int16Array };
export async function loadPeople() {
  const r = await fetch(url); if (!r.ok) throw new Error('people.bin ' + r.status); buf = await r.arrayBuffer(); const n = new DataView(buf).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); base = 4 + n; for (const k in H.arrays) { const [t, o, l] = H.arrays[k]; H.arrays[k] = new T[t](buf, base + o, l); }
}
const armDir = V(...REST.elbow).sub(V(...REST.sh)).normalize(), wrK = V(...REST.wrist).sub(V(...REST.sh)).length();
export const armK = (x, y) => (Math.abs(x) - REST.sh[0]) * armDir.x + (y - REST.sh[1]) * armDir.y;

/** Full body of one person at rest (positions, smooth normals, weights, masks). */
export function body(id) {
  const A = H.arrays, d = id ? A['d' + H.ids.indexOf(id)] : null, p = new Float32Array(A.avg.length); for (let i = 0; i < p.length; i++) p[i] = (A.avg[i] + (d ? d[i] : 0)) * H.Q;
  const g = new THREE.BufferGeometry(), at = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); at('position', p, 3); g.setIndex(new THREE.BufferAttribute(A.index, 1)); g.computeVertexNormals();
  at('skinIndex', A.si, 4); at('skinWeight', A.sw, 4, true); at('m1', A.m1, 4, true); at('m2', A.m2, 4, true); at('dA', A.dA, 4); at('dB', A.dB, 4); return g;
}
export const isEye = (i) => i >= H.NB, info = () => H;
/** Copy of g without the triangles whose three corners are all hidden. */
export function without(g, hid) { const s = g.index.array, o = []; for (let i = 0; i < s.length; i += 3) if (!(hid(s[i]) && hid(s[i + 1]) && hid(s[i + 2]))) o.push(s[i], s[i + 1], s[i + 2]); const c = g.clone(); c.setIndex(o); return c; }

/** Same vertices, far fewer triangles: corners sharing a small cell are merged. */
export function coarse(g, C = 0.085) { const p = g.attributes.position, m = new Map(), R = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / C)).join(); if (!m.has(k)) m.set(k, i); R[i] = m.get(k); } const s = g.index.array, o = []; for (let i = 0; i < s.length; i += 3) { const a = R[s[i]], b = R[s[i + 1]], c = R[s[i + 2]]; if (a !== b && b !== c && a !== c) o.push(a, b, c); } const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(o); return c; }

/** Fit a garment once on the average body, then return a function that re-cuts it for any person. */
export function tailor(cloth, avg, use, min, max) {
  const g = fit(cloth.clone(), avg, use, min, max), p = g.attributes.position, bp = avg.attributes.position.array, N = p.count, K = 8, C = 0.15, grid = new Map(), c = (v) => Math.floor(v / C), key = (x, y, z) => (x + 200) * 160000 + (y + 200) * 400 + z + 200, bi = new Uint16Array(N * K), bw = new Float32Array(N * K);
  for (let i = 0; i < H.NB; i++) if (use(i)) { const k = key(c(bp[i * 3]), c(bp[i * 3 + 1]), c(bp[i * 3 + 2])); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]); }
  for (let v = 0; v < N; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v), l = []; for (let r = 1; r < 5 && l.length < K; r++) { l.length = 0; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) for (let m = -r; m <= r; m++) for (const q of grid.get(key(c(x) + i, c(y) + k, c(z) + m)) || []) l.push([Math.hypot(bp[q * 3] - x, bp[q * 3 + 1] - y, bp[q * 3 + 2] - z), q]); } l.sort((a, b) => a[0] - b[0]); let s = 0; for (let k = 0; k < K && k < l.length; k++) { bi[v * K + k] = l[k][1]; s += bw[v * K + k] = 1 / (l[k][0] + 0.03) ** 2; } if (s) for (let k = 0; k < K; k++) bw[v * K + k] /= s; }
  return (body) => { const o = g.clone(), P = o.attributes.position.array, b = body.attributes.position.array; for (let v = 0; v < N; v++) for (let k = 0; k < K; k++) { const w = bw[v * K + k], q = bi[v * K + k] * 3; if (w) for (let a = 0; a < 3; a++) P[v * 3 + a] += w * (b[q + a] - bp[q + a]); } o.computeVertexNormals(); return o; };
}

/** Push cloth out of the body (min) and stop it floating (max), spreading the change smoothly. */
export function fit(cloth, bodyG, use, min, max) {
  const C = 0.12, bp = bodyG.attributes.position, bn = bodyG.attributes.normal, grid = new Map(), key = (x, y, z) => (x + 200) * 160000 + (y + 200) * 400 + z + 200, c = (v) => Math.floor(v / C);
  for (let i = 0; i < H.NB; i++) if (use(i)) { const k = key(c(bp.getX(i)), c(bp.getY(i)), c(bp.getZ(i))); grid.has(k) ? grid.get(k).push(i) : grid.set(k, [i]); }
  const p = cloth.attributes.position, N = p.count, nb = Array.from({ length: N }, () => []), ix = cloth.index.array; for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { nb[ix[i + k]].push(ix[i + (k + 1) % 3]); nb[ix[i + (k + 1) % 3]].push(ix[i + k]); }
  for (let pass = 0; pass < 3; pass++) {
    let D = new Float32Array(N * 3); const need = new Float32Array(N), dir = new Float32Array(N * 3);
    for (let v = 0; v < N; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v), cx = c(x), cy = c(y), cz = c(z), near = []; let b = 0.42;
      for (let r = 0; r <= 3 && (r < 2 || b > (r - 1) * C); r++) for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) for (let l = -r; l <= r; l++) if (Math.max(Math.abs(i), Math.abs(k), Math.abs(l)) === r) for (const q of grid.get(key(cx + i, cy + k, cz + l)) || []) { const e = Math.hypot(bp.getX(q) - x, bp.getY(q) - y, bp.getZ(q) - z); if (e < b + 0.05) { near.push(e, q); if (e < b) b = e; } }
      let s = 0, w = 0, nx = 0, ny = 0, nz = 0; for (let i = 0; i < near.length; i += 2) if (near[i] < b + 0.05) { const q = near[i + 1], g = Math.exp(-((near[i] - b) / 0.025)), X = bn.getX(q), Y = bn.getY(q), Z = bn.getZ(q); s += g * ((x - bp.getX(q)) * X + (y - bp.getY(q)) * Y + (z - bp.getZ(q)) * Z); nx += X * g; ny += Y * g; nz += Z * g; w += g; }
      if (!w) continue; s /= w; const l = Math.hypot(nx, ny, nz) || 1, m = clamp(s, min(y), max ? max(y) : 9) - s; need[v] = m; dir.set([nx / l, ny / l, nz / l], v * 3); D.set([(nx / l) * m, (ny / l) * m, (nz / l) * m], v * 3);
    }
    for (let r = 0; r < (pass < 2 ? 7 : 2); r++) { const o = new Float32Array(N * 3); for (let v = 0; v < N; v++) { let w = 1; for (let k = 0; k < 3; k++) o[v * 3 + k] = D[v * 3 + k]; for (const q of nb[v]) { for (let k = 0; k < 3; k++) o[v * 3 + k] += D[q * 3 + k]; w++; } for (let k = 0; k < 3; k++) o[v * 3 + k] /= w; } D = o; }
    for (let v = 0; v < N; v++) p.setXYZ(v, p.getX(v) + D[v * 3], p.getY(v) + D[v * 3 + 1], p.getZ(v) + D[v * 3 + 2]);
  }
  cloth.computeVertexNormals(); return cloth;
}

const NOISE = `float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}`;
// where each kind of surface hangs loose, and which spring moves it
const MOVE = {
  shorts: 'float w=smoothstep(3.55,2.15,position.y); vec3 o=mix(uHemR,uHemL,smoothstep(-.12,.12,position.x)); float fl=.03*uSpeed;', jersey: 'float w=.75*smoothstep(5.15,4.25,position.y)*smoothstep(3.45,3.9,position.y); vec3 o=uBody; float fl=.03*uSpeed;', loose: 'float w=.35; vec3 o=position.y<3.4?(position.x>0.?uHemL:uHemR):uBody; float fl=.015*uSpeed;',
  locs: 'float w=1.5*smoothstep(.3,.78,length(position-vec3(0.,6.15,.02))); vec3 o=uHead; float fl=0.;', skin: 'float w=(position.y<2.9&&abs(position.x)<.95)?.2*(smoothstep(1.75,2.3,position.y)+smoothstep(.7,1.1,position.y)*smoothstep(1.7,1.4,position.y)):0.; vec3 o=position.x>0.?uHemL:uHemR; float fl=0.;',
};
const moveCode = (k) => (MOVE[k] ? `#include <skinning_vertex>
{ ${MOVE[k]} vec3 N=${k === 'skin' || k === 'locs' ? 'vec3(0.)' : `normalize((skinMatrix*vec4(${k === 'jersey' ? 'position.x*.6' : 'position.y<3.4?position.x-.33*sign(position.x):position.x*.6'},0.,position.z+1e-4,0.)).xyz)`}; ${k === 'skin' || k === 'locs' ? '' : 'o-=N*min(dot(o,N),0.)*.88; o+=N*fl*sin(dot(position,vec3(8.,5.,7.))-uT*13.);'} transformed+=o*w; }` : '#include <skinning_vertex>');
const DYN = 'uniform vec3 uHemL,uHemR,uBody,uHead; uniform float uT,uSpeed,uBreath; uniform vec4 uFace; uniform vec2 uToe;', BREATH = '\ntransformed+=normal*uBreath*.014*smoothstep(4.1,4.6,position.y)*smoothstep(5.35,4.9,position.y)*step(abs(position.x),.75);', SHAPE = `\nvec3 wN=inverseTransformDirection(normal,viewMatrix); reflectedLight.indirectDiffuse*=mix(.5,1.08,smoothstep(-.9,.75,wN.y)); reflectedLight.indirectSpecular*=mix(.35,1.,smoothstep(-.6,.5,wN.y));`;
const patch = (m, u, vert, begin, frag, parts, kind = '') => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vert).replace('#include <begin_vertex>', begin).replace('#include <skinning_vertex>', moveCode(kind)); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + frag); for (const [a, b] of parts) s.fragmentShader = s.fragmentShader.replace(`#include <${a}>`, b); }; m.customProgramCacheKey = () => kind + vert + begin + frag.length + parts.map((q) => q[1]).join(''); return m; };
const U = (v) => ({ value: v }), v4 = (h) => (h ? new THREE.Vector4(...new THREE.Color(h).toArray(), 1) : new THREE.Vector4(0, 0, 0, 0));

/** a: actor from tracks.js. Skin tone map, lips, brows, stubble, scalp, eyes, sleeves and tights are all drawn here. */
export function skinMaterial(a, env, shaved, dyn) {
  const sl = a.sleeve || [], up = a.upper || [], lg = a.leg || [], cf = a.calf || [], dark = new THREE.Color(a.skin).getHSL({}).l;
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.52, envMap: env, envMapIntensity: 0.75, specularIntensity: 0.75, sheen: 0 });
  return patch(m, { ...dyn, uSkin: U(new THREE.Color(a.skin)), uHair: U(new THREE.Color(a.hairC)), uBeard: U(a.beard || 0.1), uScalp: U(shaved ? 0.12 : 0.95), uDark: U(1 - dark), uArm: U([v4(sl[0]), v4(sl[1])]), uUp: U([v4(up[0]), v4(up[1])]), uLeg: U([v4(lg[0]), v4(lg[1])]), uCalf: U([v4(cf[0]), v4(cf[1])]), uIris: U(new THREE.Color(a.iris || '#3a2213')) },
    DYN + ' attribute vec4 m1; attribute vec4 m2; attribute vec4 dA; attribute vec4 dB; varying vec4 vM1; varying vec4 vM2; varying vec3 vR;', '#include <begin_vertex>\nvM1=m1; vM2=m2; vR=position; { bool hd=position.y>5.4&&abs(position.x)<.5; transformed+=dA.xyz*2.5e-4*(hd?uFace.x:(position.x>0.?uFace.z:uFace.w))+dB.xyz*2.5e-4*uFace.y; }' + BREATH,
    `varying vec4 vM1; varying vec4 vM2; varying vec3 vR; uniform vec3 uSkin,uHair,uIris; uniform vec2 uGaze; uniform float uBeard,uScalp,uDark; uniform vec4 uArm[2],uUp[2],uLeg[2],uCalf[2]; float gCloth,gWet; bool fine; ${NOISE}`, [
      ['color_fragment', `gCloth=0.; gWet=0.; fine=length(fwidth(vR))<.014; bool eye=vM2.a>.5; vec3 c=uSkin;
      if(eye){ vec3 d=normalize(vM1.xyz*2.-1.); d.xy-=uGaze; float r=length(d.xy); c=mix(vec3(.72,.66,.62),vec3(.55,.36,.32),smoothstep(.55,.95,r)*.6); float an=atan(d.y,d.x); vec3 ir=uIris*(.75+.7*n3(vec3(an*9.,r*6.,1.)))*(1.-.75*smoothstep(.38,.47,r)); c=mix(ir,c,smoothstep(.45,.5,r)); c*=mix(.03,1.,smoothstep(.17,.22,r)); c*=.35+.65*smoothstep(.85,-.1,d.y); gWet=1.; }
      else {
        float mo=n3(vR*7.),fi=fine?n3(vR*42.):.5,po=fine?n3(vR*210.):.5; c*=.9+.14*mo+.08*fi; c=mix(c,c*vec3(1.1,.8,.75),(vM2.r*.55+.12*mo)*(1.-uDark*.55)); c*=1.-vM2.g*.16*(1.-fi*.3);
        c=mix(c,mix(c*vec3(.93,.6,.58),c*vec3(.74,.56,.56),uDark),smoothstep(.22,.5,vM1.r)); c*=.94+.1*po;
        float st=.5,st2=.5; if(fine){st=n3(vR*vec3(330.,120.,330.));st2=n3(vR*vec3(170.,75.,170.)+4.);} float hr=st*.6+st2*.4;
        c=mix(c,uHair*.8,smoothstep(.3,.85,vM1.b*(.5+hr*.9))*min(1.,uBeard*1.1)*.7*(1.-smoothstep(.2,.45,vM1.r)));
        c=mix(c,uHair*.7,smoothstep(.3,.95,vM1.g*(.45+(fine?n3(vR*vec3(260.,110.,150.)):.5)*.95))*.8);
        c=mix(c,uHair*.75,smoothstep(.35,.7,vM1.a*(.7+hr*.6))*uScalp);
        int s=vR.x>0.?0:1; float k=(abs(vR.x)-${REST.sh[0]})*${armDir.x.toFixed(4)}+(vR.y-${REST.sh[1]})*${armDir.y.toFixed(4)}; vec4 q=vec4(0.);
        if(abs(vR.x)>.42&&vR.y>2.6&&vR.y<5.6){ vec4 A=s==0?uArm[0]:uArm[1],W=s==0?uUp[0]:uUp[1]; if(A.a>0.&&k>.48&&k<${(wrK - 0.03).toFixed(3)})q=A; if(W.a>0.&&k<.6)q=W; }
        else if(vR.y<3.2&&abs(vR.x)<1.){ vec4 A=s==0?uLeg[0]:uLeg[1],W=s==0?uCalf[0]:uCalf[1]; if(A.a>0.)q=A; if(W.a>0.&&vR.y<1.6)q=W; }
        if(q.a>0.){ c=q.rgb*(.88+.2*n3(vR*90.)); gCloth=1.; }
        else { vec3 nl=vR; }
      }
      c*=mix(vec3(1.),vec3(vM2.b),.72)+(1.-vM2.b)*vec3(.10,.02,.0)*(1.-gCloth)*c; diffuseColor.rgb=c;`],
      ['roughnessmap_fragment', '#include <roughnessmap_fragment>\nroughnessFactor=gWet>.5?.06:gCloth>.5?.85:clamp(.5+.16*(fine?n3(vR*60.):.5)-.14*vM2.r-.1*smoothstep(.3,.6,vM1.r)+.35*max(vM1.b*uBeard,vM1.a*uScalp),.3,1.);'],
      ['normal_fragment_maps', '#include <normal_fragment_maps>\nif(gWet<.5&&fine){ float e=n3(vR*180.)*.5+n3(vR*420.)*.35+n3(vR*34.)*.6; vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(dFdx(e)*r1+dFdy(e)*r2); normal=normalize(abs(det)*normal+gr*(gCloth>.5?.0012:.0014)); }'],
      // light bleeding through skin: the shadow edge turns warm instead of grey
      ['lights_fragment_end', '#include <lights_fragment_end>\nif(gWet<.5&&gCloth<.5){\n#if NUM_DIR_LIGHTS > 0\nfloat w=dot(normal,directionalLights[0].direction); float b=smoothstep(-.45,.25,w)*(1.-smoothstep(.0,.65,w)); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*b*vec3(.085,.028,.016);\n#endif\n}' + SHAPE],
    ], 'skin');
}

/** Layered strands on the scalp or beard: a stack of thin shells, each keeping only the hair that reaches it. */
export function hairShell(g, sel, len, layers, hid) {
  const s = g.index.array, m = g.attributes.m1, p = g.attributes.position, n = g.attributes.normal, map = new Map(), src = [], tri = []; for (let i = 0; i < s.length; i += 3) { const t = [s[i], s[i + 1], s[i + 2]]; if (t.some((v) => sel(v) > 0.04) && !t.some((v) => v >= H.NB)) for (const v of t) { if (!map.has(v)) { map.set(v, src.length); src.push(v); } tri.push(map.get(v)); } }
  const N = src.length, P = [], NN = [], SI = [], SW = [], K = [], R = [], ix = []; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight.array;
  for (let l = 0; l < layers; l++) { const k = (l + 1) / layers; src.forEach((v) => { const w = sel(v), h = len(p.getX(v), p.getY(v), p.getZ(v), w) * k; const x = p.getX(v), y = p.getY(v), z = p.getZ(v); P.push(x + n.getX(v) * h, y + n.getY(v) * h, z + n.getZ(v) * h); NN.push(n.getX(v), n.getY(v), n.getZ(v)); R.push(x, y, z); K.push(k, w); for (let q = 0; q < 4; q++) { SI.push(si.array[v * 4 + q]); SW.push(sw[v * 4 + q]); } }); for (const t of tri) ix.push(t + l * N); }
  const o = new THREE.BufferGeometry(), at = (q, a, c, z) => o.setAttribute(q, new THREE.BufferAttribute(a, c, z)); at('position', new Float32Array(P), 3); at('normal', new Float32Array(NN), 3); at('rp', new Float32Array(R), 3); at('hk', new Float32Array(K), 2); at('skinIndex', new Uint8Array(SI), 4); at('skinWeight', new Uint8Array(SW), 4, true); o.setIndex(ix); return o;
}
export function hairMaterial(color, env, { freq = 150, curl = 0, cover = 0.5 } = {}) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 0.72, envMap: env, envMapIntensity: 0.4 }), { uH: U(new THREE.Color(color)), uF: U(freq), uCurl: U(curl), uCov: U(cover) },
    'attribute vec3 rp; attribute vec2 hk; varying vec3 vRp; varying vec2 vHk;', '#include <begin_vertex>\nvRp=rp; vHk=hk;', `varying vec3 vRp; varying vec2 vHk; uniform vec3 uH; uniform float uF,uCurl,uCov; ${NOISE}`,
    [['color_fragment', 'vec3 q=vRp*uF; q+=uCurl*(vec3(n3(vRp*48.+vHk.x*2.2),n3(vRp*48.+9.+vHk.x*2.2),n3(vRp*48.+21.))-.5)*uF*.07; float st=n3(q),cl=n3(vRp*uF*.27+3.); float keep=st*.68+cl*.32; float w=smoothstep(.12,.75,vHk.y); if(keep<mix(1.,uCov-.16,w)+vHk.x*vHk.x*.34) discard; diffuseColor.rgb=uH*(.42+.75*vHk.x)*(.7+.65*st);']]);
}

/** Terry headband wrapped around this person's own head. */
export function headband(g) {
  const p = g.attributes.position, n = 56, y0 = H.crown - 0.205, R = new Float32Array(n), cz = H.earZ + 0.03, P = [], N = [], SI = [], SW = [], ix = [], rows = [[-0.068, 0.006], [-0.05, 0.03], [-0.015, 0.038], [0.02, 0.038], [0.05, 0.03], [0.066, 0.004]];
  for (let i = 0; i < H.NB; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i) - cz; if (Math.abs(y - y0 - 0.02 * z) < 0.075 && Math.hypot(x, z) < 0.6) { const a = ((Math.atan2(x, z) / Math.PI / 2 + 1) % 1) * n; for (let k = -2; k <= 2; k++) { const q = (Math.floor(a) + k + n) % n; R[q] = Math.max(R[q], Math.hypot(x, z)); } } }
  const S = R.map((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += R[(i + k + n) % n]; return s / 5; });
  for (let i = 0; i <= n; i++) for (const [h, o] of rows) { const a = ((i % n) + 0.5) / n * Math.PI * 2, r = S[i % n] + o + 0.004, z = Math.cos(a) * r; P.push(Math.sin(a) * r, y0 + h + 0.1 * z, z + cz); N.push(Math.sin(a), h * 8, Math.cos(a)); SI.push(B.head, 0, 0, 0); SW.push(1, 0, 0, 0); }
  const m = rows.length; for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); o.setIndex(ix); return o;
}
const SHOE = '{ float b=position.x>0.?uToe.x:uToe.y,k=b*smoothstep(.2,.42,position.z); vec2 q=position.yz-vec2(.1,.3); transformed.yz=vec2(.1,.3)+vec2(q.x*cos(k)+q.y*sin(k),q.y*cos(k)-q.x*sin(k)); }';
/** kind: how it moves (see MOVE); trim: colour along the openings. Knit grain, soft creases and a faint rim of fuzz. */
export const clothMaterial = (m, scale = 1, { kind = '', dyn = {}, trim = null, crease = 0 } = {}) => patch(m, { ...dyn, ...(trim ? { uTrim: U(trim) } : {}) }, (kind ? DYN : '') + 'varying vec3 vR;' + (trim ? 'attribute float edge; varying float vE;' : ''), '#include <begin_vertex>\nvR=position;' + (trim ? 'vE=edge;' : '') + (kind === 'jersey' ? BREATH : '') + (kind === 'shoe' ? SHOE : ''), `varying vec3 vR; ${trim ? 'varying float vE; uniform vec3 uTrim;' : ''} ${NOISE}
float gE; bool fine;
float crs(vec3 p){ vec3 q=p+vec3(n3(p*2.1),n3(p*1.7+5.),0.)*.5; float a=1.-abs(n3(q*vec3(3.4,2.,3.4)+2.)*2.-1.),b=1.-abs(n3(q*vec3(6.5,3.6,6.5)+9.)*2.-1.); return a*a*.7+b*b*.3; }`, [
  ['color_fragment', '#include <color_fragment>\nfine=length(fwidth(vR))<.014; gE=' + (crease ? 'crs(vR)' : '0.') + ';' + (trim ? 'diffuseColor.rgb=mix(uTrim,diffuseColor.rgb,smoothstep(.05,.06,vE));' : '') + 'diffuseColor.rgb*=.9+.18*(fine?n3(vR*vec3(150.)*' + scale.toFixed(2) + '):.5);' + (crease ? 'diffuseColor.rgb*=.86+.2*gE;' : '')],
  ['normal_fragment_maps', '#include <normal_fragment_maps>\n' + (crease ? `{ float e=gE*${crease.toFixed(4)}+(fine?n3(vR*190.)*.0007:0.); vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); normal=normalize(abs(det)*normal-sign(det)*(dFdx(e)*r1+dFdy(e)*r2)); }` : '')],
  ['lights_fragment_end', '#include <lights_fragment_end>' + SHAPE + (crease ? '\nreflectedLight.directDiffuse+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.16;' : '')],
], kind);

// ---- twist-free helper joints ----
const pA = V(), pB = V(), sA = V(), sB = V(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qr = new THREE.Quaternion(), tw = new THREE.Quaternion(), pv = V(), t1 = V(), t2 = V();
function mid(out, A, C, pivot, k, at) { A.decompose(pA, qA, sA); C.decompose(pB, qB, sB); t1.copy(pivot).applyMatrix4(A); t2.copy(pivot).applyMatrix4(C); t1.lerp(t2, at); qA.slerp(qB, k); out.compose(pA.set(0, 0, 0), qA, sA); pv.copy(pivot).applyMatrix4(out); out.setPosition(t1.sub(pv)); }
/** Parent P, limb L turning about pivot with rest axis ax: keep the swing, drop most of the twist. */
function untwist(out, P, L, pivot, ax, keep) { P.decompose(pA, qA, sA); L.decompose(pB, qB, sB); qr.copy(qA).invert().multiply(qB); const d = qr.x * ax.x + qr.y * ax.y + qr.z * ax.z; tw.set(ax.x * d, ax.y * d, ax.z * d, qr.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); t1.copy(pivot).applyMatrix4(L); const inv = tw.clone().invert(); qr.multiply(inv).multiply(inv.identity().slerp(tw, keep)); qA.multiply(qr); out.compose(pA.set(0, 0, 0), qA, sB); pv.copy(pivot).applyMatrix4(out); out.setPosition(t1.sub(pv)); }
const WA = V(0, 3.95, 0), NK = V(0, 5.5, -0.04), piv = { L: V(...REST.sh), R: V(-REST.sh[0], REST.sh[1], REST.sh[2]), HL: V(...REST.hip), HR: V(-REST.hip[0], REST.hip[1], REST.hip[2]) }, dir = (a, b, s) => V((b[0] - a[0]) * s, b[1] - a[1], b[2] - a[2]).normalize(), axis = { L: dir(REST.sh, REST.elbow, 1), R: dir(REST.sh, REST.elbow, -1), HL: dir(REST.hip, REST.knee, 1), HR: dir(REST.hip, REST.knee, -1) };
export function extend(M) { mid(M[X.waist], M[B.pelvis], M[B.chest], WA, 0.5, 0.5); mid(M[X.neck], M[B.chest], M[B.head], NK, 0.5, 0); for (const s of ['L', 'R']) { untwist(M[X['ua' + s]], M[B.chest], M[B['ua' + s]], piv[s], axis[s], 0.3); untwist(M[X['th' + s]], M[B.pelvis], M[B['th' + s]], piv['H' + s], axis['H' + s], 0.3); } }

/** Soft studio-like reflection of an arena: dark stands, bright ceiling rig, warm floor. */
export function arenaEnv(renderer) {
  const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(100, 50, 100, 0, 15, 0, '#1b1c24', 0.8); box(90, 0.5, 60, 0, -8, 0, '#c89f6c', 0.75); for (const x of [-22, 0, 22]) for (const z of [-20, 0, 20]) box(13, 0.4, 5, x, 32, z, '#fff6e8', 9); box(60, 6, 0.5, 0, 14, -46, '#6b5bb5', 0.9); box(60, 6, 0.5, 0, 14, 46, '#d9b04a', 0.7);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}
