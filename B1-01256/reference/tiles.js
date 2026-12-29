/* 地下检修层像素绘制。所有图块用本文件内的坐标和色板生成。 */
(function(){
'use strict'
const ink='#090e20',night='#121a32',blue='#394978',steel='#7187b2',glint='#bbcafa',mint='#55f8c6',gold='#ffda52'
let c
function rect(x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h)}
function line(points,t,w=2,dash=[]){
  c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.lineWidth=w;c.strokeStyle=t;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function local(x,y,fn){c.save();c.translate(x,y);fn();c.restore()}
function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  rect(x-r,y-r,r*2,r*2,g)
}
function hatch(x,y,w,h,a,b){
  rect(x,y,w,h,a);c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  for(let i=0;i<w+h;i+=14)line([[x+i,y-1],[x+i-h-2,y+h+1]],b,6)
  c.restore()
}
function pipe(x,y,w){
  rect(x,y,w,10,ink);rect(x,y+1,w,6,'#4f6288');rect(x,y+1,w,2,'#7e90ad');rect(x,y+6,w,2,'#283356')
  for(let a=x+17;a<x+w-7;a+=67){rect(a,y-2,8,13,ink);rect(a+1,y-1,5,10,steel);rect(a+3,y+2,2,6,blue)}
}
function surround(W,H,p,q,nw,nh){
  rect(0,0,W,H,ink)
  for(let y=0;y<H;y+=15)for(let x=(y%2?-24:0);x<W;x+=48){
    rect(x,y,46,13,(x+y)%5?'#1a2543':'#222d4f');rect(x,y,46,1,'#32405f')
  }
  // 顶部电缆桥架、悬挂工作灯和警示牌
  pipe(0,3,W);pipe(0,H-16,W)
  for(let i=0;i<3;i++){
    const x=Math.round(W*(i+.5)/3)
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(x-W/5,10);c.quadraticCurveTo(x,65-j*8,x+W/5,9)
      c.strokeStyle=[ink,'#11152a','#52628c'][j];c.lineWidth=j===2?2:4;c.stroke()
    }
    const b=Math.round(Math.min(84,W/6))
    for(const m of [-1,1])rect(x+m*(b/2-8),5,3,23,ink)
    rect(x-b/2-5,21,b+10,15,ink);rect(x-b/2-2,22,b+4,5,'#647a9a')
    rect(x-b/2,28,b,5,'#7fe6fd');rect(x-b/2+4,29,b-8,3,'#e2ffff')
    glow(x,31,b*.72,'#45ceff50')
  }
  for(const x of [5,W-24]){
    rect(x-2,42,22,H-64,ink)
    rect(x,43,17,H-67,blue)
    for(let y=47;y<H-46;y+=48){
      rect(x,y,17,37,'#273451');rect(x+3,y,11,29,'#19263e')
      for(let i=0;i<4;i++)rect(x+4,y+3+i*6,9,2,'#495b83')
      rect(x,y+37,17,3,steel)
    }
    for(const y of [46,H-62]){rect(x+2,y,13,20,ink);rect(x+6,y+4,5,12,'#ff8556');glow(x+8,y+10,17,'#fe824955')}
  }
  const w=nw*64,h=nh*64
  rect(p-7,q-9,w+14,h+18,ink)
  rect(p-5,q-7,w+10,h+14,'#425479');rect(p-4,q-6,w+8,h+12,'#152039')
  rect(p-2,q-3,w+4,h+6,ink)
  for(let x=p;x<p+w-12;x+=32){
    rect(x,q-7,14,2,'#93aed3');rect(x,q+h+5,14,2,'#93aed3')
  }
  for(const x of [p,p+w-64])hatch(x,q+h+11,64,7,'#202942','#e2984e')
  for(let x=p+80;x<p+w-90;x+=24){rect(x,q+h+11,15,7,'#080f1e');rect(x+1,q+h+11,13,2,'#495981')}
}
function wall(seed){
  rect(0,0,64,64,'#10182c')
  rect(1,6,62,57,'#263055');rect(3,50,58,7,'#374371')
  rect(1,0,62,53,'#828fcc');rect(3,3,58,49,'#536598')
  rect(5,5,54,43,'#6170a3');rect(4,47,56,5,'#425481')
  rect(7,7,50,37,'#596995')
  for(const i of [5,55])for(const j of [4,42]){
    rect(i,j+1,4,4,'#354675');rect(i,j,4,2,'#9eadda')
  }
  if(seed%3===1){
    rect(13,13,38,26,'#7b8dbb');rect(13,12,38,25,'#293959')
    for(let y=15;y<=31;y+=5){rect(16,y,32,3,night);rect(16,y,32,1,'#566793')}
  }else{
    rect(14,12,36,25,'#475886');rect(15,13,34,22,'#60719f')
    line([[17,33],[47,15]],'#52638f',4);line([[17,15],[47,33]],'#52638f',4)
  }
  rect(23,55,18,5,'#151d35');rect(26,56,12,2,'#455179')
}
function floor(x,y){
  rect(0,0,64,64,'#131d38');rect(1,1,62,62,(x+y)%2?'#293954':'#28374f')
  rect(2,2,60,60,(x+y)%2?'#23334a':'#202f46')
  for(const i of [6,56])for(const j of [6,56])rect(i,j,2,2,'#465879')
  if((11*x+5*y)%3===0){rect(45,48,7,2,'#2f3d57');rect(39,51,5,2,'#2f3d57')}
}
function sand(){
  rect(2,2,60,60,'#5d352e');rect(5,5,54,54,'#8d472c')
  for(const y of [5,51])hatch(5,y,54,8,'#512a26','#ff9c42')
  rect(19,16,26,32,'#291927');rect(23,19,18,5,'#ffd063');rect(23,20,5,15,'#ffd063')
  rect(24,30,15,5,'#ffd063');rect(36,21,5,21,'#ffd063');rect(23,40,16,5,'#ffd063')
}
function key(){
  glow(32,30,32,'#fcc13358')
  rect(29,11,22,22,ink);rect(20,28,19,11,ink);rect(11,35,19,17,ink)
  for(let i=0;i<20;i+=4)rect(32-i,24+i,8,8,gold)
  rect(14,42,6,10,gold);rect(22,38,6,9,gold)
  rect(30,12,20,19,gold);rect(34,9,12,25,gold);rect(35,15,10,12,ink)
  rect(32,13,4,7,'#fff7ae');rect(36,10,9,4,'#fff7ae')
  rect(11,14,10,2,'#ffea86');rect(15,10,2,10,'#ffea86')
}
function door(open){
  rect(5,4,54,56,ink);rect(8,6,48,50,open?'#275852':'#695090')
  if(open){
    rect(15,8,34,48,night);for(let i=0;i<3;i++)rect(28,18+12*i,8,4,mint)
    rect(9,5,46,4,mint);return
  }
  for(const x of [10,46]){rect(x,7,8,48,'#a887dc');rect(x+2,13,4,37,'#6e5a9e')}
  for(let y=11;y<54;y+=9)rect(18,y,28,4,'#382a5a')
  rect(23,14,18,19,ink);rect(25,16,14,16,'#f5ccff');rect(29,20,6,10,'#382a5a')
  rect(18,24,28,24,ink);rect(20,26,24,19,'#c6a2ff');rect(29,30,6,6,ink);rect(30,35,4,6,ink)
}
function exit(){
  rect(3,3,58,58,'#184446');glow(32,32,39,'#23ffbb40')
  rect(10,9,44,46,'#071d2e');rect(13,11,38,41,'#1c605b')
  for(const x of [10,50])rect(x,9,4,46,mint)
  rect(10,8,44,5,mint);rect(8,53,48,4,mint)
  rect(21,30,21,5,'#d4fff7')
  for(let i=0;i<4;i++)for(const j of [-1,1])rect(39-i*3,30+j*i*3,5,5,'#d4fff7')
}
const cap=[
 '    #####    ',
 '   #ooyo#    ',
 '  #ooyyoo##  ',
 '  #ooyyoow#  ',
 ' #yyooooooo# ',
 ' #rrrrrrrrr# ',
 '  #stt#wwt#  ',
 '  #sstt##t#  ',
 '  ##stttt#   ',
 ' #b#ooooo##  ',
 ' #b#tyyyot#  ',
 ' #b#obbbb##  ',
 '  ##bb#bb#   ',
 '  #nn##nn#   ']
