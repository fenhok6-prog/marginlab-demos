'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const E=require('./reference/engine.js'),data=require('./inputs/levels.js')
const {stage,trace,solve,step,run,atTime}=E
const check=(cond,msg)=>assert.ok(cond,msg)
const checks=[
  ['DDRRRRUURR',10,'RRRRRR',14],
  ['RRDDLLRRUURRDDRRRRUU',20,'RRDDLLRRUURRRRRR',24],
  ['DDDDDDUURRRRRUUUURRRRR',22,'RRRRRRRDDDDRRRUULUUR',36]
]
// 不调用游戏移动或寻路函数，逐轮松弛两层网格。扫描每个持钥状态的邻格。
function oracle(g){
 const w=g[0].length,h=g.length,S=g.join('').indexOf('S'),G=g.join('').indexOf('G'),n=w*h
 const a=Array(2*n).fill(Infinity);a[S]=0
 for(let pass=0;pass<2*n;pass++){
  let changed=false
  for(let i=0;i<2*n;i++){
   if(!Number.isFinite(a[i]))continue
   const col=i%w,row=Math.floor((i%n)/w)
   for(const [x,y] of [[col-1,row],[col+1,row],[col,row-1],[col,row+1]]){
    const v=g[y]?.[x]; if(!v||v==='#'||(v==='D'&&i<n))continue
    const j=x+y*w+((v==='K'||i>=n)?n:0),d=a[i]+(v==='9'?9:1)
    if(d<a[j]){a[j]=d;changed=true}
   }
  }
  if(!changed)break
 }
 return Math.min(a[G],a[G+n])
}
for(const [i,l] of data.levels.entries()){
 const m=stage(l),[path1,cost1,path2,cost2]=checks[i]
 assert.deepEqual(solve(m),{cost:cost1,path:path1});assert.deepEqual(solve(m,true),{cost:cost2,path:path2})
 assert.equal(oracle(l.grid),cost1)
 for(const route of [path1,path2]){
   const states=trace(m,route),g=run(m)
   for(const [j,k] of [...route].entries()){assert.equal(g.move(k),'ok');assert.deepEqual(g.now,states[j+1]);check(g.now.time>states[j].time)}
   check(g.now.finish);assert.equal(g.move('L'),'done');check(!g.undo())
   for(let t=0;t<=g.now.time+1;t++)assert.equal(atTime(states,t),states.findLastIndex(s=>s.time<=t))
   g.reset();assert.deepEqual(g.route,[m.initial])
 }
 console.log('L'+(i+1),JSON.stringify({optimal:[path1,cost1],fewestSteps:[path2,cost2]}))
}
const first=stage(data.levels[0]),g=run(first)
assert.equal(g.move('L'),'wall');assert.equal(g.move('U'),'wall');assert.equal(g.move('X'),'invalid')
g.move('R');assert.equal(g.move('D'),'wall');assert.equal(g.now.time,1);assert.equal(g.route.length,2)
g.reset();for(const k of 'RRRR')g.move(k)
assert.equal(g.now.time,12);assert.equal(g.move('D'),'door');assert.equal(g.now.time,12)
assert.equal(atTime(g.route,10),2);assert.equal(atTime(g.route,11),3)
g.reset();for(const k of 'DDRR')g.move(k)
check(g.now.key);check(g.undo());check(!g.now.key);assert.equal(g.now.time,3);g.move('R');check(g.now.key)
for(const k of 'RRUDU')assert.equal(g.move(k),'ok')
check(g.now.key);check(!g.now.finish)
assert.deepEqual(solve(stage(data.audits.fork)),{cost:5,path:'RDURR'})
assert.equal(solve(stage(data.audits.blocked)),null);assert.equal(run(stage(data.audits.blocked)).move('R'),'blocked')
assert.throws(()=>stage({grid:['SSG']}));assert.throws(()=>stage({grid:['S.','G']}))
assert.throws(()=>trace(first,'L'));assert.equal(step(first,first.initial,'W').error,'invalid')
console.log('PASS wall, gate, undo, key reuse, restart, replay, lock, fork, no path and invalid input')
// S 与 G 固定在对角。其余四格穷举五种类型，含多把同权限钥匙。
let total=0,blocked=0
for(const a of '.#9KD')for(const b of '.#9KD')for(const d of '.#9KD')for(const e of '.#9KD'){
 const grid=['S'+a+b,d+e+'G'],m=stage({grid}),expect=oracle(grid),found=solve(m)
 assert.equal(found?.cost??Infinity,expect,grid.join('/'))
 if(found){const end=trace(m,found.path).at(-1);check(end.finish);assert.equal(end.time,expect)}
 else blocked++
 total++
}
console.log('PASS exhaustive',JSON.stringify({total,blocked,reachable:total-blocked}))
if(fs.existsSync(path.join(__dirname,'manifest.json')))require('./verify.cjs')
