// Original additive clips, sampled with the action clock so remote frames
// can skip directly to contact and recovery. Offsets use the rig's local axes.
const tracks = {
  roll: {
    hip_L: [0, -0.55, -1.1, -0.8, 0],
    hip_R: [0, -0.3, -1.25, -1, 0],
    knee_L: [0, 0.7, 1.6, 1.15, 0],
    knee_R: [0, 0.4, 1.5, 1.32, 0],
    neck: [0, -0.28, 0.37, 0.26, 0],
    spine: [0, -0.24, 0.5, 0.38, 0],
    shoulder_R: [0, -0.72, -1.62, -0.92, 0],
    elbow_R: [0, -0.4, -1, -0.5, 0],
    shoulder_L: [0, -1.13, -1.48, -1, 0],
    elbow_L: [0, -0.7, -0.98, -0.6, 0],
  },
  guard: {
    neck: [0, 0.09, 0.34, 0.17, 0],
    spine: [0, 0.13, -0.12, 0.14, 0],
    shoulder_L: [0, -0.6, -1, -0.68, 0],
    elbow_L: [0, -0.9, -1.48, -1, 0],
    shoulder_R: [0, -0.4, -0.92, -0.6, 0],
    elbow_R: [0, -0.5, -1.3, -0.62, 0],
  },
  throw: {
    spine: [0, -0.22, 0.31, 0.14, 0],
    neck: [0, 0.12, -0.18, -0.13, 0],
    shoulder_R: [0, -2.3, -1.48, -0.8, 0],
    elbow_R: [0, -1.27, -0.1, -0.13, 0],
    shoulder_L: [0, -1.14, 0.27, 0.14, 0],
    elbow_L: [0, -0.46, -0.72, -0.56, 0],
  },
  punch: {
    spine: [0, -0.1, 0.22, 0.18, 0],
    shoulder_R: [0, -0.52, -1.58, -1.21, 0],
    elbow_R: [0, -1.49, -0.04, -0.54, 0],
    elbow_L: [0, -1.2, -1.51, -0.84, 0],
  },
  drink: {
    neck: [0, 0.14, -0.42, -0.28, 0],
    spine: [0, 0.06, -0.13, -0.04, 0],
    elbow_R: [0, -0.88, -1.78, -1.55, 0],
  },
  flinch: {
    neck: [0, -0.36, 0.13, 0.22, 0],
    spine: [0, -0.34, -0.08, 0.26, 0],
    shoulder_L: [0, -1.23, -1.74, -0.59, 0],
    shoulder_R: [0, -1.36, -1.8, -0.61, 0],
  },
  tease: {
    neck: [0, -0.16, 0.22, -0.26, 0],
    spine: [0, 0.11, 0.37, 0.12, 0],
    shoulder_R: [0, -1.58, -2.37, -1.58, 0],
    elbow_R: [0, -0.63, -0.28, -0.89, 0],
  },
  slip: {
    shoulder_L: [0, -1.21, 0.3, -0.43, 0],
    shoulder_R: [0, 0.27, -1.49, -0.74, 0],
    spine: [0, -0.2, 0.22, -0.18, 0],
    neck: [0, 0.23, -0.25, 0.15, 0],
  },
};
// Additional original full-body performances: triples are local XYZ Euler
// offsets, not a replacement animation or world-space movement. First and
// last samples are neutral so the locomotion mixer keeps owning the footing.
const arc=(a,b,c)=>[[0,0,0],a,b,c,[0,0,0]];
Object.assign(tracks,{
 dice: {chest:arc([-.1,.23,0],[.12,-.24,0],[0,.08,0]),shoulder_R:arc([-.75,.2,-.22],[-1.65,-.18,-.3],[-.55,0,-.08]),elbow_R:[0,-1.4,-.2,-.65,0],neck:[0,.18,-.12,.04,0]},
 boost: {spine:arc([.18,-.13,0],[-.18,.1,0],[-.1,0,0]),shoulder_L:arc([-.65,0,.35],[-1.7,0,.3],[-.5,0,0]),shoulder_R:arc([-.65,0,-.35],[-1.7,0,-.3],[-.5,0,0]),elbow_L:[0,-1.3,-.37,-.8,0],elbow_R:[0,-1.3,-.37,-.8,0]},
 frost: {chest:arc([-.12,-.25,0],[.2,.18,0],[.06,0,0]),shoulder_R:arc([-.95,.2,-.2],[-1.65,0,-.35],[-.88,0,0]),elbow_R:[0,-1.15,-.1,-.36,0],shoulder_L:arc([-.3,0,.25],[-.7,0,.5],[-.3,0,.2])},
 swap: {chest:arc([0,-.35,-.1],[0,.35,.1],[0,0,0]),shoulder_L:arc([-.65,0,.5],[-1.4,.15,.4],[-.4,0,.3]),shoulder_R:arc([-.65,0,-.5],[-1.4,-.15,-.4],[-.4,0,-.3]),elbow_L:[0,-.8,-.4,-.3,0],elbow_R:[0,-.8,-.4,-.3,0]},
 steal: {chest:arc([.18,.18,0],[.26,-.22,.1],[-.12,0,0]),shoulder_R:arc([-.55,0,-.2],[-1.33,.15,-.1],[-.5,0,0]),elbow_R:[0,-.35,-.1,-1.5,0],neck:arc([.14,-.25,0],[.15,.12,0],[-.12,0,0])},
 charm: {shoulder_L:arc([-.5,0,.36],[-1.35,0,.65],[-.6,0,.2]),shoulder_R:arc([-.57,0,-.36],[-1.55,0,-.65],[-.6,0,-.2]),elbow_L:[0,-1.1,-.6,-.8,0],elbow_R:[0,-1.2,-.5,-.8,0],neck:[0,.12,-.18,.08,0]},
 plant: {spine:[0,.21,.43,.18,0],neck:[0,.32,.48,.12,0],shoulder_R:[0,-.45,-.82,-.45,0],elbow_R:[0,-.86,-.45,-.9,0],shoulder_L:arc([-.36,0,.3],[-.6,0,.4],[-.25,0,.2])},
 open: {spine:[0,.18,.28,-.14,0],shoulder_L:arc([-.6,0,.25],[-.72,0,.6],[-1.65,0,.6]),shoulder_R:arc([-.6,0,-.25],[-.72,0,-.6],[-1.65,0,-.6]),elbow_L:[0,-1.1,-.35,-.6,0],elbow_R:[0,-1.1,-.35,-.6,0],neck:[0,.25,.32,-.17,0]},
 rewind: {chest:arc([0,.28,-.15],[0,-.38,.15],[0,.22,0]),shoulder_R:arc([-.9,0,-.25],[-1.5,.2,-.6],[-.7,0,-.35]),shoulder_L:arc([-.65,0,.3],[-1.25,-.2,.6],[-.4,0,.2]),neck:arc([.12,-.3,0],[-.18,.3,0],[0,0,0])},
 cloak: {chest:[0,.12,-.14,-.1,0],shoulder_L:arc([-.48,0,.24],[-.8,0,.83],[-.5,0,.35]),shoulder_R:arc([-.48,0,-.24],[-.8,0,-.83],[-.5,0,-.35]),elbow_L:[0,-1.35,-.55,-.72,0],elbow_R:[0,-1.35,-.55,-.72,0]},
 shiver: {chest:arc([.18,0,.12],[.25,0,-.1],[.14,0,.06]),shoulder_L:arc([-.5,0,.22],[-.68,0,.28],[-.45,0,.12]),shoulder_R:arc([-.5,0,-.22],[-.68,0,-.28],[-.45,0,-.12]),elbow_L:[0,-1.45,-1.55,-.9,0],elbow_R:[0,-1.45,-1.55,-.9,0],neck:[0,.25,.35,.15,0]},
 surprise: {spine:[0,-.12,-.2,.03,0],shoulder_L:arc([-.25,0,.5],[-.85,0,.75],[-.4,0,.22]),shoulder_R:arc([-.25,0,-.5],[-.85,0,-.75],[-.4,0,-.22]),neck:[0,-.22,-.14,.1,0]},
 triumph:{chest:[0,-.1,-.18,-.08,0],shoulder_L:arc([-.8,0,.4],[-2.15,0,.3],[-1.15,0,.55]),shoulder_R:arc([-.8,0,-.4],[-2.15,0,-.3],[-1.15,0,-.55]),elbow_L:[0,-1.4,-.65,-1,0],elbow_R:[0,-1.4,-.65,-1,0],neck:[0,-.1,-.22,0,0]},
 setback:{spine:[0,.12,.29,.18,0],neck:[0,.18,.36,.2,0],shoulder_R:arc([-.25,0,-.2],[-1.12,.2,-.22],[-.56,0,-.35]),elbow_R:[0,-1.1,-1.55,-1,0]},
 shieldBreak:{chest:arc([-.08,.2,.16],[-.3,-.25,-.18],[.12,0,.04]),neck:[0,-.3,.18,.12,0],shoulder_L:arc([-.8,0,.3],[-.6,0,1.1],[-.4,0,.25]),shoulder_R:arc([-.8,0,-.3],[-.6,0,-1.1],[-.4,0,-.25]),elbow_L:[0,-1.3,-.25,-.6,0],elbow_R:[0,-1.3,-.25,-.6,0]},
 shockHit:{spine:[0,-.23,-.36,.22,0],neck:[0,-.18,-.34,.08,0],shoulder_L:arc([-.4,0,.9],[-1,0,.85],[-.25,0,.28]),shoulder_R:arc([-.4,0,-.9],[-1,0,-.85],[-.25,0,-.28]),elbow_L:[0,-.5,-.8,-.6,0],elbow_R:[0,-.5,-.8,-.6,0]},
 blastRecoil:{hip_L:[0,-.22,-.5,-.20,0],hip_R:[0,-.35,-.65,-.18,0],knee_L:[0,.32,.7,.25,0],knee_R:[0,.45,.85,.32,0],spine:arc([-.22,0,-.12],[-.32,0,.16],[.18,0,0]),neck:[0,-.32,.2,.13,0],shoulder_L:arc([-.35,0,.88],[-1.25,0,1.0],[-.48,0,.28]),shoulder_R:arc([-.35,0,-.88],[-1.25,0,-1.0],[-.48,0,-.28]),elbow_L:[0,-.65,-1.15,-.64,0],elbow_R:[0,-.65,-1.15,-.64,0]},
 rebirth:{hip_L:[0,-.4,-.22,-.06,0],hip_R:[0,-.4,-.22,-.06,0],knee_L:[0,.6,.32,.08,0],knee_R:[0,.6,.32,.08,0],spine:[0,.25,.05,-.14,0],neck:[0,.24,-.15,-.08,0],shoulder_L:arc([-.52,0,.25],[-1.32,0,.78],[-.75,0,.44]),shoulder_R:arc([-.52,0,-.25],[-1.32,0,-.78],[-.75,0,-.44]),elbow_L:[0,-1.1,-.32,-.4,0],elbow_R:[0,-1.1,-.32,-.4,0]},
 trapStagger:{hip_L:[0,-.26,-.4,-.14,0],hip_R:[0,-.15,-.48,-.2,0],knee_L:[0,.35,.55,.15,0],knee_R:[0,.23,.64,.18,0],spine:arc([.22,0,.25],[-.22,0,-.25],[.15,0,.1]),neck:arc([-.24,0,.05],[.2,0,-.08],[.1,0,0]),shoulder_L:arc([-.35,0,.92],[-1.15,0,.8],[-.35,0,.24]),shoulder_R:arc([-.4,0,-.92],[-1.15,0,-.8],[-.35,0,-.24]),elbow_L:[0,-.4,-.9,-.6,0],elbow_R:[0,-.4,-.9,-.6,0]},

});
const casts=['dice','boost','frost','swap','guard','steal','charm','dice','plant','open','throw','plant','drink','punch','punch','rewind',null,'cloak'];
export const CARD_MS=2200;
export const CARD_CONTACT=.62;
export function cardLocalProgress(id,age,secondary=false){
 const u=age/CARD_MS;
 return id===16&&secondary?(u-.38)/.62:u;
}
// Keep teleport and knockback visual-only. A jump to a distant stop must
// not look like walking through the map, and a delayed collateral hit must
// not move before the contact frame.
export function cardTravel(id,progress,{reborn=false}={}){
 if(!Number.isFinite(progress))return 1;
 if(reborn||id===3||id===15)return progress<CARD_CONTACT?0:1;
 if(id!==16)return 1;
 const v=Math.max(0,Math.min(1,(progress-CARD_CONTACT)/.34));
 return v*(2-v);
}
export function cardPerformance(id,u,recipient=false,impact={}){
 if(!Number.isInteger(id)||id<0||id>17||!Number.isFinite(u)||u<=0||u>=1)return null;
 if(!recipient){
  const clip=casts[id];
  if(!clip)return null;
  const fast=[2,5,10,13,14].includes(id);
  const progress=fast?Math.min(1,u/.83):u;
  return {clip,progress};
 }
 if(impact.blocked)return {clip:'guard',progress:Math.max(0,(u-.30)/.70)};
 if(u<CARD_CONTACT)return null;
 const progress=(u-CARD_CONTACT)/(1-CARD_CONTACT);
 if(impact.broken)return {clip:'shieldBreak',progress};
 if(id===14&&impact.damage>0)return {clip:'shockHit',progress};
 if(impact.damage>0)return castMotion(id,u,true,false,impact.damage);
 if(id===2)return {clip:'shiver',progress};
 if(id===3||id===5)return {clip:'surprise',progress};
 return null;
}
export function celebrationPose(age,winner=true,slot=0){
 if(!Number.isFinite(age)||age<0)return null;
 const cycle=winner?1.8:2.6,u=((age+(slot%3)*.12)%cycle)/cycle;
 return {clip:winner?'triumph':'setback',progress:u,lift:winner?.16*Math.sin(Math.PI*u)**2:0,pitch:winner?0:.08*Math.sin(Math.PI*u)};
}
// Ease into anticipation and out of recovery, keeping the two contact keys fixed.
export function clipTime(t) {
  t = Math.max(0, Math.min(1, t));
  if (t < 0.26) {
    const u = t / 0.26;
    return 0.26 * u * u * (2 - u);
  }
  if (t > 0.74) {
    const u = (1 - t) / 0.26;
    return 1 - 0.26 * u * u * (2 - u);
  }
  return t;
}
export function stunts(T, model) {
  const clips = new Map(),
    active = [],
    q = new T.Quaternion();
  function bind(name) {
    const rows = [];
    for (const [key, angles] of Object.entries(tracks[name])) {
      const bone = model.getObjectByName(key);
      if (!bone?.isBone) continue;
      const data = angles.flatMap((x) => q.setFromEuler(new T.Euler(...(Array.isArray(x)?x:[x,0,0]))).toArray());
      const track = new T.QuaternionKeyframeTrack(key + '.quaternion', [0, 0.26, 0.47, 0.74, 1], data);
      rows.push({ bone, base: new T.Quaternion(), curve: track.createInterpolant() });
    }
    clips.set(name, rows);
    return rows;
  }
  return {
    sample(c) {
      if (!Object.hasOwn(tracks, c?.clip) || !Number.isFinite(c.progress)) return;
      for (const row of clips.get(c.clip) ?? bind(c.clip)) {
        row.base.copy(row.bone.quaternion);
        row.bone.quaternion.multiply(q.fromArray(row.curve.evaluate(clipTime(c.progress))));
        active.push(row);
      }
    },
    restore() {
      while (active.length) {
        const { bone, base } = active.pop();
        bone.quaternion.copy(base);
      }
    },
  };
}
export function castMotion(id, u, recipient, blocked, damage) {
  if (u <= 0 || u >= 1) return null;
  if (!recipient) {
    if (id === 12) return { clip: 'drink', progress: u };
    if ([2, 5, 8, 10, 11].includes(id)) return { clip: 'throw', progress: Math.min(1, u / 0.57) };
    if (id === 13 || id === 14) return { clip: 'punch', progress: Math.min(1, u / 0.79) };
    return null;
  }
  if (blocked) return { clip: 'guard', progress: Math.max(0, (u - 0.3) / 0.7) };
  if (u < 0.62 || !damage) return null;
  const v = (u - 0.62) / 0.38;
  if (id !== 16) return { clip: 'flinch', progress: v };
  // Roll around the body centre rather than the feet. Rejoin the pawn
  // exactly at rest without moving the authoritative network transform.
  const a = v * v * (3 - 2 * v) * Math.PI * 2;
  return {
    clip: 'roll',
    progress: v,
    lift: 0.86 * (1 - Math.cos(a)) + 0.32 * Math.sin(v * Math.PI),
    pitch: -a,
    lean: 0,
    brace: 0,
    twist: 0,
  };
}

// Sample the existing eyelid clips on impact. No edits to face meshes or cosmetics.
export function reactionTime(character, elapsed, pose, gesture) {
  if (gesture?.kind === 'cheer') return 0;
  if (!pose) return elapsed;
  const contact = pose.clip === 'flinch' || pose.clip === 'roll' || pose.clip === 'slip' || pose.clip === 'shiver' || ['shieldBreak','shockHit','trapStagger','blastRecoil'].includes(pose.clip);
  const guard = pose.clip === 'guard';
  const t = pose.progress;
  const shut = contact
    ? Math.sin(Math.PI * Math.min(1, t / 0.48))
    : guard
      ? Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.35) / 0.34)))
      : pose.action === 'sad'
        ? 0.56 * pose.force
        : pose.action === 'tumble'
          ? pose.force
          : 0;
  if (!(shut > 1e-6)) return elapsed;
  return character === 'golge' ? 1.2 + 0.16 * shut : 3.7 + 0.14 * shut;
}
