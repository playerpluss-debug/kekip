'use strict';
// undefined = normal room conversation; null = paused performance; name = solo performer.
(function(root){
 class MicrophoneVoice extends root.LateAnswerVoice{
  constructor(...args){super(...args);this.intent=false;this.stageSpeaker=undefined;this.connected=false;}
  blocked(name){return !this.connected||this.stageSpeaker!==undefined&&this.stageSpeaker!==name;}
  setMuted(muted){super.setMuted(muted||this.blocked(this.me));}
  hasTrack(){return this.track?.readyState==='live';}
  refreshPolicy(){this.setMuted(!this.intent||!this.hasTrack());for(const name of this.peers.keys())this.updateVolume(name);}
  setPolicy(state,connected){this.connected=connected;this.stageSpeaker=state?.phase==='sing'?(state.pausedRemaining!=null?null:state.performer):undefined;this.refreshPolicy();}
  async enable(){const epoch=this.epoch;this.intent=true;try{await super.microphone({echoCancellation:true,noiseSuppression:false,autoGainControl:false});if(epoch===this.epoch)this.refreshPolicy();}catch(e){if(epoch===this.epoch){this.intent=false;this.refreshPolicy();}throw e;}}
  disable(){this.intent=false;this.refreshPolicy();}
  updateVolume(name){super.updateVolume(name);const peer=this.peers.get(name);if(peer&&this.blocked(name)){if(peer.meter?.gain)peer.meter.gain.gain.value=0;peer.audio.muted=true;}}
  meter(){if(document.hidden)return;const level=o=>{if(!o)return 0;o.node.getByteTimeDomainData(o.samples);let energy=0;for(const v of o.samples)energy+=((v-128)/128)**2;return Math.min(1,Math.sqrt(energy/o.samples.length)*4);};if(this.me){const n=this.muted?0:level(this.local);this.speaking(this.me,n>.14,n);}for(const [name,p] of this.peers){const n=this.blocked(name)||this.deaf||this.mutes.has(name)?0:level(p.meter);this.speaking(name,n>.14,n);}}
  stop(){this.intent=false;this.connected=false;this.stageSpeaker=undefined;super.stop();}
 }
 root.MicrophoneVoice=MicrophoneVoice;
})(window);
