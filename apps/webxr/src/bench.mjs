import { createSimulation,operatingProjection } from './simulation.mjs';
export function createBench(kind){
  let simulation=createSimulation(kind),mode='inspect',paused=false,suspended=false,disposed=false,separated=false,history=[],historyAt=0,experiment=null;
  const settings={flow:false,thermal:false,sound:false,volume:.3,playback:1};
  const reason=()=>disposed?'Disposed':separated?'Exploded inspection — operating model frozen':suspended?'Application suspended — resume explicitly':mode!=='bench'?'Inspection mode — operating model frozen':paused?'Test bench paused':null;
  function command(id,value){if(disposed)throw new Error('Disposed test bench');
    if(id==='mode'){if(!['inspect','bench'].includes(value))throw new Error('Invalid bench mode');mode=value;}
    else if(id==='start'){if(separated)throw new Error('Reassemble before starting');if(simulation.read().phase==='Off')paused=suspended=false;simulation.start();}else if(id==='stop')simulation.stop();else if(id==='throttle')simulation.throttle(value);
    else if(id==='altitude')simulation.setEnvironment({altitudeM:value});
    else if(id==='mach')simulation.setEnvironment({mach:value});
    else if(id==='fault')simulation.setFault(value);
    else if(id==='pause'){if(separated&&paused)throw new Error('Reassemble before resuming');if(suspended){suspended=false;paused=false;}else paused=!paused;}
    else if(id==='flow'||id==='thermal'||id==='sound')settings[id]=value===undefined?!settings[id]:!!value;
    else if(id==='volume'||id==='playback'){if(!Number.isFinite(value))throw new Error('Finite visualization setting required');settings[id]=Math.max(id==='volume'?0:.25,Math.min(id==='volume'?1:2,value));}
    else if(id==='experiment'){if(separated)throw new Error('Reassemble before running an experiment');simulation.throttle(0);simulation.start();mode='bench';paused=suspended=false;experiment={stage:'Settling at idle',seconds:0};history=[];historyAt=0;}
    else if(id==='reset'){simulation=createSimulation(kind);experiment=null;history=[];historyAt=0;paused=suspended=false;}
    else throw new Error('Unknown bench command');
  }
  return {command,simulation:()=>simulation,settings,
    setSeparated(value){if(value&&!separated&&simulation.read().phase!=='Off')paused=true;separated=!!value;},suspend(){suspended=true;},
    advance(seconds){if(disposed)throw new Error('Disposed test bench');if(!Number.isFinite(seconds)||seconds<0||seconds>60)throw new Error('Invalid bench elapsed time');if(reason())return simulation.read();
      // Experiment boundaries run on the same fixed simulation clock, not RAF.
      let left=seconds;while(left>1e-9){const h=Math.min(left,.05),s=simulation.advance(h);left-=h;
        if(experiment){if(experiment.stage==='Settling at idle'){if(s.phase==='Idle')experiment.seconds+=h;if(experiment.seconds>=3){simulation.throttle(.75);experiment={stage:'Higher throttle',seconds:0};}}
          else if(experiment.stage==='Higher throttle'){experiment.seconds+=h;if(experiment.seconds>=12){simulation.throttle(0);experiment={stage:'Return to idle',seconds:0};}}
          else if(experiment.stage==='Return to idle'){experiment.seconds+=h;if(experiment.seconds>=12)experiment={stage:'Complete',seconds:0};}}
        if(s.elapsedSeconds-historyAt>=.25-1e-9){historyAt=s.elapsedSeconds;history.push({seconds:s.elapsedSeconds,rpm:s.spools[simulation.config.primary].rpm,burnerK:s.stations.burner.temperatureK,compressorK:s.stations.compressor.temperatureK,exhaustK:s.stations.exhaust.temperatureK,wallK:s.estimatedLinerWallK,pt3Pa:s.stations.compressor.pressurePa,thrustKN:s.performance.netThrustKN,shaftPowerKW:s.performance.shaftPowerKW,altitudeM:s.environment.altitudeM,mach:s.environment.mach,fault:s.fault.id});if(history.length>240)history.shift();}
      }return simulation.read();
    },
    view({includeHistory=true}={}){const state=simulation.read();return {mode,state,settings:{...settings},frozenReason:reason(),paused,suspended,experiment:experiment?{...experiment}:null,history:includeHistory?history.map(p=>({...p})):[],projection:operatingProjection(state)};},
    dispose(){disposed=true;history=[];settings.sound=false;experiment=null;}
  };
}
