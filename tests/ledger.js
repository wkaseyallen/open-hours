// node tests/ledger.js [runs] : writes down what the model expects under today's rules, with 8-in-10 ranges, so that anyone can score it later. Output: data/ledger.json
const E=require('../engine/engine.js'),fs=require('fs'),core=require('../data/core2025.json'),N=+(process.argv[2]||300),YR=[2027,2028,2029,2030,2031,2036];
// what is written down: key, how to read it from a run, decimals
const M=[['gdp',(o,t)=>o.ypc[t]/o.ypc[1]*100-100,1],['p3',(o,t)=>o.p3[t],2],['h',(o,t)=>o.h[t],1],['co2',(o,t)=>o.co2pc[t],2]];
const mid=E.run(core,{}),rnd=E.rng(20261224),V=core.map(()=>M.map(()=>YR.map(()=>[])));
for(let i=0;i<N;i++){const r=E.run(core,{},E.draw(rnd),{target:11});core.forEach((c,k)=>M.forEach((m,j)=>YR.forEach((y,q)=>V[k][j][q].push(m[1](r.S[k].out,y-2025)))))}
const at=(a,p)=>{a.sort((x,y)=>x-y);const i=p*(a.length-1),f=Math.floor(i);return a[f]+(a[Math.min(a.length-1,f+1)]-a[f])*(i-f)};
const R={};core.forEach((c,k)=>{R[c.id]=M.map((m,j)=>YR.map((y,q)=>{const d=m[2],w=m[1](mid.S[k].out,y-2025),a=V[k][j][q];return [Math.min(w,at(a,.1)),w,Math.max(w,at(a,.9))].map(v=>+v.toFixed(d))}))});
fs.writeFileSync(__dirname+'/../data/ledger.json',JSON.stringify({version:E.version,written:'2026-12-24',rules:"today's",runs:N,range:'8 in 10',years:YR,keys:M.map(m=>m[0]),places:R}));
for(const id of ['USA','IND','DEU','NGA'])console.log(id,JSON.stringify(R[id].map(x=>x[4])));
