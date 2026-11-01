import * as T from './three.mjs';
import { DESIGN as d } from './design.mjs';
export function createPanel(onAction){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280;
  const context=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1.25),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}));mesh.userData.panel=true;
  let regions=[],last='',hover=null,updates=0;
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
  function draw(data){const signature=JSON.stringify({...data,hover});if(signature===last)return;last=signature;regions=[];
    context.fillStyle=d.bg;context.fillRect(0,0,1024,1280);context.fillStyle=d.accent;context.fillRect(0,0,6,1280);
    text('AEROLENS / PROPULSION STUDIO',56,50,24,d.accent,600);text(data.title,56,111,48,d.text,600);
    row(data,['engine:turbofan','engine:turbojet','engine:turboprop'],140);
    if(data.page==='diagnostics'){
      text('Diagnostics',56,290,40,d.text,600);wrap(data.diagnostics??'Measuring runtime frames.',360,32,10);
      wrap('Runtime samples do not establish physical Quest acceptance.',720,30,3,d.muted);
      row(data,['record','metrics'],900);row(data,['panel:back','exit'],1010);
    }else if(data.page==='about'){
      text('About this model',56,290,40,d.text,600);
      wrap('Generic educational architecture, illustrative motion and schematic shaft coupling. This procedural version is separate from the preserved Blender candidate.',370,32,6);
      wrap('Mechanica by PouyanJay, MIT. Three.js r180, MIT.',710,30,3,d.accent);
      wrap('Physical Quest operation and performance remain unverified.',850,30,3,d.muted);row(data,['panel:back','exit'],1040);
    }else{
      text(data.busy?'Preparing engine…':data.content.progress,56,265,26,d.accent,600);
      wrap(data.content.title,320,38,2);wrap(data.content.description,411,32,6);
      if(data.content.relation)wrap(data.content.relation,590,27,2,d.accent);
      row(data,data.lesson?['tour:prev','tour:next','tour:exit']:['tour:start'],700);
      row(data,['play','cutaway','separate'],790);row(data,['reset','recenter','next'],880);
      row(data,['quality','diagnostics','about'],970);row(data,['exit'],1060);
    }
    wrap(data.error??'Generic model · Motion and separation are illustrative.',1190,25,2,data.error?d.attention:d.muted);
    texture.needsUpdate=true;updates++;
  }
  function buttonAt(uv){const x=uv.x*1024,y=(1-uv.y)*1280;return regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);}
  return {mesh,draw,get textureUpdates(){return updates;},buttonUv(id){const r=regions.find(r=>r.id===id);return r?new T.Vector2((r.x+r.w/2)/1024,1-(r.y+r.h/2)/1280):null;},
    hover(uv){const next=uv?buttonAt(uv)?.id??null:null;if(next===hover)return false;hover=next;last='';return true;},
    activate(uv){const b=buttonAt(uv);if(!b||b.disabled)return false;onAction(b.id);return true;},
    dispose(){mesh.geometry.dispose();mesh.material.dispose();texture.dispose();}};
}
