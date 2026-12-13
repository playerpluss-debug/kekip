// Account-backed fitting room using the actual home actor, not a second GLB.
import {bindClothing,CLOTHING_COLORS,CLOTHING_SLOTS,saveClothing} from './avatar-clothing-3d.mjs?v=2';
import {itemArtwork,createClothingThumbnails} from './wardrobe-boutique-art.mjs?v=1';
import {HAIR_DYES} from './avatar-hair-dyes.mjs?v=1';
import {attachCityHairMotion} from './city-hair-motion.mjs?v=1';
const copy=v=>JSON.parse(JSON.stringify(v));
const HAIR_TAB=Object.freeze({id:'hair',label:'Saç',icon:'<path d="M4 13V9a8 8 0 0 1 16 0v4M4 13c3 0 6-2 8-6 2 4 5 6 8 6M5 16v3m14-3v3"/>'});
export const WARDROBE_TABS=Object.freeze([{id:'top',label:'Üst',icon:'<path d="m8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0Z"/>'},{id:'bottom',label:'Alt',icon:'<path d="M7 3h10l2 18h-5l-2-10-2 10H5zM7 7h10"/>'},{id:'shoes',label:'Ayakkabı',icon:'<path d="M4 5h5l2 7 9 4 1 4H3V8zM3 16h18"/>'},{id:'accessory',label:'Aksesuar',icon:'<path d="m12 3 7 5 2 5-9 8-9-8 2-5zM5 8h14M8 8l4 13 4-13"/>'},{id:'legacy',label:'Eski',icon:'<path d="M4 5h16v5H4zM5 10v10h14V10M10 14h4"/>'}]);
export function wardrobeTab(p){return p.legacy?'legacy':p.slot==='hair'?'hair':p.slot==='top'?'top':['bottom','skirt'].includes(p.slot)?'bottom':p.slot==='shoes'?'shoes':'accessory'}
export function wardrobePage(all,tab,query,page,pageSize){const q=query.trim().toLocaleLowerCase('tr-TR'),matches=all.filter(p=>wardrobeTab(p)===tab&&(!q||p.label.toLocaleLowerCase('tr-TR').includes(q))),pages=Math.max(1,Math.ceil(matches.length/pageSize)),index=Math.max(0,Math.min(pages-1,page));return {items:matches.slice(index*pageSize,(index+1)*pageSize),pages,index,total:matches.length}}
const empty=()=>({colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(s=>[s,'none']))});
export async function createHomeLook(THREE,actor,data){
 const clothing=bindClothing(actor.model,actor.character);let premium=null,hair=null,hairStyle=null,look=empty(),closed=false;
 async function apply(next){
  if(closed)throw Error('Gardırop kapalı.');const previous=copy(look);
  async function mount(value){
   premium?.dispose();premium=null;
   const nextHair=value.hair;
   if(hair&&(!nextHair||nextHair.style!==hairStyle)){hair.dispose();hair=null;hairStyle=null;}
   if(nextHair?.style&&nextHair.style!=='none'){
    if(!hair){
     const {mountApprovedHair}=await import('./city-hair-selection.mjs?v=8');
     if(closed)throw Error('Gardırop kapalı.');
     const candidate=await mountApprovedHair(THREE,actor.model,nextHair.style,nextHair.color);
     if(closed){candidate.dispose();throw Error('Gardırop kapalı.');}
     // Preserve dye shader materials through the city weather pass.
     attachCityHairMotion(candidate.group,nextHair.style);
     hair=candidate;hairStyle=nextHair.style;
    }else hair.setColor(nextHair.color);
   }
   for(const s of clothing.available())clothing.set(s,value.colors[s]||'original');
   if(Object.values(value.items).some(v=>v!=='none')){const m=await import('./avatar-premium-wardrobe.mjs?v=38');if(closed)throw Error('Gardırop kapalı.');premium=m.mountWardrobeLook(THREE,actor.model,actor.character,value.items)}
   look=copy(value)
  }
  try{await mount(next)}catch(e){if(!closed)try{await mount(previous)}catch{}throw e}
 }
 try{await apply(data?.look||empty())}catch(e){premium?.dispose();hair?.dispose();clothing.dispose();throw e}
 return {get look(){return copy(look)},apply,available:()=>clothing.available(),dispose(){if(closed)return;closed=true;premium?.dispose();hair?.dispose();clothing.dispose()}};
}
export async function openHomeFittingRoom({THREE:T,actor,controller,data,dialog,api,onClose}){
 const $=id=>dialog.querySelector('#'+id),stage=$('wardrobeStage'),status=$('wardrobeStatus'),list=$('wardrobeItems'),filter=$('wardrobeTabs'),search=$('wardrobeSearch');
 const original=controller.look;let draft=copy(original),busy=false,closed=false,accepted=false,drag=null,angle=0,tab='top',page=0,pageSize=6;
 const scene=new T.Scene(),root=new T.Group(),parent=actor.avatar.parent,position=actor.avatar.position.clone(),rotation=actor.avatar.quaternion.clone(),scale=actor.avatar.scale.clone();
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);camera.position.set(0,1.12,5);camera.lookAt(0,.76,0);
 scene.add(root,new T.HemisphereLight(0xfff2f8,0x74618d,2.1));const pedestal=new T.Group();scene.add(pedestal);function stageDisc(r1,r2,height,y,color,metalness=.4){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,height,80),new T.MeshStandardMaterial({color,roughness:.32,metalness}));mesh.position.y=y;pedestal.add(mesh);return mesh}function stageRing(radius,tube,y,color,lit=false){const mesh=new T.Mesh(new T.TorusGeometry(radius,tube,10,96),lit?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshStandardMaterial({color,metalness:.65,roughness:.3}));mesh.rotation.x=-Math.PI/2;mesh.position.y=y;pedestal.add(mesh);return mesh}stageDisc(.73,.76,.07,-.115,0x422739);stageDisc(.75,.73,.032,-.065,0xc29a71,.62);stageDisc(.70,.735,.07,-.027,0x664476,.35);stageRing(.70,.009,.013,0xffd5b8,true);stageRing(.61,.005,.012,0xc59cf1,true);stageRing(.74,.007,-.064,0xe1b98c);const light=new T.DirectionalLight(0xffdfca,2.1);light.position.set(3,4,4);scene.add(light);const rim=new T.DirectionalLight(0xb39aff,1.3);rim.position.set(-3,2,-4);scene.add(rim);
 root.add(actor.avatar);actor.avatar.position.set(0,0,0);actor.avatar.quaternion.identity();actor.avatar.scale.setScalar(1.48/(actor.modelHeight||1.75));stage.replaceChildren(renderer.domElement);renderer.domElement.style.touchAction='none';
 const draw=()=>{if(!closed)renderer.render(scene,camera)};
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const a=w/h,half=Math.max(.92,.68/a);camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()};
 const ro=new ResizeObserver(resize);ro.observe(stage);const thumbnails=createClothingThumbnails(T,renderer,actor);let thumbRAF=0,thumbEpoch=0;
 function rotate(deg){angle=((deg%360)+360)%360;root.rotation.y=angle*Math.PI/180;$('wardrobeAngle').value=String(Math.round(angle));$('wardrobeDegrees').textContent=Math.round(angle)+'°';draw()}
 $('wardrobeAngle').oninput=e=>rotate(Number(e.target.value));$('wardrobeLeft').onclick=()=>rotate(angle-45);$('wardrobeRight').onclick=()=>rotate(angle+45);
 renderer.domElement.onpointerdown=e=>{drag={x:e.clientX,angle};renderer.domElement.setPointerCapture(e.pointerId)};
 renderer.domElement.onpointermove=e=>{if(drag)rotate(drag.angle+(e.clientX-drag.x)*.65)};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null};
 const owned=new Set(data.owned||[]);let products=[];try{const cat=await import('./avatar-premium-catalog.mjs?v=22');products=cat.listProducts(actor.character).filter(p=>p.collection&&owned.has(p.id))}catch(e){console.warn('Wardrobe catalog unavailable',e)}
 const legacy=(data.legacy||[]).map(p=>({...p,label:p.name,category:'Eski envanter',legacy:true}));
 const base=controller.available().flatMap(slot=>Object.entries(CLOTHING_COLORS).map(([id,c])=>({id:'base.'+slot+'.'+id,slot,color:id,label:CLOTHING_SLOTS[slot]+' · '+c.label,category:CLOTHING_SLOTS[slot],hex:c.hex,base:true})));
 const ownedStyles=actor.character==='golge'?[['naturalLayers','Doğal Katmanlı'],['sideSweep','Yana Taranmış'],['shortCurls','Kısa Kıvırcık']].filter(([id])=>owned.has('avatar.golge.hair.'+id)):[];
 const canHair=ownedStyles.length>0;
 const hairProducts=canHair?[{id:'hair.none',slot:'hair',style:'none',color:'original',label:'Saçsız',category:'Saç',hex:'#83717c'},...ownedStyles.flatMap(([style,name])=>Object.entries(HAIR_DYES).map(([color,dye])=>({id:'hair.'+style+'.'+color,slot:'hair',style,color,label:name+' · '+dye.label,category:'Saç',hex:dye.hex})))]:[];
 const all=[...products,...base,...legacy,...hairProducts];filter.replaceChildren();for(const t of (canHair?[...WARDROBE_TABS.slice(0,-1),HAIR_TAB,WARDROBE_TABS.at(-1)]:WARDROBE_TABS)){const b=document.createElement('button');b.type='button';b.dataset.tab=t.id;b.setAttribute('aria-label',t.label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+t.icon+'</svg><span>'+t.label+'</span>';b.onclick=()=>{tab=t.id;page=0;search.value='';render()};filter.append(b)}
 const sizeFor=()=>{const css=getComputedStyle(list),columns=css.gridTemplateColumns.split(' ').filter(Boolean).length||1,h=list.clientHeight-2,row=parseFloat(css.gridAutoRows)||70,gap=parseFloat(css.rowGap)||8;return columns*Math.max(1,Math.floor((h+gap)/(row+gap)))};
 const listObserver=new ResizeObserver(()=>{const n=sizeFor();if(n!==pageSize){pageSize=n;page=0;render()}});listObserver.observe(list);
 $('wardrobePrev').onclick=()=>{page--;render()};$('wardrobeNext').onclick=()=>{page++;render()};
 async function select(p){if(busy||closed||p.legacy)return;const next=copy(draft);if(p.slot==='hair'){next.hair={style:p.style,color:p.color};}else if(p.base){next.colors[p.slot]=draft.colors[p.slot]===p.color?'original':p.color;next.items[p.slot]='none'}else next.items[p.slot]=draft.items[p.slot]===p.collection?'none':p.collection;busy=true;render();try{await controller.apply(next);draft=next;status.textContent='Önizleme · Kombini uygula ile giy.';draw()}catch(e){status.textContent=e.message}finally{busy=false;render()}}
 function render(){cancelAnimationFrame(thumbRAF);const epoch=++thumbEpoch,queue=[];list.replaceChildren();const view=wardrobePage(all,tab,search.value,page,pageSize);page=view.index;for(const b of filter.children)b.setAttribute('aria-pressed',String(b.dataset.tab===tab));$('wardrobePage').textContent=(page+1)+' / '+view.pages;$('wardrobeCount').textContent=view.total+' parça';$('wardrobePrev').disabled=busy||page===0;$('wardrobeNext').disabled=busy||page===view.pages-1;for(const p of view.items){const b=document.createElement('button'),dot=document.createElement('span'),label=document.createElement('strong'),sub=document.createElement('small');b.type='button';b.className='wardrobeCard';const active=!p.legacy&&(p.slot==='hair'?draft.hair?.style===p.style&&draft.hair?.color===p.color:p.base?draft.items[p.slot]==='none'&&draft.colors[p.slot]===p.color:draft.items[p.slot]===p.collection);b.setAttribute('aria-pressed',String(active));b.disabled=busy||!!p.legacy;dot.className='wardrobeSwatch';const img=document.createElement('img');img.alt='';img.src='data:image/svg+xml,'+encodeURIComponent(p.slot==='hair'?'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="'+p.hex+'" d="M8 36C2 12 18 4 32 4s30 8 24 32l-10-9-14-12-14 12z"/></svg>':itemArtwork(p));img.dataset.preview='illustration';dot.append(img);if(p.base)queue.push({p,img});b.dataset.product=p.id;label.textContent=p.label;sub.textContent=p.legacy?'3D modeli henüz yok':active?'Üzerinde · Çıkart':p.base?'Temel renk':'Modelde dene';b.title=p.label+(p.legacy?' · Henüz 3D modeli yok':p.base?' · Temel renk':' · Kategori görseli; gerçek ürünü karakterinde dene');b.append(dot,label,sub);if(active){const tick=document.createElement('span');tick.className='wardrobeTick';tick.textContent='✓';tick.setAttribute('aria-hidden','true');b.append(tick)}b.onclick=()=>void select(p);list.append(b)}if(!list.children.length){const empty=document.createElement('div');empty.className='wardrobeEmpty';empty.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h18v13H3zM3 7l3-4h12l3 4M8 12h8"/></svg><strong>Bu kategoride parça bulunmuyor.</strong><small></small>';empty.querySelector('small').textContent=search.value.trim()?'Farklı bir arama yapabilirsin.':'Sahip olduğun yeni parçalar burada görünecek.';list.append(empty)}const nextThumb=()=>{if(closed||epoch!==thumbEpoch||!queue.length)return;const {p,img}=queue.shift();const url=thumbnails.image(p);if(url&&img.isConnected){img.src=url;img.dataset.preview='model'}if(queue.length)thumbRAF=requestAnimationFrame(nextThumb)};if(queue.length)thumbRAF=requestAnimationFrame(nextThumb);$('wardrobeApply').disabled=busy;$('wardrobeClose').disabled=busy;$('wardrobeClear').disabled=busy}
 search.oninput=()=>{page=0;render()};
 $('wardrobeClear').onclick=async()=>{if(busy)return;busy=true;render();try{const cleared=empty();if(canHair||draft.hair)cleared.hair={style:'none',color:'original'};await controller.apply(cleared);draft=cleared;draw();status.textContent='Temel kombin önizlemesi.'}catch(e){status.textContent=e.message}finally{busy=false;render()}};
 async function close(save){if(closed||busy)return;busy=true;render();try{if(save){const result=await api('home-wardrobe-save',{username:data.username,character:actor.character,look:draft});draft=result.look;accepted=true;try{saveClothing(actor.character,draft.colors)}catch{}}
 else await controller.apply(original);
 closed=true;dialog.close();ro.disconnect();listObserver.disconnect();cancelAnimationFrame(thumbRAF);++thumbEpoch;thumbnails.dispose();pedestal.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});renderer.dispose();renderer.forceContextLoss();stage.replaceChildren();parent?.add(actor.avatar);actor.avatar.position.copy(position);actor.avatar.quaternion.copy(rotation);actor.avatar.scale.copy(scale);onClose({accepted,look:controller.look});
 }catch(e){status.textContent=e.message;busy=false;render()}}
 $('wardrobeApply').onclick=()=>void close(true);$('wardrobeClose').onclick=()=>void close(false);dialog.oncancel=e=>{e.preventDefault();void close(false)};
 status.textContent=legacy.length?'Eski 2D parçaların 3D modelleri henüz yok. Desteklenen parçaları deneyebilirsin.':'Envanterindeki 3D parçalar ve temel renkler.';search.value='';render();rotate(0);resize();return {draw,close:()=>close(false)};
}
