// Shared, bounded real-model face thumbnails; no gameplay actor or inventory mutation.
const cache=new Map();
export const faceThumbnail=id=>cache.get(id)||null;
export function createFaceThumbnailQueue({load=()=>import('./city-kekip-shop-preview.mjs?v=5-eye-frame'),yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve)),makeCanvas=()=>document.createElement('canvas')}={}){
 let job=null;
 function stop(){job?.abort.abort();job=null;}
 function update(products,onImage){
  const visible=products.filter(p=>p.face),key=visible.map(p=>p.id).join('|');
  for(const p of visible){const url=faceThumbnail(p.id);if(url)onImage(p.id,url);}
  if(!key){stop();return;}
  if(job?.key===key){job.onImage=onImage;return;}
  stop();const pending=visible.filter(p=>!cache.has(p.id));if(!pending.length)return;
  const abort=new AbortController(),current={key,abort,onImage};job=current;
  void (async()=>{let table=null;try{
   await yieldFrame();if(abort.signal.aborted)return;
   const {createShopTurntable}=await load();if(abort.signal.aborted)return;
   const character=pending[0].character;
   table=await createShopTurntable({character,signal:abort.signal,faceCore:character==='gece'});
   const thumb=makeCanvas();thumb.width=thumb.height=256;const ctx=thumb.getContext('2d');
   for(const p of pending){
    if(abort.signal.aborted)return;
    if(p.character!==character)continue;
    try{await table.selectProduct(p.id);if(abort.signal.aborted)return;
     if(table.draw(ctx,0)){const url=thumb.toDataURL('image/png');cache.set(p.id,url);current.onImage(p.id,url);}
    }catch(e){if(abort.signal.aborted)return;console.warn('Face thumbnail unavailable',p.id,e);}
    await yieldFrame();
   }
  }catch(e){if(!abort.signal.aborted)console.warn('Face thumbnails unavailable',e);}finally{table?.dispose();}})();
 }
 return Object.freeze({update,stop});
}
