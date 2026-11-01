import * as T from './three.mjs';
import { OrbitControls } from '../../../upstream/mechanica/node_modules/three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from '../../../upstream/mechanica/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { ENGINE_OPTIONS,createEngine,recenterPose,percentile } from './runtime.mjs';
import { createPanel } from './panel.mjs';
import { probeXR,beginXR,endXR } from './xr-session.mjs';
import { DESIGN,installDesign,presentation } from './design.mjs';
import { fitPoints,meshBoundsPoints,boundsCorners } from './framing.mjs';
import { createInspectionController } from './learning.mjs';

installDesign(document.documentElement);
const $=selector=>document.querySelector(selector);
const loading=$('#loading'),connection=$('#connection'),enter=$('#enter-vr');
const parameters=new URLSearchParams(location.search);
let engine=null,kind='turbofan',quality='mobile',busy=false,selected=null,immersive=false,floorAvailable=true;
let needRecenter=false,lastTime=null,lastUi=0,statsText='Preparing studio…',currentMetrics={},samples=[];
let recording=false,recorded=[],recordStarted=null,lastReport=null,capabilities=null,errorMessage=null;
let spatialPreview=parameters.get('spatialPreview')==='1',viewRect=null;
let inspection=null,spatialPage='explore',lastSemantic='';
let autoFitSeparation=false;
let needsCanvasClear=true;
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.8;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(.85);renderer.xr.setFoveation(1);
renderer.localClippingEnabled=true;renderer.info.autoReset=false;$('#stage').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(DESIGN.bg);scene.fog=new T.Fog(DESIGN.bg,8,24);
const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.045);
scene.environment=environment.texture;scene.environmentIntensity=.6;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xb8cdd7,0x132530,1.2));
const key=new T.DirectionalLight(0xe5f3ff,2.1);key.position.set(-3,5,3);scene.add(key);
const rim=new T.DirectionalLight(0x90b8c1,1.1);rim.position.set(3,2,-4);scene.add(rim);
const floorGroup=new T.Group();scene.add(floorGroup);
const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshBasicMaterial({color:0x0b1b24}));floor.rotation.x=-Math.PI/2;floor.position.y=-.005;floorGroup.add(floor);
const grid=new T.GridHelper(30,60,0x22424e,0x102d39);grid.material.transparent=true;grid.material.opacity=.32;floorGroup.add(grid);
const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.03,60);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=.7;orbit.maxDistance=8;
const lab=new T.Group(),engineMount=new T.Group();scene.add(lab);lab.add(engineMount);engineMount.rotation.y=.65;
const platform=new T.Mesh(new T.CylinderGeometry(.94,.99,.05,64),new T.MeshStandardMaterial({color:0x102a35,metalness:.25,roughness:.65}));lab.add(platform);
const trim=new T.Mesh(new T.TorusGeometry(.95,.006,6,100),new T.MeshBasicMaterial({color:0x5dcbbd}));trim.rotation.x=Math.PI/2;platform.add(trim);
const panel=createPanel(action);panel.mesh.rotation.y=-.23;lab.add(panel.mesh);
const raycaster=new T.Raycaster(),rotation=new T.Matrix4(),controllers=[];

function applyPresentation(){const mode=presentation({immersive,preview:spatialPreview});panel.mesh.visible=mode.spatialVisible;document.body.classList.toggle('immersive',immersive);document.body.classList.toggle('spatial-preview',mode.preview);platform.visible=immersive||spatialPreview;floor.visible=immersive||spatialPreview;grid.material.opacity=immersive?.18:.08;$('#viewer-hint').textContent=mode.preview?'SPATIAL UI PREVIEW · Desktop simulation, not headset validation':'Drag to orbit · Scroll to zoom · Select a component';}
function desktopPoints(){return [...meshBoundsPoints(engine.root),...(spatialPreview?meshBoundsPoints(panel.mesh):[])];}
function fitDesktop({preserveDirection=false}={}){if(immersive)return;const next=$('#viewport').getBoundingClientRect();if(!viewRect||['left','top','width','height'].some(key=>viewRect[key]!==next[key]))needsCanvasClear=true;viewRect=next;camera.aspect=viewRect.width/Math.max(1,viewRect.height);camera.updateProjectionMatrix();if(!engine)return;
  const direction=preserveDirection?camera.position.clone().sub(orbit.target):new T.Vector3(0,.16,1);
  const fit=fitPoints(desktopPoints(),{aspect:camera.aspect,fov:camera.fov,direction});camera.position.copy(fit.position);orbit.target.copy(fit.center);camera.lookAt(fit.center);orbit.update();}
