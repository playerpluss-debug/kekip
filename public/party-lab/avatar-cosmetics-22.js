/* Avatar 22 cosmetic contract. Preview items only; no economy or inventory writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPCosmetics22=api;})(globalThis,()=>{
 'use strict';
 const slots=Object.freeze(['hair','eye','brow','top','bottom','shoes','hat','glasses','ear','neck','wrist']);
 const items=Object.freeze([
  {id:'g22-hair-test',slot:'hair',character:'gece',color:'#463050',light:'#836494',style:'long'},
  {id:'s22-hair-test',slot:'hair',character:'golge',color:'#342d48',light:'#67577d',style:'short'},
  {id:'22-eye-test',slot:'eye',character:'both',color:'#579a9d'},
  {id:'22-brow-test',slot:'brow',character:'both',color:'#50364c'},
  {id:'22-top-test',slot:'top',character:'both',color:'#7655ac',dark:'#42315f'},
  {id:'22-bottom-test',slot:'bottom',character:'both',color:'#3b4565'},
  {id:'22-shoes-test',slot:'shoes',character:'both',color:'#a79ac0',dark:'#51466b'},
  {id:'22-hat-test',slot:'hat',character:'both',color:'#634380',light:'#a37bd0'},
  {id:'22-glasses-test',slot:'glasses',character:'both',color:'#c6a1e8'},
  {id:'22-ear-test',slot:'ear',character:'both',color:'#e9bd6e'},
  {id:'22-neck-test',slot:'neck',character:'both',color:'#e9bd6e'},
  {id:'22-wrist-test',slot:'wrist',character:'both',color:'#bc94ed'}
 ].map(item=>Object.freeze({...item,collection:'rig22-preview',status:'preview',rigVersion:22,commerce:false})));
 // Product data contract for the existing city shop, not a new shop or a purchase endpoint.
 function available(character,slot=null){
  if(!['gece','golge'].includes(character))throw RangeError('Invalid character');
  if(slot!==null&&!slots.includes(slot))throw RangeError('Invalid slot');
  return items.filter(item=>(item.character===character||item.character==='both')&&(slot===null||item.slot===slot));
 }
 function manifest(character){
  return Object.freeze({rigVersion:22,mode:'preview',commerce:false,character,slots,
   items:Object.freeze(available(character).map(item=>Object.freeze({id:item.id,slot:item.slot,character:item.character,collection:item.collection,status:item.status,rigVersion:item.rigVersion,commerce:false})))});
 }
 function select(character,selection,slot,id){
  if(!slots.includes(slot))throw RangeError('Invalid slot');
  const out=Object.fromEntries(Object.entries(resolve(character,selection)).map(([key,item])=>[key,item.id]));
  if(id===null||id===''){delete out[slot];return Object.freeze(out);}
  if(!available(character,slot).some(item=>item.id===id))throw RangeError('Invalid item');
  out[slot]=id;return Object.freeze(out);
 }
 const byId=new Map(items.map(i=>[i.id,i]));
 function resolve(character,selection={}){
  if(!['gece','golge'].includes(character))throw RangeError('Invalid character');
  const out={};
  for(const slot of slots){
   const item=byId.get(selection?.[slot]);
   if(item&&item.slot===slot&&(item.character===character||item.character==='both'))out[slot]=item;
  }
  return Object.freeze(out);
 }
 function sample(character){return Object.freeze(Object.fromEntries(available(character).map(i=>[i.slot,i.id])));}
 // Continuous visibility avoids accessories popping at direction boundaries.
 function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
 function fit(look,angle){
  const yaw=-angle,forward=Math.cos(yaw),facing=Math.sin(yaw);
  const hat=!!look.hat,long=look.hair?.style==='long';
  const face=smooth(-.05,.18,forward);
  const ears=[-1,1].map(side=>{
   const depth=-side*facing;
   return Object.freeze({side,x:side*forward*.94-facing*.43,y:.13,visibility:smooth(-.40,-.04,depth+Math.abs(forward)*.40),depth});
  });
  return Object.freeze({forward,facing,face,noseX:facing*.87,mouthX:facing*.74,ears:Object.freeze(ears),hairTop:hat?.91:1.13,
   hairWidth:hat?.96:1.015,hairBack:long?1.12:0,hatLift:look.hair?.style==='long'?.13:look.hair?.style==='short'?.08:0,
   browVisibility:look.hair?.style==='long'?.82:1,neckVisibility:face,hatBrimWidth:1.075});
 }
 // A solid scalp cap with a yaw-dependent rear section. Never tint the visible face.
 function hairSection(fit,y){
  const edge=fit.hairWidth*Math.sqrt(Math.max(0,1-(y/1.015)**2));
  const rear=(1-fit.forward)*.5;
  const blend=smooth(-.55,-.27,y);
  const coverage=1-blend*(1-rear);
  // Center shifts continuously with yaw, including the front/rear seam.
  const center=-edge*fit.facing*(1-coverage),half=edge*coverage;
  return Object.freeze({left:center-half,right:center+half});
 }
 function hatGeometry(fit){
  // Position relative to the skull, not a detached nominal accessory anchor.
  const lift=fit.hatLift*.20;
  return Object.freeze({crownY:-.94-lift,brimY:-.75-lift,crownWidth:.79,crownHeight:.30,brimWidth:fit.hatBrimWidth,brimHeight:.13});
 }
 function lens(angle,offset){
  const a=-angle+offset,v=Math.cos(a);
  return Object.freeze({x:Math.sin(a)*.91,y:.075,width:.165*Math.sqrt(Math.max(0,v)),visibility:smooth(.025,.19,v)});
 }
 function palette(base,look){return {...base,eye:look.eye?.color||base.eye,brow:look.brow?.color||'#654650',suit:look.top?.color||base.suit,suitDark:look.top?.dark||base.suitDark,bottom:look.bottom?.color||base.suitDark,shoe:look.shoes?.color||'#81788c',shoeDark:look.shoes?.dark||'#4d455d'};}
 return Object.freeze({slots,items,resolve,sample,palette,fit,lens,hairSection,hatGeometry,available,manifest,select});
});
