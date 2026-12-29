/* 游戏模型与画面分离，浏览器和测试使用同一个入口。 */
(function (root) {
  'use strict'
  const spec=typeof module==='object'?require('../inputs/levels.js'):root.NightInput
  function stage(level){
    const grid=level.grid, w=grid[0].length,h=grid.length
    if(!w||grid.some(row=>row.length!==w||/[^.SKDG9#]/.test(row)))throw Error('地图字符或宽度错误')
    const seq=grid.join('')
    if((seq.match(/S/g)||[]).length!==1||(seq.match(/G/g)||[]).length!==1)throw Error('起终点不唯一')
    const at=seq.indexOf('S')
    return {...level,w,h,initial:{x:at%w,y:Math.floor(at/w),key:false,time:0,dir:'R',finish:false}}
  }
  function step(m,s,dir){
    if(s.finish)return {error:'done'}
    const d=spec.moves[dir]
    if(!Array.isArray(d))return {error:'invalid'}
    const x=s.x+d[0],y=s.y+d[1],tile=m.grid[y]?.[x]
    if(!tile||tile==='#')return {error:'wall'}
    if(tile==='D'&&!s.key)return {error:'door'}
    return {next:{x,y,key:s.key||tile==='K',time:s.time+spec.toll[tile],dir,finish:tile==='G'}}
  }
  // Dijkstra。入队序仅用于同耗时、同步数的稳定决胜。
  function solve(m,unit=false){
    const seen=new Set(),q=[{s:m.initial,path:'',rank:0,order:0}]
    let order=0
    while(q.length){
      q.sort((a,b)=>a.rank-b.rank||a.path.length-b.path.length||a.order-b.order)
      const {s,path,rank}=q.shift(),tag=(s.y*m.w+s.x)*2+Number(s.key)
      if(seen.has(tag))continue
      seen.add(tag)
      if(s.finish)return {cost:s.time,path}
      for(const dir of ['D','R','U','L']){
        const {next}=step(m,s,dir)
        if(next)q.push({s:next,path:path+dir,rank:rank+(unit?1:next.time-s.time),order:++order})
      }
    }
    return null
  }
  function run(m){
    const route=[m.initial],best=solve(m)
    return {
      route,best,
      get now(){return route.at(-1)},
      move(dir){
        if(!best)return 'blocked'
        const change=step(m,this.now,dir)
        if(change.error)return change.error
        route.push(change.next)
        return 'ok'
      },
      undo(){ if(route.length===1||this.now.finish)return false;route.pop();return true },
      reset(){route.length=1}
    }
  }
  function trace(m,path){
    const route=[m.initial]
    for(const dir of path){
      const {next,error}=step(m,route.at(-1),dir)
      if(error)throw Error('非法回放 '+error)
      route.push(next)
    }
    return route
  }
  function atTime(route,time){
    let lo=0,hi=route.length
    while(lo+1<hi){const mid=(lo+hi)>>1;if(route[mid].time<=time)lo=mid;else hi=mid}
    return lo
  }
  const api={stage,step,solve,run,trace,atTime}
  if(typeof module==='object')module.exports=api
  else root.RailEngine=api
})(globalThis)
