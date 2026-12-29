// Independent of the browser. Money in fen, areas in cm², inventory in whole boxes.
(function (root) {
  'use strict'
  const db = typeof module === 'object' ? require('../inputs/shop.js') : root.TileShopInput
  const sku = (id, size, lot) => id + size + '-0' + lot
  function initial() {
    const stock = {}
    for (const g of db.goods) for (const size of Object.keys(db.sizes)) {
      for (const lot of [1,2]) stock[sku(g.id,size,lot)] = g[size][lot]
    }
    return {stock, cart:[], orders:[], serial:1, rev:0}
  }
  function integer(value, min, max, error) {
    if (!/^\d+$/.test(String(value)) || +value < min || +value > max) throw new Error(error)
    return +value
  }
  function normalize(raw) {
    const name = String(raw.name ?? '').trim()
    if (!name || Array.from(name).length>18) throw new Error('房间名请填写 1 到 18 个字符')
    if (!db.goods.some(g=>g.id===raw.id) || !Object.hasOwn(db.sizes,raw.size)) throw new Error('请选择款式与规格')
    const area = integer(raw.area,1,10000000,'净面积请填写 1 到 10000000 的整数')
    const waste = integer(raw.waste,0,30,'损耗率请填写 0 到 30 的整数')
    const lot = integer(raw.lot,1,2,'请选择色批')
    if (!['straight','pin'].includes(raw.mode)) throw new Error('请选择铺法')
    return {name,area,waste,lot,id:raw.id,size:raw.size,mode:raw.mode,turn:integer(raw.turn,0,3,'朝向不合法')}
  }
  function tiles(line) {
    const side = db.sizes[line.size].edge
    return Math.ceil(line.area * (100+line.waste) / (100*side*side))
  }
  function angle(row, col, line) {
    const turn = line.mode === 'pin' ? [[0,1],[3,2]][row%2][col%2] : 0
    return 90*((turn+line.turn)%4)
  }
  function quote(lines, stock) {
    const byBatch = new Map()
    for (const raw of lines) {
      const line=normalize(raw)
      const {id,size,lot}=line
      const item=db.goods.find(g=>g.id===id)
      const key=sku(id,size,lot)
      if (!Number.isSafeInteger(stock[key]) || stock[key]<0) throw new Error('请重新核对库存')
      if(!byBatch.has(key)) byBatch.set(key,{key,product:item.name,art:item.art,edge:db.sizes[size].edge,
        pack:db.sizes[size].pack,unit:item[size][0],available:stock[key],pieces:0,rooms:[]})
      const row=byBatch.get(key)
      const pieces=tiles(line)
      row.pieces+=pieces
      row.rooms.push({...line,rid:raw.rid,pieces})
    }
    const groups = Array.from(byBatch.values())
    let boxes=0,subtotal=0
    const missing=[]
    for(const g of groups){
      g.boxes=Math.ceil(g.pieces/g.pack)
      g.spare=g.boxes*g.pack-g.pieces
      g.amount=g.boxes*g.unit
      g.short=Math.max(0,g.boxes-g.available)
      if(g.short) missing.push(g.key+' 差 '+g.short+' 箱')
      boxes+=g.boxes
      subtotal+=g.amount
    }
    const freight=boxes===0 || boxes>=db.cartonsFree ? 0 : db.freight
    return {groups,boxes,subtotal,freight,total:subtotal+freight,missing}
  }
  function propose(s,raw,rid) {
    const draft={...normalize(raw),rid:rid??s.serial}
    if(rid!=null && !s.cart.some(l=>l.rid===rid)) throw new Error('该房间已移除，请重新选择')
    const cart=rid==null ? [...s.cart,draft] : s.cart.map(l=>l.rid===rid?draft:l)
    return {draft,cart,bill:quote(cart,s.stock)}
  }
  function saveRoom(s,raw,rid) {
    const {cart,bill}=propose(s,raw,rid)
    if(bill.missing.length) throw new Error(bill.missing.join('，'))
    return {...s,cart,serial:s.serial+Number(rid==null),rev:s.rev+1}
  }
  function remove(s,rid) {
    if(!s.cart.some(l=>l.rid===rid)) throw new Error('该房间已移除')
    return {...s,cart:s.cart.filter(l=>l.rid!==rid),rev:s.rev+1}
  }
  function purchase(s, expectedRev, reservation=null, date=new Date()) {
    if(s.rev!==expectedRev || !s.cart.length) throw new Error('该次核单已失效，请回购物车查看')
    const available={...s.stock}
    if(reservation!=null){
      // Temporary holds affect this check only. Deduct the actual sale from
      // the original stock, never from the temporarily reduced snapshot.
      const full=typeof reservation==='string'
      const key=full?reservation:reservation.key
      if(!Object.hasOwn(available,key)) throw new Error('无效色批')
      const held=full?available[key]:integer(reservation.boxes,1,available[key],'占用箱数无效')
      available[key]-=held
    }
    const bill=quote(s.cart,available)
    if(bill.missing.length) throw new Error(bill.missing.join('，')+'。库存有变化，未扣库存，方案已保留。')
    const stock={...s.stock}
    for(const g of bill.groups) stock[g.key]-=g.boxes
    const number='PH-'+String(s.orders.length+1).padStart(5,'0')
    const order={number,date:date.toISOString(),bill}
    return {...s,stock,orders:[order,...s.orders],cart:[],rev:s.rev+1}
  }
  const api={db,sku,initial,normalize,tiles,angle,quote,propose,saveRoom,remove,purchase}
  if(typeof module==='object') module.exports=api
  else root.TileStore=api
})(globalThis)
