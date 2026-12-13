// Account-backed fitting room using the actual home actor, not a second GLB.
import {bindClothing,CLOTHING_COLORS,CLOTHING_SLOTS,saveClothing} from './avatar-clothing-3d.mjs?v=2';
const copy=v=>JSON.parse(JSON.stringify(v));
const empty=()=>({colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(s=>[s,'none']))});
export async function createHomeLook(THREE,actor,data){
 const clothing=bindClothing(actor.model,actor.character);let premium=null,look=empty(),closed=false;
 async function apply(next){
  if(closed)throw Error('Gardırop kapalı.');const previous=copy(look);
  async function mount(value){premium?.dispose();premium=null;for(const s of clothing.available())clothing.set(s,value.colors[s]||'original');if(Object.values(value.items).some(v=>v!=='none')){const m=await import('./avatar-premium-wardrobe.mjs?v=33');if(closed)throw Error('Gardırop kapalı.');premium=m.mountWardrobeLook(THREE,actor.model,actor.character,value.items)}look=copy(value)}
  try{await mount(next)}catch(e){if(!closed)try{await mount(previous)}catch{}throw e}
 }
 try{await apply(data?.look||empty())}catch(e){clothing.dispose();premium?.dispose();throw e}
 return {get look(){return copy(look)},apply,available:()=>clothing.available(),dispose(){if(closed)return;closed=true;premium?.dispose();clothing.dispose()}};
}
export async function openHomeFittingRoom({THREE:T,actor,controller,data,dialog,api,onClose}){
 const $=id=>dialog.querySelector('#'+id),stage=$('wardrobeStage'),status=$('wardrobeStatus'),list=$('wardrobeItems'),filter=$('wardrobeCategory'),search=$('wardrobeSearch');
 const original=controller.look;let draft=copy(original),busy=false,closed=false,accepted=false,drag=null,angle=0;
 const scene=new T.Scene(),root=new T.Group(),parent=actor.avatar.parent,position=actor.avatar.position.clone(),rotation=actor.avatar.quaternion.clone(),scale=actor.avatar.scale.clone();
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);camera.position.set(0,1.1,5);camera.lookAt(0,.78,0);
 scene.add(root,new T.HemisphereLight(0xfff3ff,0x74618d,2.1));const light=new T.DirectionalLight(0xffdfca,2.1);light.position.set(3,4,4);scene.add(light);const rim=new T.DirectionalLight(0xb39aff,1.3);rim.position.set(-3,2,-4);scene.add(rim);
 root.add(actor.avatar);actor.avatar.position.set(0,0,0);actor.avatar.quaternion.identity();actor.avatar.scale.setScalar(1.48/(actor.modelHeight||1.75));stage.replaceChildren(renderer.domElement);renderer.domElement.style.touchAction='none';
 const draw=()=>{if(!closed)renderer.render(scene,camera)};
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const a=w/h,half=Math.max(.92,.68/a);camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()};
 const ro=new ResizeObserver(resize);ro.observe(stage);
 function rotate(deg){angle=((deg%360)+360)%360;root.rotation.y=angle*Math.PI/180;$('wardrobeAngle').value=String(Math.round(angle));$('wardrobeDegrees').textContent=Math.round(angle)+'°';draw()}
 $('wardrobeAngle').oninput=e=>rotate(Number(e.target.value));$('wardrobeLeft').onclick=()=>rotate(angle-45);$('wardrobeRight').onclick=()=>rotate(angle+45);
 renderer.domElement.onpointerdown=e=>{drag={x:e.clientX,angle};renderer.domElement.setPointerCapture(e.pointerId)};
 renderer.domElement.onpointermove=e=>{if(drag)rotate(drag.angle+(e.clientX-drag.x)*.65)};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null};
 const owned=new Set(data.owned||[]);let products=[];try{const cat=await import('./avatar-premium-catalog.mjs?v=16');products=cat.listProducts(actor.character).filter(p=>p.collection&&owned.has(p.id))}catch(e){console.warn('Wardrobe catalog unavailable',e)}
 const legacy=(data.legacy||[]).map(p=>({...p,label:p.name,category:'Eski envanter',legacy:true}));
 const base=controller.available().flatMap(slot=>Object.entries(CLOTHING_COLORS).map(([id,c])=>({id:'base.'+slot+'.'+id,slot,color:id,label:CLOTHING_SLOTS[slot]+' · '+c.label,category:CLOTHING_SLOTS[slot],hex:c.hex,base:true})));
 const all=[...products,...base,...legacy];filter.replaceChildren(new Option('Tüm kategoriler','all'),...Array.from(new Set(all.map(p=>p.category))).map(v=>new Option(v,v)));
 async function select(p){if(busy||closed||p.legacy)return;const next=copy(draft);if(p.base){next.colors[p.slot]=draft.colors[p.slot]===p.color?'original':p.color;next.items[p.slot]='none'}else next.items[p.slot]=draft.items[p.slot]===p.collection?'none':p.collection;busy=true;render();try{await controller.apply(next);draft=next;status.textContent='Önizleme · Kombini uygula ile giy.';draw()}catch(e){status.textContent=e.message}finally{busy=false;render()}}
 function render(){list.replaceChildren();const q=search.value.trim().toLocaleLowerCase('tr-TR'),cat=filter.value;for(const p of all.filter(p=>(cat==='all'||p.category===cat)&&(!q||p.label.toLocaleLowerCase('tr-TR').includes(q)))){const b=document.createElement('button'),dot=document.createElement('span'),label=document.createElement('strong'),sub=document.createElement('small');b.type='button';b.className='wardrobeCard';const active=!p.legacy&&(p.base?draft.items[p.slot]==='none'&&draft.colors[p.slot]===p.color:draft.items[p.slot]===p.collection);b.setAttribute('aria-pressed',String(active));b.disabled=busy||!!p.legacy;dot.className='wardrobeSwatch';dot.style.background=p.hex|| (p.legacy?'#51465b':'#8669bd');dot.textContent=p.legacy?'2D':p.base?'':'3D';label.textContent=p.label;sub.textContent=p.legacy?'3D modeli henüz yok':active?'Üzerinde · Çıkart':p.base?'Temel renk · Ücretsiz':'Envanterinde · Dene';b.append(dot,label,sub);b.onclick=()=>void select(p);list.append(b)}if(!list.children.length)list.textContent='Bu kategoride parça bulunmuyor.';$('wardrobeApply').disabled=busy;$('wardrobeClose').disabled=busy;$('wardrobeClear').disabled=busy}
 filter.onchange=search.oninput=render;
 $('wardrobeClear').onclick=async()=>{if(busy)return;busy=true;render();try{await controller.apply(empty());draft=empty();draw();status.textContent='Temel kombin önizlemesi.'}catch(e){status.textContent=e.message}finally{busy=false;render()}};
 async function close(save){if(closed||busy)return;busy=true;render();try{if(save){const result=await api('home-wardrobe-save',{username:data.username,character:actor.character,look:draft});draft=result.look;accepted=true;try{saveClothing(actor.character,draft.colors)}catch{}}
 else await controller.apply(original);
 closed=true;dialog.close();ro.disconnect();renderer.dispose();renderer.forceContextLoss();stage.replaceChildren();parent?.add(actor.avatar);actor.avatar.position.copy(position);actor.avatar.quaternion.copy(rotation);actor.avatar.scale.copy(scale);onClose({accepted,look:controller.look});
 }catch(e){status.textContent=e.message;busy=false;render()}}
 $('wardrobeApply').onclick=()=>void close(true);$('wardrobeClose').onclick=()=>void close(false);dialog.oncancel=e=>{e.preventDefault();void close(false)};
 status.textContent=legacy.length?'Eski 2D parçaların 3D modelleri henüz yok. Desteklenen parçaları deneyebilirsin.':'Envanterindeki 3D parçalar ve temel renkler.';search.value='';render();rotate(0);resize();return {draw,close:()=>close(false)};
}
