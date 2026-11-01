import * as T from './three.mjs';
export function boundsCorners(bounds){return Array.from({length:8},(_,i)=>new T.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z));}
// Fit every world-space corner, including the full propeller. No engine geometry changes.
export function fitBounds(bounds,{aspect,fov=42,direction=new T.Vector3(0,.16,1),fill=.86}={}){
  const center=bounds.getCenter(new T.Vector3()),back=direction.clone().normalize();
  const right=new T.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
  const tan=Math.tan(T.MathUtils.degToRad(fov/2))*fill;let distance=.4;
  for(const corner of boundsCorners(bounds)){const p=corner.sub(center),z=p.dot(back);distance=Math.max(distance,z+Math.abs(p.dot(up))/tan,z+Math.abs(p.dot(right))/(tan*aspect));}
  return {center,position:center.clone().addScaledVector(back,distance),distance};
}
