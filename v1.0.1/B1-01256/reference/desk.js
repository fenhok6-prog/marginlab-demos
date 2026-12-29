(function(){
'use strict'
const $=id=>document.getElementById(id)
const E=window.RailEngine,T=window.TunnelTiles,A=window.NightInput
const pad=[...document.querySelectorAll('[data-go]')]
const num=t=>String(t).padStart(2,'0')
let map,game,index,box,drag=null,compareRoutes,playing=null
const manual=$('guide'),review=$('review')
const nav=A.levels.map((level,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>'+num(i+1)+'</b>'+level.name
 b.addEventListener('click',()=>{if(i!==index)load(i)})
 $('route').append(b);return b
})
for(const [icon,text] of [['@','检修员'],['#','墙'],['K','钥匙'],['D','门'],['9','施工'],['G','出口']]){
 const group=document.createElement('span'),canvas=document.createElement('canvas')
 canvas.setAttribute('aria-hidden','true');group.append(canvas,text);$('legend').append(group);T.symbol(canvas,icon)
}
function notice(msg,warn=false){$('notice').textContent=msg;$('notice').classList.toggle('warn',warn)}
function load(id){
  index=id
  const demo=typeof id==='string'
  map=E.stage(demo?A.audits[id]:A.levels[id])
  game=E.run(map);drag=null
  nav.forEach((el,i)=>el.setAttribute('aria-current',String(id===i)))
  $('number').textContent=demo?'T':num(id+1);$('name').textContent=map.name
  $('serial').textContent=demo?'测试图':num(id+1)+' / 03'
  $('readgrid').textContent=map.grid.join('\n')+'\nS 起点　K 钥匙　D 门　G 出口　# 墙　9 施工　. 通路'
  $('next').textContent=demo?'返回首关':id===2?'回到首站':'下一站'
  refresh()
  notice(game.best?'向绿色出口出发':'此图无解，请切换关卡',!game.best)
}
function draw(){box=T.draw($('map'),map,game.route,game.route.length-1)}
function refresh(){
  const s=game.now,n=game.route.length-1,done=s.finish
  // Keep the extra time visible after a fast sequence of moves and after undo.
  const extra=s.time-n
  $('hint').textContent=extra ? '施工区比普通路面多用 '+extra+' 分钟' : map.intro
  $('clock').textContent=num(s.time);$('steps').textContent=num(n)
  $('pocket').classList.toggle('full',s.key);$('keyState').textContent=s.key?'已持钥匙':'未持钥匙'
  $('undo').disabled=!n||done
  $('play').hidden=done;$('won').hidden=!done
  pad.forEach(k=>k.disabled=done||!game.best)
  $('map').setAttribute('aria-label',map.name+'，第 '+(s.y+1)+' 行，第 '+(s.x+1)+' 列。'+$('keyState').textContent+'。可点相邻格或使用方向键。')
  draw()
  if(done){
    const gap=s.time-game.best.cost
    notice('检修完成，已抵达出口')
    $('result').textContent=gap?'顺利到站':'最快用时！'
    $('delta').textContent='最优 '+game.best.cost+' 分 · '+game.best.path.length+' 步。'+(gap?'还能省 '+gap+' 分钟。':'你已达到最短用时。')
    $('compare').focus({preventScroll:true})
  }
}
function move(dir){
  if(game.now.finish||manual.open||review.open)return
  const before=game.now,status=game.move(dir)
  if(status!=='ok'){
    notice({door:'门已锁，请先取钥匙',wall:'此处不通，换个方向',blocked:'此图无解，请切换关卡'}[status]||'只能沿四向移动',true);return
  }
  const s=game.now,tile=map.grid[s.y][s.x]
  if(s.key&&!before.key)notice('拿到钥匙，可以穿门了')
  else if(tile==='9')notice('通过施工格　+9 分钟（多用 8 分）',true)
  else if(tile==='D')notice('已开门，钥匙仍然有效')
  else notice('第 '+(s.y+1)+' 行，第 '+(s.x+1)+' 列　+1 分')
  refresh()
}
function undo(){if(game.undo()){refresh();notice('已撤销上一步')}}
function reset(){game.reset();refresh();notice(game.best?'已回到起点':'此图无解，请切换关卡',!game.best)}
$('reset').onclick=reset;$('retry').onclick=reset;$('undo').onclick=undo
$('next').onclick=()=>load(typeof index==='string'?0:(index+1)%3)
pad.forEach(k=>k.addEventListener('click',()=>move(k.dataset.go)))
const keys={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',w:'U',s:'D',a:'L',d:'R'}
window.addEventListener('keydown',e=>{
  if(manual.open||review.open||e.ctrlKey||e.altKey||e.metaKey)return
  const k=e.key.length===1?e.key.toLowerCase():e.key
  if(k==='z'||k==='r'){if(!e.repeat)(k==='r'?reset:undo)();e.preventDefault();return}
  const dir=keys[k]
  if(!dir||game.now.finish)return
  e.preventDefault()
  const el=pad.find(b=>b.dataset.go===dir)
  if(el){el.classList.add('hot');setTimeout(()=>el.classList.remove('hot'),110)}
  move(dir)
})
const board=$('map')
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||game.now.finish)return
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};board.setPointerCapture(e.pointerId)
}
board.onpointercancel=()=>{drag=null}
board.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId||game.now.finish)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null
  if(Math.max(Math.abs(dx),Math.abs(dy))>15){
    move(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'));return
  }
  const bounds=board.getBoundingClientRect()
  const x=Math.floor(((e.clientX-bounds.left)*box.W/bounds.width-box.p)/64)-game.now.x
  const y=Math.floor(((e.clientY-bounds.top)*box.H/bounds.height-box.q)/64)-game.now.y
  if(Math.abs(x)+Math.abs(y)!==1){notice('请点相邻的一格，或滑动移动',true);return}
  move(x?(x<0?'L':'R'):(y<0?'U':'D'))
}
$('manual').onclick=()=>manual.showModal()
for(const id of ['fork','blocked'])$(id).onclick=()=>{manual.close();load(id)}
for(const dialog of [review,manual]){
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
}
function pause(){
  if(playing!==null)clearInterval(playing)
  playing=null;$('toggle').textContent=Number($('seek').value)===Number($('seek').max)?'重播':'播放'
}
function replay(){
 const cursor=Number($('seek').value)
 compareRoutes.forEach((route,i)=>{
    const k=E.atTime(route,cursor),s=route[k],target=i?'gold':'mine'
    T.draw($(target),map,route,k,target)
    const waiting=route[k+1]&&route[k+1].time-s.time>1&&cursor>s.time
    $(target+'Stats').textContent=k+' 步 · '+Math.min(cursor,route.at(-1).time)+' 分'+(s.finish?'　到站':waiting?'　施工中':'')
 })
 $('pos').textContent=cursor+' / '+$('seek').max+' 分'
}
$('compare').onclick=()=>{
  if(!game.now.finish)return
  compareRoutes=[game.route,E.trace(map,game.best.path)]
  const first=game.now.time,opt=game.best.cost
  $('seek').max=first;$('seek').value=first
  $('insight').textContent='你的路线 '+first+' 分，最优路线 '+opt+' 分。拖动时间轴可逐分查看。穿过施工区需 9 分，到达前停在上一格。'
  review.showModal();pause();replay()
}
$('seek').oninput=()=>{pause();replay()}
$('toggle').onclick=()=>{
  if(playing!==null){pause();return}
  const s=$('seek')
  if(s.value===s.max)s.value=0
  replay();$('toggle').textContent='暂停'
  playing=setInterval(()=>{s.value=Number(s.value)+1;replay();if(s.value===s.max)pause()},320)
}
review.addEventListener('close',pause)
window.addEventListener('resize',()=>{draw();if(review.open)replay()})
load(0)
})()
