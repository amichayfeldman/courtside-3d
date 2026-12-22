// usage: node tools/ed.mjs file <<< JSON [[old,new],...]
import fs from 'fs';const f=process.argv[2];let s=fs.readFileSync(f,'utf8');for(const [a,b] of JSON.parse(fs.readFileSync(0,'utf8'))){const n=s.split(a).length-1;if(n!==1){console.error('MATCH',n,a.slice(0,80));process.exit(1)}s=s.replace(a,()=>b)}fs.writeFileSync(f,s);console.log('ok',f)
