import {hit} from '../src/broadcast.js';import {ACTORS} from '../src/tracks.js';
for(const a of ACTORS){let p=null;console.log(a.id,a.k.map(([t,u,v])=>{const q=hit(t,u,v);const s=p?Math.hypot(q[0]-p[0],q[2]-p[2])/(t-p[3]):0;p=[...q,t];return `${t}:(${q[0].toFixed(1)},${q[2].toFixed(1)})${s.toFixed(0)}`}).join(' '))}
