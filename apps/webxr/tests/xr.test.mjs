import test from 'node:test';
import assert from 'node:assert/strict';
import { probeXR,beginXR,endXR } from '../src/xr-session.mjs';
import { recenterPose } from '../src/runtime.mjs';
import * as T from '../src/three.mjs';

test('unsupported/insecure/denied XR states stay distinct from headset validation',async()=>{
  assert.equal((await probeXR({secureContext:false,origin:'http://192.168.0.2'})).code,'insecure-origin');
  assert.equal((await probeXR({secureContext:true,origin:'http://localhost'})).code,'api-unavailable');
  assert.equal((await probeXR({secureContext:true,xr:{isSessionSupported:async()=>false}})).code,'unsupported');
  assert.equal((await probeXR({secureContext:true,xr:{isSessionSupported:async()=>{throw new Error('denied');}}})).code,'permission-error');
  assert.equal((await probeXR({secureContext:true,xr:{isSessionSupported:async()=>true}})).supported,true);
});

test('mock XR lifecycle negotiates floor space and releases failed sessions',async()=>{
  let ended=0,type=null,current=null;
  const session={requestReferenceSpace:async name=>{if(name==='local-floor')throw new Error('floor unsupported');return {};},end:async()=>{ended++;}};
  const manager={setReferenceSpaceType:value=>type=value,setSession:async value=>current=value,getSession:()=>current};
  const result=await beginXR({requestSession:async(mode,options)=>{assert.equal(mode,'immersive-vr');assert.ok(options.optionalFeatures.includes('local-floor'));return session;}},manager);
  assert.equal(result,session);assert.equal(type,'local');await endXR(manager);assert.equal(ended,1);
  await assert.rejects(beginXR({requestSession:async()=>session},{setReferenceSpaceType(){},setSession:async()=>{throw new Error('setup failure');}}),/setup failure/);
  assert.equal(ended,2);
});

test('local reference-space fallback positions exhibit below the real eye without camera-height spoofing',()=>{
  const head=new T.Vector3(2,0,3),pose=recenterPose(head,new T.Vector3(0,0,-1),{floorAvailable:false});
  assert.equal(pose.eyeHeight,1.65);assert.equal(pose.position.y,-1.65);assert.equal(head.y,0);
  assert.ok(Math.abs(pose.position.y+pose.eyeHeight-.22-(head.y-.22))<1e-8);
});
