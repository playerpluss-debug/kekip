// Local practice only. The second seat uses exactly the same validated engine
// API as the practice opponent. No synthetic DOM actions or socket packets.
const actions=['KeyN','KeyM','KeyU','KeyO','KeyP'];
const pad=new Set(['KeyI','KeyJ','KeyK','KeyL',...actions]);
export function localSeat(kind,game,signal,target=window){
 // Color questions have independent images and deadlines for each seat.
 let panel,image,caption;
 if(kind==='color'&&target.document){
  panel=target.document.createElement('aside');
  panel.className='kp-second-color';panel.hidden=true;
  image=target.document.createElement('img');image.alt='İkinci oyuncunun renkleri';
  caption=target.document.createElement('strong');
  panel.append(caption,image);target.document.body.append(panel);
  signal.addEventListener('abort',()=>panel.remove(),{once:true});
 }
 const held=new Set(),edges=new Set();
 let seq=0,next=0,aim=Math.PI,choice=null;
 function handle(e){
  if(e.altKey||e.metaKey||e.ctrlKey||e.target?.closest?.('input,textarea,[contenteditable=true]'))return;
  const digit=kind==='color'&&/^Numpad[1-9]$/.test(e.code);
  if(!digit&&!pad.has(e.code))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.type==='keyup'){held.delete(e.code);return}
  if(e.repeat)return;
  if(digit)choice=Number(e.code.at(-1))-1;
  held.add(e.code);edges.add(e.code);
 }
 for(const type of ['keydown','keyup'])target.addEventListener(type,handle,{capture:true,signal});
 target.addEventListener('blur',()=>{held.clear();edges.clear();choice=null;game.clearInput?.(1)},{signal});
 return t=>{
  if(t<next&&!edges.size)return;
  next=t+60;
  const s=game.snapshot(1),{id,phase}=s;
  const x=Number(held.has('KeyL'))-Number(held.has('KeyJ'));
  const z=Number(held.has('KeyK'))-Number(held.has('KeyI'));
  const keys=actions.reduce((v,key,i)=>v|((held.has(key)||edges.has(key))<<i),0);
  const jump=edges.has('KeyN'),push=edges.has('KeyM'),digit=choice;
  choice=null;edges.clear();
  if(kind==='color'){
   if(panel){
    panel.hidden=!s.colorImage;
    if(s.colorImage&&image.getAttribute('src')!==s.colorImage)image.src=s.colorImage;
    caption.textContent='2P · '+s.question+'/10 · '+Math.ceil((s.endsAt-s.serverTime)/1000)+' sn';
   }
   if(phase==='lit'&&digit!==null)game.choose(1,{id,question:s.question,choice:digit});
   return;
  }
  if(kind==='luck'){
   if(s.activeSlot!==1||phase!=='choose')return;
   const turn=s.turn;
   game.move(1,{id,turn,x,z});
   if(jump){
    const near=s.buttons.filter(b=>b.state==='available').map(b=>({index:b.index,d:Math.hypot(b.x-s.position.x,b.z-s.position.z)})).sort((a,b)=>a.d-b.d||a.index-b.index)[0];
    if(near?.d<=1.55)game.choose(1,{id,turn,button:near.index});
   }
   return;
  }
  if(phase!=='play'&&phase!=='race')return;
  const data={id,seq:++seq,x,z};
  if(['ice','balance','glass'].includes(kind)){
   game.input(1,{...data,run:held.has('KeyU'),jump,...(kind==='ice'?{push}:{})});
  }else if(kind==='fishing'){
   if(x||z)aim=Math.atan2(x,z);
   game.input(1,{...data,aim,keys:Number(jump)});
  }else game.input(1,{...data,keys:kind==='monster'?keys:keys&7});
 };
}
