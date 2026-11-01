import { browserDriver,delay,root } from './browser-driver.mjs';
import { mkdir,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const browser=await browserDriver(),output=join(root,'docs/submission/screenshots/redesign-v1');await mkdir(output,{recursive:true});
const stage=process.argv[2]??'final',report={stage,kind:'Isolated desktop WebGL checks and spatial preview; not physical Quest',recordedAt:new Date().toISOString(),checks:[],screenshots:[],physicalQuestValidation:'pending'};
const snap=()=>browser.evaluate('window.AeroLens.snapshot()');
async function action(id){await browser.evaluate(`window.AeroLens.action(${JSON.stringify(id)})`);await browser.waitFor('!window.AeroLens.snapshot().busy');}
async function capture(name){const file='docs/submission/screenshots/redesign-v1/'+name+'.png';await browser.screenshot(join(root,file));report.screenshots.push(file);}
function framed(s){assert.ok(s.engineProjectedCorners.every(p=>Math.abs(p[0])<.98&&Math.abs(p[1])<.98&&p[2]>-1&&p[2]<1),'Engine exceeds usable viewport');}
try{
  await browser.navigate();
  for(const engine of ['turbofan','turbojet','turboprop']){
    await action('engine:'+engine);await delay(1100);const s=await snap();assert.equal(s.activeEngineCount,1);assert.equal(s.presentation.spatialVisible,false);framed(s);await capture(engine);
    await browser.evaluate("document.querySelector('[data-action=play]').click()");await browser.waitFor('window.AeroLens.snapshot().state.playing&&window.AeroLens.snapshot().state.phase>0');
    await action('play');const phase=(await snap()).state.phase;await delay(150);assert.equal((await snap()).state.phase,phase);
    await action('cutaway');assert.equal((await snap()).state.cutaway,true);if(engine==='turbofan')await capture('turbofan-cutaway');
    await browser.evaluate("document.querySelector('[data-component=compressor]').click()");assert.equal((await snap()).selected,'compressor');if(engine==='turbofan')await capture('component');
    await action('separate');await browser.waitFor('window.AeroLens.snapshot().state.separation>.99');await action('separate');await browser.waitFor('window.AeroLens.snapshot().state.separation===0');
    await action('reset');assert.equal((await snap()).selected,null);assert.equal((await snap()).state.cutaway,false);await action('recenter');framed(await snap());
    await action('quality');assert.equal((await snap()).state.quality,'reference');await action('quality');assert.equal((await snap()).state.quality,'mobile');
    report.checks.push({engine,status:'passed',controls:'selection/play/pause/cutaway/separate/reassemble/reset/recenter/detail',snapshot:await snap()});
  }
  for(const [width,height] of [[1280,800],[900,700],[600,800],[390,844]]){await browser.resize(width,height);await delay(350);framed(await snap());
    assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'),true);if(width===390)await capture('small-viewport');}
  await browser.resize(1600,1000);await action('engine:turbofan');await action('preview');assert.equal((await snap()).presentation.spatialVisible,true);await delay(150);await capture('spatial-preview');
  assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('play')"),true);assert.equal((await snap()).state.playing,true);
  await action('preview');assert.equal((await snap()).presentation.spatialVisible,false);await action('reset');
  await action('diagnostics');assert.equal(await browser.evaluate("document.querySelector('#diagnostics-dialog').open"),true);await browser.evaluate("document.querySelector('#connection-details').click()");assert.equal(await browser.evaluate("document.querySelector('#connection-report').hidden"),false);await action('diagnostics:close');
  report.status='passed';report.errors=browser.events.filter(e=>e.method==='Runtime.exceptionThrown');assert.equal(report.errors.length,0);
}catch(error){report.status='failed';report.error=error.stack;await capture('failure');throw error;}
finally{await browser.close();await writeFile(join(root,'docs/evidence/2026-11-01-redesign-'+stage+'.json'),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({stage,status:report.status,engines:report.checks.length,screenshots:report.screenshots.length,physicalQuestValidation:'pending'}));
