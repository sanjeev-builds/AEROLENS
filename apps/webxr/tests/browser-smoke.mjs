// Isolated headless desktop regression, not personal-browser control or Quest
// validation. All targets are restricted to this app's loopback origin.
import { spawn } from 'node:child_process';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const origin='http://localhost:5173';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const profile=join(root,'.local','webxr-headless-'+Date.now()),out=join(root,'docs/submission/screenshots');
await mkdir(profile,{recursive:true});await mkdir(out,{recursive:true});
const child=spawn(edge,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync',
  '--disable-default-apps','--mute-audio','--hide-scrollbars','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
  '--user-data-dir='+profile,'--window-size=1600,1000','about:blank'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
let browserLogs='';child.stderr.on('data',b=>browserLogs+=b);child.stdout.on('data',b=>browserLogs+=b);
child.on('error',e=>{throw e;});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
const results={kind:'Isolated headless Edge desktop/WebGL checks; not physical Quest validation',recordedAt:new Date().toISOString(),checks:[],screenshots:[],errors:[]};
try{
  let active;
  for(let i=0;i<150;i++){try{active=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).trim().split('\n');break;}catch{await delay(100);}}
  assert.ok(active,'Headless Edge did not expose its isolated test endpoint: '+browserLogs.slice(-2000));
  socket=new WebSocket(`ws://127.0.0.1:${active[0]}${active[1]}`);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  let serial=0;const pending=new Map(),events=[];
  socket.addEventListener('message',event=>{const value=JSON.parse(event.data);if(value.id){const p=pending.get(value.id);if(p){clearTimeout(p.timer);pending.delete(value.id);value.error?p.reject(new Error(JSON.stringify(value.error))):p.resolve(value.result);}}else{events.push(value);}});
  function send(method,params={},sessionId){const id=++serial;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method));},20000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
  const browserVersion=await send('Browser.getVersion');results.browser=browserVersion;
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const command=(method,params={})=>send(method,params,sessionId);
  await command('Page.enable');await command('Runtime.enable');await command('Log.enable');
  await command('Emulation.setDeviceMetricsOverride',{width:1600,height:1000,deviceScaleFactor:1,mobile:false});
  async function evaluate(expression){
    const location=await command('Runtime.evaluate',{expression:'location.origin',returnByValue:true});
    assert.ok([origin,'null'].includes(location.result.value),'Refusing evaluation outside isolated local application');
    const result=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.text+' '+JSON.stringify(result.exceptionDetails.exception));
    return result.result.value;
  }
  async function waitFor(expression,timeout=20000){const end=Date.now()+timeout;while(Date.now()<end){if(await evaluate(expression))return;await delay(120);}throw new Error('Desktop condition timed out: '+expression+'\n'+JSON.stringify(await evaluate('window.AeroLensBoot')));}
  await command('Page.navigate',{url:origin});
  await waitFor('window.AeroLens?.ready===true');
  assert.equal(await evaluate('window.AeroLensBoot.errors.length'),0);
  for(const kind of ['turbofan','turbojet','turboprop']){
    await evaluate(`document.querySelector('[data-action="engine:${kind}"]').click()`);
    await waitFor(`window.AeroLens?.snapshot().state?.kind==='${kind}'&&!window.AeroLens.snapshot().busy`);
    await delay(1500);
    assert.equal(await evaluate('window.AeroLens.snapshot().activeEngineCount'),1);
    const corners=await evaluate('window.AeroLens.snapshot().panelProjectedCorners');
    assert.ok(corners.every(p=>Math.abs(p[0])<.99&&Math.abs(p[1])<.99),'In-world controls must remain framed after an engine switch');
    const screenshot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    const name=`webxr-${kind}.png`;await writeFile(join(out,name),Buffer.from(screenshot.data,'base64'));results.screenshots.push('docs/submission/screenshots/'+name);
    assert.equal(await evaluate("window.AeroLens.testPanelControl('play')"),true,'Controller-style panel ray must hit the play control');
    await waitFor('window.AeroLens.snapshot().state.playing&&window.AeroLens.snapshot().state.phase>0');
    await evaluate("document.querySelector('[data-action=play]').click()");
    await waitFor('!window.AeroLens.snapshot().state.playing');const phase=await evaluate('window.AeroLens.snapshot().state.phase');await delay(250);assert.equal(await evaluate('window.AeroLens.snapshot().state.phase'),phase);
    assert.equal(await evaluate("window.AeroLens.testPanelControl('cutaway')"),true);await waitFor('window.AeroLens.snapshot().state.cutaway');
    if(kind==='turbofan'){
      await delay(250);const cutaway=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      await writeFile(join(out,'webxr-turbofan-cutaway.png'),Buffer.from(cutaway.data,'base64'));results.screenshots.push('docs/submission/screenshots/webxr-turbofan-cutaway.png');
    }
    await evaluate("document.querySelector('[data-component=shaft]').click()");assert.equal(await evaluate('window.AeroLens.snapshot().selected'),'shaft');
    assert.equal(await evaluate("window.AeroLens.testPanelControl('separate')"),true);await waitFor('window.AeroLens.snapshot().state.separation>.9');
    await evaluate("document.querySelector('[data-action=separate]').click()");await waitFor('window.AeroLens.snapshot().state.separation===0');
    await evaluate("document.querySelector('[data-action=reset]').click()");
    const state=await evaluate('window.AeroLens.snapshot().state');assert.equal(state.selected,null);assert.equal(state.playing,false);assert.equal(state.cutaway,false);assert.equal(state.phase,0);assert.equal(state.separation,0);
    assert.equal(await evaluate("window.AeroLens.testPanelControl('recenter')"),true);
    await evaluate("document.querySelector('[data-action=quality]').click()");await waitFor("!window.AeroLens.snapshot().busy&&window.AeroLens.snapshot().state.quality==='reference'");
    assert.equal(await evaluate('window.AeroLens.snapshot().activeEngineCount'),1);
    await evaluate("document.querySelector('[data-action=quality]').click()");await waitFor("!window.AeroLens.snapshot().busy&&window.AeroLens.snapshot().state.quality==='mobile'");
    await delay(1100);const snapshot=await evaluate('window.AeroLens.snapshot()');assert.equal(snapshot.selected,null);assert.ok(snapshot.rendererGeometries<snapshot.geometry.uniqueGeometries+100);
    results.checks.push({engine:kind,status:'passed',tested:['desktop and in-world ray controls','component explanations','play/pause','cutaway','module separation/reassembly','reset','recenter','quality switch','single active engine','resource release'],snapshot});
  }
  // Repeated switches must not accumulate old GPU resources.
  for(const kind of ['turbofan','turbojet','turboprop','turbofan']){await evaluate(`window.AeroLens.action('engine:${kind}')`);await waitFor('!window.AeroLens.snapshot().busy');}
  await waitFor("window.AeroLens.snapshot().engine==='turbofan'&&!!window.AeroLens.snapshot().geometry");
  const stable=await evaluate('window.AeroLens.snapshot()');assert.equal(stable.activeEngineCount,1);assert.ok(stable.rendererGeometries<stable.geometry.uniqueGeometries+100);
  results.checks.push({test:'repeated engine switching releases resources',status:'passed',snapshot:stable});
  // Save actual desktop samples through the same in-world control and local
  // endpoint used for later headset measurements. This is not a Quest result.
  assert.equal(await evaluate("window.AeroLens.testPanelControl('record')"),true);
  await waitFor('window.AeroLens.snapshot().recording');await delay(2300);
  assert.equal(await evaluate("window.AeroLens.testPanelControl('record')"),true);
  await waitFor('!window.AeroLens.snapshot().recording&&!!window.AeroLens.snapshot().lastReport');
  const saved=await evaluate('window.AeroLens.snapshot().lastReport');
  assert.match(saved.file,/^\.local\/webxr-measurements\/[\w.-]+\.json$/);
  const measurement=JSON.parse(await readFile(join(root,saved.file),'utf8'));
  assert.ok(measurement.samples.length>=2);assert.ok(measurement.samples.every(s=>s.verificationMode==='desktop only'));
  assert.match(measurement.deviceVerification,/separately/);
  results.checks.push({test:'in-world recording saves classified desktop samples locally',status:'passed',file:saved.file,samples:measurement.samples.length});
  results.capabilities=await evaluate('window.AeroLens.snapshot().capabilities');results.physicalQuestValidation='pending';
  // Controlled capability/permission emulation in a new isolated tab.
  const {targetId:mockTarget}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId:mockSession}=await send('Target.attachToTarget',{targetId:mockTarget,flatten:true});
  await send('Page.enable',{},mockSession);
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'xr',{configurable:true,value:{isSessionSupported:async()=>true,requestSession:async()=>{throw new DOMException('Synthetic denial for desktop regression','NotAllowedError')}}});"},mockSession);
  await send('Page.navigate',{url:origin},mockSession);
  const end=Date.now()+15000;let mockReady=false;while(Date.now()<end){const r=await send('Runtime.evaluate',{expression:'window.AeroLens?.ready===true',returnByValue:true},mockSession);if(r.result.value){mockReady=true;break;}await delay(200);}assert.ok(mockReady);
  await send('Runtime.evaluate',{expression:"document.querySelector('#enter-vr').click()",returnByValue:true},mockSession);await delay(300);
  const denied=await send('Runtime.evaluate',{expression:"document.querySelector('#toast-message').textContent",returnByValue:true},mockSession);assert.match(denied.result.value,/Synthetic denial/);
  results.checks.push({test:'mock WebXR support and denied-session error UI',status:'passed',classification:'capability mock only; no immersive rendering or physical device'});
  results.errors=events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails);
  assert.equal(results.errors.length,0,'Unexpected desktop browser exceptions');
  results.status='passed';
  await send('Browser.close').catch(()=>{});
}catch(error){results.status='failed';results.failure=error.stack;throw error;}
finally{
  await writeFile(join(root,'docs/evidence/2026-11-01-webxr-desktop.json'),JSON.stringify(results,null,2)+'\n');
  if(socket?.readyState===WebSocket.OPEN)socket.close();child.kill();
  await writeFile(join(profile,'test-browser.log'),browserLogs);
}
console.log(JSON.stringify({status:results.status,checks:results.checks.length,screenshots:results.screenshots,physicalQuestValidation:'pending'},null,2));
