import { ENGINE_CONFIGS } from './simulation.mjs';
export const spoolLabel={hp:'HP spool',lp:'LP spool',core:'Core shaft',gas:'Gas generator',power:'Power turbine',prop:'Propeller'};
export function benchDisplay(view){const {state,settings}=view,cfg=ENGINE_CONFIGS[state.kind],C=K=>Math.round(K-273.15);
  const rpmRows=Object.entries(state.spools).map(([id,s])=>({label:spoolLabel[id],value:Math.round(s.rpm/50)*50,unit:'RPM (approx.)'}));
  const rows=[...rpmRows,{label:'Tt3 compressor exit gas',value:C(state.stations.compressor.temperatureK),unit:'°C'},
    {label:'Tt4 mixed burner outlet gas',value:C(state.stations.burner.temperatureK),unit:'°C'},
    {label:'Tt5 turbine exit gas',value:C(state.stations.exhaust.temperatureK),unit:'°C'},
    {label:'Liner wall estimate (lag)',value:C(state.estimatedLinerWallK),unit:'°C'},
    {label:'Pt3 total absolute',value:Math.round(state.stations.compressor.pressurePa/1000),unit:'kPa'},
    {label:'Core air estimate',value:Number(state.air.coreKgS.toFixed(1)),unit:'kg/s'},
    ...(cfg.bypassKgS?[{label:'Bypass air estimate',value:Number(state.air.bypassKgS.toFixed(1)),unit:'kg/s'}]:[]),
    {label:'Fuel estimate',value:Number((state.fuelKgS*1000).toFixed(0)),unit:'g/s'}];
  return {phase:state.phase,status:view.frozenReason??state.phase,frozen:!!view.frozenReason,commandPercent:Math.round(state.commandThrottle*100),rows,rpmRows,
    temperatureLine:`Gas T3 ${C(state.stations.compressor.temperatureK)} · T4 ${C(state.stations.burner.temperatureK)} · T5 ${C(state.stations.exhaust.temperatureK)} °C`,
    wallLine:`Liner wall ~${C(state.estimatedLinerWallK)} °C · separate lag estimate`,
    flowLine:`Core ~${state.air.coreKgS.toFixed(1)}${cfg.bypassKgS?' / bypass ~'+state.air.bypassKgS.toFixed(1):''} kg/s`,
    pressureFuelLine:`Pt3 ~${Math.round(state.stations.compressor.pressurePa/1000)} kPa abs · fuel ~${Math.round(state.fuelKgS*1000)} g/s`,
    settings,experiment:view.experiment?.stage??null,history:view.history,primaryMaxRPM:cfg.primaryMaxRPM,maxGasK:cfg.maxBurnerK,
    legend:'Schematic flow, not CFD · fixed tracers, intensity normalized to scenario mass flow. Gas colour: 288 K cool → 1450 K hot.',
    limitations:'Educational estimates; fixed ambient, assumed speed/flow/load maps. Not engine specifications or measured performance.'};
}
export function drawTrend(ctx,history,{x=0,y=0,width=540,height=220,maxRPM=12000,maxK=1450}={}){
  ctx.fillStyle='#0B1B24';ctx.fillRect(x,y,width,height);ctx.strokeStyle='#36515D';ctx.strokeRect(x,y,width,height);
  if(history.length<2)return;const start=Math.max(history[0].seconds,history.at(-1).seconds-60),duration=Math.max(10,history.at(-1).seconds-start),plot={x:x+12,y:y+20,w:width-24,h:height-50};
  for(const [key,max,color,offset] of [['rpm',maxRPM,'#6BD4C3',0],['burnerK',maxK,'#E5B46B',288.15]]){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();history.forEach((p,i)=>{const px=plot.x+(p.seconds-start)/duration*plot.w,py=plot.y+(1-Math.min(1,Math.max(0,(p[key]-offset)/(max-offset))))*plot.h;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.stroke();}
  ctx.fillStyle='#AFC1CA';ctx.font=(width>600?'26':'18')+'px "Segoe UI", sans-serif';ctx.fillText('Primary RPM (0–'+maxRPM+') / Tt4 gas (288–'+maxK+' K)',x+12,y+height-12);
}
