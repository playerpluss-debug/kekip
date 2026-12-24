// The read belongs to one native actor generation; never cache account data.
export async function readAccountCityLook(character,{signal,fetchImpl=globalThis.fetch}={}){
 if(!['gece','golge'].includes(character)||signal?.aborted)return null;
 const response=await fetchImpl('/api/account/home-wardrobe-read',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({character})});
 if(!response.ok||signal?.aborted)return null;const data=await response.json();
 return signal?.aborted||data.character!==character||!data.look||data.saved===false?null:data;
}
