'use strict'
const assert=require('node:assert/strict')
const t=require('./reference/store.js')
const db=require('./inputs/shop.js')
const base={...db.rooms[0],id:'01',size:'L',lot:1,mode:'straight',turn:0}
const r=(area,lot=1,extra={})=>({...base,area,lot,...extra})
const init=t.initial()
function check(name,fn){fn(); console.log('PASS '+name)}
function price(lines,expected){
  const b=t.quote(lines,init.stock)
  assert.deepEqual([b.groups.map(g=>g.pieces),b.boxes,b.subtotal,b.freight,b.total,b.missing],expected)
}
check('A1 empty and exact 24000',()=>{
  price([],[[],0,0,0,0,[]])
  price([base],[[60],5,44500,1800,46300,[]])
})
check('A2 one cm2 changes carton, shortage and shipping',()=>{
  price([r(24001)],[[61],6,53400,0,53400,['01L-01 差 1 箱']])
  price([r(24001,2)],[[61],6,53400,0,53400,[]])
  assert.throws(()=>t.saveRoom(init,r(24001)),/差 1 箱/)
})
check('A3 waste rounding and exact 8 percent',()=>{
  price([r(24000,2,{waste:8})],[[65],6,53400,0,53400,[]])
  assert.equal(t.quote([r(24000,2,{waste:8})],init.stock).groups[0].spare,7)
})
check('A4 per-room ceilings, carton merge, keeping lots and SKUs separate',()=>{
  price([r(1),r(1)],[[2],1,8900,1800,10700,[]])
  price([r(2800),r(2000,1,{turn:3,mode:'pin'})],[[12],1,8900,1800,10700,[]])
  price([r(2800),r(2000,2)],[[7,5],2,17800,1800,19600,[]])
  price([r(2800),r(2000,1,{size:'S'})],[[7,9],2,16100,1800,17900,[]])
  price([r(2800),r(2000,1,{id:'02'})],[[7,5],2,18500,1800,20300,[]])
})
check('A5 room update, shipping restored after removal, no stock reservation in cart',()=>{
  let s=t.saveRoom(init,base)
  assert.throws(()=>t.saveRoom(s,r(1)),/差 1 箱/)
  s=t.saveRoom(s,r(1,2))
  assert.equal(t.quote(s.cart,s.stock).total,53400)
  const edit=t.saveRoom(s,r(800,2),2)
  assert.equal(edit.cart.length,2);assert.equal(edit.cart[1].area,800)
  s=t.remove(edit,2)
  assert.equal(t.quote(s.cart,s.stock).total,46300)
  assert.deepEqual(s.stock,init.stock)
})
check('A6 stock conflict is atomic, failed operation preserves full plan',()=>{
  const s=t.saveRoom(t.saveRoom(init,r(2800)),r(2000,2))
  const old=JSON.stringify(s)
  assert.throws(()=>t.purchase(s,s.rev,'01L-02'),/01L-02 差 1 箱/)
  assert.equal(JSON.stringify(s),old)
  const sold={...s,stock:{...s.stock,'01L-02':0}}
  assert.throws(()=>t.purchase(sold,s.rev),/差 1 箱/)
  assert.equal(sold.stock['01L-01'],5)
  const completed=t.purchase(s,s.rev,null,new Date(0))
  assert.equal(completed.stock['01L-01'],4)
  assert.equal(completed.stock['01L-02'],11)
  assert.equal(completed.cart.length,0)
  assert.equal(completed.orders[0].bill.total,19600)
  assert.equal(completed.orders[0].number,'PH-00001')
  assert.throws(()=>t.purchase(completed,s.rev),/失效/)
  const more=t.saveRoom(completed,r(1))
  assert.throws(()=>t.purchase(more,s.rev),/失效/)
  assert.equal(more.orders.length,1)
  assert.equal(more.stock['01L-01'],4)
  const end=t.purchase(more,more.rev)
  assert.equal(end.orders[1].bill.total,19600)
  assert.equal(end.orders[0].number,'PH-00002')
})
check('A7 reject malformed input, sold-out variant and bad edits',()=>{
  for(const value of [0,-1,'',' ','10000001','1.3','2e2','+5',NaN,Infinity]) assert.throws(()=>t.normalize(r(value)),/净面积/)
  for(const waste of [-1,31,'',1.5]) assert.throws(()=>t.normalize({...base,waste}),/损耗率/)
  for(const name of [' ','','长'.repeat(19)]) assert.throws(()=>t.normalize({...base,name}),/房间名/)
  assert.throws(()=>t.normalize({...base,id:'07'}))
  assert.throws(()=>t.normalize({...base,size:'__proto__'}))
  assert.throws(()=>t.saveRoom(init,r(1,2,{id:'03',size:'S'})),/差 1 箱/)
  assert.throws(()=>t.saveRoom(init,base,12),/移除/)
})
check('A8 orientation and four-way repeat',()=>{
  for (let turn=0;turn<4;turn++) for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    assert.equal(t.angle(i,j,{mode:'straight',turn}),turn*90)
    const theta=[0,90,270,180][(i%2)*2+j%2]
    assert.equal(t.angle(i,j,{mode:'pin',turn}),(theta+turn*90)%360)
  }
})
// Independent integer reference: quotient + nonzero remainder, no floating ceiling.
check('A9 full range sample with integer oracle',()=>{
  const ceil=(x,y)=>Number(x/y+(x%y===0n?0n:1n))
  let n=0
  for(const g of db.goods) for(const size of ['S','L']) for(const lot of [1,2]){
    const [edge,pack]=size==='L'?[20,12]:[15,16]
    const cap=edge*edge*pack
    for(const area of [1,edge*edge-1,edge*edge,edge*edge+1,cap-1,cap,cap+1,cap*5,cap*5+1,cap*6,cap*6+1,9999999,10000000]){
      for(let waste=0;waste<=30;waste++){
        const pieces=ceil(BigInt(area)*BigInt(100+waste),BigInt(100*edge*edge))
        const boxes=ceil(BigInt(pieces),BigInt(pack))
        const b=t.quote([r(area,lot,{waste,id:g.id,size})],init.stock)
        const x=b.groups[0]
        assert.deepEqual([x.pieces,b.boxes,x.spare,x.short,b.total],
          [pieces,boxes,boxes*pack-pieces,Math.max(0,boxes-g[size][lot]),boxes*g[size][0]+(boxes>=6?0:1800)])
        n++
      }
    }
  }
  console.log(n+' combinations checked, exact cartons and fen')
})
// Validate both outcomes of a one-box reservation during order confirmation.
check('A10 temporary one-box hold and no hidden inventory deduction',()=>{
  const s=t.saveRoom(t.saveRoom(init,base),r(1,2))
  const snapshot=structuredClone(s)
  assert.throws(()=>t.purchase(s,s.rev,{key:'01L-01',boxes:1}),/01L-01 差 1 箱/)
  for(const boxes of [-1,0,1.5,13])assert.throws(()=>t.purchase(s,s.rev,{key:'01L-02',boxes}),/占用箱数/)
  assert.deepEqual(s,snapshot)
  const done=t.purchase(s,s.rev,{key:'01L-02',boxes:1})
  assert.equal(done.orders[0].bill.total,53400)
  assert.equal(done.stock['01L-01'],0)
  assert.equal(done.stock['01L-02'],11)
  assert.equal(done.orders[0].bill.groups[1].available,11)
  assert.deepEqual(s,snapshot)
})
console.log('All tests passed.')