function poseDesktop(){lab.position.set(0,0,0);lab.rotation.set(0,0,0);floorGroup.position.y=0;place();applyPresentation();fitDesktop();}
function place(height=1.65){engineMount.position.set(-.42,height-.22,-2.5);panel.mesh.position.set(1.08,height-.12,-2.03);platform.position.set(-.42,Math.max(.15,height-1.02),-2.5);}
function recenter(){if(!immersive){poseDesktop();return;}const head=renderer.xr.getCamera();
  const pose=recenterPose(head.getWorldPosition(new T.Vector3()),head.getWorldDirection(new T.Vector3()),{floorAvailable:!immersive||floorAvailable});
  lab.position.copy(pose.position);lab.rotation.y=pose.yaw;floorGroup.position.y=pose.position.y;place(pose.eyeHeight);
  if(!immersive){orbit.target.copy(engineMount.getWorldPosition(new T.Vector3()));orbit.update();}}
function setControllerRay(controller){rotation.extractRotation(controller.matrixWorld);raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);raycaster.ray.direction.set(0,0,-1).applyMatrix4(rotation).normalize();raycaster.far=7;}
function pick(){return [...(panel.mesh.visible?raycaster.intersectObject(panel.mesh,false):[]),...(engine?.raycast(raycaster)??[])].sort((a,b)=>a.distance-b.distance)[0]??null;}
function select(id){if(busy||!inspection)return;inspection.dispatch('select:'+id);spatialPage='explore';refresh();}
function activateHit(hit){if(!hit||busy)return;if(hit.object===panel.mesh){panel.activate(hit.uv);return;}select(hit.object.userData.componentId);}
for(let index=0;index<2;index++){
  const controller=renderer.xr.getController(index);scene.add(controller);
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),new T.LineBasicMaterial({color:index?0xffc582:0x78e0cf}));line.scale.z=4;controller.add(line);
  controller.addEventListener('selectstart',()=>{setControllerRay(controller);activateHit(pick());});
  const grip=renderer.xr.getControllerGrip(index);scene.add(grip);
  grip.add(new T.Mesh(new T.BoxGeometry(.035,.07,.08),new T.MeshStandardMaterial({color:0x8cc5cd,roughness:.5})));
  const cursor=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:index?0xffc582:0x78e0cf}));cursor.visible=false;scene.add(cursor);
  controllers.push({controller,line,cursor});
}

function buttons(){const state=engine?.snapshot()??{},lesson=inspection?.view();return [
  ...ENGINE_OPTIONS.map(e=>({id:'engine:'+e.id,label:e.name,active:kind===e.id})),
  {id:'play',label:state.playing?'Pause':'Play',active:state.playing},{id:'cutaway',label:'Cutaway',active:state.cutaway},
  {id:'separate',label:state.targetSeparation?'Reassemble':'Separate',active:!!state.targetSeparation},
  {id:'reset',label:'Reset'},{id:'recenter',label:'Recenter'},{id:'next',label:'Next part'},
  {id:'quality',label:quality==='mobile'?'Detail: light':'Detail: full',active:quality==='reference'},
  {id:'record',label:recording?'Save test':'Record test',active:recording},{id:'exit',label:immersive?'Exit VR':'VR inactive',disabled:!immersive},
  {id:'tour:start',label:'Start guided tour'},{id:'tour:prev',label:'Previous',disabled:!lesson||lesson.atStart},
  {id:'tour:next',label:'Next station',disabled:!lesson||lesson.atEnd},{id:'tour:exit',label:'Exit tour',disabled:!lesson},
  {id:'diagnostics',label:'Diagnostics'},{id:'about',label:'About'},{id:'panel:back',label:'Back to engine'},{id:'metrics',label:'Save metrics'}
  ].map(b=>({...b,disabled:b.disabled||busy}));}
