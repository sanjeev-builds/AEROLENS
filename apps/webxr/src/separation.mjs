import * as T from './three.mjs';
import { meshBoundsPoints } from './framing.mjs';
// Bounds are measured in the common engine frame, with any current inspection
// translation removed. Geometry is frozen during separation, not re-authored.
export function moduleRestBounds(root,groups,homes){
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),bounds={};
  for(const [id,group] of Object.entries(groups)){
    const delta=group.position.clone().sub(homes.get(id));
    bounds[id]=new T.Box3().setFromPoints(meshBoundsPoints(group).map(p=>p.applyMatrix4(inverse).sub(delta)));
  }return bounds;
}
export function planSeparation(bounds,clearance=.65){
  if(!(Number.isFinite(clearance)&&clearance>0))throw new Error('Positive separation clearance required');
  const deltas={},placed={},order=['fan','compressor','combustor','turbine','nozzle'];
  const total=order.reduce((sum,id)=>sum+bounds[id].getSize(new T.Vector3()).x,0)+clearance*(order.length-1);let cursor=-total/2;
  for(const id of order){const b=bounds[id],center=b.getCenter(new T.Vector3());deltas[id]=new T.Vector3(cursor-b.min.x,-center.y,-center.z);placed[id]=b.clone().translate(deltas[id]);cursor=placed[id].max.x+clearance;}
  const core=new T.Box3();for(const id of order)core.union(placed[id]);
  for(const [id,upper] of [['casing',true],['shaft',false]]){const b=bounds[id],center=b.getCenter(new T.Vector3());
    // Separate in depth as well: overhead inspection must not simply look
    // through the enclosing casing to see the row of core modules below it.
    deltas[id]=new T.Vector3(-center.x,upper?core.max.y+clearance-b.min.y:core.min.y-clearance-b.max.y,
      upper?core.max.z+clearance-b.min.z:core.min.z-clearance-b.max.z);placed[id]=b.clone().translate(deltas[id]);}
  return {clearance,deltas,placed};
}
export function boundingGap(a,b){const gaps=['x','y','z'].map(axis=>Math.max(0,a.min[axis]-b.max[axis],b.min[axis]-a.max[axis]));return Math.hypot(...gaps);}
export function separationAudit(bounds,clearance=.65){const checks=[],ids=Object.keys(bounds);for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const distance=boundingGap(bounds[ids[i]],bounds[ids[j]]);checks.push({a:ids[i],b:ids[j],gap:distance,passed:distance>=clearance-1e-6});
}return {clearance,passed:checks.every(c=>c.passed),checks};}
