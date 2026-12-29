'use strict';
const assert = require('node:assert/strict');
const {shoot,inside,defaults,rim,radius,ball,g}=require('./reference/flight.js');
const params=require('./inputs/parameters.json');
const analytic=require('./inputs/vacuum.cjs');
const limits=params.constants;
assert.deepEqual([defaults.h,defaults.distance,rim,radius,ball,g],
  [limits.releaseHeight_m,limits.rimDistance_m,limits.rimHeight_m,limits.innerRadius_m,limits.ballRadius_m,limits.g_m_s2]);
for (const control of params.controls)assert.equal(defaults[control.key],control.initial);
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol, a+' differs from '+b);
const errors={peak_m:0,time_s:0,range_m:0,descendingX_m:0};
const record=(field,delta)=>{errors[field]=Math.max(errors[field],Math.abs(delta));};
let down=0,missing=0;
for(const r of analytic){
  const q=shoot({speed:r.speed,angle:r.angle,h:r.h,k:0});
  record('peak_m',q.top.y-r.top);
  record('time_s',q.ground.t-r.time);
  record('range_m',q.ground.x-r.range);
  if(r.descendingX===null){assert.equal(q.crossing,null);missing++;}
  else{
    assert.ok(q.crossing.vy<0);
    record('descendingX_m',q.crossing.x-r.descendingX);
    down++;
  }
}
assert.equal(analytic.length,80);
for(const v of Object.values(errors))assert.ok(v<1e-8);
console.log('R3.1 vacuum',JSON.stringify({total:analytic.length,down,missing,maxErrors:errors}));
const drag=[120,240,480].map(hz=>shoot({speed:8,dt:1/hz}).crossing.x);
const delta=Math.abs(drag[2]-drag[0]);
assert.ok(delta<1e-6);
console.log('R3.2 drag',JSON.stringify({hz:[120,240,480],crossingX_m:drag,delta_m:delta}));
const q=shoot();
const edges=[];
for(const cm of params.boundaryOffsets_cm){
  const offset=cm/100;
  const c=shoot({distance:q.crossing.x-offset}).crossing;
  close(c.offset,offset,1e-12);
  assert.equal(c.clear,Math.abs(cm)<=10.5);
  assert.equal(inside(offset),c.clear);
  edges.push([cm,c.clear]);
}
assert.equal(shoot({angle:15}).crossing,null);
assert.equal(shoot({speed:3}).crossing,null);
assert.equal(shoot({speed:Math.sqrt(19.62),angle:90,k:0}).crossing,null);
assert.ok(shoot({speed:Math.sqrt(19.62)+0.00001,angle:90,k:0}).crossing.vy<0);
console.log('R3.3 boundary',JSON.stringify({offsetCm:edges,lowArc:'no crossing'}));
for(const [speed,x,clear] of [[7.5,4.245534,false],[7.8,4.657758,true],[8,4.936319,false]]){
  const c=shoot({speed}).crossing;
  close(c.x,x,5e-7);
  assert.equal(c.clear,clear);
  console.log('R3.4 speed='+speed+' x='+c.x.toFixed(9)+' offsetCm='+(100*c.offset).toFixed(4)+' clear='+c.clear);
}
const distances=[-4,0,4].map(wind=>shoot({wind}).ground.x);
assert.ok(distances[0]<distances[1]&&distances[1]<distances[2]);
assert.equal(shoot({k:0,wind:-5}).ground.x,shoot({k:0,wind:5}).ground.x);
console.log('R3.5 wind',JSON.stringify({winds:[-4,0,4],range_m:distances}));
let checks=0;
for(const speed of [5,7.8,11])for(const angle of [15,51,80])
 for(const wind of [-5,0,5])for(const k of [0,0.018,0.04]){
   const r=shoot({speed,angle,wind,k});
   assert.ok(r.top.y>=defaults.h&&r.ground.t>0);
   if(r.crossing){assert.ok(r.top.t<r.crossing.t);close(r.sample(r.crossing.t).y,rim,1e-9);}
   for(let n=0;n<=100;n++){
     const p=r.sample(r.ground.t*n/100);
     assert.ok(Object.values(p).every(Number.isFinite)&&p.y>=-1e-10);
   }
   assert.equal(r.sample(99).y,0);
   checks++;
 }
assert.throws(()=>shoot({dt:0}),RangeError);
console.log('R3.6 bounded grid',checks,'runs with 101 samples each');
console.log('PASS');
