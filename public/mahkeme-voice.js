'use strict';
(function(root){
 class CourtVoice extends root.LateAnswerVoice{
  constructor(...args){super(...args);this.intent=false;this.allowed=new Set();this.connected=false;}
  blocked(name){return !this.connected||!this.allowed.has(name);}
  hasTrack(){return this.track?.readyState==='live';}
  setMuted(value){const next=value||this.blocked(this.me);if(next===this.muted&&(!this.track||this.track.enabled===!next)){this.onMicrophone?.(!!this.track&&!next&&this.hasTrack());return;}super.setMuted(next);}
  refreshPolicy(){this.setMuted(!this.intent||!this.hasTrack());for(const name of this.peers.keys())this.updateVolume(name);}
  setPolicy(state,connected){this.connected=connected;this.allowed=new Set(state?.voiceAllowed||[]);this.refreshPolicy();}
  async enable(){const epoch=this.epoch;this.intent=true;try{await super.microphone({echoCancellation:true,noiseSuppression:true,autoGainControl:true});if(epoch===this.epoch)this.refreshPolicy();}catch(e){if(epoch===this.epoch){this.intent=false;this.refreshPolicy();}throw e;}}
  disable(){this.intent=false;this.refreshPolicy();}
  updateVolume(name){super.updateVolume(name);const peer=this.peers.get(name);if(peer&&this.blocked(name)){if(peer.meter?.gain)peer.meter.gain.gain.value=0;peer.audio.muted=true;}}
  meter(){if(document.hidden)return;const level=o=>{if(!o)return 0;o.node.getByteTimeDomainData(o.samples);let energy=0;for(const v of o.samples)energy+=((v-128)/128)**2;return Math.min(1,Math.sqrt(energy/o.samples.length)*4);};if(this.me){const n=this.muted?0:level(this.local);this.speaking(this.me,n>.14,n);}for(const [name,p] of this.peers){const n=this.blocked(name)||this.deaf||this.mutes.has(name)?0:level(p.meter);this.speaking(name,n>.14,n);}}
  stop(){this.intent=false;this.connected=false;this.allowed.clear();super.stop();}
 }
 root.CourtVoice=CourtVoice;
})(window);
