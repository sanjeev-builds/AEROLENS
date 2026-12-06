import * as T from './three.mjs';
import { OrbitControls } from '../../../upstream/mechanica/node_modules/three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from '../../../upstream/mechanica/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { ENGINE_OPTIONS,createEngine,recenterPose,percentile } from './runtime.mjs';
import { createPanel } from './panel.mjs';
import { probeXR,beginXR,endXR } from './xr-session.mjs';
import { DESIGN,installDesign,presentation } from './design.mjs';
import { fitPoints,meshBoundsPoints,boundsCorners } from './framing.mjs';
import { createInspectionController } from './learning.mjs';
import { createBench } from './bench.mjs';
import { benchDisplay,benchHistoryToCSV,drawTrend } from './bench-display.mjs';
import { createOperatingEffects } from './operating-effects.mjs';
import { createCutawayRims } from './cutaway-caps.mjs';
import { createEngineAudio } from './engine-audio.mjs';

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
let workspaceOffset=new T.Vector3(),workspaceScale=1;
let bench=null,effects=null,cutawayRims=null,engineAudio=null,lastBenchUi=0,benchPrior=null;
let activeProbe=null,quizAnswer=null;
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

function applyPresentation(){const mode=presentation({immersive,preview:spatialPreview});panel.mesh.visible=mode.spatialVisible;document.body.classList.toggle('immersive',immersive);document.body.classList.toggle('spatial-preview',mode.preview);platform.visible=immersive||spatialPreview;floor.visible=immersive||spatialPreview;grid.material.opacity=immersive?.18:.08;$('#viewer-hint').textContent=mode.preview?'SPATIAL UI PREVIEW · Desktop simulation, not headset validation':'Drag to orbit · Scroll to zoom · Select a component · Keys: 1–3, C, E, B, Space, R';}
function desktopPoints(){return [...meshBoundsPoints(engine.root),...(spatialPreview?meshBoundsPoints(panel.mesh):[])];}
function fitDesktop({preserveDirection=false}={}){if(immersive)return;const next=$('#viewport').getBoundingClientRect();if(!viewRect||['left','top','width','height'].some(key=>viewRect[key]!==next[key]))needsCanvasClear=true;viewRect=next;camera.aspect=viewRect.width/Math.max(1,viewRect.height);camera.updateProjectionMatrix();if(!engine)return;
  const direction=preserveDirection?camera.position.clone().sub(orbit.target):new T.Vector3(0,.16,1);
  const fit=fitPoints(desktopPoints(),{aspect:camera.aspect,fov:camera.fov,direction});camera.position.copy(fit.position);orbit.target.copy(fit.center);camera.lookAt(fit.center);orbit.update();}
function poseDesktop(){lab.position.set(0,0,0);lab.rotation.set(0,0,0);floorGroup.position.y=0;place();applyPresentation();fitDesktop();}
function place(height=1.65){engineMount.position.set(-.42,height-.22,-2.5).add(workspaceOffset);engineMount.scale.setScalar(workspaceScale);panel.mesh.position.set(1.08,height-.12,-2.03);platform.position.set(-.42,Math.max(.15,height-1.02),-2.5);}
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

function qualityLabel(){return quality==='quest'?'Detail: quest':quality==='mobile'?'Detail: light':'Detail: full';}
function buttons(){const state=engine?.snapshot()??{},lesson=inspection?.view(),operation=bench?.view({includeHistory:false}),inBench=operation?.mode==='bench',setting=operation?.settings??{},phase=operation?.state.phase??'Off',broken=!!state.targetSeparation||state.separation>0;return [
  ...ENGINE_OPTIONS.map(e=>({id:'engine:'+e.id,label:e.name,active:kind===e.id})),
  {id:'play',label:inBench?'Inspection play':state.playing?'Pause':'Play',active:state.playing,disabled:inBench||broken},{id:'cutaway',label:'Cutaway',active:state.cutaway},
  {id:'separate',label:state.targetSeparation?'Reassemble':'Separate',active:!!state.targetSeparation},
  {id:'reset',label:'Reset'},{id:'recenter',label:'Recenter'},{id:'next',label:'Next part'},
  {id:'quality',label:qualityLabel(),active:quality==='reference'},
  {id:'quality:quest',label:'Quest LOD (~160k tris)',active:quality==='quest'},
  {id:'record',label:recording?'Save test':'Record test',active:recording},{id:'exit',label:immersive?'Exit VR':'VR inactive',disabled:!immersive},
  {id:'tour:start',label:'Start guided tour'},{id:'tour:prev',label:'Previous',disabled:!lesson||lesson.atStart},
  {id:'tour:next',label:'Next station',disabled:!lesson||lesson.atEnd},{id:'tour:exit',label:'Exit tour',disabled:!lesson},
  {id:'diagnostics',label:'Diagnostics'},{id:'about',label:'About'},{id:'panel:back',label:'Back to engine'},{id:'metrics',label:'Save metrics'}
  ,{id:'workspace',label:'Workspace'},{id:'workspace:left',label:'Move left'},{id:'workspace:right',label:'Move right'},{id:'workspace:up',label:'Move up'},{id:'workspace:down',label:'Move down'},
  {id:'workspace:near',label:'Move closer'},{id:'workspace:far',label:'Move farther'},{id:'workspace:smaller',label:'Smaller'},{id:'workspace:larger',label:'Larger'}
  ,{id:'bench:enter',label:'Test bench',active:inBench},{id:'bench:inspect',label:'Inspect',active:!inBench},
  {id:'bench:start-stop',label:phase==='Off'?'Start engine':'Stop engine',disabled:broken&&phase==='Off'},
  {id:'bench:pause',label:operation?.paused||operation?.suspended?'Resume bench':'Pause bench',disabled:broken},
  {id:'bench:flow',label:'Airflow',active:setting.flow},{id:'bench:thermal',label:'Gas thermal',active:setting.thermal},
  {id:'bench:sound',label:setting.sound?'Sound on':'Sound off',active:setting.sound},
  {id:'bench:options',label:'View / sound'},{id:'bench:stations',label:'Stations / wall'},{id:'bench:trends',label:'Experiment / trend'},{id:'bench:trends-close',label:'Close'},
  {id:'bench:experiment',label:'Idle → high → idle',disabled:broken},{id:'bench:reset',label:'Reset experiment'},
  {id:'bench:model',label:'Model notes'},{id:'bench:model-close',label:'Close'}
  ].map(b=>({...b,disabled:b.disabled||busy}));}

