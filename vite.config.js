import fs from 'fs';
// Dev server only: lets the local tools/pose.html page store joint coordinates in tools/data/.
export default { base: './', server: { host: 'localhost' }, plugins: [{ name: 'save-joints', apply: 'serve', configureServer(s) { s.middlewares.use('/__save', (q, r) => { const n = (q.url || '').replace(/[^a-z0-9_-]/gi, ''); if (q.method !== 'POST' || !n || q.headers.origin !== 'http://localhost:5178') { r.statusCode = 400; return r.end(); } let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { fs.writeFileSync(`tools/data/${n}.json`, b); r.end('ok'); }); }); } }] };
