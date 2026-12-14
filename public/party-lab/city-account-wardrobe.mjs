// Fetch authoritative saved 3D outfit, independently of optional local preview flags.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createHomeLook} from './home-wardrobe.mjs?v=15-six-collections';
import {readCityHair} from './city-hair-selection.mjs?v=8';
export async function mountAccountCityLook(rig,{signal,fetchImpl=globalThis.fetch,allowLocalHair=true}={}){
 if(!rig?.model||!['gece','golge'].includes(rig.character)||signal?.aborted)return null;
 const response=await fetchImpl('/api/account/home-wardrobe-read',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({character:rig.character})});
 if(!response.ok||signal?.aborted)return null;const data=await response.json();
 if(signal?.aborted||data.character!==rig.character||!data.look||data.saved===false)return null;
 // For legacy account looks, mount the local hairstyle before headwear.
 // Do not write this fallback into the account; an explicit saved hair wins.
 if(allowLocalHair&&rig.character==='golge'&&!Object.hasOwn(data.look,'hair')){
  const local=readCityHair('golge');
  if(['naturalLayers','sideSweep','shortCurls'].includes(local?.style))data.look={...data.look,hair:{style:local.style,color:local.color}};
 }
 const control=await createHomeLook(THREE,rig,data);if(signal?.aborted){control.dispose();return null}return control;
}