function renderQuiz(lesson){
  const box=$('#tour-quiz');
  if(!lesson?.quiz){box.hidden=true;quizAnswer=null;return;}
  box.hidden=false;
  const q=lesson.quiz;
  if($('#quiz-question').textContent!==q.question){
    $('#quiz-question').textContent=q.question;
    quizAnswer=null;
    $('#quiz-options').replaceChildren(...q.options.map((opt,idx)=>{
      const btn=document.createElement('button');btn.type='button';btn.textContent=opt;
      btn.onclick=()=>{quizAnswer=idx;renderQuizFeedback(q);};
      return btn;
    }));
  }
  renderQuizFeedback(q);
}
function renderQuizFeedback(q){
  const fb=$('#quiz-feedback');
  [...$('#quiz-options').children].forEach((btn,idx)=>{
    btn.classList.toggle('quiz-correct',quizAnswer!==null&&idx===q.answer);
    btn.classList.toggle('quiz-wrong',quizAnswer!==null&&idx===quizAnswer&&idx!==q.answer);
  });
  if(quizAnswer===null){fb.hidden=true;return;}
  fb.hidden=false;
  const correct=quizAnswer===q.answer;
  fb.classList.toggle('wrong',!correct);
  fb.textContent=(correct?'Correct — ':'Not quite — ')+q.explanation;
}

function renderProbe(ui){
  const card=$('#station-probe');
  const visible=!immersive&&!spatialPreview&&activeProbe&&ui&&effects?.diagnostics().lastSample?.thermalVisible;
  card.hidden=!visible;
  for(const btn of $('#gas-labels').children)btn.classList.toggle('active',visible&&btn.dataset.probe===activeProbe);
  if(!visible)return;
  const p=ui.probes[activeProbe];
  if(!p){card.hidden=true;return;}
  $('#probe-title').textContent=p.title;
  $('#probe-temp').textContent=`~${p.tempC} °C (${p.tempK} K)`;
  $('#probe-pressure').textContent=`Pt ~${p.pressureKPa} kPa abs`;
  $('#probe-detail').textContent=p.detail;
  $('#probe-role').textContent=p.role;
}