function refresh(){
  const metadata=ENGINE_OPTIONS.find(e=>e.id===kind),state=engine?.snapshot()??{},lesson=inspection?.view();selected=inspection?.selected()??null;
  const content={title:lesson?.title??selected?.name??'Explore the engine',description:lesson?.description??selected?.description??'Select a component on the engine or choose one below. Take a short guided tour to trace the working principle.',relation:lesson?'':selected?.relation??'',progress:lesson?`Station ${lesson.index+1} of ${lesson.count} · Working principle`:'Component insight'};
  if(panel.mesh.visible)panel.draw({title:metadata.name,content,page:spatialPage,lesson,busy,buttons:buttons(),error:errorMessage,
    diagnostics:spatialPage==='diagnostics'?`${statsText}. ${recording?'Recording locally':lastReport?'Saved: '+lastReport.file:'Physical Quest validation pending'}.`:null});
  $('#record-status').textContent=recording?`Recording locally · ${recorded.length} samples`:lastReport?`Saved locally: ${lastReport.file}`:'Physical Quest validation pending';
  $('#metrics').textContent=statsText;
  const semantic=JSON.stringify({kind,quality,busy,selected:content,lesson:lesson?.index,playing:state.playing,cutaway:state.cutaway,targetSeparation:state.targetSeparation,preview:spatialPreview,recording,immersive});
  if(semantic===lastSemantic)return;lastSemantic=semantic;
  $('#engine-name').textContent=metadata.name;$('#engine-summary').textContent=metadata.summary;
  $('#engine-code').textContent=`ARCHITECTURE 0${ENGINE_OPTIONS.findIndex(e=>e.id===kind)+1} / 03`;
  $('#component-name').textContent=content.title;$('#component-description').textContent=content.description;
  $('#selection-indicator').textContent=lesson?'Guided tour':selected?'Selected':'Explore';$('#component-relation').hidden=!content.relation;$('#component-relation').textContent=content.relation;
  $('#inspector-label').textContent=lesson?'WORKING PRINCIPLE':'COMPONENT INSIGHT';$('#start-tour').hidden=!!lesson;
  $('#tour-controls').hidden=!lesson;$('#lesson-progress').hidden=!lesson;$('#lesson-count').textContent=content.progress;$('#lesson-bar').value=(lesson?.index??0)+1;
  for(const button of document.querySelectorAll('[data-action]')){
    const matching=buttons().find(b=>b.id===button.dataset.action);if(!matching)continue;
    button.disabled=matching.disabled;button.classList.toggle('active',!!matching.active);button.setAttribute('aria-pressed',String(!!matching.active));button.textContent=matching.label;
  }
  for(const button of document.querySelectorAll('[data-component]')){const active=engine?.getHighlighted().includes(button.dataset.component)??false;button.disabled=busy;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  $('#quality-note').textContent=quality==='mobile'?'Light runtime geometry · detailed source preserved':'Reference geometry · use for comparison';
  $('#metrics').textContent=statsText;
  $('#state-cutaway').textContent=state.cutaway?'Longitudinal cutaway':'Assembled exterior';
  $('#state-motion').textContent=state.playing?'Illustrative motion playing':'Motion paused';
  $('#preview-toggle').textContent=spatialPreview?'Close spatial preview':'Spatial UI preview';$('#preview-toggle').setAttribute('aria-pressed',String(spatialPreview));
}
async function loadEngine(nextKind=kind,nextQuality=quality){
  if(busy)return;inspection?.abandon();inspection=null;spatialPage='explore';busy=true;kind=nextKind;quality=nextQuality;selected=null;errorMessage=null;
  loading.hidden=false;$('#loading-label').textContent=`Preparing ${ENGINE_OPTIONS.find(e=>e.id===kind).name}…`;refresh();
  // Timer works in immersive sessions too; window RAF may be suspended there.
  await new Promise(resolve=>setTimeout(resolve,40));
  try{
    if(engine){engine.dispose();engine=null;}
    renderer.renderLists.dispose();
    engine=createEngine({kind,quality});inspection=createInspectionController(engine);engineMount.add(engine.root);
    const scale=Math.min(1.8/engine.length,1.35/(engine.homeBounds.max.y-engine.homeBounds.min.y));
    engine.root.scale.setScalar(scale);engine.root.position.copy(engine.center).multiplyScalar(-scale);
    if(!immersive)poseDesktop();
    $('#component-list').replaceChildren(...engine.components.map(component=>{const b=document.createElement('button');b.type='button';b.dataset.component=component.id;b.textContent=component.short??component.name;b.onclick=()=>select(component.id);return b;}));
    samples=[];lastTime=null;currentMetrics={};statsText=`${engine.stats.visibleTriangles.toLocaleString()} visible triangles · ${engine.stats.visibleDrawObjects} engine draws`;
  }catch(error){errorMessage=`Could not load ${kind}: ${error.message}`;showError(error);}
  finally{busy=false;loading.hidden=true;refresh();}
}
function showError(error){errorMessage=error.message??String(error);connection.textContent=errorMessage;window.AeroLensBoot.errors.push(errorMessage);$('#toast-message').textContent=errorMessage;$('#toast').hidden=false;}
async function action(id){
  if(busy)return;
  try{
    if(id==='diagnostics'){if(immersive||spatialPreview){spatialPage='diagnostics';refresh();}else $('#diagnostics-dialog').showModal();return;}
    if(id==='diagnostics:close'){$('#diagnostics-dialog').close();return;}
    if(id==='about'){if(immersive||spatialPreview){spatialPage='about';refresh();}else $('#about-dialog').showModal();return;}
    if(id==='about:close'){$('#about-dialog').close();return;}
    if(id==='preview'){if(immersive)return;spatialPreview=!spatialPreview;spatialPage='explore';$('#diagnostics-dialog').close();applyPresentation();fitDesktop();refresh();return;}
    if(id==='panel:back'){spatialPage='explore';refresh();return;}
    if(id==='metrics'){$('#download-metrics').click();return;}
    if(id.startsWith('engine:')){await loadEngine(id.slice(7),quality);return;}
    if(id==='quality'){await loadEngine(kind,quality==='mobile'?'reference':'mobile');return;}
    inspection?.dispatch(id);if(id.startsWith('tour:'))spatialPage='explore';
    if(id==='separate'&&!immersive){autoFitSeparation=true;if(matchMedia('(prefers-reduced-motion: reduce)').matches){engine.setSeparated(!!engine.snapshot().targetSeparation,{immediate:true});fitDesktop({preserveDirection:true});autoFitSeparation=false;}}
    if(id==='reset'&&engine){autoFitSeparation=false;selected=null;errorMessage=null;if(immersive)recenter();else poseDesktop();}
    if(id==='recenter')recenter();
    if(id==='exit')await endXR(renderer.xr);
    if(id==='record')await toggleRecording();
    refresh();
  }catch(error){showError(error);refresh();}
}
async function toggleRecording(){
  if(!recording){recorded=[];recordStarted=new Date().toISOString();recording=true;return;}
  recording=false;
  const report={kind:'aerolens.webxr.measurement.v1',startedAt:recordStarted,endedAt:new Date().toISOString(),capabilities,userAgent:navigator.userAgent,
    deviceVerification:'Runtime samples only; physical Quest acceptance must be recorded separately.',samples:recorded};
  const response=await fetch('/api/measurements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(report)});
  if(!response.ok)throw new Error('Local recording could not be saved. Use Save metrics as a fallback.');
  lastReport=await response.json();connection.textContent=`Test saved: ${lastReport.file}`;
}
for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>action(b.dataset.action);
$('#dismiss-toast').onclick=()=>{$('#toast').hidden=true;errorMessage=null;};
$('#connection-details').onclick=()=>{const report=$('#connection-report');report.hidden=!report.hidden;report.textContent=JSON.stringify({...window.AeroLensBoot,runtime:window.AeroLens?.snapshot()},null,2);};
$('#download-metrics').onclick=()=>{
  const report={...currentMetrics,capabilities,recordingSamples:recorded,userAgent:navigator.userAgent,recordedAt:new Date().toISOString(),physicalQuestAcceptance:'pending'};
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='aerolens-webxr-metrics.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
let down=null;
renderer.domElement.addEventListener('pointerdown',event=>{autoFitSeparation=false;down={x:event.clientX,y:event.clientY};});
renderer.domElement.addEventListener('pointerup',event=>{if(immersive||!down)return;const moved=Math.hypot(event.clientX-down.x,event.clientY-down.y);down=null;if(moved>7)return;
  const box=viewRect??$('#viewport').getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)return;
  raycaster.setFromCamera(new T.Vector2((event.clientX-box.left)/box.width*2-1,-(event.clientY-box.top)/box.height*2+1),camera);activateHit(pick());});
enter.onclick=async()=>{
  try{enter.disabled=true;
    if(renderer.xr.isPresenting)await endXR(renderer.xr);
    else await beginXR(navigator.xr,renderer.xr,type=>{floorAvailable=type==='local-floor';});
  }catch(error){showError(new Error(`VR entry failed (${error.name}): ${error.message}`));}
  finally{enter.disabled=!capabilities?.supported;}
};
renderer.xr.addEventListener('sessionstart',()=>{
  immersive=true;needRecenter=true;lastTime=null;samples=[];orbit.enabled=false;camera.position.set(0,0,0);camera.rotation.set(0,0,0);enter.textContent='Exit VR';
  $('#diagnostics-dialog').close();$('#about-dialog').close();applyPresentation();
  const session=renderer.xr.getSession();if(session.supportedFrameRates?.includes(72))session.updateTargetFrameRate(72).catch(()=>{});refresh();
});
renderer.xr.addEventListener('sessionend',()=>{immersive=false;needsCanvasClear=true;orbit.enabled=true;poseDesktop();enter.textContent='Enter VR';lastTime=null;samples=[];controllers.forEach(c=>c.cursor.visible=false);refresh();});
addEventListener('resize',()=>{needsCanvasClear=true;renderer.setSize(innerWidth,innerHeight);fitDesktop({preserveDirection:true});});
renderer.setAnimationLoop((time,frame)=>{
  const delta=lastTime===null?0:Math.min((time-lastTime)/1000,.1);
  if(lastTime!==null&&time-lastTime<500){samples.push(time-lastTime);if(samples.length>180)samples.shift();}lastTime=time;
  if(!immersive)orbit.update();if(frame&&needRecenter){recenter();needRecenter=false;}
  engine?.update(delta);if(autoFitSeparation&&!immersive&&engine){fitDesktop({preserveDirection:true});if(engine.snapshot().separation===engine.snapshot().targetSeparation)autoFitSeparation=false;}let hover=null;
  if(immersive)for(const {controller,line,cursor} of controllers){if(!controller.visible){cursor.visible=false;continue;}setControllerRay(controller);const hit=pick();line.scale.z=hit?.distance??4;cursor.visible=!!hit;if(hit)cursor.position.copy(hit.point);if(hit?.object===panel.mesh)hover=hit.uv;}
  if(panel.hover(hover))refresh();renderer.info.reset();const started=performance.now();
  renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
  if(!immersive&&viewRect){if(needsCanvasClear){renderer.clear();needsCanvasClear=false;}renderer.setViewport(viewRect.left,innerHeight-viewRect.bottom,viewRect.width,viewRect.height);renderer.setScissor(viewRect.left,innerHeight-viewRect.bottom,viewRect.width,viewRect.height);renderer.setScissorTest(true);}
  renderer.render(scene,camera);const submit=performance.now()-started;
  if(time-lastUi>1000&&engine){lastUi=time;const avg=samples.reduce((a,b)=>a+b,0)/(samples.length||1);
    currentMetrics={verificationMode:immersive?'WebXR runtime session (physical/emulated not identified)':'desktop only',engine:kind,quality,
      fps:avg?1000/avg:0,p95FrameIntervalMs:percentile(samples),cpuSubmitMs:submit,drawCalls:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,
      geometry:engine.stats,referenceGeometry:engine.reference,buildMs:engine.buildMilliseconds,engineScale:engine.root.scale.x,
      sessionFrameRate:renderer.xr.getSession()?.frameRate??null,xrInputSources:renderer.xr.getSession()?.inputSources.length??0,
      sampleCount:samples.length,state:engine.snapshot(),memory:renderer.info.memory};
    if(recording&&recorded.length<300)recorded.push(structuredClone({...currentMetrics,elapsedSeconds:(Date.now()-Date.parse(recordStarted))/1000}));
    statsText=`${immersive?'XR':'Desktop'} ${currentMetrics.fps.toFixed(0)} fps · p95 ${currentMetrics.p95FrameIntervalMs.toFixed(1)} ms · ${currentMetrics.drawCalls} draws`;refresh();
  }
});
poseDesktop();refresh();
capabilities=await probeXR({secureContext:isSecureContext,xr:navigator.xr,origin:location.origin});window.AeroLensBoot.capabilities=capabilities;
enter.disabled=!capabilities.supported;enter.textContent=capabilities.supported?'Enter VR':'VR unavailable';
connection.textContent=capabilities.supported?'VR entry available':capabilities.code==='insecure-origin'?'Use USB localhost for VR':capabilities.code==='permission-error'?'VR check failed · desktop available':'Explore on desktop · VR unavailable';connection.title=capabilities.message;connection.dataset.state=capabilities.supported?'ready':'unsupported';
const initial=ENGINE_OPTIONS.some(e=>e.id===parameters.get('engine'))?parameters.get('engine'):'turbofan';
await loadEngine(initial,parameters.get('quality')==='reference'?'reference':'mobile');
if(parameters.get('cutaway')==='1')await action('cutaway');
// Dedicated application test API, scoped to this local implementation.
window.AeroLens={snapshot:()=>({...currentMetrics,capabilities,state:engine?.snapshot()??null,selected:selected?.id??null,busy,recording,lastReport,
  lesson:inspection?.view()??null,highlighted:engine?.getHighlighted()??[],spatialPage,panelTextureUpdates:panel.textureUpdates,
  activeEngineCount:engineMount.children.length,rendererGeometries:renderer.info.memory.geometries,error:errorMessage,
  labPosition:lab.position.toArray(),labYaw:lab.rotation.y,
  presentation:presentation({immersive,preview:spatialPreview}),viewport:viewRect?{left:viewRect.left,top:viewRect.top,width:viewRect.width,height:viewRect.height}:null,
  cameraPosition:camera.position.toArray(),orbitTarget:orbit.target.toArray(),
  engineProjectedCorners:engine?boundsCorners(new T.Box3().setFromPoints(meshBoundsPoints(engine.root).map(p=>p.project(camera)))).map(p=>p.toArray()):[],
  panelProjectedCorners:[[-.5,-.625],[.5,.625]].map(([x,y])=>panel.mesh.localToWorld(new T.Vector3(x,y,0)).project(camera).toArray())}),
  selectComponent:select,action,ready:true,
  testPresentationLifecycle(){const preview=spatialPreview;spatialPreview=false;immersive=true;applyPresentation();refresh();const entered={panel:panel.mesh.visible,desktop:getComputedStyle($('#workspace')).display};immersive=false;applyPresentation();refresh();const exited={panel:panel.mesh.visible,desktop:getComputedStyle($('#workspace')).display};spatialPreview=preview;applyPresentation();fitDesktop();refresh();return {classification:'Presentation-state simulation only; no XR session',entered,exited};},
  testPanelControl(id){if(!panel.mesh.visible)return false;const uv=panel.buttonUv(id);if(!uv)return false;
    const target=panel.mesh.localToWorld(new T.Vector3(uv.x-.5,(uv.y-.5)*1.25,0));const origin=camera.getWorldPosition(new T.Vector3());
    raycaster.set(origin,target.sub(origin).normalize());raycaster.far=7;const hit=pick();if(hit?.object!==panel.mesh)return false;activateHit(hit);return true;}
};
