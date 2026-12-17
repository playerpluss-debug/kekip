// Account-backed fitting room using the actual home actor, not a second GLB.
import {bindClothing,CLOTHING_COLORS,CLOTHING_SLOTS,saveClothing} from './avatar-clothing-3d.mjs?v=2';
import {itemArtwork,createClothingThumbnails} from './wardrobe-boutique-art.mjs?v=1';
import {HAIR_DYES} from './avatar-hair-dyes.mjs?v=1';
import {createFaceThumbnailQueue,faceThumbnail} from './face-thumbnail-queue.mjs?v=1';
import {faceProducts,defaultFace,cleanOwnedFace} from './avatar-face-catalog.mjs?v=1';
import {attachCityHairMotion} from './city-hair-motion.mjs?v=1';
const copy=v=>JSON.parse(JSON.stringify(v));
import {hairstyles} from './runway.mjs';
const cutsFor=ch=>Object.values(hairstyles).filter(p=>p.character===ch).map(p=>[p.style,p.label]);
const GOLGE_HAIR_STYLES=Object.freeze([['naturalLayers','Doğal Katmanlı'],['sideSweep','Yana Taranmış'],['shortCurls','Kısa Kıvırcık'],...cutsFor('golge')]);
const GECE_HAIR_STYLES=Object.freeze([['bunsNatural','Doğal çift topuz'],['longNatural','Uzun dalgalı'],['ponyNatural','At kuyruğu'],['bobNatural','Kısa bob'],...cutsFor('gece')]);
import {reconcileHeadwear,headwearNotice} from './avatar-headwear-compatibility.mjs?v=9';
export function wardrobeHairProducts(ch,ownedIds){
 const owned=new Set(ownedIds||[]),styles=(ch==='golge'?GOLGE_HAIR_STYLES:ch==='gece'?GECE_HAIR_STYLES:[]).filter(([id])=>owned.has('avatar.'+ch+'.hair.'+id));
 return styles.length?[{id:'hair.none',slot:'hair',style:'none',label:'Saçsız',category:'Saç'},...styles.map(([style,label])=>({id:'hair.'+style,slot:'hair',style,label,category:'Saç'}))]:[];
}
export function wardrobeHairSelection(ch,ownedIds,style,color='original'){
 if(!wardrobeHairProducts(ch,ownedIds).some(p=>p.style===style)||!Object.hasOwn(HAIR_DYES,color))throw Error('Saç seçimi geçersiz.');
 return {style,color:style==='none'?'original':color};
}
function hairArtwork(style,hex){
 const tone=/^#[0-9a-f]{6}$/i.test(hex||'')?hex:'#513a32';
 const shapes={
 bunsNatural:'<circle cx="16" cy="15" r="10"/><circle cx="48" cy="15" r="10"/><path d="M9 35Q6 13 32 12T55 35L45 29 32 21 18 29Z"/>',
 longNatural:'<path d="M10 53Q2 37 9 19 14 5 32 8 52 7 56 23 62 43 54 57L42 53 45 32 32 19 19 32 22 53Z"/>',
 ponyNatural:'<path d="M10 35Q5 13 27 9 48 3 54 26L46 34 33 18 17 30Z"/><path d="M47 17Q64 23 59 44L51 57 44 49Q55 32 47 17Z"/>',
 bobNatural:'<path d="M8 44Q3 19 16 10 32 1 48 10 61 19 56 44L45 48 43 30 32 19 21 30 19 48Z"/>',
 none:'<path d="M19 37C19 18 45 18 45 37v6H19z" fill="#b89992" opacity=".65"/>',
 naturalLayers:'<path d="M8 32C5 14 19 6 32 9 45 5 60 17 56 36L48 46 44 32 37 24 32 17 27 25 18 32 15 46Z"/><path d="M31 12Q21 14 13 32M34 12Q47 16 52 33" stroke="#fff" stroke-opacity=".2" fill="none"/>',
 sideSweep:'<path d="M8 36C5 12 22 5 39 9Q60 14 56 37L49 32Q38 26 29 19L19 24 13 39Z"/><path d="M19 16Q35 10 51 26M22 20Q38 16 51 30" stroke="#fff" stroke-opacity=".2" fill="none"/>',
 shortCurls:'<path d="M8 30C4 20 10 14 16 14 15 5 28 4 32 10 39 3 48 8 49 14 57 12 62 22 56 30L52 36 47 32 42 36 36 32 30 36 24 32 17 36 11 32Z"/><g fill="none" stroke="#fff" stroke-opacity=".21" stroke-width="1.6"><path d="M15 21q-4-6 3-6t1 9M25 17q0-7 6-4t-2 9M39 19q-5-6 2-7t4 9M45 26q7-5 8 2M22 28q5-6 9-1"/></g>'
 };
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="'+tone+'">'+(shapes[hairstyles[style]?.base||style]||shapes.none)+'</g></svg>';
}
const FACE_TAB=Object.freeze({id:'face',label:'Yüz',icon:'<path d="M2 12q10-14 20 0-10 14-20 0Z"/><circle cx="12" cy="12" r="3"/>'});
const HAIR_TAB=Object.freeze({id:'hair',label:'Saç',icon:'<path d="M4 13V9a8 8 0 0 1 16 0v4M4 13c3 0 6-2 8-6 2 4 5 6 8 6M5 16v3m14-3v3"/>'});
export const WARDROBE_TABS=Object.freeze([{id:'top',label:'Üst',icon:'<path d="m8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3a4 4 0 0 1-8 0Z"/>'},{id:'bottom',label:'Alt',icon:'<path d="M7 3h10l2 18h-5l-2-10-2 10H5zM7 7h10"/>'},{id:'shoes',label:'Ayakkabı',icon:'<path d="M4 5h5l2 7 9 4 1 4H3V8zM3 16h18"/>'},{id:'accessory',label:'Aksesuar',icon:'<path d="m12 3 7 5 2 5-9 8-9-8 2-5zM5 8h14M8 8l4 13 4-13"/>'},{id:'legacy',label:'Eski',icon:'<path d="M4 5h16v5H4zM5 10v10h14V10M10 14h4"/>'}]);
export function wardrobeTab(p){return p.legacy?'legacy':p.face?'face':p.slot==='hair'?'hair':p.slot==='top'?'top':['bottom','skirt'].includes(p.slot)?'bottom':p.slot==='shoes'?'shoes':'accessory'}
export function wardrobePage(all,tab,query,page,pageSize){const q=query.trim().toLocaleLowerCase('tr-TR'),matches=all.filter(p=>wardrobeTab(p)===tab&&(!q||p.label.toLocaleLowerCase('tr-TR').includes(q))),pages=Math.max(1,Math.ceil(matches.length/pageSize)),index=Math.max(0,Math.min(pages-1,page));return {items:matches.slice(index*pageSize,(index+1)*pageSize),pages,index,total:matches.length}}
const empty=()=>({colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(s=>[s,'none']))});
export async function createHomeLook(THREE,actor,data){
 const layers=data?.layers;
 const clothing=bindClothing(actor.model,actor.character);let premium=null,hair=null,hairStyle=null,face=null,faceKey=null,look=empty(),closed=false;
 async function apply(next){
  if(closed)throw Error('Gardırop kapalı.');const previous=copy(look);next=copy(next);next.items=reconcileHeadwear(next.items,next.hair?.style||'none').look;
  async function mount(value){
   if(!layers){premium?.dispose();premium=null;}
   const nextFace=value.face, nextFaceKey=nextFace?JSON.stringify(nextFace):null;
   if(nextFaceKey!==faceKey){face?.dispose();face=null;faceKey=null;if(nextFace&&Object.values(nextFace).some(id=>id!=='default')){const {mountCityFace}=await import('./city-face-selection.mjs?v=1');if(closed)throw Error('Gardırop kapalı.');const candidate=await mountCityFace({THREE,actor,character:actor.character,look:nextFace});if(closed){candidate?.dispose();throw Error('Gardırop kapalı.');}if(!candidate)throw Error('Yüz kozmetiği yüklenemedi.');face=candidate;}faceKey=nextFaceKey;}
   const nextHair=value.hair;
   if(hair&&(!nextHair||nextHair.style==='none')){hair.dispose();hair=null;hairStyle=null;}
   if(nextHair?.style&&nextHair.style!=='none'){
    if(!hair||nextHair.style!==hairStyle){
     const {mountApprovedHair,mountCityHair}=await import('./city-hair-selection.mjs?v=9');
     if(closed)throw Error('Gardırop kapalı.');
     let candidate;
     if(actor.character==='golge'){
      candidate=await mountApprovedHair(THREE,actor.model,nextHair.style,nextHair.color,data?.templates);
      const motion=attachCityHairMotion(candidate.group,nextHair.style),base=candidate;
      candidate={group:base.group,setColor:id=>base.setColor(id),updateMotion:motion.update,resetMotion:motion.reset,dispose(){motion.reset();base.dispose();}};
     }else{
      const {GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
      candidate=await mountCityHair({THREE,loader:new GLTFLoader(),actor,character:actor.character,look:{...nextHair,fit:[1,1,1,0,0]}});
      if(!candidate)throw Error('Saç modeli yüklenemedi.');
     }
     if(closed){candidate.dispose();throw Error('Gardırop kapalı.');}
     hair?.dispose();hair=candidate;hairStyle=nextHair.style;
    }else hair.setColor(nextHair.color);
   }
   for(const s of clothing.available())clothing.set(s,value.colors[s]||'original');
   if(layers){premium=layers;layers.update(value)}
   else if(Object.values(value.items).some(v=>v!=='none')){const m=await import('./avatar-premium-wardrobe.mjs?v=atelier2');if(closed)throw Error('Gardırop kapalı.');premium=m.mountWardrobeLook(THREE,actor.model,actor.character,value.items)}
   look=copy(value)
  }
  try{await mount(next)}catch(e){if(!closed)try{await mount(previous)}catch{}throw e}
 }
 try{await apply(data?.look||empty())}catch(e){premium?.dispose();hair?.dispose();face?.dispose();clothing.dispose();throw e}
 return {get look(){return copy(look)},apply,updateMotion:frame=>hair?.updateMotion?.(frame),resetMotion:()=>hair?.resetMotion?.(),available:()=>clothing.available(),dispose(){if(closed)return;closed=true;premium?.dispose();hair?.dispose();face?.dispose();clothing.dispose()}};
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
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const a=w/h;let half=Math.max(.92,.68/a),y=.76;camera.position.y=1.12;
  if(tab==='face'){
   actor.avatar.updateWorldMatrix(true,true);const faceRoot=actor.character==='gece'?actor.model.getObjectByName('Gece_Natural_50'):actor.model;
   const eyes=['eye_L','eye_R'].map(name=>faceRoot?.getObjectByName(name));
   const boxes=eyes.every(Boolean)?eyes.map(eye=>new T.Box3().setFromObject(eye)):[];
   if(boxes.length===2&&boxes.every(b=>!b.isEmpty())){const l=boxes[0].getCenter(new T.Vector3()),r=boxes[1].getCenter(new T.Vector3()),span=l.distanceTo(r);y=(l.y+r.y)/2+span*.13;half=Math.max(.16,span*1.32,span*1.32/a);}else{y=1.28;half=Math.max(.29,.24/a);}
   camera.position.y=y;
  }
  camera.lookAt(0,y,0);camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()};
 const ro=new ResizeObserver(resize);ro.observe(stage);const thumbnails=createClothingThumbnails(T,renderer,actor);let thumbRAF=0,thumbEpoch=0;const faceThumbs=createFaceThumbnailQueue();
 function rotate(deg){angle=((deg%360)+360)%360;root.rotation.y=angle*Math.PI/180;$('wardrobeAngle').value=String(Math.round(angle));$('wardrobeDegrees').textContent=Math.round(angle)+'°';draw()}
 $('wardrobeAngle').oninput=e=>rotate(Number(e.target.value));$('wardrobeLeft').onclick=()=>rotate(angle-45);$('wardrobeRight').onclick=()=>rotate(angle+45);
 renderer.domElement.onpointerdown=e=>{drag={x:e.clientX,angle};renderer.domElement.setPointerCapture(e.pointerId)};
 renderer.domElement.onpointermove=e=>{if(drag)rotate(drag.angle+(e.clientX-drag.x)*.65)};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>{drag=null};
 const owned=new Set(data.owned||[]);let products=[];try{const cat=await import('./avatar-premium-catalog.mjs?v=atelier2');products=cat.listProducts(actor.character).filter(p=>p.collection&&p.slot!=='hair'&&owned.has(p.id))}catch(e){console.warn('Wardrobe catalog unavailable',e)}
 const legacy=(data.legacy||[]).map(p=>({...p,label:p.name,category:'Eski envanter',legacy:true}));
 const base=controller.available().flatMap(slot=>Object.entries(CLOTHING_COLORS).map(([id,c])=>({id:'base.'+slot+'.'+id,slot,color:id,label:CLOTHING_SLOTS[slot]+' · '+c.label,category:CLOTHING_SLOTS[slot],hex:c.hex,base:true})));
 const hairProducts=wardrobeHairProducts(actor.character,data.owned),canHair=hairProducts.length>0;
 // Reuse the search control's space for hair dye.
 const dyeSelect=document.createElement('select');dyeSelect.className=search.className;
 dyeSelect.id='wardrobeHairColor';dyeSelect.setAttribute('aria-label','Saç rengi');
 dyeSelect.style.cssText='display:none;width:100%;min-width:0;min-height:34px;padding:6px 10px;border:1px solid #76548b;border-radius:9px;background:#21172c;color:#f7edff;font:inherit;';
 for(const [id,dye] of Object.entries(HAIR_DYES)){const o=document.createElement('option');o.value=id;o.textContent=dye.label;dyeSelect.append(o);}
 search.after(dyeSelect);const searchDisplay=search.style.display;

 const faceOptions=faceProducts(actor.character,data.owned),canFace=faceOptions.length>0,faceItems=faceOptions.map(p=>({...p,face:true}));
 const all=[...products,...base,...legacy,...hairProducts,...faceItems];const tabs=[...WARDROBE_TABS.slice(0,-1),...(canHair?[HAIR_TAB]:[]),...(canFace?[FACE_TAB]:[]),WARDROBE_TABS.at(-1)];filter.style.gridTemplateColumns='repeat('+tabs.length+',minmax(0,1fr))';filter.replaceChildren();for(const t of tabs){const b=document.createElement('button');b.type='button';b.dataset.tab=t.id;b.setAttribute('aria-label',t.label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+t.icon+'</svg><span>'+t.label+'</span>';b.onclick=()=>{tab=t.id;page=0;search.value='';render();resize()};filter.append(b)}
 const sizeFor=()=>{const css=getComputedStyle(list),columns=css.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length||1,pad=(parseFloat(css.paddingTop)||0)+(parseFloat(css.paddingBottom)||0),h=Math.max(0,list.clientHeight-pad-1),row=parseFloat(css.gridAutoRows)||70,gap=parseFloat(css.rowGap)||0;return columns*Math.max(1,Math.floor((h+gap)/(row+gap)))};
 const listObserver=new ResizeObserver(()=>{if(list.clientHeight>0&&sizeFor()!==pageSize)render()});listObserver.observe(list);
 $('wardrobePrev').onclick=()=>{page--;globalThis.CityAudioEvent?.('ui.navigate');render()};$('wardrobeNext').onclick=()=>{page++;globalThis.CityAudioEvent?.('ui.navigate');render()};
 async function applyDraft(next){if(busy||closed)return;const resolved=reconcileHeadwear(next.items,next.hair?.style||'none');next.items=resolved.look;busy=true;render();try{await controller.apply(next);draft=next;globalThis.CityAudioEvent?.('ui.select');status.textContent=headwearNotice(resolved.removed)||'Önizleme · Kombini uygula ile giy.';if(tab==='face')resize();else draw()}catch(e){status.textContent=e.message}finally{busy=false;render()}}
 async function select(p){if(busy||closed||p.legacy)return;const next=copy(draft);if(p.face){next.face=cleanOwnedFace(actor.character,{...defaultFace(),...draft.face,[p.slot]:p.style},data.owned);}else if(p.slot==='hair'){next.hair=wardrobeHairSelection(actor.character,data.owned,p.style,draft.hair?.color||'original');}else if(p.base){next.colors[p.slot]=draft.colors[p.slot]===p.color?'original':p.color;next.items[p.slot]='none'}else next.items[p.slot]=draft.items[p.slot]===p.collection?'none':p.collection;await applyDraft(next)}
 dyeSelect.onchange=()=>{if(busy||closed||!draft.hair?.style||draft.hair.style==='none')return;const next=copy(draft);next.hair=wardrobeHairSelection(actor.character,data.owned,draft.hair.style,dyeSelect.value);void applyDraft(next)};
 function render(){cancelAnimationFrame(thumbRAF);const epoch=++thumbEpoch,queue=[];list.replaceChildren();if(list.clientHeight>0){const n=sizeFor();if(n!==pageSize){const first=page*pageSize;pageSize=n;page=Math.floor(first/n);}}const hairTab=tab==='hair';search.style.display=hairTab?'none':searchDisplay;dyeSelect.style.display=hairTab?'block':'none';dyeSelect.value=draft.hair?.color||'original';dyeSelect.disabled=busy||!draft.hair?.style||draft.hair.style==='none';const view=wardrobePage(all,tab,hairTab?'':search.value,page,pageSize);page=view.index;for(const b of filter.children)b.setAttribute('aria-pressed',String(b.dataset.tab===tab));$('wardrobePage').textContent=(page+1)+' / '+view.pages;$('wardrobeCount').textContent=view.total+' parça';$('wardrobePrev').disabled=busy||page===0;$('wardrobeNext').disabled=busy||page===view.pages-1;for(const p of view.items){const b=document.createElement('button'),dot=document.createElement('span'),label=document.createElement('strong'),sub=document.createElement('small');b.type='button';b.className='wardrobeCard';const active=!p.legacy&&(p.face?(draft.face?.[p.slot]||'default')===p.style:p.slot==='hair'?draft.hair?.style===p.style:p.base?draft.items[p.slot]==='none'&&draft.colors[p.slot]===p.color:draft.items[p.slot]===p.collection);b.setAttribute('aria-pressed',String(active));b.disabled=busy||!!p.legacy;dot.className='wardrobeSwatch';const img=document.createElement('img');img.alt='';img.src='data:image/svg+xml,'+encodeURIComponent(p.face?'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M8 32Q32 6 56 32Q32 58 8 32Z" fill="#e9d9f8"/><circle cx="32" cy="32" r="12" fill="#8d69c3"/><circle cx="32" cy="32" r="5" fill="#271c39"/></svg>':p.slot==='hair'?hairArtwork(p.style,active?HAIR_DYES[draft.hair?.color]?.hex:null):itemArtwork(p));img.dataset.preview='illustration';if(p.face&&faceThumbnail(p.id)){img.src=faceThumbnail(p.id);img.dataset.preview='model';}dot.append(img);if(p.base)queue.push({p,img});b.dataset.product=p.id;label.textContent=p.label;sub.textContent=p.legacy?'3D modeli henüz yok':p.face?(active?'Seçili':p.starter?'Ücretsiz · Orijinal':'Modelde dene'):active?(p.slot==='hair'?'Üzerinde':'Üzerinde · Çıkart'):p.base?'Temel renk':'Modelde dene';b.title=p.label+(p.legacy?' · Henüz 3D modeli yok':p.base?' · Temel renk':' · Kategori görseli; gerçek ürünü karakterinde dene');b.append(dot,label,sub);if(active){const tick=document.createElement('span');tick.className='wardrobeTick';tick.textContent='✓';tick.setAttribute('aria-hidden','true');b.append(tick)}b.onclick=()=>void select(p);list.append(b)}if(!list.children.length){const empty=document.createElement('div');empty.className='wardrobeEmpty';empty.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h18v13H3zM3 7l3-4h12l3 4M8 12h8"/></svg><strong>Bu kategoride parça bulunmuyor.</strong><small></small>';empty.querySelector('small').textContent=search.value.trim()?'Farklı bir arama yapabilirsin.':'Sahip olduğun yeni parçalar burada görünecek.';list.append(empty)}const nextThumb=()=>{if(closed||epoch!==thumbEpoch||!queue.length)return;const {p,img}=queue.shift();const url=thumbnails.image(p);if(url&&img.isConnected){img.src=url;img.dataset.preview='model'}if(queue.length)thumbRAF=requestAnimationFrame(nextThumb)};if(queue.length)thumbRAF=requestAnimationFrame(nextThumb);faceThumbs.update(tab==='face'?view.items:[],(id,url)=>{const card=[...list.children].find(b=>b.dataset.product===id),img=card?.querySelector('img');if(img){img.src=url;img.dataset.preview='model';}});$('wardrobeApply').disabled=busy;$('wardrobeClose').disabled=busy;$('wardrobeClear').disabled=busy}
 search.oninput=()=>{page=0;render()};
 $('wardrobeClear').onclick=async()=>{if(busy)return;busy=true;render();try{const cleared=empty();if(canHair||draft.hair)cleared.hair={style:'none',color:'original'};if(canFace)cleared.face=defaultFace();await controller.apply(cleared);draft=cleared;draw();status.textContent='Temel kombin önizlemesi.'}catch(e){status.textContent=e.message}finally{busy=false;render()}};
 async function close(save){if(closed||busy)return;busy=true;render();try{if(save){const result=await api('home-wardrobe-save',{username:data.username,character:actor.character,look:draft});if(JSON.stringify(controller.look)!==JSON.stringify(result.look))await controller.apply(result.look);draft=controller.look;accepted=true;globalThis.CityAudioEvent?.(tab==='accessory'?'cosmetic.accessory':'cosmetic.change');try{saveClothing(actor.character,draft.colors)}catch{}}
 else {await controller.apply(original);globalThis.CityAudioEvent?.('ui.back');}
 closed=true;faceThumbs.stop();filter.style.gridTemplateColumns='';dyeSelect.remove();search.style.display=searchDisplay;dialog.close();ro.disconnect();listObserver.disconnect();cancelAnimationFrame(thumbRAF);++thumbEpoch;thumbnails.dispose();pedestal.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});renderer.dispose();renderer.forceContextLoss();stage.replaceChildren();parent?.add(actor.avatar);actor.avatar.position.copy(position);actor.avatar.quaternion.copy(rotation);actor.avatar.scale.copy(scale);onClose({accepted,look:controller.look});
 }catch(e){globalThis.CityAudioEvent?.('ui.error');status.textContent=e.message;busy=false;render()}}
 $('wardrobeApply').onclick=()=>void close(true);$('wardrobeClose').onclick=()=>void close(false);dialog.oncancel=e=>{e.preventDefault();void close(false)};
 status.textContent=legacy.length?'Eski 2D parçaların 3D modelleri henüz yok. Desteklenen parçaları deneyebilirsin.':'Envanterindeki 3D parçalar ve temel renkler.';search.value='';render();rotate(0);resize();return {draw,close:()=>close(false)};
}
