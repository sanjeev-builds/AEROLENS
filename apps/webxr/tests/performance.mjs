import { browserDriver,delay,root } from './browser-driver.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const label=process.argv[2]??'after';
if(!['before','after','before-repeat','after-repeat'].includes(label))throw new Error('Choose before/after or a matching repeat');
const origin=process.argv[3]??'http://localhost:5173';if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local application only');
const browser=await browserDriver({origin});
const report={kind:'Isolated headless desktop comparison; not Quest performance',label,recordedAt:new Date().toISOString(),browser:browser.version,
  conditions:{viewport:[1600,1000],devicePixelRatio:1,detail:'mobile',state:'assembled, paused, no selection',warmupSeconds:5,sampleSeconds:10,automaticQuality:false},engines:[]};
try{
  for(const engine of ['turbofan','turbojet','turboprop']){
    await browser.navigate('/?engine='+engine);await delay(5000);
    const result=await browser.evaluate(`new Promise(resolve=>{const intervals=[];let last=null,start=null;function sample(t){if(start===null)start=t;if(last!==null)intervals.push(t-last);last=t;if(t-start<10000){requestAnimationFrame(sample);return;}const sorted=[...intervals].sort((a,b)=>a-b),total=intervals.reduce((a,b)=>a+b,0);const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');resolve({fps:1000*intervals.length/total,p95Ms:sorted[Math.floor((sorted.length-1)*.95)],frames:intervals.length,elapsedMs:total,intervalsMs:intervals,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),snapshot:window.AeroLens.snapshot()});}requestAnimationFrame(sample);})`);
    report.engines.push({engine,...result});console.log(JSON.stringify({label,engine,fps:result.fps,p95Ms:result.p95Ms}));
  }
  report.status='passed';
}finally{await browser.close();await writeFile(join(root,'docs/evidence/2026-11-01-redesign-performance-'+label+'.json'),JSON.stringify(report,null,2)+'\n');}
