// Synthesized approximation, not an engine recording. No third-party samples.
export function createEngineAudio({factory=()=>new (globalThis.AudioContext??globalThis.webkitAudioContext)()}={}){
  let context=null,nodes=[],master=null,hp,lp,filter,noiseGain,enabled=false,disposed=false,timer=null,lastParameters=null;
  const ramp=(param,value,tau=.12)=>param?.setTargetAtTime(value,context.currentTime,tau);
  function build(){context=factory();master=context.createGain();master.gain.value=0;master.connect(context.destination);nodes.push(master);
    for(const [key,type,gain] of [['hp','sine',.35],['lp','triangle',.18]]){const oscillator=context.createOscillator(),level=context.createGain();oscillator.type=type;level.gain.value=gain;oscillator.connect(level);level.connect(master);oscillator.start();nodes.push(oscillator,level);if(key==='hp')hp=oscillator;else lp=oscillator;}
    const noise=context.createBufferSource(),buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);let n=17;for(let i=0;i<data.length;i++){n=(1664525*n+1013904223)>>>0;data[i]=(n/4294967296*2-1)*.6;}
    noise.buffer=buffer;noise.loop=true;filter=context.createBiquadFilter();filter.type='lowpass';noiseGain=context.createGain();noiseGain.gain.value=0;noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(master);noise.start();nodes.push(noise,filter,noiseGain);
  }
  return {async enable(){if(disposed)throw new Error('Disposed engine audio');clearTimeout(timer);if(!context)build();await context.resume();enabled=true;},
    update(view){const params=view.projection.audio,muted=!enabled||!view.settings.sound||view.frozenReason||view.mode!=='bench';lastParameters={sourceTime:view.projection.sourceTime,primaryHz:params.primaryHz,secondaryHz:params.secondaryHz,gainTarget:muted?0:params.gain*view.settings.volume};if(!context||disposed)return;
      ramp(hp.frequency,params.primaryHz,.18);ramp(lp.frequency,params.secondaryHz,.18);ramp(filter.frequency,params.noiseCutoffHz,.2);ramp(noiseGain.gain,.45*params.combustion,.15);ramp(master.gain,muted?0:params.gain*view.settings.volume,.08);},
    mute(){enabled=false;if(context){master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(0,context.currentTime,.025);clearTimeout(timer);timer=setTimeout(()=>context?.suspend().catch(()=>{}),140);}},
    suspend(){enabled=false;clearTimeout(timer);if(context){master.gain.cancelScheduledValues(context.currentTime);master.gain.value=0;context.suspend().catch(()=>{});}},
    status:()=>({initialized:!!context,enabled,state:context?.state??'not initialized',nodeCount:nodes.length,classification:'Synthesized approximation; not a recording',lastParameters}),
    dispose(){if(disposed)return;disposed=true;enabled=false;clearTimeout(timer);for(const node of nodes){try{node.stop?.();}catch{}node.disconnect();}nodes=[];context?.close().catch(()=>{});context=null;}
  };
}
