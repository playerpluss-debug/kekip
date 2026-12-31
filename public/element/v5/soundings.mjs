// All recordings are CC0. Source and authors in kekipoly-audio/manifest.json.
export function soundings(signal, seat) {
  const clip = (name, volume) => {
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = volume;
    audio.src = "/party-lab/kekipoly-audio/audio/"+name+".mp3";
    return audio;
  };
  const surf = clip("r3-fssea-amb-d41ad1f", .08);
  const latch = clip("rpg-audio_metallatch-d3993a7", .18);
  const stone = [0,1].map(()=>clip("r3-fsstone3-fx-082557c",.15));
  const all = [surf,latch,...stone];
  const play = sound => sound.play().catch(()=>{});
  const pause = () => all.forEach(audio=>audio.pause());
  signal.addEventListener("abort",pause,{once:true});
  surf.loop=true;
  let next=0, charged=false;
  return {
    sync(on) { if(on) play(surf); else pause(); },
    tick(a) {
      const b=a.skiff;
      const target=b ? .21+.08*Math.min(1,b.index/10) : .084;
      surf.volume+=(target-surf.volume)*.07;
      if(b?.reserve && !charged) this.strike(a);
      charged=!!b?.reserve;
    },
    strike(a) {
      if(a.age<next) return;
      next=a.age+14;
      latch.playbackRate=a.skiff?.prism?.keeper?.phase==="pull"?.74:1;
      latch.currentTime=0;
      play(latch);
    },
    floor(p,i,players,wood) {
      const other=players[seat];
      const distance=other?Math.hypot(p.x-other.x,p.z-other.z):0;
      const sound=p.floor.startsWith("towerRamp")?stone[i]:wood;
      sound.volume=.17/(1+distance*.16);
      return sound;
    },
  };
}
