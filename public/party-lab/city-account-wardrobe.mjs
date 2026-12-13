// Fetch authoritative saved 3D outfit, independently of optional local preview flags.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {createHomeLook} from './home-wardrobe.mjs?v=4';
export async function mountAccountCityLook(rig,{signal,fetchImpl=globalThis.fetch}={}){
 if(!rig?.model||!['gece','golge'].includes(rig.character)||signal?.aborted)return null;
 const response=await fetchImpl('/api/account/home-wardrobe-read',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({character:rig.character})});
 if(!response.ok||signal?.aborted)return null;const data=await response.json();
 if(signal?.aborted||data.character!==rig.character||!data.look||data.saved===false)return null;
 const control=await createHomeLook(THREE,rig,data);if(signal?.aborted){control.dispose();return null}return control;
}
