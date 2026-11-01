import { browserDriver,delay,root } from './browser-driver.mjs';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const captureFolder='docs/submission/screenshots/bench-presentation-v2/inspection';
const browser=await browserDriver(),output=join(root,captureFolder);await mkdir(output,{recursive:true});
const stage=process.argv[2]??'final',report={stage,kind:'Isolated desktop WebGL checks and spatial preview; not physical Quest',recordedAt:new Date().toISOString(),checks:[],screenshots:[],physicalQuestValidation:'pending'};
const snap=()=>browser.evaluate('window.AeroLens.snapshot()');
async function action(id){await browser.evaluate(`window.AeroLens.action(${JSON.stringify(id)})`);await browser.waitFor('!window.AeroLens.snapshot().busy');}
async function capture(name){const file=captureFolder+'/'+name+'.png';await browser.screenshot(join(root,file));report.screenshots.push(file);}
function framed(s){assert.ok(s.engineProjectedCorners.every(p=>Math.abs(p[0])<.98&&Math.abs(p[1])<.98&&p[2]>-1&&p[2]<1),'Engine exceeds usable viewport');}
try{
  await browser.navigate();
  for(const engine of ['turbofan','turbojet','turboprop']){
    await action('engine:'+engine);await delay(1100);const s=await snap();assert.equal(s.activeEngineCount,1);assert.equal(s.presentation.spatialVisible,false);framed(s);await capture(engine);
    await browser.evaluate("document.querySelector('[data-action=play]').click()");await browser.waitFor('window.AeroLens.snapshot().state.playing&&window.AeroLens.snapshot().state.phase>0');
    await action('play');const phase=(await snap()).state.phase;await delay(150);assert.equal((await snap()).state.phase,phase);
    await action('cutaway');assert.equal((await snap()).state.cutaway,true);if(engine==='turbofan')await capture('turbofan-cutaway');
    await browser.evaluate("document.querySelector('[data-component=compressor]').click()");assert.equal((await snap()).selected,'compressor');if(engine==='turbofan')await capture('component');
    await action('separate');await browser.waitFor('window.AeroLens.snapshot().state.separation>.99');framed(await snap());await action('separate');await browser.waitFor('window.AeroLens.snapshot().state.separation===0');
    await action('reset');assert.equal((await snap()).selected,null);assert.equal((await snap()).state.cutaway,false);await action('recenter');framed(await snap());
    await action('quality');assert.equal((await snap()).state.quality,'reference');await action('quality');assert.equal((await snap()).state.quality,'mobile');
    if(stage==='final'||stage==='stage-c'){
      await browser.evaluate("document.querySelector('#start-tour').click()");let lesson=(await snap()).lesson;assert.equal(lesson.index,0);assert.equal(await browser.evaluate("document.querySelector('[data-action=\"tour:prev\"]').disabled"),true);
      const pose=(await snap()).cameraPosition;await action('tour:prev');assert.equal((await snap()).lesson.index,0);
      // OrbitControls' spherical round-trip changes doubles by ~4e-16 m even
      // when stationary. Reject displacement above 1 nanometre, not round-off.
      for(let index=1;index<5;index++){await action('tour:next');const s=await snap();assert.equal(s.lesson.index,index);assert.deepEqual(s.highlighted,s.lesson.parts);assert.ok(Math.hypot(...s.cameraPosition.map((v,i)=>v-pose[i]))<1e-9,'Tour moved the desktop camera');assert.equal(await browser.evaluate("document.querySelector('#component-name').textContent"),s.lesson.title);if(engine==='turbofan'&&index===3)await capture('guided-tour');}
      await action('tour:next');assert.equal((await snap()).lesson.index,4);await action('tour:prev');assert.equal((await snap()).lesson.index,3);await action('tour:exit');assert.equal((await snap()).lesson,null);assert.equal((await snap()).selected,null);
      await action('tour:start');await action('cutaway');assert.equal((await snap()).lesson,null);await action('tour:start');await action('reset');assert.equal((await snap()).lesson,null);assert.deepEqual((await snap()).highlighted,[]);
      const textureUpdates=(await snap()).panelTextureUpdates;await delay(1200);assert.equal((await snap()).panelTextureUpdates,textureUpdates,'Hidden spatial canvas must not redraw');
    }
    report.checks.push({engine,status:'passed',controls:'selection/play/pause/cutaway/separate/reassemble/reset/recenter/detail',snapshot:await snap()});
  }
  if(stage==='final'||stage==='stage-c'){await action('tour:start');await action('engine:turbojet');assert.equal((await snap()).lesson,null);assert.equal((await snap()).selected,null);assert.deepEqual((await snap()).highlighted,[]);assert.match(await browser.evaluate("document.querySelector('#component-description').textContent"),/Select a component/);await action('engine:turboprop');}
  for(const [width,height] of [[1280,800],[900,700],[600,800],[390,844]]){await browser.resize(width,height);await delay(350);framed(await snap());
    assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'),true);if(width===390)await capture('small-viewport');}
  await browser.resize(1600,1000);await action('engine:turbofan');await action('preview');assert.equal((await snap()).presentation.spatialVisible,true);await delay(150);await capture('spatial-preview');
  assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('play')"),true);assert.equal((await snap()).state.playing,true);
  if(stage==='final'||stage==='stage-c'){
    assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('tour:start')"),true);assert.equal((await snap()).lesson.index,0);
    assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('tour:next')"),true);assert.equal((await snap()).lesson.index,1);assert.equal(await browser.evaluate("document.querySelector('#component-name').textContent"),(await snap()).lesson.title);
    const count=(await snap()).panelTextureUpdates;await delay(1500);assert.equal((await snap()).panelTextureUpdates,count,'Unchanged spatial content must not redraw on metric updates');
    await capture('spatial-tour-preview');
    assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('diagnostics')"),true);assert.equal((await snap()).spatialPage,'diagnostics');
    assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('record')"),true);await delay(2300);assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('record')"),true);await browser.waitFor('!!window.AeroLens.snapshot().lastReport');
    const saved=(await snap()).lastReport;assert.match(saved.file,/^\.local\/webxr-measurements\/[\w.-]+\.json$/);const recording=JSON.parse(await readFile(join(root,saved.file),'utf8'));assert.ok(recording.samples.length>=2);assert.ok(recording.samples.every(s=>s.verificationMode==='desktop only'));report.recording={file:saved.file,samples:recording.samples.length,classification:'desktop only'};
    assert.equal(await browser.evaluate("window.AeroLens.testPanelControl('panel:back')"),true);assert.equal((await snap()).spatialPage,'explore');
    const lifecycle=await browser.evaluate('window.AeroLens.testPresentationLifecycle()');assert.equal(lifecycle.entered.panel,true);assert.equal(lifecycle.entered.desktop,'none');assert.equal(lifecycle.exited.panel,false);assert.notEqual(lifecycle.exited.desktop,'none');report.presentationLifecycle=lifecycle;
  }
  await action('preview');assert.equal((await snap()).presentation.spatialVisible,false);await action('reset');
  await action('diagnostics');assert.equal(await browser.evaluate("document.querySelector('#diagnostics-dialog').open"),true);await browser.evaluate("document.querySelector('#connection-details').click()");assert.equal(await browser.evaluate("document.querySelector('#connection-report').hidden"),false);await action('diagnostics:close');
  if(stage==='final'||stage==='stage-c'){
    await browser.command('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'xr',{configurable:true,value:{isSessionSupported:async()=>true,requestSession:async()=>{throw new DOMException('Synthetic denial for desktop regression','NotAllowedError')}}});"});
    await browser.navigate();await browser.evaluate("document.querySelector('#enter-vr').click()");await browser.waitFor("document.querySelector('#toast-message').textContent.includes('Synthetic denial')");report.mockXR='Denied-entry error UI passed; no immersive session';
  }
  report.status='passed';report.errors=browser.events.filter(e=>e.method==='Runtime.exceptionThrown');assert.equal(report.errors.length,0);
}catch(error){report.status='failed';report.error=error.stack;await capture('failure');throw error;}
finally{await browser.close();await writeFile(join(root,'docs/evidence/2026-11-02-presentation-inspection-'+stage+'.json'),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({stage,status:report.status,engines:report.checks.length,screenshots:report.screenshots.length,physicalQuestValidation:'pending'}));
