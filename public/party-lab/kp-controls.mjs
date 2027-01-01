// Keep independent keyboard and pointer state, including short clicks between frames.
export function arenaMouse(on,active,press,release=()=>{}){
 const arena=e=>active()&&e.target?.tagName==='CANVAS';
 on(window,'contextmenu',e=>{if(arena(e))e.preventDefault()});
 on(window,'pointerdown',e=>{
  if(e.pointerType!=='mouse'||!arena(e)||![0,2].includes(e.button))return;
  e.preventDefault();press(e.button);
 });
 on(window,'pointerup',e=>{if(e.pointerType==='mouse')release(e.button)});
 on(window,'pointercancel',()=>{release(0);release(2)});
}
export const direction={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
export const primaryAction=k=>['highway','rubble','convoy','den','swap'].includes(k)?1:0;
export const actionLabel=(k,i)=>i===primaryAction(k)?'Sol tık':k==='jets'?'Sağ tık':['Boşluk','Q','E'][i];
