// Dev helper for close-up checks: import('/tools/shots.js') in the app page, then await shots([['P43', 4.2, -20, 7]], 4)
const A = window.__app, cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;z-index:99;width:100%;height:100%;object-fit:contain;background:#111';
window.at3 = (id, t, ang, dist = 9, fov = 48, h = 5, up = 0.3) => { A.still(t, 'Overhead'); const q = A.players.by[id].at(t).pel, a = ang * Math.PI / 180, g = A.goal, c = A.camera; g.p.set(q.x + Math.sin(a) * dist, h, q.z + Math.cos(a) * dist); g.yaw = a; g.pitch = Math.atan2(q.y + up - h, dist); g.fov = fov; c.position.copy(g.p); c.rotation.set(g.pitch, g.yaw, 0); c.fov = fov; A.render(1); };
// views: [id, t, angle, distance, fov, camera height, aim above the hips]; f(i) may also be a broadcast crop [id, t, 'cam', size]
window.shots = async (list, cols = 4, W = 320, H = 400) => {
  cv.remove(); cv.width = cols * W; cv.height = Math.ceil(list.length / cols) * H; const g = cv.getContext('2d'), gl = document.querySelector('#c');
  for (let i = 0; i < list.length; i++) { const v = list[i], X = (i % cols) * W, Y = Math.floor(i / cols) * H; let sx, sy, s;
    if (v[2] === 'cam') { A.setMode('broadcast'); A.still(v[1], 'Broadcast'); const p = A.players.by[v[0]].at(v[1]).pel.clone().project(A.camera); s = (v[3] || 0.3) * gl.height; sx = (p.x + 1) / 2 * gl.width; sy = (1 - p.y) / 2 * gl.height; } else { at3(...v); s = gl.height; sx = gl.width / 2; sy = gl.height / 2; }
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.drawImage(gl, sx - s * W / H / 2, sy - s / 2, s * W / H, s, X, Y, W, H); g.fillStyle = '#ff0'; g.font = 'bold 15px sans-serif'; g.fillText(v[0] + ' ' + v[1], X + 6, Y + 18); g.restore(); }
  document.body.append(cv); return list.length;
};
// the footage crop above the same crop of the render: await pairs([['P43', 12], ['L5', 63]])
window.pairs = async (list, cols = 8, W = 160) => {
  const IDS = ['L77', 'P13', 'L5', 'P40', 'P2', 'P43', 'P23', 'L12', 'L4', 'L15', 'R34', 'Rfar', 'warm'], B = await (await fetch('/tools/data/boxes.json')).json(), gl = document.querySelector('#c');
  cv.remove(); cv.width = cols * W; cv.height = Math.ceil(list.length / cols) * W * 2; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (let i = 0; i < list.length; i++) { const [id, f] = list[i], X = (i % cols) * W, Y = Math.floor(i / cols) * W * 2, k = IDS.indexOf(id), im = new Image(); im.src = `/tools/data/sheets/${String(f - f % 2).padStart(2, '0')}.jpg`; await im.decode();
    g.drawImage(im, (k % 7) * 180, ((f % 2) * 2 + Math.floor(k / 7)) * 180, 180, 180, X, Y, W, W);
    const t = Math.min(4.99, f / 15 + 0.004), s = Math.min(t * 5, 24.999), a = Math.floor(s), b = B[id][a].map((u, n) => u + (B[id][a + 1][n] - u) * (s - a)), q = gl.width / 1280; A.setMode('broadcast'); A.still(t, 'Broadcast'); g.drawImage(gl, b[0] * q, b[1] * q, b[2] * q, b[2] * q, X, Y + W, W, W);
    g.fillStyle = '#ff0'; g.font = 'bold 13px sans-serif'; g.fillText(id + ' ' + f, X + 4, Y + 14); g.strokeRect(X, Y, W, W * 2); }
  document.body.append(cv); return list.length;
};
