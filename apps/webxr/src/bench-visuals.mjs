import { gasColor } from './flow-paths.mjs';
// Presentation constants only. Model flow/time/temperatures are unchanged.
export const FLOW_VISUAL={coreCount:64,bypassCount:32,lengthFraction:.038,width:.045,cyclesPerFlowSecond:.08,
  coreColor:[.22,1,.78],bypassColor:[.35,.62,1]};
export const GAS_SCALE={minK:288.15,maxK:1450};
export function colorCSS(rgb){return 'rgb('+rgb.map(c=>Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055))).join(' ')+')';}
export const gasScaleStops=[288.15,600,1000,1450].map(k=>({k,css:colorCSS(gasColor(k))}));
export function drawGasScale(ctx,{x=56,y=875,width=912,height=22,fontSize=25}={}){
  const gradient=ctx.createLinearGradient(x,0,x+width,0);for(const s of gasScaleStops)gradient.addColorStop((s.k-GAS_SCALE.minK)/(GAS_SCALE.maxK-GAS_SCALE.minK),s.css);
  ctx.fillStyle=gradient;ctx.fillRect(x,y,width,height);ctx.fillStyle='#EDF5F7';ctx.font=fontSize+'px "Segoe UI",sans-serif';
  ctx.textAlign='left';ctx.fillText('Gas 288 K',x,y+height+34);ctx.textAlign='center';ctx.fillText('800 K',x+width*.44,y+height+34);ctx.textAlign='right';ctx.fillText('1450 K',x+width,y+height+34);ctx.textAlign='left';
}
