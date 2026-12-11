// Data-only adapter for the existing KEKIP direction retargeter. No scene changes.
// Mixamo source files remain private; only derived joint segment directions are used.
// Preserve the original idle pose; only excessive horizontal ankle-to-toe
// rotation is clamped relative to each source foot's neutral direction.
// Keep pitch, length, and every other joint's source motion unchanged.
export function limitFishingIdleFoot(direction,neutral,maxYaw=Math.PI/15){
 const yaw=Math.atan2(direction.x,direction.z),base=Math.atan2(neutral.x,neutral.z);
 const delta=Math.atan2(Math.sin(yaw-base),Math.cos(yaw-base));
 if(Math.abs(delta)<=maxYaw)return direction;
 const a=base+Math.sign(delta)*maxYaw,r=Math.hypot(direction.x,direction.z);
 direction.x=Math.sin(a)*r;direction.z=Math.cos(a)*r;return direction;
}
export function createFishingLibrary(T, dataset) {
 const names=['pelvis','spine','chest','neck','head','left_shoulder','left_elbow','left_hand','left_hip','left_knee','left_foot','right_shoulder','right_elbow','right_hand','right_hip','right_knee','right_foot'];
 if(dataset?.version!==1 || dataset.names?.join(',')!==names.join(','))throw Error('Invalid fishing data format');
 const decoded=new Map();
 for(const kind of ['cast','idle','reel','failed',...(dataset.clips?.victory?['victory']:[])]){
  const r=dataset.clips?.[kind];
  if(!r||r.fps!==30||!Number.isInteger(r.frames)||r.frames<2||Math.abs(r.duration-(r.frames-1)/30)>1e-5)throw Error('Invalid fishing clip '+kind);
  const d=Int8Array.from(atob(r.encoded),c=>c.charCodeAt(0));
  if(d.length!==(r.frames+1)*names.length*3)throw Error('Invalid fishing frame data '+kind);
  for(let i=0;i<d.length;i+=3){const n=Math.hypot(d[i],d[i+1],d[i+2]);if(n<125||n>129)throw Error('Invalid fishing direction '+kind);}
  decoded.set(kind,{r,d});
 }
 function source(kind){
  const {r,d}=decoded.get(kind)??{};if(!r)throw Error('Unknown fishing clip '+kind);
  const vector=(f,i)=>new T.Vector3().fromArray(d,(f*names.length+i)*3).normalize();
  return {duration:r.duration,bones:r.source==='Mixamo'?65:66,tracks:null,missing:[],loop:kind==='idle',soleContact:false,slipCorrection:false,restDirections:new Map(names.map((n,i)=>[n,vector(0,i)])),frame(t){
   if(!Number.isFinite(t))throw Error('Invalid fishing time');
   const time=kind==='idle'?((t%r.duration)+r.duration)%r.duration:Math.max(0,Math.min(r.duration,t));
   const f=Math.min(r.frames-1,time*30),a=Math.floor(f),b=Math.min(r.frames-1,a+1),u=f-a;
   return new Map(names.map((n,i)=>{
    const v=vector(a+1,i).lerp(vector(b+1,i),u).normalize();
    return [n,kind==='idle'&&n.endsWith('_foot')?limitFishingIdleFoot(v,vector(0,i)):v];
   }));
  },dispose(){}};
 }
 return Object.freeze({source,profiles:Object.freeze(Object.fromEntries([...decoded].map(([k,{r}])=>[k,Object.freeze({name:r.name,source:r.source,frames:r.frames,duration:r.duration,loop:r.loop,sha256:r.sha256})])))});
}
