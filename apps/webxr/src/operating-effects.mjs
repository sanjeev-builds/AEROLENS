import * as T from './three.mjs';import { passage,gasColor } from './flow-paths.mjs';
// Reuses Mechanica's deterministic sine-hash seeding idea (MIT), not its 2400
// independently timed hot-jet particles. 240 streaks max, one shared flow clock.
export function createOperatingEffects(engine){
  const group=new T.Group();group.name='operating.schematic-gas';engine.root.add(group);
  const count=engine.kind==='turbofan'?240:160,positions=new Float32Array(count*6),colors=new Float32Array(count*6);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
  const material=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}),lines=new T.LineSegments(geometry,material);lines.frustumCulled=false;group.add(lines);
  const thermalPosition=new Float32Array(6*32*6),thermalColor=new Float32Array(thermalPosition.length),thermalGeometry=new T.BufferGeometry();thermalGeometry.setAttribute('position',new T.BufferAttribute(thermalPosition,3));thermalGeometry.setAttribute('color',new T.BufferAttribute(thermalColor,3).setUsage(T.DynamicDrawUsage));
  const thermalMaterial=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.75,depthWrite:false,toneMapped:false}),thermal=new T.LineSegments(thermalGeometry,thermalMaterial);thermal.frustumCulled=false;group.add(thermal);
  const heatStations=[.18,.4,.58,.69,.8,.93];
  for(let station=0;station<6;station++)for(let j=0;j<32;j++)for(let k=0;k<2;k++){const sample=passage(engine.kind,'core',heatStations[station],(j+k)/32*Math.PI*2,.5);thermalPosition.set(sample.point,(station*32*2+j*2+k)*3);}
  const seed=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x);};
  let previous={core:0,bypass:0},travel={core:0,bypass:0},lastClip=null,disposed=false,lastSample=null;
  return {group,update(view){if(disposed)return;const {state,projection,settings,frozenReason,mode}=view;
    group.visible=mode==='bench'&&!frozenReason;const clip=engine.clippingPlanes();if(!!clip.length!==lastClip){for(const m of [material,thermalMaterial]){m.clippingPlanes=clip;m.needsUpdate=true;}lastClip=!!clip.length;}
    for(const path of ['core','bypass'])travel[path]+=(state.flowTravel[path]-previous[path])*.08*settings.playback;previous={...state.flowTravel};
    lines.visible=settings.flow&&projection.coreFlowRatio>.001;thermal.visible=settings.thermal;
    lastSample={sourceTime:projection.sourceTime,coreFlowRatio:projection.coreFlowRatio,bypassFlowRatio:projection.bypassFlowRatio,gasK:{...projection.gasK},flowVisible:group.visible&&lines.visible,thermalVisible:group.visible&&thermal.visible};
    if(lines.visible)for(let i=0;i<count;i++){const path=i>=160?'bypass':'core',ratio=path==='bypass'?projection.bypassFlowRatio:projection.coreFlowRatio,p=(seed(i,1)+travel[path])%1,angle=seed(i,2)*Math.PI*2,r=seed(i,3),head=passage(engine.kind,path,p,angle,r),tail=passage(engine.kind,path,Math.max(0,p-.012),angle,r),color=gasColor(projection.gasK[head.region]);
      positions.set(tail.point,i*6);positions.set(head.point,i*6+3);for(let j=0;j<3;j++){colors[i*6+j]=color[j]*Math.min(1,ratio)*.35;colors[i*6+3+j]=color[j]*Math.min(1,ratio);}}
    if(lines.visible){geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;}
    if(thermal.visible){for(let station=0;station<6;station++){const region=passage(engine.kind,'core',heatStations[station]).region,color=gasColor(projection.gasK[region]);for(let i=0;i<64;i++)thermalColor.set(color,(station*64+i)*3);}thermalGeometry.attributes.color.needsUpdate=true;}
  },reset(){previous={core:0,bypass:0};travel={core:0,bypass:0};},diagnostics:()=>({streakCapacity:count,thermalSegments:192,source:'shared simulation flow integrals / station gas temperatures',wallTintApplied:false,lastSample}),
    dispose(){if(disposed)return;disposed=true;group.removeFromParent();geometry.dispose();material.dispose();thermalGeometry.dispose();thermalMaterial.dispose();}
  };
}
