// Start the engine in 2005 with only what was known in 2005, let it run, and compare with what really happened.
const E=require('../engine/engine.js'),fs=require('fs');const rd=f=>JSON.parse(fs.readFileSync(__dirname+'/../data/'+f));
const core=rd('core2005.json'),act=rd('actual.json');
function test(params){
const R=E.run(core,{},Object.assign({ai:0,cleanBase:.012},params||{}),{base:2005,start:2100,end:2025,temp0:.95,total0:29.6});
const out={};const at=[14,20];
const add=(k,t,id,pred,real,naive,trend,w)=>{(out[k+t]=out[k+t]||[]).push({id,pred,real,naive,trend,w})};
for(const s of R.S){const a=act[s.c.id];for(const t of at){const pop=s.c.pop[t];
 const last=v=>{if(!v)return null;for(let q=t;q>=t-2;q--)if(v[q]!=null)return[v[q],q];return null};
 const y=last(a.Y);if(y){const real=Math.log(y[0]*1e3/a.popa[y[1]]),y0=Math.log(s.out.ypc[0]);const g=s.c.gp==null?.02:s.c.gp;add('gdp',t,s.c.id,Math.log(s.out.ypc[y[1]]),real,y0,y0+g*y[1],pop)}
 const h=last(a.h);if(h)add('hours',t,s.c.id,s.out.h[h[1]],h[0],s.c.h,null,pop);
 const p=last(a.p3);if(p&&s.c.q[0])add('poverty',t,s.c.id,s.out.p3[p[1]],p[0],s.c.p3,null,pop);
 const c=last(a.co2);if(c)add('co2',t,s.c.id,s.out.co2[c[1]],c[0]/1e3,s.out.co2[0],null,1);
 const S=last(a.S);if(S)add('happy',t,s.c.id,s.out.S[S[1]],S[0]/10,s.c.S,null,pop);}}
const res={};for(const k in out){const v=out[k];const m=f=>v.reduce((a,x)=>a+Math.abs(f(x)-x.real),0)/v.length,W=v.reduce((a,x)=>a+x.w,0),wm=f=>v.reduce((a,x)=>a+x.w*f(x),0)/W;
 res[k]={n:v.length,mae:m(x=>x.pred),naive:m(x=>x.naive),trend:v[0].trend==null?null:m(x=>x.trend),worldPred:wm(x=>x.pred),worldReal:wm(x=>x.real),worldNaive:wm(x=>x.naive)};}
const sum=k=>out[k].reduce((a,x)=>[a[0]+x.pred,a[1]+x.real,a[2]+x.naive],[0,0,0]);res.co2_world2019=sum('co214');res.co2_world2025=sum('co220');
res.usa=Object.fromEntries(Object.keys(out).map(k=>[k,out[k].find(x=>x.id==='USA')]).filter(x=>x[1]).map(([k,x])=>[k,[+x.pred.toFixed(3),+x.real.toFixed(3),+x.naive.toFixed(3)]]));
return {res,out,R};}
module.exports=test;
if(require.main===module){const {res}=test();for(const k in res)console.log(k,JSON.stringify(res[k],(q,v)=>typeof v==='number'?+v.toFixed(3):v));}
