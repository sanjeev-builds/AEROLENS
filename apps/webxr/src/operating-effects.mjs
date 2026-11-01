import * as T from './three.mjs';
import { passage,gasColor } from './flow-paths.mjs';
import { FLOW_VISUAL as visual } from './bench-visuals.mjs';
// Bounded schematic arrows. Cutaway uses projected passage ribbons so opaque
// blade/drum surfaces cannot hide the teaching overlay. This is not local CFD.
export function createOperatingEffects(engine){
  const group=new T.Group();group.name='operating.schematic-gas';group.visible=false;engine.root.add(group);
  const count=visual.coreCount+(engine.kind==='turbofan'?visual.bypassCount:0),positions=new Float32Array(count*27),colors=new Float32Array(count*27);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false}),arrows=new T.Mesh(geometry,material);arrows.frustumCulled=false;arrows.renderOrder=10;group.add(arrows);
  const spans=96,thermalPosition=new Float32Array(spans*2*18),thermalColor=new Float32Array(thermalPosition.length),thermalGeometry=new T.BufferGeometry();thermalGeometry.setAttribute('position',new T.BufferAttribute(thermalPosition,3));thermalGeometry.setAttribute('color',new T.BufferAttribute(thermalColor,3).setUsage(T.DynamicDrawUsage));
  const thermalMaterial=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false}),thermal=new T.Mesh(thermalGeometry,thermalMaterial);thermal.frustumCulled=false;thermal.renderOrder=9;group.add(thermal);
  const triangle=(array,offset,...vectors)=>vectors.forEach((v,i)=>array.set(v.toArray(),offset+i*3));
  const thermalRegions=[];
  for(let side=0;side<2;side++)for(let j=0;j<spans;j++){
    const sign=side?1:-1,a=passage(engine.kind,'core',j/spans),b=passage(engine.kind,'core',(j+1)/spans),offset=(side*spans+j)*18;
    // TP rear flow turns out of this section into the existing side ducts.
    // Those duct gas paths remain arrows, not an invented straight hot plume.
    if(engine.kind==='turboprop'&&j/spans>.93){thermalRegions.push(null);continue;}
    const v=[new T.Vector3(a.point[0],sign*a.inner,-.018),new T.Vector3(a.point[0],sign*a.outer,-.018),new T.Vector3(b.point[0],sign*b.outer,-.018),new T.Vector3(b.point[0],sign*b.inner,-.018)];
    triangle(thermalPosition,offset,v[0],v[1],v[2],v[0],v[2],v[3]);thermalRegions.push(passage(engine.kind,'core',(j+.5)/spans).region);
  }
  const seed=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x);};
  let previous={core:0,bypass:0},travel={core:0,bypass:0},lastClip=null,disposed=false,lastSample=null;
  const head=new T.Vector3(),tail=new T.Vector3(),direction=new T.Vector3(),sideways=new T.Vector3(),base=new T.Vector3(),normal=new T.Vector3(0,0,1);
  return {group,update(view){if(disposed)return;const {state,projection,settings,frozenReason,mode}=view;
    group.visible=mode==='bench'&&!frozenReason;const clip=engine.clippingPlanes(),cutaway=!!clip.length;
    if(cutaway!==lastClip){for(const m of [material,thermalMaterial]){m.clippingPlanes=clip;m.needsUpdate=true;}material.depthTest=!cutaway;lastClip=cutaway;}
    for(const path of ['core','bypass'])travel[path]+=(state.flowTravel[path]-previous[path])*visual.cyclesPerFlowSecond*settings.playback;previous={...state.flowTravel};
    arrows.visible=settings.flow&&projection.coreFlowRatio>.001;thermal.visible=settings.thermal&&cutaway;
    lastSample={sourceTime:projection.sourceTime,coreFlowRatio:projection.coreFlowRatio,bypassFlowRatio:projection.bypassFlowRatio,gasK:{...projection.gasK},flowVisible:group.visible&&arrows.visible,thermalVisible:group.visible&&thermal.visible,cutPlaneSchematic:cutaway,travel:{...travel}};
    if(arrows.visible)for(let i=0;i<count;i++){
      const path=i>=visual.coreCount?'bypass':'core',ratio=path==='bypass'?projection.bypassFlowRatio:projection.coreFlowRatio,p=(seed(i,1)+travel[path])%1;
      // In section, place routes at both annular mid-radii on the exposed plane.
      const angle=cutaway?(i%2?Math.PI*.5:Math.PI*1.5)+.0001:seed(i,2)*Math.PI*2,r=seed(i,3),a=passage(engine.kind,path,p,angle,r),b=passage(engine.kind,path,Math.max(0,p-visual.lengthFraction),angle,r);
      head.fromArray(a.point);tail.fromArray(b.point);
      if(cutaway&&!(engine.kind==='turboprop'&&a.region==='exhaust')){head.z=tail.z=-.012;}
      direction.copy(head).sub(tail);const length=direction.length();direction.normalize();
      if(cutaway)sideways.crossVectors(normal,direction).normalize();else sideways.set(0,Math.cos(angle),-Math.sin(angle));
      base.copy(head).addScaledVector(direction,-Math.min(.13,length*.45));const w=visual.width,offset=i*27;
      const left=tail.clone().addScaledVector(sideways,w*.35),right=tail.clone().addScaledVector(sideways,-w*.35),bl=base.clone().addScaledVector(sideways,w*.35),br=base.clone().addScaledVector(sideways,-w*.35);
      triangle(positions,offset,left,right,br,left,br,bl,head,base.clone().addScaledVector(sideways,w),base.clone().addScaledVector(sideways,-w));
      const color=path==='bypass'?visual.bypassColor:visual.coreColor;for(let j=0;j<9;j++)for(let c=0;c<3;c++)colors[offset+j*3+c]=color[c]*Math.min(1,ratio);
    }
    if(arrows.visible){geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;}
    if(thermal.visible){thermalRegions.forEach((region,index)=>{const color=region?gasColor(projection.gasK[region]):[0,0,0];for(let j=0;j<6;j++)thermalColor.set(color,index*18+j*3);});thermalGeometry.attributes.color.needsUpdate=true;}
  },reset(){previous={core:0,bypass:0};travel={core:0,bypass:0};},
    gasAnchors(){return [['Tt3',.6,'compression'],['Tt4',2.3,'combustion'],['Tt5',3.8,'exhaust']].map(([id,x,region])=>{const p=(x+4.25)/(engine.kind==='turboprop'?8.65:9.85),a=passage(engine.kind,'core',p);return {id,region,point:engine.root.localToWorld(new T.Vector3(a.point[0],a.outer+.12,0))};});},
    diagnostics:()=>({streakCapacity:count,arrowTriangles:count*3,thermalTriangles:spans*4,source:'shared simulation flow integrals / station gas temperatures',wallTintApplied:false,sourceMaterialsMutated:false,visualScaling:visual,lastSample}),
    dispose(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();thermalGeometry.dispose();thermalMaterial.dispose();}
  };
}
