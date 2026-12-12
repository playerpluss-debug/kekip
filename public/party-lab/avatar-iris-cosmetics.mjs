// Shared, reversible iris-only cosmetics for the approved Gece/Golge assets.
// No geometry, blink morph, skin, material or paid inventory changes.
export const IRIS_PRESETS=Object.freeze({
 default:Object.freeze({label:'Orijinal',rgb:null}),
 sapphire:Object.freeze({label:'Safir',rgb:Object.freeze([.13,.40,.85])}),
 emerald:Object.freeze({label:'Zümrüt',rgb:Object.freeze([.12,.65,.29])}),
 amber:Object.freeze({label:'Kehribar',rgb:Object.freeze([.76,.39,.09])}),
 amethyst:Object.freeze({label:'Ametist',rgb:Object.freeze([.46,.18,.76])}),
 moonlight:Object.freeze({label:'Ay Işığı',rgb:Object.freeze([.48,.54,.64])}),
 hazel:Object.freeze({label:'Ela',rgb:Object.freeze([.40,.37,.12])}),
 chestnut:Object.freeze({label:'Kestane',rgb:Object.freeze([.37,.20,.095])}),
 turquoise:Object.freeze({label:'Turkuaz',rgb:Object.freeze([.075,.52,.57])}),
 graphite:Object.freeze({label:'Grafit',rgb:Object.freeze([.29,.31,.35])}),
 rose:Object.freeze({label:'Gül kurusu',rgb:Object.freeze([.66,.25,.39])})
});
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
export function bindIrisCosmetic(model,character){
 if(!['gece','golge'].includes(character))throw Error('Unsupported iris profile');
 const root=character==='gece'?model.getObjectByName('Gece_Natural_50'):model;
 if(!root)throw Error('Approved face asset required');
 
 const eyes=['eye_L','eye_R'].map(name=>{
  const mesh=root.getObjectByName(name),c=mesh?.geometry?.getAttribute('color');
  if(!mesh?.isMesh||!c||![3,4].includes(c.itemSize))throw Error('Invalid iris attribute '+name+' size='+c?.itemSize);
  // Access only RGB components; GLTFLoader can expose interleaved or RGBA buffers.
  const rgb=new Float64Array(c.count*3),mask=new Float32Array(c.count);
  const p=mesh.geometry.getAttribute('position');
  let selected=0;
  for(let i=0;i<c.count;i++){
   const r=c.getX(i),g=c.getY(i),b=c.getZ(i);rgb.set([r,g,b],i*3);
   // Gölge's source GLB stores 8-bit vertex colors; the sclera is warm,
   // not neutral. Its amber pigment has blue < .25. Match this original
   // donor gate (also used to generate Gece's green iris), never recolor
   // warm sclera/highlights above that threshold. Use rest-local positions
   // rather than a posed actor's world transforms.
   let w;
   if(character==='golge'){
    const radius=Math.hypot((Math.abs(p.getX(i))-.1216)/.054,(p.getY(i)+.09034)/.047);
    const pigment=b<.25&&r>.035&&r-b>.035;
    w=pigment?(1-smooth(.85,1.15,radius))*smooth(.035,.12,r-b)*smooth(.025,.075,r):0;
   }else{
    const hue=smooth(.018,.065,g-r)*smooth(.012,.05,g-b);
    w=hue*smooth(.018,.055,lum(r,g,b))*(1-smooth(.62,.92,Math.min(r,g,b)));
   }
   mask[i]=w;if(w>.10)selected++;
  }
  if(selected<100||selected>c.count*.85)throw Error('Unexpected iris pigment coverage '+name+': '+selected+'/'+c.count);
  return {c,rgb,mask,selected};
 });
 let disposed=false,active='default';
 function set(id){
  if(disposed)throw Error('Iris controller disposed');
  if(!Object.hasOwn(IRIS_PRESETS,id))throw Error('Unknown iris preset');
  const target=IRIS_PRESETS[id].rgb;
  for(const {c,rgb,mask} of eyes){
   for(let i=0;i<c.count;i++)if(mask[i]>0)c.setXYZ(i,rgb[i*3],rgb[i*3+1],rgb[i*3+2]);
   if(target){
    const tl=lum(...target),max=Math.max(...target);
    for(let i=0;i<c.count;i++){
     const w=mask[i];if(w<=0)continue;
     const k=i*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2],s=Math.min(lum(r,g,b)/tl,1/max);
     c.setXYZ(i,r*(1-w)+target[0]*s*w,g*(1-w)+target[1]*s*w,b*(1-w)+target[2]*s*w);
    }
   }
   c.needsUpdate=true;
  }
  active=id;
 }
 return Object.freeze({set,get active(){return active;},report:Object.freeze(eyes.map(({selected,c})=>Object.freeze({selected,total:c.count}))),dispose(){if(disposed)return;set('default');disposed=true;}});
}