function refresh({forcePanel=false}={}){
  const metadata=ENGINE_OPTIONS.find(e=>e.id===kind),state=engine?.snapshot()??{},lesson=inspection?.view();selected=inspection?.selected()??null;
  const operation=bench?.view(),benchUi=operation?benchDisplay(operation):null,inBench=operation?.mode==='bench';
  const content={title:lesson?.title??selected?.name??'Explore the engine',description:lesson?.description??selected?.description??'Select a component on the engine or choose one below. Take a short guided tour to trace the working principle.',relation:lesson?'':selected?.relation??'',progress:lesson?`Station ${lesson.index+1} of ${lesson.count} · Working principle`:'Component insight'};
  if(panel.mesh.visible)panel.draw({title:metadata.name,content,page:spatialPage==='explore'&&inBench?'bench':spatialPage,lesson,busy,buttons:buttons(),error:errorMessage,
    bench:inBench?benchUi:null,
    diagnostics:spatialPage==='diagnostics'?`${statsText}. ${recording?'Recording locally':lastReport?'Saved: '+lastReport.file:'Physical Quest validation pending'}.`:null},{force:forcePanel});
  $('#record-status').textContent=recording?`Recording locally · ${recorded.length} samples`:lastReport?`Saved locally: ${lastReport.file}`:'Physical Quest validation pending';
  $('#metrics').textContent=statsText;
  if(benchUi)renderBench(benchUi,inBench);
  renderProbe(benchUi);
  const semantic=JSON.stringify({kind,quality,busy,selected:content,lesson:lesson?.index,playing:state.playing,cutaway:state.cutaway,targetSeparation:state.targetSeparation,preview:spatialPreview,recording,immersive,mode:operation?.mode,operationStatus:benchUi?.status,settings:operation?.settings,phase:operation?.state.phase,env:benchUi?.environment,fault:benchUi?.fault?.id});
  if(semantic===lastSemantic)return;lastSemantic=semantic;
  $('#engine-name').textContent=metadata.name;$('#engine-summary').textContent=metadata.summary;
  $('#engine-code').textContent=`ARCHITECTURE 0${ENGINE_OPTIONS.findIndex(e=>e.id===kind)+1} / 03`;
  $('#component-name').textContent=content.title;$('#component-description').textContent=content.description;
  $('#selection-indicator').textContent=lesson?'Guided tour':selected?'Selected':'Explore';$('#component-relation').hidden=!content.relation;$('#component-relation').textContent=content.relation;
  $('#inspector-label').textContent=lesson?'WORKING PRINCIPLE':'COMPONENT INSIGHT';$('#start-tour').hidden=!!lesson;
  renderQuiz(inBench?null:lesson);
  if(inBench){$('#inspector-label').textContent='VIRTUAL TEST BENCH';$('#selection-indicator').textContent=operation.frozenReason?'Frozen':benchUi?.overTempWarning?'High Tt4':operation.state.phase;}
  $('#tour-controls').hidden=!lesson;$('#lesson-progress').hidden=!lesson;$('#lesson-count').textContent=content.progress;$('#lesson-bar').value=(lesson?.index??0)+1;
  const btnList=buttons();
  for(const button of document.querySelectorAll('[data-action]')){
    const matching=btnList.find(b=>b.id===button.dataset.action);if(!matching)continue;
    button.disabled=matching.disabled;button.classList.toggle('active',!!matching.active);button.setAttribute('aria-pressed',String(!!matching.active));button.textContent=matching.label;
  }
  for(const button of document.querySelectorAll('[data-component]')){const active=engine?.getHighlighted().includes(button.dataset.component)??false;button.disabled=busy;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
  $('#quality-note').textContent=quality==='quest'?'Quest LOD (~160k tris, batched static hardware & culling)':quality==='mobile'?'Light runtime geometry · detailed source preserved':'Reference geometry · full source detail for comparison';
  $('#metrics').textContent=statsText;
  $('#state-cutaway').textContent=state.targetSeparation||state.separation>0?'Separated inspection':state.cutaway?'Longitudinal cutaway':'Assembled exterior';
  $('#state-motion').textContent=inBench?benchUi.status:state.playing?'Inspection playback (not engine RPM)':operation?.state.phase!=='Off'?'Operating demo frozen · inspection':'Motion paused';
  $('#preview-toggle').textContent=spatialPreview?'Close spatial preview':'Spatial UI preview';$('#preview-toggle').setAttribute('aria-pressed',String(spatialPreview));
}
function renderBench(ui,inBench){document.body.classList.toggle('bench-mode',inBench);$('#inspection-content').hidden=inBench;$('#bench-section').hidden=!inBench;
  const faultTag=ui.fault&&ui.fault.id!=='none'?` · ${ui.fault.label}`:'';
  const warnTag=ui.overTempWarning?' · High Tt4':'';
  $('#bench-status').textContent=ui.status+faultTag+warnTag;$('#bench-status').classList.toggle('frozen',ui.frozen||ui.overTempWarning||!!faultTag);
  for(const [id,rows] of [['#bench-primary-instruments',ui.primaryRows],['#bench-instruments',ui.secondaryRows]]){const list=$(id);
    if(list.children.length!==rows.length)list.replaceChildren(...rows.map(()=>{const row=document.createElement('div');row.className='bench-row';row.append(document.createElement('dt'),document.createElement('dd'));return row;}));
    rows.forEach((row,i)=>{list.children[i].children[0].textContent=row.label;list.children[i].children[1].textContent=`~${row.value} ${row.unit}`;});}
  for(const [id,value] of [['throttle',ui.commandPercent/100],['volume',ui.settings.volume],['playback',ui.settings.playback],['altitude',ui.environment.altitudeM],['mach',ui.environment.mach]]){const input=$('#bench-'+id);if(input&&document.activeElement!==input)input.value=value;}
  $('#bench-throttle-value').textContent=ui.commandPercent+'%';$('#bench-volume-value').textContent=Math.round(ui.settings.volume*100)+'%';$('#bench-playback-value').textContent=ui.settings.playback.toFixed(2)+'×';
  $('#bench-altitude-value').textContent=(ui.environment.altitudeM/1000).toFixed(1)+' km';$('#bench-mach-value').textContent='M '+ui.environment.mach.toFixed(2);
  $('#bench-fault-badge').textContent=ui.fault.label;$('#bench-fault-note').textContent=ui.fault.summary+(ui.workLimited?' Turbine work limit reached!':'');
  if(document.activeElement!==$('#bench-fault'))$('#bench-fault').value=ui.fault.id;
  $('#experiment-status').textContent=ui.experiment??'Run idle → higher throttle → idle to observe lag. Last 60 s shown.';
  $('#route-legend').hidden=!ui.settings.flow;$('#route-legend .bypass-key').hidden=kind!=='turbofan';$('#gas-legend').hidden=!ui.settings.thermal;
  $('.core-key').style.color=ui.coreCSS;$('.bypass-key').style.color=ui.bypassCSS;
  $('.temperature-scale').style.background='linear-gradient(90deg,'+ui.gasScaleStops.map(s=>s.css+' '+((s.k-288.15)/(1450-288.15)*100)+'%').join(',')+')';
  $('#gas-legend small').textContent=engine?.snapshot().cutaway?'Cutaway gas bands · click Tt3/Tt4/Tt5 probes':'Enable cutaway for gas bands · wall separate';
  const gas=bench?.view({includeHistory:false}).projection.gasK;for(const [i,key] of ['compression','combustion','exhaust'].entries())$('#gas-labels').children[i].textContent=['Tt3','Tt4','Tt5'][i]+' gas · '+Math.round(gas[key]-273.15)+' °C';
  if(inBench&&$('#trend-dialog').open){const canvas=$('#bench-trend'),width=Math.max(300,Math.round(canvas.clientWidth)),height=width<520?560:Math.round(width*.65);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}drawTrend(canvas.getContext('2d'),ui.history,{width,height,maxRPM:ui.primaryMaxRPM,maxK:ui.maxGasK,primaryLabel:ui.primaryLabel});}
}
async function loadEngine(nextKind=kind,nextQuality=quality){
  if(busy)return;$('#trend-dialog').close();$('#bench-stations').open=false;$('#bench-settings').open=false;$('#bench-envelope').open=false;activeProbe=null;quizAnswer=null;inspection?.abandon();inspection=null;spatialPage='explore';busy=true;kind=nextKind;quality=nextQuality;selected=null;errorMessage=null;
  loading.hidden=false;$('#loading-label').textContent=`Preparing ${ENGINE_OPTIONS.find(e=>e.id===kind).name}…`;refresh();
  // Timer works in immersive sessions too; window RAF may be suspended there.
  await new Promise(resolve=>setTimeout(resolve,40));
  try{
    engineAudio?.dispose();effects?.dispose();cutawayRims?.dispose();bench?.dispose();engineAudio=effects=cutawayRims=bench=null;benchPrior=null;
    if(engine){engine.dispose();engine=null;}
    renderer.renderLists.dispose();
    engine=createEngine({kind,quality});inspection=createInspectionController(engine);bench=createBench(kind);engineAudio=createEngineAudio();effects=createOperatingEffects(engine);cutawayRims=createCutawayRims(engine);engineMount.add(engine.root);
    const scale=Math.min(1.8/engine.length,1.35/(engine.homeBounds.max.y-engine.homeBounds.min.y));
    engine.root.scale.setScalar(scale);engine.root.position.copy(engine.center).multiplyScalar(-scale);
    if(!immersive)poseDesktop();
    $('#component-list').replaceChildren(...engine.components.map(component=>{const b=document.createElement('button');b.type='button';b.dataset.component=component.id;b.textContent=component.short??component.name;b.onclick=()=>select(component.id);return b;}));
    $('#assembly-labels').replaceChildren(...engine.components.map(c=>{const label=document.createElement('span');label.textContent=c.short??c.name;label.dataset.assembly=c.id;return label;}));
    samples=[];lastTime=null;currentMetrics={};statsText=`${engine.stats.visibleTriangles.toLocaleString()} visible triangles · ${engine.stats.visibleDrawObjects} engine draws`;
  }catch(error){errorMessage=`Could not load ${kind}: ${error.message}`;showError(error);}
  finally{busy=false;loading.hidden=true;refresh({forcePanel:true});}
}
function showError(error){errorMessage=error.message??String(error);connection.textContent=errorMessage;window.AeroLensBoot.errors.push(errorMessage);$('#toast-message').textContent=errorMessage;$('#toast').hidden=false;}
async function action(id,value){
  if(busy)return;
  try{
    if(id==='diagnostics'){if(immersive||spatialPreview){spatialPage='diagnostics';refresh({forcePanel:true});}else $('#diagnostics-dialog').showModal();return;}
    if(id==='diagnostics:close'){$('#diagnostics-dialog').close();return;}
    if(id==='about'){if(immersive||spatialPreview){spatialPage='about';refresh({forcePanel:true});}else $('#about-dialog').showModal();return;}
    if(id==='about:close'){$('#about-dialog').close();return;}
    if(id==='preview'){if(immersive)return;spatialPreview=!spatialPreview;spatialPage='explore';$('#diagnostics-dialog').close();applyPresentation();fitDesktop();refresh({forcePanel:true});return;}
    if(id==='panel:back'){spatialPage='explore';refresh({forcePanel:true});return;}
    if(id==='metrics'){$('#download-metrics').click();return;}
    if(id.startsWith('bench:')&&bench){const cmd=id.slice(6);
      if(cmd==='enter'){inspection.dispatch('tour:exit');benchPrior={cutaway:engine.snapshot().cutaway};engine.setPlaying(false);engine.setCutaway(true);engine.drive.invalidate();bench.command('mode','bench');spatialPage='explore';}
      else if(cmd==='inspect'){bench.command('mode','inspect');bench.command('sound',false);engineAudio.suspend();activeProbe=null;if(benchPrior)engine.setCutaway(benchPrior.cutaway);spatialPage='explore';}
      else if(['stations','options','trends','model'].includes(cmd)){if(immersive||spatialPreview)spatialPage='bench-'+cmd;else if(cmd==='model')$('#model-dialog').showModal();else if(cmd==='trends')$('#trend-dialog').showModal();else $(cmd==='stations'?'#bench-stations':'#bench-settings').open=true;}
      else if(cmd==='model-close')$('#model-dialog').close();
      else if(cmd==='trends-close')$('#trend-dialog').close();
      else if(cmd==='start-stop')bench.command(bench.simulation().read().phase==='Off'?'start':'stop');
      else if(cmd==='sound'){if(bench.settings.sound){bench.command('sound',false);engineAudio.mute();}else{await engineAudio.enable();bench.command('sound',true);}}
      else {bench.command(cmd,value);if(cmd==='reset'){engine.resetMotion();effects.reset();activeProbe=null;}if(cmd==='pause'&&!bench.view({includeHistory:false}).frozenReason&&bench.settings.sound)await engineAudio.enable();}
      if(cmd==='inspect')$('#trend-dialog').close();refresh();if(['enter','inspect'].includes(cmd)&&!immersive)fitDesktop({preserveDirection:true});return;
    }
    if(id==='workspace'){if(immersive||spatialPreview){spatialPage='workspace';refresh({forcePanel:true});}else $('#workspace-dialog').showModal();return;}
    if(id==='workspace:close'){$('#workspace-dialog').close();return;}
    if(id.startsWith('workspace:')){const axis={left:['x',-.2],right:['x',.2],up:['y',.2],down:['y',-.2],near:['z',.25],far:['z',-.25]}[id.slice(10)];if(axis)workspaceOffset[axis[0]]=T.MathUtils.clamp(workspaceOffset[axis[0]]+axis[1],-3,3);else if(id.endsWith('smaller'))workspaceScale=Math.max(.4,workspaceScale-.1);else if(id.endsWith('larger'))workspaceScale=Math.min(1.5,workspaceScale+.1);place(immersive?floorAvailable?T.MathUtils.clamp(renderer.xr.getCamera().getWorldPosition(new T.Vector3()).y,1.1,1.9):1.65:1.65);if(!immersive)fitDesktop({preserveDirection:true});refresh();return;}
    if(id.startsWith('engine:')){await loadEngine(id.slice(7),quality);return;}
    if(id==='quality:quest'){await loadEngine(kind,quality==='quest'?'mobile':'quest');return;}
    if(id==='quality'){await loadEngine(kind,value??(quality==='mobile'?'reference':'mobile'));return;}
    if(id.startsWith('tour:')&&id!=='tour:exit'&&bench?.view({includeHistory:false}).mode==='bench'){bench.command('mode','inspect');bench.command('sound',false);engineAudio.suspend();}
    if(id==='play'&&bench?.view({includeHistory:false}).mode==='bench')return;
    inspection?.dispatch(id);if(id.startsWith('tour:'))spatialPage='explore';
    if(id==='separate'){bench?.setSeparated(!!engine.snapshot().targetSeparation||engine.snapshot().separation>0);if(engine.snapshot().targetSeparation){bench?.command('sound',false);engineAudio?.suspend();activeProbe=null;}}
    if(id==='separate'&&!immersive){autoFitSeparation=true;if(matchMedia('(prefers-reduced-motion: reduce)').matches){engine.setSeparated(!!engine.snapshot().targetSeparation,{immediate:true});fitDesktop({preserveDirection:true});autoFitSeparation=false;}}
    if(id==='reset'&&engine){$('#trend-dialog').close();bench.command('reset');bench.command('mode','inspect');effects.reset();engineAudio.mute();activeProbe=null;workspaceOffset.set(0,0,0);workspaceScale=1;autoFitSeparation=false;selected=null;errorMessage=null;if(immersive)recenter();else poseDesktop();}
    if(id==='recenter'){workspaceOffset.set(0,0,0);recenter();}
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
for(const id of ['throttle','volume','playback','altitude','mach'])$('#bench-'+id).oninput=event=>action('bench:'+id,Number(event.target.value));
$('#bench-fault').onchange=event=>action('bench:fault',event.target.value);
for(const btn of $('#gas-labels').children)btn.onclick=()=>{activeProbe=activeProbe===btn.dataset.probe?null:btn.dataset.probe;refresh();};
$('#probe-close').onclick=()=>{activeProbe=null;refresh();};
$('#export-csv').onclick=()=>{
  if(!bench)return;
  const csv=benchHistoryToCSV(bench.view());
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=`aerolens-${kind}-telemetry.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#dismiss-toast').onclick=()=>{$('#toast').hidden=true;errorMessage=null;};
$('#connection-details').onclick=()=>{const report=$('#connection-report');report.hidden=!report.hidden;report.textContent=JSON.stringify({...window.AeroLensBoot,runtime:window.AeroLens?.snapshot()},null,2);};
$('#download-metrics').onclick=()=>{
  const report={...currentMetrics,capabilities,recordingSamples:recorded,userAgent:navigator.userAgent,recordedAt:new Date().toISOString(),physicalQuestAcceptance:'pending'};
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='aerolens-webxr-metrics.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
addEventListener('keydown',event=>{
  if(immersive||busy||event.ctrlKey||event.metaKey||event.altKey)return;
  const tag=document.activeElement?.tagName;
  if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'||document.querySelector('dialog[open]'))return;
  const k=event.key.toLowerCase();
  if(k==='1')action('engine:turbofan');
  else if(k==='2')action('engine:turbojet');
  else if(k==='3')action('engine:turboprop');
  else if(k==='c')action('cutaway');
  else if(k==='e')action('separate');
  else if(k==='r')action('reset');
  else if(k==='q')action('quality:quest');
  else if(k==='b')action(bench?.view({includeHistory:false}).mode==='bench'?'bench:inspect':'bench:enter');
  else if(k===' '&&tag!=='BUTTON'){event.preventDefault();action(bench?.view({includeHistory:false}).mode==='bench'?'bench:pause':'play');}
});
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
  immersive=true;needRecenter=true;lastTime=null;samples=[];orbit.enabled=false;camera.position.set(0,0,0);camera.rotation.set(0,0,0);enter.textContent='Exit VR';activeProbe=null;
    $('#diagnostics-dialog').close();$('#about-dialog').close();$('#workspace-dialog').close();$('#model-dialog').close();$('#trend-dialog').close();applyPresentation();
  const session=renderer.xr.getSession();if(session.supportedFrameRates?.includes(72))session.updateTargetFrameRate(72).catch(()=>{});refresh({forcePanel:true});
});
renderer.xr.addEventListener('sessionend',()=>{bench?.suspend();bench?.command('sound',false);engineAudio?.suspend();immersive=false;needsCanvasClear=true;orbit.enabled=true;poseDesktop();enter.textContent='Enter VR';lastTime=null;samples=[];controllers.forEach(c=>c.cursor.visible=false);refresh({forcePanel:true});});
addEventListener('visibilitychange',()=>{if(document.hidden){bench?.suspend();bench?.command('sound',false);engineAudio?.suspend();}lastTime=null;refresh();});
addEventListener('pagehide',event=>{if(event.persisted){bench?.suspend();bench?.command('sound',false);engineAudio?.suspend();}else{engineAudio?.dispose();effects?.dispose();cutawayRims?.dispose();bench?.dispose();engine?.dispose();}});
addEventListener('pageshow',event=>{if(event.persisted){lastTime=null;refresh();}});
addEventListener('resize',()=>{needsCanvasClear=true;renderer.setSize(innerWidth,innerHeight);fitDesktop({preserveDirection:true});});
renderer.setAnimationLoop((time,frame)=>{
  const elapsed=lastTime===null?0:Math.max(0,(time-lastTime)/1000);
  const delta=lastTime===null?0:Math.min((time-lastTime)/1000,.1);
  if(lastTime!==null&&time-lastTime<500){samples.push(time-lastTime);if(samples.length>180)samples.shift();}lastTime=time;
  if(!immersive)orbit.update();if(frame&&needRecenter){recenter();needRecenter=false;}
  // Finish the inspection transform for this frame before publishing its freeze
  // condition, so reassembly and operating status cannot disagree for one frame.
  engine?.update(delta,{playback:bench?.settings.playback??1});
  cutawayRims?.update();
  if(bench&&engine){bench.setSeparated(!!engine.snapshot().targetSeparation||engine.snapshot().separation>0);if(elapsed>5){bench.suspend();bench.command('sound',false);engineAudio.suspend();}else bench.advance(elapsed);const operation=bench.view({includeHistory:false});
    if(operation.mode==='bench')engine.applyOperating(operation.projection,operation.settings.playback);effects.update(operation);engineAudio.update(operation);
    if(time-lastBenchUi>250&&operation.mode==='bench'){lastBenchUi=time;refresh();}}
  if(autoFitSeparation&&!immersive&&engine){fitDesktop({preserveDirection:true});if(engine.snapshot().separation===engine.snapshot().targetSeparation)autoFitSeparation=false;}let hover=null;
  $('#assembly-labels').hidden=immersive||spatialPreview||!engine||engine.snapshot().separation<.2;
  if(!$('#assembly-labels').hidden)for(const label of $('#assembly-labels').children){const point=engine.moduleAnchor(label.dataset.assembly).project(camera);label.style.left=(viewRect.left+(point.x+1)*viewRect.width/2)+'px';label.style.top=(viewRect.top+(1-point.y)*viewRect.height/2)+'px';}
  $('#gas-labels').hidden=immersive||spatialPreview||!effects?.diagnostics().lastSample?.thermalVisible;
  if(!$('#gas-labels').hidden)effects.gasAnchors().forEach((a,i)=>{const point=a.point.project(camera),label=$('#gas-labels').children[i];label.style.left=(viewRect.left+(point.x+1)*viewRect.width/2)+'px';label.style.top=(viewRect.top+(1-point.y)*viewRect.height/2-(i===1?36:0))+'px';});
  if(immersive)for(const {controller,line,cursor} of controllers){if(!controller.visible){cursor.visible=false;continue;}setControllerRay(controller);const hit=pick();line.scale.z=hit?.distance??4;cursor.visible=!!hit;if(hit)cursor.position.copy(hit.point);if(hit?.object===panel.mesh)hover=hit.uv;}
  if(panel.hover(hover))refresh({forcePanel:true});renderer.info.reset();const started=performance.now();
  renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
  if(!immersive&&viewRect){if(needsCanvasClear){renderer.clear();needsCanvasClear=false;}renderer.setViewport(viewRect.left,innerHeight-viewRect.bottom,viewRect.width,viewRect.height);renderer.setScissor(viewRect.left,innerHeight-viewRect.bottom,viewRect.width,viewRect.height);renderer.setScissorTest(true);}
  renderer.render(scene,camera);const submit=performance.now()-started;
  if(time-lastUi>1000&&engine){lastUi=time;const avg=samples.reduce((a,b)=>a+b,0)/(samples.length||1);
    currentMetrics={verificationMode:immersive?'WebXR runtime session (physical/emulated not identified)':'desktop only',engine:kind,quality,
      fps:avg?1000/avg:0,p95FrameIntervalMs:percentile(samples),cpuSubmitMs:submit,drawCalls:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,
      geometry:engine.stats,referenceGeometry:engine.reference,buildMs:engine.buildMilliseconds,engineScale:engine.root.scale.x,
      sessionFrameRate:renderer.xr.getSession()?.frameRate??null,xrInputSources:renderer.xr.getSession()?.inputSources.length??0,
      sampleCount:samples.length,state:engine.snapshot(),memory:renderer.info.memory};
    if(bench){const v=bench.view({includeHistory:false}),s=v.state;currentMetrics.operating={source:'Educational model, not engine measurements',phase:s.phase,commandThrottle:s.commandThrottle,spoolRPM:v.projection.rpm,gasTt3K:s.stations.compressor.temperatureK,gasTt4K:s.stations.burner.temperatureK,gasTt5K:s.stations.exhaust.temperatureK,estimatedWallK:s.estimatedLinerWallK,Pt3Pa:s.stations.compressor.pressurePa,air:s.air,fuelKgS:s.fuelKgS,environment:s.environment,fault:s.fault.id,performance:s.performance,frozen:v.frozenReason};}
    if(recording&&recorded.length<300)recorded.push(structuredClone({...currentMetrics,elapsedSeconds:(Date.now()-Date.parse(recordStarted))/1000}));
    statsText=`${immersive?'XR':'Desktop'} ${currentMetrics.fps.toFixed(0)} fps · p95 ${currentMetrics.p95FrameIntervalMs.toFixed(1)} ms · ${currentMetrics.drawCalls} draws`;refresh();
  }
});
poseDesktop();refresh();
capabilities=await probeXR({secureContext:isSecureContext,xr:navigator.xr,origin:location.origin});window.AeroLensBoot.capabilities=capabilities;
enter.disabled=!capabilities.supported;enter.textContent=capabilities.supported?'Enter VR':'VR unavailable';
connection.textContent=capabilities.supported?'VR entry available':capabilities.code==='insecure-origin'?'Use USB localhost for VR':capabilities.code==='permission-error'?'VR check failed · desktop available':'Explore on desktop · VR unavailable';connection.title=capabilities.message;connection.dataset.state=capabilities.supported?'ready':'unsupported';
const initial=ENGINE_OPTIONS.some(e=>e.id===parameters.get('engine'))?parameters.get('engine'):'turbofan';
const initialQuality=['quest','mobile','reference'].includes(parameters.get('quality'))?parameters.get('quality'):'mobile';
await loadEngine(initial,initialQuality);
if(parameters.get('cutaway')==='1')await action('cutaway');
// Dedicated application test API, scoped to this local implementation.
window.AeroLens={snapshot:()=>({...currentMetrics,capabilities,state:engine?.snapshot()??null,selected:selected?.id??null,busy,recording,lastReport,
  bench:bench?.view(),drive:engine?{membership:engine.drive.summary,visualAngles:engine.drive.visualAngles(),slowdown:engine.drive.slowdown}:null,effects:effects?.diagnostics(),cutawayRimsVisible:!!cutawayRims?.mesh.visible,activeProbe,audio:engineAudio?.status(),
  lesson:inspection?.view()??null,highlighted:engine?.getHighlighted()??[],spatialPage,panelTextureUpdates:panel.textureUpdates,
  activeEngineCount:engineMount.children.length,rendererGeometries:renderer.info.memory.geometries,error:errorMessage,
  labPosition:lab.position.toArray(),labYaw:lab.rotation.y,
  presentation:presentation({immersive,preview:spatialPreview}),viewport:viewRect?{left:viewRect.left,top:viewRect.top,width:viewRect.width,height:viewRect.height}:null,
  cameraPosition:camera.position.toArray(),orbitTarget:orbit.target.toArray(),
  separationAudit:engine?.snapshot().separation===1?engine.separationAudit():null,workspaceOffset:workspaceOffset.toArray(),workspaceScale,
  moduleTransforms:engine?Object.entries(engine.groups).map(([id,g])=>({id,position:g.position.toArray(),quaternion:g.quaternion.toArray(),scale:g.scale.toArray()})):[],
  annotationAnchors:engine?engine.components.map(c=>({id:c.id,projected:engine.moduleAnchor(c.id).project(camera).toArray()})):[],
  engineProjectedCorners:engine?boundsCorners(new T.Box3().setFromPoints(meshBoundsPoints(engine.root).map(p=>p.project(camera)))).map(p=>p.toArray()):[],
  panelProjectedCorners:[[-.5,-.625],[.5,.625]].map(([x,y])=>panel.mesh.localToWorld(new T.Vector3(x,y,0)).project(camera).toArray())}),
  selectComponent:select,action,ready:true,
  exportCSV:()=>bench?benchHistoryToCSV(bench.view()):'',
  selectProbe(id){activeProbe=id;refresh();},
  testAdvanceOperating(seconds){if(immersive)throw new Error('Synthetic clock is desktop-test-only');if(!bench)throw new Error('No test bench');bench.advance(seconds);const view=bench.view({includeHistory:false});engine.applyOperating(view.projection,view.settings.playback);effects.update(view);engineAudio.update(view);lastTime=null;refresh();return {classification:'Synthetic simulation clock advance; not performance or hardware evidence',modelSeconds:view.state.elapsedSeconds};},
  testSetView(direction){if(immersive)throw new Error('Desktop view only');const fit=fitPoints(desktopPoints(),{aspect:camera.aspect,fov:camera.fov,direction:new T.Vector3(...direction)});camera.position.copy(fit.position);orbit.target.copy(fit.center);camera.lookAt(fit.center);orbit.update();},
  testPresentationLifecycle(){const preview=spatialPreview;spatialPreview=false;immersive=true;applyPresentation();refresh({forcePanel:true});const entered={panel:panel.mesh.visible,desktop:getComputedStyle($('#workspace')).display};immersive=false;applyPresentation();refresh({forcePanel:true});const exited={panel:panel.mesh.visible,desktop:getComputedStyle($('#workspace')).display};spatialPreview=preview;applyPresentation();fitDesktop();refresh({forcePanel:true});return {classification:'Presentation-state simulation only; no XR session',entered,exited};},
  testPanelControl(id,value){if(!panel.mesh.visible)return false;const uv=panel.buttonUv(id,value);if(!uv)return false;
    const target=panel.mesh.localToWorld(new T.Vector3(uv.x-.5,(uv.y-.5)*1.25,0));const origin=camera.getWorldPosition(new T.Vector3());
    raycaster.set(origin,target.sub(origin).normalize());raycaster.far=7;const hit=pick();if(hit?.object!==panel.mesh)return false;activateHit(hit);return true;}
};
