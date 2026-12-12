// Eye Core 1.0 — isolated reference contract. Not imported by the city yet.
// Source assets: Golge_GUNCEL_ORTAK_CORE.glb and gece/Gece_V73_Uzak.glb.
// Existing Gece eye and lash patches are legacy, NOT compliant replacement geometry.
export const EYE_CORE_VERSION='1.0';
export const EYE_ROLES=Object.freeze(['eye_L','eye_R','upper_L','lower_L','upper_R','lower_R']);
export const BLINK_TARGETS=Object.freeze(['Blink25','Blink50','Blink75','Blink100']);
export const EYE_PROFILES=Object.freeze({
 golge:Object.freeze({asset:'Golge_GUNCEL_ORTAK_CORE.glb',clip:'Golge_Blink',nodes:Object.freeze({eye_L:'eye_L',eye_R:'eye_R',upper_L:'Golge_lid_upper_L',lower_L:'Golge_lid_lower_L',upper_R:'Golge_lid_upper_R',lower_R:'Golge_lid_lower_R'})}),
 geceLegacy:Object.freeze({asset:'gece/Gece_V73_Uzak.glb',clip:'Gece_Idle_Gaze_Blink',nodes:Object.freeze({eye_L:'Gece_fixed_eye_L',eye_R:'Gece_fixed_eye_R',upper_L:'Gece_L_upper_lid',lower_L:'Gece_L_lower_lid',upper_R:'Gece_R_upper_lid',lower_R:'Gece_R_lower_lid'})})
});
// Neutral geometry is the zero-weight state. Interpolate only adjacent targets.
export function blinkWeights(amount){
 if(!Number.isFinite(amount)||amount<0||amount>1)throw new RangeError('Blink closure must be between 0 and 1');
 const weights=[0,0,0,0],step=amount*4,lo=Math.floor(step),fraction=step-lo;
 if(lo>0)weights[lo-1]=1-fraction;
 if(lo<4)weights[lo]=fraction;
 return weights;
}
// Pure GLTF JSON inspection; no loading, disposal, shader or geometry mutation.
export function inspectEyeAsset(json,profile){
 if(!json||!Array.isArray(json.nodes)||!Array.isArray(json.meshes)||!profile?.nodes)throw new TypeError('Invalid eye asset/profile');
 const issues=[],parts={};
 for(const role of EYE_ROLES){
  const name=profile.nodes[role],matches=json.nodes.filter(n=>n.name===name);
  if(matches.length!==1){issues.push(role+': expected one named node');continue;}
  const mesh=json.meshes[matches[0].mesh];
  if(!mesh?.primitives?.length){issues.push(role+': missing mesh primitives');continue;}
  const names=mesh.extras?.targetNames??[];
  const targets=BLINK_TARGETS.map(t=>names.indexOf(t));
  if(targets.some(i=>i<0)||new Set(targets).size!==4)issues.push(role+': noncanonical blink targets');
  const primitives=mesh.primitives.map(p=>({vertices:json.accessors?.[p.attributes?.POSITION]?.count??null,material:json.materials?.[p.material]?.name??null,normalMorphs:targets.map(i=>i>=0&&p.targets?.[i]?.NORMAL!==undefined),positionMorphs:targets.map(i=>i>=0&&p.targets?.[i]?.POSITION!==undefined)}));
  if(primitives.some(p=>p.positionMorphs.some(v=>!v)))issues.push(role+': missing position morphs');
  parts[role]={name,targets:[...names],primitives};
 }
 const clip=json.animations?.find(a=>a.name===profile.clip);
 for(const role of EYE_ROLES)if(!clip?.channels?.some(c=>c.target?.path==='weights'&&json.nodes[c.target.node]?.name===profile.nodes[role]))issues.push(role+': missing clip weight channel');
 return {version:EYE_CORE_VERSION,compatible:issues.length===0,parts,issues};
}
// Bind a compliant Three.js scene only. Resolve all targets before writing.
// Use on a standalone preview without an active facial AnimationMixer;
// otherwise that mixer will overwrite the weights.
export function bindEyeCore(model,profile=EYE_PROFILES.golge){
 if(!model?.getObjectByName)throw new TypeError('Missing model');
 const bindings=EYE_ROLES.map(role=>{
  const mesh=model.getObjectByName(profile.nodes[role]),dict=mesh?.morphTargetDictionary,weights=mesh?.morphTargetInfluences;
  if(!mesh?.isMesh||!dict||!weights)throw new Error('Missing morph mesh: '+role);
  const indices=BLINK_TARGETS.map(t=>dict[t]);
  if(indices.some(i=>!Number.isInteger(i)||i<0||i>=weights.length)||new Set(indices).size!==4)throw new Error('Incompatible blink targets: '+role);
  return {weights,indices};
 });
 let disposed=false;
 const original=bindings.map(b=>b.indices.map(i=>b.weights[i]));
 return Object.freeze({
  setBlink(amount){if(disposed)throw new Error('Eye Core disposed');const values=blinkWeights(amount);for(const b of bindings)for(let i=0;i<4;i++)b.weights[b.indices[i]]=values[i];},
  dispose(){if(disposed)return;for(let n=0;n<bindings.length;n++){const b=bindings[n];for(let i=0;i<4;i++)b.weights[b.indices[i]]=original[n][i];}disposed=true;}
 });
}
