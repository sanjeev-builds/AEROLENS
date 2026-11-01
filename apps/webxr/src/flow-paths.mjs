// Schematic passage envelopes traced against the procedural profiles, not CFD.
// Coordinates are source-model units; no claim that these are calibrated areas.
import * as T from './three.mjs';
const exhaustCurves=[-1,1].map(side=>new T.CatmullRomCurve3([new T.Vector3(4,0,0),new T.Vector3(4.3,0,side*.8),new T.Vector3(4.4,.2,side*1.65)]));
const core=[[-4.25,.65,1.05],[-2.7,.61,1.16],[-1.5,.75,1.12],[.6,.86,1.04],[.7,.68,.90],[.95,.68,.97],[1.9,.68,.94],[2.3,.62,.83],[2.8,.69,.89],[3.7,.57,.88],[4.1,.49,.86],[4.7,.29,.69],[5.6,.18,.50]];
const bypass=[[-4.25,1.48,2.05],[-3.1,1.38,2.1],[-2.5,1.4,2.15],[-1.5,1.33,2.02],[.2,1.25,1.72],[1.2,1.24,1.48],[1.5,1.23,1.5]];
const lerp=(a,b,t)=>a+(b-a)*t;
export function passage(kind,path,progress,angle=0,radiusFraction=.5){
  const p=Math.min(1,Math.max(0,progress)),points=path==='bypass'?bypass:core;
  let x=lerp(points[0][0],kind==='turboprop'&&path==='core'?4.4:points.at(-1)[0],p);
  if(kind==='turboprop'&&path==='core'&&x>3.9){const t=(x-3.9)/.5,side=Math.cos(angle)<0?-1:1,r=.12+.12*radiusFraction;
    // Reuse the exact source tube centreline, deliberately no straight rear jet.
    const center=exhaustCurves[side<0?0:1].getPoint(t),tangent=exhaustCurves[side<0?0:1].getTangent(t),normal=new T.Vector3(0,1,0).cross(tangent).normalize(),binormal=tangent.clone().cross(normal).normalize();
    center.addScaledVector(normal,Math.cos(angle)*r).addScaledVector(binormal,Math.sin(angle)*r);
    return {point:center.toArray(),region:'exhaust',radius:r,inner:0,outer:.38};
  }
  let j=1;while(j<points.length-1&&x>points[j][0])j++;const a=points[j-1],b=points[j],t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0])));
  const inner=lerp(a[1],b[1],t),outer=lerp(a[2],b[2],t),radius=lerp(inner,outer,.15+.7*Math.min(1,Math.max(0,radiusFraction)));
  return {point:[x,Math.sin(angle)*radius,Math.cos(angle)*radius],radius,inner,outer,
    region:path==='bypass'?'bypass':x< -2.7?'intake':x<.7?'compression':x<2.34?'combustion':x<3.8?'turbine':'exhaust'};
}
export function gasColor(temperatureK){const t=Math.min(1,Math.max(0,(temperatureK-288.15)/(1450-288.15)));
  return t<.5?[.12+t*1.6,.58+t*.25,.86-t*1.2]:[.92,.705-(t-.5)*.9,.26-(t-.5)*.3];
}
