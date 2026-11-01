// Isolated project browser, never personal tabs or sign-ins.
import { spawn } from 'node:child_process';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function browserDriver({origin='http://localhost:5173',width=1600,height=1000}={}){
  const profile=join(root,'.local','webxr-review-'+Date.now());await mkdir(profile,{recursive:true});
  const child=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
    '--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--disable-default-apps',
    '--mute-audio','--hide-scrollbars','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,
    `--window-size=${width},${height}`,'about:blank'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
  let logs='',socket;child.stderr.on('data',b=>logs+=b);child.stdout.on('data',b=>logs+=b);
  try{
    let active;for(let i=0;i<150;i++){try{active=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).trim().split('\n');break;}catch{await delay(100);}}
    assert.ok(active,'Isolated Edge unavailable: '+logs.slice(-1000));
    socket=new WebSocket(`ws://127.0.0.1:${active[0]}${active[1]}`);
    await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
    let serial=0;const pending=new Map(),events=[];
    socket.addEventListener('message',event=>{const value=JSON.parse(event.data);if(value.id){const p=pending.get(value.id);if(p){clearTimeout(p.timer);pending.delete(value.id);value.error?p.reject(new Error(JSON.stringify(value.error))):p.resolve(value.result);}}else events.push(value);});
    const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method));},45000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
    const version=await send('Browser.getVersion');const {targetId}=await send('Target.createTarget',{url:'about:blank'});
    const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),command=(method,params={})=>send(method,params,sessionId);
    await command('Page.enable');await command('Runtime.enable');
    const resize=async(w,h)=>command('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await resize(width,height);
    const evaluate=async expression=>{
      const location=await command('Runtime.evaluate',{expression:'location.origin',returnByValue:true});assert.ok([origin,'null'].includes(location.result.value),'Non-project origin');
      const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;
    };
    const waitFor=async(expression,timeout=25000)=>{const end=Date.now()+timeout;while(Date.now()<end){if(await evaluate(expression))return;await delay(100);}throw new Error('Timed out: '+expression);};
    return {send,command,evaluate,waitFor,resize,events,version,origin,
      async navigate(path='/'){await command('Page.navigate',{url:origin+path});await waitFor('window.AeroLens?.ready===true');},
      async screenshot(file){const r=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(file,Buffer.from(r.data,'base64'));},
      async close(){await send('Browser.close').catch(()=>{});socket.close();child.kill();await writeFile(join(profile,'browser.log'),logs);}};
  }catch(error){socket?.close();child.kill();throw error;}
}
