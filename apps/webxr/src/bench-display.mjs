import { ENGINE_CONFIGS,FAULTS } from './simulation.mjs';
import { gasScaleStops,colorCSS,FLOW_VISUAL } from './bench-visuals.mjs';
export const spoolLabel={hp:'HP spool',lp:'LP spool',core:'Core shaft',gas:'Gas generator',power:'Power turbine',prop:'Propeller'};
export const faultOptions=Object.values(FAULTS);
export function benchDisplay(view){const {state,settings}=view,cfg=ENGINE_CONFIGS[state.kind],C=K=>Math.round(K-273.15);
  const rpmRows=Object.entries(state.spools).map(([id,s])=>({label:spoolLabel[id],value:Math.round(s.rpm/50)*50,unit:'RPM (approx.)'}));
  const perf=state.performance??{nozzleExitMs:0,bypassExitMs:0,netThrustKN:0,shaftPowerKW:0,overallPR:1};
  const env=state.environment??{altitudeM:0,mach:0,staticTemperatureK:288.15,staticPressurePa:101325,densityRatio:1,flightSpeedMs:0};
  const rows=[...rpmRows,{label:'Tt3 compressor exit gas',value:C(state.stations.compressor.temperatureK),unit:'°C'},
    {label:'Tt4 mixed burner outlet gas',value:C(state.stations.burner.temperatureK),unit:'°C'},
    {label:'Tt5 turbine exit gas',value:C(state.stations.exhaust.temperatureK),unit:'°C'},
    {label:'Liner wall estimate (lag)',value:C(state.estimatedLinerWallK),unit:'°C'},
    {label:'Pt3 total absolute',value:Math.round(state.stations.compressor.pressurePa/1000),unit:'kPa'},
    {label:'Overall pressure ratio',value:Number(perf.overallPR.toFixed(1)),unit:'PR'},
    {label:'Core air estimate',value:Number(state.air.coreKgS.toFixed(1)),unit:'kg/s'},
    ...(cfg.bypassKgS?[{label:'Bypass air estimate',value:Number(state.air.bypassKgS.toFixed(1)),unit:'kg/s'}]:[]),
    {label:'Fuel estimate',value:Number((state.fuelKgS*1000).toFixed(0)),unit:'g/s'},
    {label:'Core nozzle exit velocity',value:Math.round(perf.nozzleExitMs),unit:'m/s'},
    ...(state.kind==='turboprop'
      ?[{label:'Propeller shaft power',value:Math.round(perf.shaftPowerKW),unit:'kW (est.)'}]
      :[{label:'Relative net thrust',value:Number(perf.netThrustKN.toFixed(1)),unit:'kN (est.)'}])];
  const primaryRows=[...rpmRows,rows.find(r=>r.label.startsWith('Tt4'))];
  const probes={
    Tt3:{id:'Tt3',title:'Station 3 · Compressor exit',tempC:C(state.stations.compressor.temperatureK),tempK:Math.round(state.stations.compressor.temperatureK),pressureKPa:Math.round(state.stations.compressor.pressurePa/1000),detail:`OPR ${perf.overallPR.toFixed(1)}:1 · Core air ~${state.air.coreKgS.toFixed(1)} kg/s`,role:'High-pressure air leaving the final axial compressor stage before entering the combustor.'},
    Tt4:{id:'Tt4',title:'Station 4 · Mixed burner outlet',tempC:C(state.stations.burner.temperatureK),tempK:Math.round(state.stations.burner.temperatureK),pressureKPa:Math.round(state.stations.burner.pressurePa/1000),detail:`Fuel ~${Math.round(state.fuelKgS*1000)} g/s · Liner wall ~${C(state.estimatedLinerWallK)} °C`,role:'Mixed gas total temperature after lumped fuel heat addition (not peak local flame temperature).'},
    Tt5:{id:'Tt5',title:'Station 5 · Turbine exit',tempC:C(state.stations.exhaust.temperatureK),tempK:Math.round(state.stations.exhaust.temperatureK),pressureKPa:Math.round(state.stations.exhaust.pressurePa/1000),detail:`Exit jet ~${Math.round(perf.nozzleExitMs)} m/s · ${state.kind==='turboprop'?`Shaft ~${Math.round(perf.shaftPowerKW)} kW`:`Thrust ~${perf.netThrustKN.toFixed(1)} kN`}`,role:'Expanding gas leaving the final turbine stage after supplying compressor, fan or propeller shaft work.'}
  };
  return {phase:state.phase,status:view.frozenReason??state.phase,frozen:!!view.frozenReason,commandPercent:Math.round(state.commandThrottle*100),rows,rpmRows,primaryRows,secondaryRows:rows.filter(r=>!primaryRows.includes(r)),primaryLabel:spoolLabel[cfg.primary],gasScaleStops,
    environment:env,fault:state.fault??FAULTS.none,performance:perf,overTempWarning:!!state.overTempWarning,workLimited:!!state.workLimited,probes,
    routeLegend:cfg.bypassKgS?'Core → teal · Bypass → blue':'Core → teal',coreCSS:colorCSS(FLOW_VISUAL.coreColor),bypassCSS:colorCSS(FLOW_VISUAL.bypassColor),
    temperatureLine:`Gas T3 ${C(state.stations.compressor.temperatureK)} · T4 ${C(state.stations.burner.temperatureK)} · T5 ${C(state.stations.exhaust.temperatureK)} °C`,
    wallLine:`Liner wall ~${C(state.estimatedLinerWallK)} °C · separate lag estimate`,
    flowLine:`Core ~${state.air.coreKgS.toFixed(1)}${cfg.bypassKgS?' / bypass ~'+state.air.bypassKgS.toFixed(1):''} kg/s`,
    pressureFuelLine:`Pt3 ~${Math.round(state.stations.compressor.pressurePa/1000)} kPa abs · fuel ~${Math.round(state.fuelKgS*1000)} g/s`,
    settings,experiment:view.experiment?.stage??null,history:view.history,primaryMaxRPM:cfg.primaryMaxRPM,maxGasK:cfg.maxBurnerK,
    legend:'Schematic overlay, not CFD. Fixed arrow count; speed and brightness follow simulated flow. Gas bands need cutaway. Wall estimate is separate.',
    limitations:'Educational estimates; ISA atmosphere & assumed speed/flow/load maps. Not engine specifications or measured performance.'};
}
export function benchHistoryToCSV(view){
  const kind=view.state?.kind??'turbofan';
  const header=['engine','elapsed_s','primary_rpm','tt3_c','tt4_c','tt5_c','wall_c','pt3_kpa','thrust_kn_est','shaft_power_kw_est','altitude_m','mach','fault'];
  const lines=[header.join(',')];
  const toC=k=>Number.isFinite(k)?(k-273.15).toFixed(2):'';
  for(const s of view.history??[]){
    lines.push([
      kind,
      Number(s.seconds).toFixed(3),
      Number(s.rpm).toFixed(1),
      toC(s.compressorK),
      toC(s.burnerK),
      toC(s.exhaustK),
      toC(s.wallK),
      Number.isFinite(s.pt3Pa)?(s.pt3Pa/1000).toFixed(2):'',
      Number.isFinite(s.thrustKN)?s.thrustKN.toFixed(3):'',
      Number.isFinite(s.shaftPowerKW)?s.shaftPowerKW.toFixed(2):'',
      Number.isFinite(s.altitudeM)?Math.round(s.altitudeM):0,
      Number.isFinite(s.mach)?s.mach.toFixed(2):'0.00',
      s.fault??'none'
    ].join(','));
  }
  return lines.join('\n')+'\n';
}
export function trendLayout(history,{width=1000,height=580,maxRPM=12000,maxK=1450,primaryLabel='Primary shaft'}={}){
  const end=history.at(-1)?.seconds??0,start=Math.max(0,end-60),duration=Math.max(10,end-start),font=Math.max(18,Math.round(width*.025)),left=Math.max(60,Math.round(width*.115)),right=20,gap=font*2.3,plotHeight=(height-gap-30)/2;
  const plots=[{key:'rpm',title:primaryLabel+' · RPM',min:0,max:maxRPM,color:'#6BD4C3',convert:n=>n},{key:'burnerK',title:'Tt4 mixed burner gas · °C',min:15,max:maxK-273.15,color:'#E5B46B',convert:n=>n-273.15}].map((p,index)=>({...p,x:left,y:index*(plotHeight+gap)+font*1.5,w:width-left-right,h:plotHeight-font*3.5}));
  return {width,height,start,duration,font,plots};
}
export function drawTrend(ctx,history,options={}){
  const {x=0,y=0}=options,layout=trendLayout(history,options),{width,height,start,duration,font,plots}=layout;
  ctx.save();ctx.translate(x,y);ctx.fillStyle='#0B1B24';ctx.fillRect(0,0,width,height);ctx.font=font+'px "Segoe UI",sans-serif';
  for(const p of plots){ctx.textAlign='left';ctx.fillStyle=p.color;ctx.fillText('━ '+p.title,p.x,p.y-12);
    for(let i=0;i<3;i++){const py=p.y+p.h*i/2;ctx.strokeStyle='#29424D';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,py);ctx.lineTo(p.x+p.w,py);ctx.stroke();ctx.fillStyle='#AFC1CA';ctx.textAlign='right';ctx.fillText(Math.round(p.max-(p.max-p.min)*i/2).toLocaleString('en'),p.x-12,py+font*.35);}
    for(let i=0;i<4;i++){const px=p.x+p.w*i/3;ctx.fillStyle='#AFC1CA';ctx.textAlign=i===0?'left':i===3?'right':'center';ctx.fillText((start+duration*i/3).toFixed(0)+' s',px,p.y+p.h+font*1.3);}
    ctx.strokeStyle=p.color;ctx.lineWidth=3;ctx.beginPath();history.forEach((sample,i)=>{const px=p.x+(sample.seconds-start)/duration*p.w,py=p.y+(1-Math.max(0,Math.min(1,(p.convert(sample[p.key])-p.min)/(p.max-p.min))))*p.h;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.stroke();
  }
  ctx.textAlign='center';ctx.fillStyle='#AFC1CA';ctx.fillText(history.length?'Elapsed simulation time (s) · last ≤60 s':'Start engine or experiment to collect model history',width/2,height-5);ctx.restore();return layout;
}
