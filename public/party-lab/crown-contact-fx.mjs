import {CARD_MS} from './crown-stunts.mjs';
// Contact animation is entirely driven by authoritative before/after snapshots.
// No physics, currency or HP writes. Shared beat: 62% of the cast.
export const CONTACT_MS=(CARD_MS*.62);
export const contactTime=(id,secondary=false)=>id===16&&secondary?(0.38+0.62*0.62)*CARD_MS:CONTACT_MS;
export function hitDelta(before,after,id,origin,destination){
 if(!before||!after)return null;
 const reborn=!!after.protected&&!before.protected;
 return {origin,destination,reborn,blocked:!!before.shield&&!after.shield&&id!==13,
  broken:id===13&&!!before.shield&&!after.shield,
  damage:reborn?before.hp:Math.max(0,(before.hp??100)-(after.hp??100)),
  before:before.hp??100,cashLoss:Math.max(0,(before.cash??0)-(after.cash??0)),
  frozen:id===2&&!!after.ice&&!before.shield,swapped:id===3&&!before.shield&&origin!==destination};
}
export function hitKind(id,hit){
 if(!hit)return null;
 if(hit.reborn)return 'reborn';
 if(hit.blocked)return 'guard';
 if(hit.broken)return 'break';
 if(hit.frozen)return 'frost';
 if(hit.swapped)return 'portal';
 if(hit.cashLoss&&id===5)return 'coins';
 if(hit.damage)return ({10:'blast',13:'pulse',14:'pulse',16:'kick'})[id]??'trap';
 return null;
}
export function landingHit(old,next,arrival){
 const hit=hitDelta(old,next,11,arrival.node,arrival.to);
 const contacts=arrival.contacts??[];
 const loss=contacts.reduce((sum,c)=>sum+c.loss,0);
 // The final HP difference misses earlier hits if a later hit caused respawn.
 return {...hit,contacts,loss,blocked:hit.blocked&&!hit.damage,
  shieldSpent:hit.blocked,origin:contacts.at(-1)?.node??arrival.node};
}
export function landingLabel(hit){
 if(hit.reborn)return ['YENİDEN DOĞUŞ','#ffd98c'];
 if(hit.blocked)return ['ENGELLENDİ','#84ebd7'];
 if(!hit.damage)return null;
 const shield=hit.shieldSpent?'KALKAN · ':'';
 return [shield+'−'+hit.damage+' CAN'+(hit.loss?' · −'+hit.loss+' KA':''),'#ff9aac'];
}
export function contactEvents(cue,elapsed,landing,landingElapsed,still=false){
 const out=[];
 const add=(kind,slot,age,extra={})=>{
  if(!kind||!Number.isFinite(age)||age<0||age>=1)return;
  out.push({kind,slot,age:still?0.45:age,...extra});
 };
 if(cue)for(const [key,hit] of Object.entries(cue.impacts??{})){
  const slot=Number(key);
  const age=(elapsed-contactTime(cue.id,cue.id===16&&slot!==cue.target))/860;
  add(hitKind(cue.id,hit),slot,age,{hit,source:cue.slot});
 }
 if(cue){
  const age=(elapsed-CONTACT_MS)/860;
  if(cue.heal)add('heal',cue.slot,age);
  if(cue.id===4||cue.id===17)add('guard',cue.slot,age);
  if(cue.id===15||cue.id===3&&cue.impacts?.[cue.target]?.swapped){
   add('portal',cue.slot,age,{hit:{origin:cue.origins?.[cue.slot]}});
  }
 }
 if(landing?.contacts?.length){
  for(const c of landing.contacts){
   const kind=c.blocked?'guard':c.kind==='mine'?'blast':c.kind==='snare'?'trap':c.kind;
   add(kind,landing.slot,landingElapsed/860,{node:c.node});
  }
  if(landing.reborn)add('reborn',landing.slot,landingElapsed/860,{hit:landing});
 }else if(landing)add(hitKind(11,landing),landing.slot,landingElapsed/860,{hit:landing});
 return out;
}
const looks={
 guard:[0x83ffe0,0xdaffff,1.08,10],break:[0xc5a5ff,0xffe7ff,1.45,16],
 frost:[0x67cfff,0xe3faff,.96,16],portal:[0xc09aff,0x76f3f4,1.08,12],
 coins:[0xffc357,0xffefad,.75,9],blast:[0xff763b,0xffe5a0,1.65,18],
 pulse:[0xffa464,0xffe6a0,1.92,12],kick:[0xb9a4ff,0xffe6aa,1.2,12],
 crossing:[0x69f5ff,0xf8fcff,1.04,9],hazard:[0xff4b29,0xffd66a,1.26,12],
 trap:[0xff6c89,0xffc369,1.2,12],reborn:[0xf9d789,0xfff2cb,1.4,14],
 heal:[0x62e7ad,0xe0ffca,.85,10]
};
export const FX_BUDGET={ring:40,chip:160,coin:32,shell:8};
export function createContactFx(T,root,nodes,still){
 const mat=new T.MeshBasicMaterial({depthWrite:false,transparent:true,opacity:.88});
 const make=(shape,cap)=>{
  const m=new T.InstancedMesh(shape,mat,cap);m.count=0;m.visible=false;m.frustumCulled=false;root.add(m);return m;
 };
 const rings=make(new T.TorusGeometry(1,.035,5,36),FX_BUDGET.ring);
 const chips=make(new T.OctahedronGeometry(1),FX_BUDGET.chip);
 const coins=make(new T.CylinderGeometry(1,1,.22,12),FX_BUDGET.coin);
 const shells=make(new T.IcosahedronGeometry(1,2),FX_BUDGET.shell);
 shells.material=mat.clone();shells.material.opacity=.31;
 const pools=[rings,chips,coins,shells],dummy=new T.Object3D(),color=new T.Color();
 const tmp=new T.Vector3();
 function stamp(mesh,p,x,y,z,sx,sy,sz,rx,ry,rz,tint){
  if(mesh.count>=mesh.instanceMatrix.count)return;
  dummy.position.set(p.x+x,p.y+y,p.z+z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.set(tint));
 }
 function portal(p,u,c,d){
  const s=.72+.4*Math.sin(Math.PI*u),fade=1-u*.45;
  for(let j=0;j<2;j++)stamp(rings,p,0,.14+j*.25,0,s+j*.22,s+j*.22,fade,Math.PI/2,0,0,j?d:c);
 }
 function draw(e,network){
  const pawn=network?.getPawn(e.slot);if(!pawn)return;
  const p=nodes[e.node-1]??pawn.position,{kind,age:u}=e,[c,d,r,count]=looks[kind],fade=Math.sin(Math.PI*Math.max(.02,u))**.6;
  const origin=e.hit?.origin!=null?nodes[e.hit.origin-1]:null;
  if(kind==='portal'||kind==='reborn'){
   if(origin)portal(origin,u,c,d);
   portal(p,u,d,c);
  }else if(kind==='guard'||kind==='break'){
   stamp(shells,p,0,1,0,.99+.16*fade,1.28,.99+.16*fade,0,u,0,kind==='guard'?c:d);
   for(let j=0;j<3;j++){
    const rad=.75+u*(kind==='break'?.65:.14);
    stamp(rings,p,0,.92+j*.08,0,rad,rad,fade,Math.PI/2+j*.72,0,j*1.05,j===1?d:c);
   }
  }else if(kind!=='coins'){
   for(let j=0;j<(kind==='pulse'||kind==='blast'?3:1);j++){
    const f=Math.max(0,u-j*.12),rad=.38+r*f;
    stamp(rings,p,0,.10+j*.09,0,rad,rad,Math.max(.01,fade),Math.PI/2,0,0,j===1?d:c);
   }
  }
  for(let i=0;i<(still?Math.min(5,count):count);i++){
   const a=i*2.399963+u*(kind==='portal'?2:0),q=(i%4)/3,rad=r*(.28+u*(.55+q*.4));
   let x=Math.cos(a)*rad,z=Math.sin(a)*rad,y=.25+Math.sin(Math.PI*u)*(.48+q*.9),s=.055+.075*fade;
   if(kind==='crossing'){y=.1+u*(1.2+q);s*=.72;}
   if(kind==='hazard'){y=.12+.35*Math.sin(u*Math.PI);s*=1.3;}
   if(kind==='frost'){y=.22+q*.76;s=.09*fade+.025;}
   if(kind==='heal'||kind==='portal'||kind==='reborn')y=.25+u*2.1+q*.35;
   if(kind==='coins'){
    const dest=network?.getPawn(e.source)?.position;
    if(dest){const f=Math.min(1,Math.max(0,u*1.45-i*.045));tmp.copy(p).lerp(dest,f);x=tmp.x-p.x+Math.cos(a)*.12;z=tmp.z-p.z+Math.sin(a)*.12;y=tmp.y-p.y+.88+Math.sin(Math.PI*f)*1.3;}
    stamp(coins,p,x,y,z,s*1.5,s*1.5,s*1.5,u*7+i,a,0,i%2?d:c);continue;
   }
   const elong=kind==='crossing'?4:kind==='frost'?3.6:kind==='blast'||kind==='break'?2.2:1.4;
   stamp(chips,p,x,y,z,s,s*elong,s,a,u*4,i*.6,i%3?c:d);
  }
 }
 return {
  frame(t,network,state,visible){
   for(const m of pools)m.count=0;
   if(visible){
    for(const e of contactEvents(state.cardCue,t-(state.cardCue?.start??Infinity),state.landingCue,t-(state.landingCue?.start??Infinity),still))draw(e,network);
   }
   for(const m of pools){m.visible=m.count>0;if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}}
  },
  dispose(){shells.material.dispose();for(const m of pools){m.removeFromParent();m.geometry.dispose();m.dispose();}mat.dispose();}
 };
}
