// Browser-local preview choices, separate from account inventory and city equipment.
export const FACE_PREVIEW_KEY='kekip.face.preview.v1';
export function makeFacePreviewStore(catalogs,storage){
 const defaults=()=>({iris:'default',shape:'default',brow:'default'});
 const clean=value=>{const out=defaults();for(const key of Object.keys(out)){const id=value?.[key];if(typeof id==='string'&&Object.hasOwn(catalogs[key],id))out[key]=id;}return out;};
 let memory={gece:defaults(),golge:defaults()};
 try{const saved=JSON.parse(storage?.getItem(FACE_PREVIEW_KEY)||'{}');for(const ch of ['gece','golge'])memory[ch]=clean(saved?.[ch]);}catch{}
 return Object.freeze({read(ch){return clean(memory[ch]);},save(ch,look){
  if(ch!=='gece'&&ch!=='golge')throw Error('Geçersiz karakter.');
  memory[ch]=clean(look);try{storage?.setItem(FACE_PREVIEW_KEY,JSON.stringify(memory));}catch{}
  return clean(memory[ch]);
 }});
}
