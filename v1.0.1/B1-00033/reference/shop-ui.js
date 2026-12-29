'use strict'
const api=window.TileStore
const {db}=api
const el=id=>document.getElementById(id)
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const money=fen=>'¥'+(fen/100).toFixed(2).replace(/\.00$/,'')
const img=art=>'<img alt="" draggable="false" src="../inputs/tiles/'+esc(art)+'.svg">'
const btn=(action,text,val='',css='link blue')=>'<button data-do="'+action+'" data-val="'+esc(val)+'" class="'+css+'">'+text+'</button>'
const freight=b=>b.freight?'运费 '+money(b.freight):'免运费'
const labelMode=m=>m==='pin'?'旋转拼花':'正铺'
const storageKey='pin-hua-b100033-v1'
let state=api.initial(),persist=true
function currentSaved(){
  const text=localStorage.getItem(storageKey)
  return text?JSON.parse(text):null
}
try{
  const data=currentSaved()
  if(data){
    if(!Array.isArray(data.orders) || !Array.isArray(data.cart)||!Number.isSafeInteger(data.rev)) throw new Error()
    api.quote(data.cart,data.stock)
    state=data
  }
  localStorage.setItem(storageKey,JSON.stringify(state))
}catch{
  persist=false
  el('storageWarning').hidden=false
}
function sync(){
  if(!persist) return
  let saved
  try {saved=currentSaved()}catch {throw new Error('读取失败，请检查浏览器的本地存储权限')}
  if(!saved || saved.rev!==state.rev) throw new Error('本地方案已变化，请刷新页面核对。当前操作未保存。')
}
function commit(next){
  sync()
  if(persist){
    try{localStorage.setItem(storageKey,JSON.stringify(next))}
    catch{throw new Error('本地存储写入失败，未保存变更，请检查空间')}
  }
  state=next
  el('badge').textContent=state.cart.length
  paintStock()
  calculate()
}
let selected=db.goods[0],size='L',lot=1,mode='straight',turn=0
let editing=null,oldDraft=null,filter='全部',review=null
const panel=el('panel')
const areaInputs=['room','area','waste']
function draft(){
  return {id:selected.id,size,lot,mode,turn,name:el('room').value,area:el('area').value,waste:el('waste').value}
}
function replaceValues(o){
  el('room').value=o.name
  el('area').value=o.area
  el('waste').value=o.waste
}
function loadRoom(o){
  selected=db.goods.find(g=>g.id===o.id)
  size=o.size;lot=o.lot;turn=o.turn;mode=o.mode
  replaceValues(o)
  paint()
}
function tilesHTML(){
  return Array.from({length:16},(_,i)=>{
    const deg=api.angle(Math.floor(i/4),i%4,{mode,turn})
    return '<div class="piece" style="transform:rotate('+deg+'deg)">'+img(selected.art)+'</div>'
  }).join('')
}
function showPattern(){
  el('wall').innerHTML=tilesHTML()
  el('preview').setAttribute('aria-label',selected.name+'，'+labelMode(mode)+'，起铺方向 '+turn*90+' 度')
  el('arrow').textContent=['↑','→','↓','←'][turn]
  el('start').textContent='起铺 '+turn*90+'°'
  for (const m of ['straight','pin']) el(m).setAttribute('aria-pressed',String(mode===m))
}
function paintStock(){
  el('lot').innerHTML=[1,2].map(n=>{
    const key=api.sku(selected.id,size,n)
    const count=state.stock[key]
    return '<option value="'+n+'">'+key+'　'+(count?'余 '+count+' 箱':'已售罄')+'</option>'
  }).join('')
  el('lot').value=lot
}
function paint(){
  document.title=selected.name+' · 拼花小铺'
  el('code').textContent='手作花砖　/　款号 PH–'+selected.id
  el('title').textContent=selected.name
  el('note').textContent=selected.note
  el('price').textContent=money(selected[size][0])
  el('swatches').innerHTML=db.goods.map(g=>'<button data-do="pick" data-val="'+g.id+'" class="swatch" title="'+g.name+'" aria-label="'+g.name+'" aria-pressed="'+(g===selected)+'">'+img(g.art)+'</button>').join('')
  el('sizes').innerHTML=Object.entries(db.sizes).map(([key,v])=>'<button data-do="size" data-val="'+key+'" aria-pressed="'+(key===size)+'">'+v.edge+'×'+v.edge+' cm</button>').join('')
  const spec=db.sizes[size]
  el('coverage').textContent='每箱 '+spec.pack+' 片，覆盖 '+(spec.edge**2*spec.pack/10000).toFixed(2)+' m²，整箱出售'
  el('badge').textContent=state.cart.length
  el('meterTitle').textContent=editing==null?'房间用量':'修改房间'
  el('cancel').hidden=editing==null
  el('addText').textContent=editing==null?'加入购物车':'保存房间修改'
  paintStock()
  showPattern()
  calculate()
}
function warn(message){
  el('error').textContent=message
  el('error').hidden=!message
  el('add').disabled=Boolean(message)
}
function calculate(){
  try{
    const {draft:line,bill}=api.propose(state,draft(),editing)
    const pieces=api.tiles(line)
    const group=bill.groups.find(g=>g.key===api.sku(line.id,line.size,line.lot))
    el('count').textContent='本间 '+pieces+' 片　'+(bill.groups.length>1?'整车 ':'共 ')+bill.boxes+' 箱'
    el('total').textContent=money(bill.total)
    const intro=state.cart.length && editing==null ? '加入后整车' : editing!=null?'修改后整车':'本间'
    const net=Number((line.area/10000).toFixed(4))
    const detail=[intro+'商品 '+money(bill.subtotal)+(bill.freight?' ＋ ':'，')+freight(bill),'本间 '+net+' m²','合箱余 '+group.spare+' 片']
    el('breakdown').innerHTML=detail.map(part=>'<span>'+esc(part)+'</span>').join('')
    warn(bill.missing.length?bill.missing.join('，')+'，请切换色批或调整用量。':'')
  } catch(e){
    el('count').textContent='请检查用量'
    el('total').textContent='—'
    el('breakdown').textContent=''
    warn(e.message)
  }
}
function openPanel(view,title,body){
  panel.dataset.view=view
  el('panelTitle').textContent=title
  el('inside').innerHTML=body+'<p id="notice" class="warning" role="alert" hidden></p>'
  if(!panel.open) panel.showModal()
  panel.scrollTop=0
  panel.querySelector('.close').focus({preventScroll:true})
}
function catalog(){
  const types=['全部','蓝系','绿系','暖系']
  const goods=db.goods.filter(g=>filter==='全部'||filter===g.color)
  openPanel('catalog','选一款花砖',
    '<div class="tabs">'+types.map(t=>'<button class="lineBtn" data-do="filter" data-val="'+t+'" aria-pressed="'+(filter===t)+'">'+t+'</button>').join('')+'</div>'+
    '<div class="catalog">'+goods.map(g=>btn('pick',img(g.art)+g.name+'<small>'+money(Math.min(g.L[0],g.S[0]))+' / 箱起</small>',g.id,'pick')).join('')+'</div>')
}
function example(){
  openPanel('example','套用房间样例','<div class="stack">'+db.rooms.map((r,i)=>btn('preset','<span>'+r.name+'</span><span>'+r.area+' cm²</span>',i,'order row')).join('')+
    '<p class="muted">会替换当前房间的名称、净面积和损耗率。购物车在保存后才会更新。</p></div>')
}
function groupMarkup(bill,edit=false){
  return bill.groups.map(g=>'<section class="group"><div class="entry">'+img(g.art)+
    '<div><h3>'+esc(g.product)+'　'+g.edge+'×'+g.edge+' cm</h3><small>色批 '+esc(g.key)+'　'+g.pack+' 片 / 箱　'+money(g.unit)+' / 箱</small></div></div>'+
    g.rooms.map(l=>'<div class="room"><div><b>'+esc(l.name)+' · '+l.pieces+' 片</b><small>'+l.area+' cm²　损耗 '+l.waste+'%</small><small>'+labelMode(l.mode)+'　起铺 '+l.turn*90+'°</small></div>'+
      (edit?'<div class="inline">'+btn('edit','修改',l.rid)+btn('remove','移除',l.rid)+'</div>':'')+'</div>').join('')+
    '<div class="row"><b>'+g.pieces+' 片合为 '+g.boxes+' 箱</b><b>'+money(g.amount)+'</b></div>'+
    '<small>余 '+g.spare+' 片'+(edit?'　当前库存 '+g.available+' 箱':'')+'</small></section>').join('')
}
function invoice(b){
  return '<div class="stack invoice"><div class="row"><span>商品总额</span>'+money(b.subtotal)+'</div>'+
    '<div class="row"><span>运费</span>'+(b.freight?money(b.freight):'免运费')+'</div>'+
    '<div class="row"><strong>含运合计 · '+b.boxes+' 箱</strong><b>'+money(b.total)+'</b></div></div>'
}
function blank(icon,title,copy){
  return '<div class="blank">'+svg(icon)+'<h3>'+title+'</h3><p class="muted">'+copy+'</p>'+btn('close','继续选砖','','secondary')+'</div>'
}
function cart(){
  review=null
  const b=api.quote(state.cart,state.stock)
  if(!b.boxes) return openPanel('cart','购物车',blank('bag','还没加入房间','挑一款花砖，填好面积就能试算。'))
  const edit=editing!=null
  openPanel('cart','购物车 · '+state.cart.length+' 个房间',
    '<p class="muted">同款同规格同批次合箱。不同批次可能有色差，分开装箱。</p>'+
    groupMarkup(b,true)+invoice(b)+(b.missing.length?'<p class="warning">'+esc(b.missing.join('，'))+'</p>':'')+
    (edit?'<p class="warning">正在修改房间，保存或取消修改后可结账。</p>':'')+
    btn('close',edit?'返回编辑':'继续选砖','','secondary')+
    (edit||b.missing.length?'':btn('checkout','核对订单','','primary')))
}
function checkout(){
  if(editing!=null || !state.cart.length) return cart()
  sync()
  review=state.rev
  const bill=api.quote(state.cart,state.stock)
  openPanel('confirm','核对订单', '<p class="muted">仅模拟下单，不收款、不发货。提交时将重新核对库存。</p>'+
    groupMarkup(bill)+invoice(bill)+
    '<details><summary>模拟库存变动</summary><p class="muted">模拟店员临时挪走一箱或整批。仅影响本次核单，成交只扣实购箱数。</p>'+
    '<label>临时占用<select id="reserve"><option value="">不占用</option>'+bill.groups.map(g=>
      (g.available>1?'<option value="'+esc(g.key)+':1">'+esc(g.key)+' · 占用 1 箱</option>':'')+
      '<option value="'+esc(g.key)+'">'+esc(g.key)+' · 全部 '+g.available+' 箱</option>').join('')+'</select></label></details>'+
    btn('cart','返回购物车','','secondary')+btn('submit','模拟提交订单','','primary'))
}
function orders(){
  const list=state.orders.map(o=>btn('detail','<div><b>'+esc(o.number)+'</b><span class="muted">'+esc(new Date(o.date).toLocaleString('zh-CN',{hour12:false}))+'</span></div><span>'+o.bill.boxes+' 箱　'+money(o.bill.total)+'</span>',o.number,'order row')).join('')
  openPanel('orders','我的订单',list?'<div class="stack"><p class="muted">本机模拟订单，不含真实交易。</p>'+list+'</div>':blank('order','还没有模拟订单','下单后可来这里查找之前的方案。'))
}
function detail(o,done=false){
  openPanel('detail','订单 '+o.number,(done?'<div role="status" class="success">'+svg('tick')+'模拟下单成功，已扣减样例库存</div>':'')+
    '<p class="muted">'+esc(new Date(o.date).toLocaleString('zh-CN',{hour12:false}))+'　仅作演示，无需付款</p>'+groupMarkup(o.bill)+invoice(o.bill)+btn('orders','查看我的订单','','secondary')+btn('close','继续选砖','','primary'))
}
function resetEdit(){
  editing=null
  if(oldDraft){const prev=oldDraft; oldDraft=null; loadRoom(prev)}
}
function showHelp(){
  openPanel('help','测量指南','<div class="help"><h3>先量净面积</h3>'+
  '<p>用厘米量长宽，相乘后扣掉门窗。1 平方米等于 10000 平方厘米。异形区域可以分成矩形，算完相加。试铺图只演示图案，不代表实际面积。</p>'+
  '<h3>按房间留损耗</h3><p>面积乘以损耗系数，除以一片的面积，向上取整到片。例如 24000 cm² 选 20 cm 花砖，零损耗为 60 片，加 8% 为 65 片。</p>'+
  '<h3>按色批凑整箱</h3><p>不同房间可使用同一色批。先分别取整到片，再合并片数凑箱。不同尺寸或不同批次不能合箱。合计 6 箱起免运费。</p>'+
  '<h3>确认起铺方向</h3><p>箭头表示左上第一片的朝向。旋转拼花按顺时针依次转 90°，每四片组成一组。整组可以同时转向。这里的面积估算不包含具体裁切方案。</p></div>'+btn('close','知道了','','secondary'))
}
// After the checkout button is replaced, a second physical click can land on
// a different control at that same point. The revision check protects stock.
let lastPaidClick=null
document.addEventListener('click',e=>{
  if(e.detail && lastPaidClick && e.timeStamp-lastPaidClick.at < 450 &&
    Math.hypot(e.clientX-lastPaidClick.x,e.clientY-lastPaidClick.y)<12) return
  const button=e.target.closest('button[data-do]')
  if(!button || button.disabled || !button.isConnected) return
  const {do:action,val}=button.dataset
  try{
    switch(action){
      case 'pick':
        if(val!==selected.id){selected=db.goods.find(g=>g.id===val);lot=1}
        if(panel.open) panel.close()
        paint()
        document.querySelector('.swatch[aria-pressed=true]').focus({preventScroll:true})
        if(window.innerWidth<=850) el('preview').scrollIntoView({block:'start'})
        break
      case 'size':
        if(val!==size){size=val;lot=1;paint()}
        document.querySelector('#sizes [aria-pressed=true]').focus({preventScroll:true})
        break
      case 'mode': mode=val; showPattern(); break
      case 'rotate': turn=(turn+1)%4; showPattern();break
      case 'expand': openPanel('expand',selected.name+' · '+labelMode(mode)+' '+turn*90+'°','<div class="wall"><div class="tiling">'+tilesHTML()+'</div></div>');break
      case 'help': showHelp();break
      case 'example': example();break
      case 'preset': replaceValues(db.rooms[+val]);calculate();panel.close();break
      case 'catalog': filter='全部';catalog();break
      case 'filter': filter=val;catalog();panel.querySelector('.tabs [aria-pressed=true]').focus();break
      case 'close':panel.close();break
      case 'cart':cart();break
      case 'add': {
        const updating=editing!=null
        const next=api.saveRoom(state,draft(),editing)
        commit(next)
        if(updating) resetEdit()
        else {el('room').value='房间 '+state.serial;calculate()}
        cart()
        break
      }
      case 'edit':{
        const line=state.cart.find(l=>l.rid===+val)
        if(!line) return
        if(editing!=null){
          if(editing!==line.rid) throw new Error('请先返回编辑，保存或取消当前修改，再修改其他房间。')
          panel.close()
          el('room').focus()
          break
        }
        oldDraft=draft()
        editing=line.rid
        panel.close()
        loadRoom(line)
        el('room').focus()
        break
      }
      case 'cancel': resetEdit();break
      case 'remove': {
        if(editing===+val) throw new Error('请先返回编辑，保存或取消当前修改，再移除这个房间。')
        const next=api.remove(state,+val)
        commit(next);cart();break
      }
      case 'checkout': checkout();break
      case 'submit': {
        if(review==null || !panel.open || panel.dataset.view!=='confirm') return
        button.disabled=true
        try{
          sync()
          const [key,amount]=el('reserve').value.split(':')
          const hold=amount?{key,boxes:Number(amount)}:key||null
          const next=api.purchase(state,review,hold)
          commit(next);review=null
          if(e.detail) lastPaidClick={at:e.timeStamp,x:e.clientX,y:e.clientY}
          detail(next.orders[0],true)
        } finally {button.disabled=false}
        break
      }
      case 'orders': orders();break
      case 'detail':detail(state.orders.find(o=>o.number===val));break
    }
  }catch(error){
    if(panel.open){
      el('notice').textContent=error.message
      el('notice').hidden=false
      el('notice').scrollIntoView({block:'center'})
    }else warn(error.message)
  }
})
panel.addEventListener('change',e=>{if(e.target.id==='reserve') el('notice').hidden=true})
panel.addEventListener('close',()=>{if(!panel.open) review=null})
el('lot').addEventListener('change',()=>{lot=+el('lot').value;calculate()})
areaInputs.forEach(id=>el(id).addEventListener('input',calculate))
paint()
