'use strict'
// 默认只复测。可选的 --capture <空目录> 将保存截图，不改动原始证据。
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const folder=process.argv[2]==='--capture'?process.argv[3]:null
if(folder){fs.mkdirSync(folder,{recursive:true});assert.equal(fs.readdirSync(folder).length,0,'Use empty capture directory')}
const URL0=pathToFileURL(path.join(__dirname,'reference/index.html')).href
const routes=['DDRRRRUURR','RRDDLLRRUURRDDRRRRUU','DDDDDDUURRRRRUUUURRRRR']
const keys={R:'ArrowRight',L:'ArrowLeft',U:'ArrowUp',D:'ArrowDown'}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  console.log('Chrome',b.version(),'Playwright',require('playwright/package.json').version,'Node',process.versions.node)
  for(const width of [375,1120,320,820,1440]){
   const small=width<=375
   const ctx=await b.newContext({viewport:{width,height:small?812:840},offline:true,hasTouch:small,deviceScaleFactor:1,reducedMotion:'reduce'})
   const p=await ctx.newPage();p.setDefaultTimeout(4000)
   const faults=[];let net=0
   p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))net++})
   p.on('requestfailed',r=>faults.push('request failed '+r.resourceType()))
   await p.goto(URL0)
   const $=s=>p.locator(s),read=s=>$(s).innerText(),key=k=>p.keyboard.press(k)
   const hit=s=>small?$(s).tap():$(s).click()
   const layout=async()=>{
    const ok=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
     [...document.querySelectorAll('nav button,.legend>span,#clock,#steps,#keyState,#map')].every(el=>{
       const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.1&&el.scrollWidth<=el.clientWidth+1
     }))
    assert.ok(ok,'overflow at '+width)
   }
   const shot=async name=>{if(folder&&(width===375||width===1120))await p.screenshot({path:path.join(folder,name+'-'+width+'.png'),fullPage:true,animations:'disabled'})}
   const walk=async route=>{for(const k of route)await key(keys[k])}
   await layout();await shot('start')
   await key('ArrowUp');assert.match(await read('#notice'),/不通/);assert.equal(await read('#clock'),'00')
   const r=await $('#map').boundingBox(),x=r.x+128*r.width/512,y=r.y+89*r.height/292
   if(small)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
   assert.equal(await read('#steps'),'01')
   await hit('#undo');assert.equal(await read('#steps'),'00')
   const sx=r.x+96*r.width/512
   await p.mouse.move(sx,y);await p.mouse.down();await p.mouse.move(sx,y+50);await p.mouse.up()
   assert.equal(await read('#clock'),'01');assert.match(await $('#map').getAttribute('aria-label'),/第 2 行，第 1 列/)
   await hit('#reset')
   await key('s');await hit('[data-go=D]');await key('d');await key('D')
   assert.equal(await read('#keyState'),'已持钥匙');await key('z');assert.equal(await read('#keyState'),'未持钥匙')
   await hit('#reset');await walk('RR')
   assert.equal(await read('#clock'),'02')
   await key('ArrowRight')
   assert.equal(await read('#clock'),'11')
   assert.match(await read('#notice'),/9 分钟/)
   await key('z')
   assert.equal(await read('#clock'),'02');assert.doesNotMatch(await read('#hint'),/多用/)
   await walk('RRD');assert.match(await read('#hint'),/多用 8 分钟/)
   assert.match(await read('#notice'),/锁/);assert.equal(await read('#clock'),'12')
   await walk('RR');assert.equal(await read('#clock'),'14');assert.equal(await read('#steps'),'06')
   await key('ArrowLeft');await key('z');assert.equal(await read('#clock'),'14')
   await hit('#compare');assert.ok(await $('#review').isVisible())
   assert.match(await read('#mineStats'),/6 步 · 14 分/);assert.match(await read('#goldStats'),/10 步 · 10 分/)
   assert.ok(await $('#review').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   await shot('compare')
   await $('#seek').focus();await key('Home');await key('ArrowRight');await key('ArrowRight');await key('ArrowRight')
   assert.match(await read('#mineStats'),/施工中/);assert.match(await read('#goldStats'),/3 步/)
   for(let t=4;t<=10;t++){
     await key('ArrowRight')
     assert.match(await read('#mineStats'),/^2 步 .*施工中/)
   }
   assert.match(await read('#goldStats'),/10 步 · 10 分.*到站/)
   await key('ArrowRight')
   assert.equal(await read('#mineStats'),'3 步 · 11 分')
   await key('Home');await walk('RRR')
   await hit('#toggle');await p.waitForTimeout(405);await hit('#toggle');const point=await $('#seek').inputValue()
   assert.ok(Number(point)>3);await p.waitForTimeout(355);assert.equal(await $('#seek').inputValue(),point)
   await key('Escape');await hit('#retry');assert.equal(await read('#clock'),'00')
   for(const [i,route] of routes.entries()){
     await layout();await walk(route)
     assert.equal(await read('#clock'),String([10,20,22][i]))
     assert.match(await read('#result'),/最快/);assert.ok(await $('#won').isVisible())
     if(i===2)await shot('depot')
     await hit('#next')
   }
   await hit('#manual');await hit('summary');await hit('#fork')
   await walk('RR');assert.match(await read('#notice'),/锁/);await walk('DURR')
   assert.equal(await read('#clock'),'05');assert.ok(await $('#won').isVisible())
   await hit('#manual');await hit('#blocked');assert.match(await read('#notice'),/无解/)
   await key('d');assert.equal(await read('#steps'),'00')
   await hit('#route button:nth-child(2)');assert.equal(await read('#name'),'检修井')
   await walk('RRR');assert.equal(await read('#clock'),'02');assert.match(await read('#notice'),/锁/)
   await walk('DDLL');assert.equal(await read('#keyState'),'已持钥匙')
   await key('z');assert.equal(await read('#keyState'),'未持钥匙')
   await walk('LRRUURRR');assert.equal(await read('#clock'),'21')
   assert.match(await read('#hint'),/多用 8 分钟/)
   await walk('RRR');assert.equal(await read('#clock'),'24');assert.match(await read('#delta'),/省 4 分钟/)
   await key('r');assert.equal(await read('#clock'),'00');assert.equal(await read('#steps'),'00')
   console.log('PASS',width,'L1 entry 2->11, undo, replay 3..10, arrival 11. L2 door, undo key, direct 24 vs optimal 20.')
   await hit('#route button:first-child');await layout()
   assert.deepEqual(faults,[]);assert.equal(net,0)
   console.log('PASS',width,small?'touch + keyboard':'mouse + keyboard','swipe via pointer L1=10 L2=20 L3=22 fork=5 blocked=0 net='+net,'faults='+faults.length)
   await ctx.close()
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