const color={'#':'#101526',o:'#ff853c',r:'#bc472a',y:'#ffdf65',w:'#fffde3',t:'#ffd2a1',s:'#c17d63',b:'#658fde',n:'#324b7f'}
function worker(dir){
  glow(32,33,37,'#ffbb5152');rect(12,53,40,5,'#101a32')
  c.save();if(dir==='L'){c.translate(64,0);c.scale(-1,1)}
  for(let y=0;y<cap.length;y++)for(let x=0;x<cap[y].length;x++)if(cap[y][x]!==' ')rect(6+x*4,2+y*4,4,4,color[cap[y][x]])
  c.restore()
}
function tile(v,has,n){
 if(v==='#')wall(n)
 if(v==='9')sand()
 if(v==='D')door(has)
 if(v==='K'&&!has)key()
 if(v==='G')exit()
 if(v==='S'){
   for(const i of [0,1])for(const j of [0,1]){
     const x=i?48:6,y=j?48:6
     rect(x,y+(j?7:0),10,3,'#80cee9');rect(x+(i?7:0),y,3,10,'#80cee9')
   }
 }
}
function init(canvas,w,h){
  const zoom=Math.min(3,Math.max(1,Math.ceil((canvas.clientWidth||w)*(window.devicePixelRatio||1)/w)))
  if(canvas.width!==w*zoom||canvas.height!==h*zoom){canvas.width=w*zoom;canvas.height=h*zoom}
  c=canvas.getContext('2d');c.setTransform(zoom,0,0,zoom,0,0);c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false
}
function draw(canvas,m,route,end,style='mine'){
  const nx=m.w,ny=m.h,p=32,q=57,W=nx*64+64,H=ny*64+100
  init(canvas,W,H);surround(W,H,p,q,nx,ny)
  const s=route[end],pixel=v=>[p+v.x*64+32,q+v.y*64+32]
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)local(p+64*x,q+64*y,()=>{
    floor(x,y);tile(m.grid[y][x],s.key,x+2*y)
  })
  if(end>0){
    c.save();c.lineJoin='round';c.lineCap='round'
    const points=route.slice(0,end+1).map(pixel)
    line(points,'#0b1b30bc',8)
    line(points,style==='mine'?'#5ff6ff':'#ffe265',4,style==='mine'?[]:[7,10])
    c.restore()
    for(const [x,y] of points.slice(0,-1))rect(x-3,y-3,6,6,style==='mine'?'#aafcff':'#fff3b6')
  }
  local(p+64*s.x,q+64*s.y,()=>worker(s.dir))
  return {p,q,W,H}
}
function symbol(canvas,type){
  init(canvas,64,64)
  if(type==='@')worker('R')
  else tile(type,false,1)
}
window.TunnelTiles={draw,symbol}
})()
