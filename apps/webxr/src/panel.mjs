import * as T from './three.mjs';

export function createPanel(onAction){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280;
  const context=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1.25),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}));
  mesh.userData.panel=true;let regions=[],last='',hover=null;
  function wrap(text,y,maxLines=5){const words=text.split(' ');let line='',lines=0;for(const word of words){
    const next=line?line+' '+word:word;if(context.measureText(next).width>890&&line){context.fillText(line,65,y);y+=43;line=word;if(++lines>=maxLines)return y;}else line=next;
  }context.fillText(line,65,y);return y+43;}
  function draw(data){
    const signature=JSON.stringify({...data,hover});if(signature===last)return;last=signature;regions=[];
    context.fillStyle='#102632';context.fillRect(0,0,1024,1280);context.fillStyle='#76e0cd';context.fillRect(0,0,8,1280);
    context.font='600 28px sans-serif';context.fillText('AEROLENS  /  ENGINE STUDIO',65,68);
    context.fillStyle='#eff8fc';context.font='500 55px sans-serif';context.fillText(data.title??'Engine studio',65,148);
    context.fillStyle='#9ab5c5';context.font='29px sans-serif';context.fillText(data.busy?'Preparing engine…':'Point • Trigger to select an assembly',65,205);
    context.fillStyle='#76e0cd';context.font='600 38px sans-serif';wrap(data.component?.name??'Explore the architecture',285,2);
    context.fillStyle='#edf6f8';context.font='32px sans-serif';wrap(data.component?.description??data.summary??'Select a module to discover its role.',370,5);
    context.fillStyle='#9ab5c5';context.font='25px sans-serif';context.fillText('Generic model • Motion is illustrative',65,635);
    const buttons=data.buttons??[{id:'reset',label:'Reset'},{id:'recenter',label:'Recenter'},{id:'exit',label:'Exit VR'}];
    buttons.forEach((button,i)=>{const columns=3,x=55+(i%columns)*310,y=700+Math.floor(i/columns)*112,w=294,h=94;
      context.fillStyle=button.disabled?'#152e39':hover===button.id?'#356b70':button.active?'#235d5a':'#1d3b49';context.fillRect(x,y,w,h);
      context.strokeStyle=button.active?'#76e0cd':'#3c5965';context.strokeRect(x,y,w,h);
      context.fillStyle=button.disabled?'#698794':'#eff8fc';context.font='600 29px sans-serif';context.textAlign='center';context.fillText(button.label,x+w/2,y+57);context.textAlign='left';
      regions.push({...button,x,y,w,h});});
    context.fillStyle='#a6c0cc';context.font='24px sans-serif';wrap(data.metrics??'Measuring rendering…',1170,2);
    texture.needsUpdate=true;
  }
  function buttonAt(uv){const x=uv.x*1024,y=(1-uv.y)*1280;return regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);}
  return {mesh,draw,buttonUv(id){const r=regions.find(r=>r.id===id);return r?new T.Vector2((r.x+r.w/2)/1024,1-(r.y+r.h/2)/1280):null;},hover(uv){const next=uv?buttonAt(uv)?.id??null:null;if(next===hover)return false;hover=next;last='';return true;},
    activate(uv){const button=buttonAt(uv);if(button&&!button.disabled)onAction(button.id);return !!button;},dispose(){mesh.geometry.dispose();mesh.material.dispose();texture.dispose();}};
}
