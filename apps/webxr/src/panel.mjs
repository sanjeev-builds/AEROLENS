import * as T from './three.mjs';
import { DESIGN as d } from './design.mjs';
import { drawTrend } from './bench-display.mjs';
import { drawGasScale } from './bench-visuals.mjs';
export function createPanel(onAction,{minTelemetryIntervalMs=220}={}){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280;
  const context=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1.25),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}));mesh.userData.panel=true;
  let regions=[],last='',lastInteractive='',lastDrawAt=-Infinity,hover=null,updates=0;
  function text(value,x,y,size,color=d.text,weight=400){context.font=`${weight} ${size}px ${d.font}`;context.fillStyle=color;context.fillText(value,x,y);}
  function wrap(value,y,size=32,maxLines=6,color=d.text){context.font=`400 ${size}px ${d.font}`;context.fillStyle=color;let line='',lines=0;
    for(const word of value.split(' ')){const next=line?line+' '+word:word;if(context.measureText(next).width>910&&line){context.fillText(line,56,y);y+=42;line=word;if(++lines>=maxLines)return y;}else line=next;}context.fillText(line,56,y);return y+42;
  }
  function row(data,ids,y){const items=ids.map(id=>data.buttons.find(b=>b.id===id)).filter(Boolean),gap=12,width=(912-gap*(items.length-1))/items.length;
    items.forEach((button,i)=>{const x=56+i*(width+gap),h=80;context.fillStyle=button.active?'#214942':hover===button.id?d.raised:d.surface;context.strokeStyle=button.active||hover===button.id?d.accent:d.border;context.lineWidth=2;context.beginPath();context.roundRect(x,y,width,h,8);context.fill();context.stroke();
      if(button.active){context.fillStyle=d.accent;context.fillRect(x+10,y+h-7,width-20,3);}
      context.textAlign='center';text((button.active?'✓ ':'')+button.label,x+width/2,y+50,28,button.disabled?'#80949E':d.text,600);context.textAlign='left';regions.push({...button,x,y,w:width,h});
    });
  }
  function slider(id,label,value,min,max,y){text(label,56,y-14,27,d.muted);context.fillStyle=d.surface;context.fillRect(56,y,912,65);context.fillStyle=d.accent;const t=Math.min(1,Math.max(0,(value-min)/(max-min)));context.fillRect(56,y+29,912*t,6);context.fillRect(56+912*t-6,y+10,12,45);regions.push({id,x:56,y,w:912,h:65,slider:true,min,max});}
  function draw(data,{force=false,now=performance.now()}={}){let visibleBench;
    if(data.page==='bench'||data.page==='bench-stations')visibleBench={...data.bench,history:undefined};
    if(data.page==='bench-options')visibleBench={settings:data.bench?.settings,environment:data.bench?.environment,fault:data.bench?.fault};
    if(data.page==='bench-trends')visibleBench=data.bench;
    const signature=JSON.stringify({...data,bench:visibleBench,hover});
    if(!force&&signature===last)return false;
    // Interactive state changes redraw immediately; pure streaming telemetry updates are throttled
    // to avoid uploading a 1024x1280 CanvasTexture (~5 MB) every render frame in WebXR.
    const interactiveSig=JSON.stringify({title:data.title,page:data.page,busy:data.busy,error:data.error,hover,
      lesson:data.lesson?.index??null,buttons:data.buttons,
      commandPercent:data.bench?.commandPercent,settings:data.bench?.settings,
      environment:data.bench?.environment,fault:data.bench?.fault,status:data.bench?.status,experiment:data.bench?.experiment});
    if(!force&&interactiveSig===lastInteractive&&now-lastDrawAt<minTelemetryIntervalMs)return false;
    last=signature;lastInteractive=interactiveSig;lastDrawAt=now;regions=[];
    context.fillStyle=d.bg;context.fillRect(0,0,1024,1280);context.fillStyle=d.accent;context.fillRect(0,0,6,1280);
    text('AEROLENS / PROPULSION STUDIO',56,50,24,d.accent,600);text(data.title,56,111,48,d.text,600);
    row(data,['engine:turbofan','engine:turbojet','engine:turboprop'],140);
    if(data.page==='bench'&&data.bench){const b=data.bench;
      const envTag=b.environment&&(b.environment.altitudeM>0||b.environment.mach>0)?` · ${(b.environment.altitudeM/1000).toFixed(1)} km · M${b.environment.mach.toFixed(2)}`:'';
      const faultTag=b.fault&&b.fault.id!=='none'?` · ${b.fault.label}`:'';
      text(b.status+envTag+faultTag,56,268,24,b.frozen||b.overTempWarning||faultTag?d.attention:d.accent,600);
      b.rpmRows.forEach((r,i)=>text(r.label+' ~'+r.value+' RPM',56,316+i*39,31,d.text,600));
      const t4=b.primaryRows.at(-1);text('Tt4 burner outlet gas ~'+t4.value+' °C'+(b.overTempWarning?' · HIGH TEMP':''),56,444,32,d.attention,600);
      row(data,['bench:start-stop','bench:pause'],475);slider('bench:throttle','Commanded throttle: '+b.commandPercent+'%',b.commandPercent/100,0,1,610);
      row(data,['bench:flow','bench:thermal','cutaway'],715);
      text(b.routeLegend,56,836,29,d.accent);drawGasScale(context,{y:868});
      row(data,['bench:stations','bench:options','bench:trends'],960);row(data,['bench:inspect','recenter','exit'],1060);
    }else if(data.page==='bench-stations'&&data.bench){const b=data.bench;
      text('Secondary station & performance readings',56,290,34,d.text,600);
      b.secondaryRows.filter(r=>!r.label.startsWith('Liner')).slice(0,8).forEach((r,i)=>text(r.label+'  ~'+r.value+' '+r.unit,56,355+i*44,26,d.text));
      text(b.wallLine,56,745,28,d.attention);wrap('Wall is a separate lag estimate. Performance values are educational Brayton estimates.',795,26,3,d.muted);
      row(data,['panel:back','reset','exit'],1050);
    }else if(data.page==='bench-options'&&data.bench){const b=data.bench;
      text('View, flight envelope & sound',56,290,35,d.text,600);
      slider('bench:altitude','Altitude (ISA): '+((b.environment?.altitudeM??0)/1000).toFixed(1)+' km',b.environment?.altitudeM??0,0,12000,365);
      slider('bench:mach','Flight Mach: M '+(b.environment?.mach??0).toFixed(2),b.environment?.mach??0,0,.85,485);
      slider('bench:playback','Visual speed: '+b.settings.playback.toFixed(2)+'× (200× slower at 1×)',b.settings.playback,.25,2,605);
      slider('bench:volume','Synthesized sound volume: '+Math.round(b.settings.volume*100)+'%',b.settings.volume,0,1,725);
      row(data,['bench:sound','panel:back'],840);row(data,['workspace','diagnostics','about'],940);row(data,['bench:model','reset','exit'],1040);
    }else if(data.page==='bench-trends'&&data.bench){const b=data.bench;
      text('Operating response · separate scales',56,290,37,d.text,600);wrap(b.experiment??'Start the idle → high → idle experiment. Assumed response lags.',350,28,2,d.accent);
      drawTrend(context,b.history,{x:56,y:430,width:912,height:530,maxRPM:b.primaryMaxRPM,maxK:b.maxGasK,primaryLabel:b.primaryLabel});
      row(data,['bench:experiment','bench:reset'],1010);row(data,['panel:back','exit'],1100);
    }else if(data.page==='bench-model'){
      text('Simplified educational model',56,290,37,d.text,600);wrap('ISA standard atmosphere (0–12 km, M 0–0.85) with ram recovery. Spool speeds follow assumed first-order control lags and constant-property Brayton relations.',360,30,6);
      wrap('T3/T4/T5 are gas total temperatures. T4 is mixed burner outlet, not flame. Liner wall temperature is a separate lag estimate; off-design faults are educational scenarios.',660,29,6,d.muted);
      row(data,['panel:back','exit'],1040);
    }else if(data.page==='diagnostics'){
      text('Diagnostics',56,290,40,d.text,600);wrap(data.diagnostics??'Measuring runtime frames.',360,32,10);
      wrap('Runtime samples do not establish physical Quest acceptance.',720,30,3,d.muted);
      row(data,['record','metrics'],900);row(data,['panel:back','exit'],1010);
    }else if(data.page==='workspace'){
      text('Inspection workspace',56,290,40,d.text,600);wrap('Move or resize the exhibit explicitly. Your tracked viewpoint is unchanged; separated casing and shafts use their own inspection lanes.',360,32,5);
      row(data,['workspace:left','workspace:right'],650);row(data,['workspace:up','workspace:down'],750);row(data,['workspace:near','workspace:far'],850);row(data,['workspace:smaller','workspace:larger'],950);row(data,['panel:back','recenter','exit'],1050);
    }else if(data.page==='about'){
      text('About this model',56,290,40,d.text,600);
      wrap('Generic educational architecture, illustrative motion and schematic shaft coupling. This procedural version is separate from the preserved Blender candidate.',370,32,6);
      wrap('Mechanica by PouyanJay, MIT. Three.js r180, MIT.',710,30,3,d.accent);
      wrap('Physical Quest operation and performance remain unverified.',850,30,3,d.muted);row(data,['panel:back','exit'],1040);
    }else{
      text(data.busy?'Preparing engine…':data.content.progress,56,265,26,d.accent,600);
      wrap(data.content.title,320,38,2);wrap(data.content.description,411,32,6);
      if(data.content.relation)wrap(data.content.relation,590,27,2,d.accent);
      row(data,data.lesson?['tour:prev','tour:next','tour:exit']:['tour:start','bench:enter'],700);
      row(data,['play','cutaway','separate'],790);row(data,['reset','recenter','next'],880);
      row(data,['quality','diagnostics','about'],970);row(data,['workspace','exit'],1060);
    }
    wrap(data.error??(data.page?.startsWith('bench')?'Schematic overlay, not CFD · fixed arrows ≠ mass count. Gas K scale; wall separate. Educational estimates · synth sound.':'Generic model · Motion and separation are illustrative.'),1190,25,2,data.error?d.attention:d.muted);
    texture.needsUpdate=true;updates++;return true;
  }
  function buttonAt(uv){const x=uv.x*1024,y=(1-uv.y)*1280;return regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);}
  return {mesh,draw,get textureUpdates(){return updates;},buttonUv(id,value){const r=regions.find(r=>r.id===id),t=r?.slider&&value!==undefined?Math.max(0,Math.min(1,(value-r.min)/(r.max-r.min))):.5;return r?new T.Vector2((r.x+r.w*t)/1024,1-(r.y+r.h/2)/1280):null;},
    hover(uv){const next=uv?buttonAt(uv)?.id??null:null;if(next===hover)return false;hover=next;last='';return true;},
    activate(uv){const b=buttonAt(uv);if(!b||b.disabled)return false;if(b.slider)onAction(b.id,b.min+(b.max-b.min)*Math.max(0,Math.min(1,(uv.x*1024-b.x)/b.w)));else onAction(b.id);return true;},
    dispose(){mesh.geometry.dispose();mesh.material.dispose();texture.dispose();}};
}
