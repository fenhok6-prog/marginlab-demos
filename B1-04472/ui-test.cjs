'use strict';
// Optional browser evidence recorder. Requires existing Playwright + Chrome.
// Writes only to a fresh output directory outside this project.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const params=require('./inputs/parameters.json');
const output=process.argv[2]&&path.resolve(process.argv[2]);
if(output){
  const rel=path.relative(__dirname,output);
  assert.ok(rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'Choose an external directory');
  fs.mkdirSync(output,{recursive:false});
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    console.log('Node '+process.version+' / '+process.platform+' '+process.arch+' / Chrome '+browser.version()+' / Playwright '+require('playwright/package.json').version);
    for(const [width,height] of [[375,850],[1120,915]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true});
      const errors=[],requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url());});
      await page.goto(pathToFileURL(path.join(__dirname,'reference','index.html')).href);
      await page.locator('#zone').waitFor();
      const el=id=>page.locator('#'+id);
      const text=id=>el(id).textContent();
      const seconds=async()=>parseFloat(await text('clock'));
      const click=id=>el(id).click();
      async function set(id,n){
        await el(id).evaluate((node,v)=>{
          node.value=String(v);node.dispatchEvent(new Event('input',{bubbles:true}));
        },n);
      }
      for(const c of params.controls){
        const values=await el(c.key).evaluate(n=>[n.min,n.max,n.step,n.value].map(Number));
        assert.deepEqual(values,[c.min,c.max,c.step,c.initial]);
      }
      assert.equal(await text('zone'),'落入窗口');
      assert.equal(await text('gap'),'+5.78 cm');
      assert.equal(await text('cross'),'x = 4.657758 m');
      const bounds=await page.evaluate(()=>{
        const boxes=[...document.querySelectorAll('canvas,.ribbon,.metrics,.transport,.controls')].map(n=>n.getBoundingClientRect());
        return {noOverflow:document.documentElement.scrollWidth<=innerWidth,
          separated:boxes.every((a,i)=>boxes.slice(i+1).every(b=>
            a.bottom<=b.top+.1||b.bottom<=a.top+.1||a.right<=b.left+.1||b.right<=a.left+.1))};
      });
      assert.ok(bounds.noOverflow&&bounds.separated);
      if(output)await page.screenshot({path:path.join(output,'court-'+width+'.png'),fullPage:true});
      const snapshot=()=>page.locator('canvas').evaluate(c=>c.toDataURL());
      const before=await snapshot();
      await click('ref');
      assert.ok(!await el('ghost').isVisible());
      assert.ok(before!==await snapshot());
      assert.equal(await text('gap'),'+5.78 cm');
      await click('ref');
      assert.ok(before===await snapshot());
      console.log(width,'R1 chart, controls, no overlap, dashed overlay toggle PASS');
      await el('speed').press('ArrowRight');
      for(let j=1;j<4;j++)await el('speed').press('ArrowRight');
      assert.equal(await text('zone'),'偏长');assert.equal(await text('gap'),'+33.63 cm');
      await set('speed',7.5);assert.equal(await text('zone'),'偏短');
      await set('angle',15);assert.equal(await text('zone'),'未达篮圈高度');
      assert.equal(await text('gap'),'');assert.equal(await text('cross'),'无下行交点');
      await click('reset');
      await set('wind',-5);assert.equal(await text('zone'),'偏短');
      await set('k',0);assert.equal(await text('cross'),'x = 5.103814 m');
      await click('reset');
      console.log(width,'R2 controls, long, short, below rim, wind and zero drag PASS');
      const measure=()=>page.evaluate(async()=>{
        const frame=()=>new Promise(resolve=>requestAnimationFrame(t=>resolve([t,parseFloat(document.querySelector('#clock').textContent)])));
        const start=await frame();let end;
        do {end=await frame();} while(end[0]-start[0]<180);
        return 1000*(end[1]-start[1])/(end[0]-start[0]);
      });
      await click('go');
      const nominal=await measure();
      assert.ok(Math.abs(nominal-1)<.015);
      await page.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
      });
      assert.equal(await text('go'),'继续');
      console.log(width,'R2 normal ratio',nominal.toFixed(4),'simulated visibilitychange pause PASS');
      await click('reset');await click('slow');await click('go');
      const ratio=await measure();
      assert.ok(Math.abs(ratio-.25)<.015);
      console.log(width,'R2 slow ratio',ratio.toFixed(4));
      await page.waitForFunction(()=>parseFloat(document.querySelector('#clock').textContent)>0.055);
      await click('go');
      assert.equal(await text('go'),'继续');
      const frozen=await seconds(),freezeImage=await snapshot();
      await page.waitForTimeout(230);
      assert.ok(frozen>0&&frozen<1);
      assert.equal(await seconds(),frozen);assert.ok(await snapshot()===freezeImage);
      await click('go');
      await page.waitForFunction(x=>parseFloat(document.querySelector('#clock').textContent)>x,frozen);
      await set('wind',1.2);
      assert.equal(await seconds(),0);assert.equal(await text('go'),'投一次');
      await page.waitForTimeout(100);assert.equal(await seconds(),0);
      await set('seek',500);assert.ok(await seconds()>0);
      await click('ref');await click('reset');
      assert.ok(await el('ref').isChecked()&&!await el('slow').isChecked());
      for(const c of params.controls) assert.equal(+await el(c.key).inputValue(),c.initial);
      assert.equal(await seconds(),0);assert.equal(await text('time'),'1.496 s');
      await set('seek',990);await click('go');
      await page.getByRole('button',{name:'再投一次'}).waitFor({timeout:3500});
      assert.equal(await seconds(),1.496);
      await click('go');await click('reset');
      assert.equal(await text('go'),'投一次');assert.equal(await seconds(),0);
      assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
      console.log(width,'R2 pause frozen for 230ms at '+frozen+'s, resume, change during slow play, seek, replay, reset PASS');
      console.log(width,'R4 offline, 0 external requests, 0 page errors PASS');
      await page.close();
    }
  }finally{await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
