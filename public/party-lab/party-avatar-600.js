'use strict';
window.PartyAvatar600=(()=>{
function prepareSceneDocument(ch, source) {
  if (ch !== 'gece') return source;
  const {extraGeceHairColors=[],extraGeceHairStart=5}=window.CosmeticStandard570??{};
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const tone=(channels,fn)=>'#'+channels.map(c=>Math.round(fn(c)).toString(16).padStart(2,'0')).join('');
  const entries=extraGeceHairColors.map(([,name,mid])=>{
    const channels=rgb(mid);
    return [name,tone(channels,c=>c*.48),mid,tone(channels,c=>c+(255-c)*.30)];
  });
  const emoteTones=extraGeceHairColors.map(([, ,mid])=>rgb(mid));
  return source
    .replace(/(const hairColors=\[[^\n]+)(\];)/,(_match,existing,end)=>
      entries.length?existing+','+entries.map(entry=>JSON.stringify(entry)).join(',')+end:_match)
    .replace(
      'if(cat===1&&hairStyle&&hairColor){if(hairColor===1)',
      'if(cat===1&&hairStyle&&hairColor){if(hairColor>='+extraGeceHairStart+'){const tone='+JSON.stringify(emoteTones)+'[hairColor-'+extraGeceHairStart+'];const offset=(lum-116)*.78;blend(i,[tone[0]+offset,tone[1]+offset,tone[2]+offset],.98);}else if(hairColor===1)'
    )
    .replace('for(const im of [atlas,mask,cuts,shoeMask,browClean,mouthClean,clapAtlas,emoteMaskImage,emoteFitImage,emoteBaldImage,...Object.values(drawnEmoteAtlases)]){await im.decode();}',`for(const [label,im] of Object.entries({atlas,mask,cuts,shoeMask,browClean,mouthClean,clapAtlas,emoteMaskImage,emoteFitImage,emoteBaldImage,...drawnEmoteAtlases})){try{await im.decode();}catch(error){const original=im.src;try{if(typeof createImageBitmap!=='function')throw error;const response=await fetch(original);const bitmap=await createImageBitmap(await response.blob());try{const repaired=document.createElement('canvas');repaired.width=bitmap.width;repaired.height=bitmap.height;repaired.getContext('2d').drawImage(bitmap,0,0);im.src=repaired.toDataURL('image/png');}finally{bitmap.close();}await im.decode();}catch(fallback){throw Error(label+' ('+original.length+' chars): '+error.message+'; fallback: '+fallback.message);}}}`)
    .replace('Uint8Array.from(atob(v),c=>c.charCodeAt(0))', `(() => {
      if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(v);
      const binary = atob(v);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    })()`);
}
function sourceFor(ch,doc){const prepared=ch==='gece'?(window.MotionAssets691.transform?window.MotionAssets691.transform(doc,s=>prepareSceneDocument(ch,s)):prepareSceneDocument(ch,doc)):doc;return ch==='gece'?prepared.replace('</body>',"<script>\nwindow.avatarAdapter.pose555=function(s){if(!ready||!['left','right'].includes(s.dir))return null;const idx=51,[ax,ay]=anchors[idx]||[180,384],sc=.86;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,640,540);hairSwing=hairTip=0;direction=s.dir;face=s.dir==='left'?-1:1;mode='idle';emoteActive=null;age=s.age;ctx.save();ctx.translate(320,460);ctx.scale(face,1);accessoryLayer(idx,sc,ax,ay,true);hairLayer(idx,sc,ax,ay,true);ctx.drawImage(look,idx%8*W,Math.floor(idx/8)*H,W,H,-ax*sc,-ay*sc,W*sc,H*sc);faceLayer(idx,sc,ax,ay);accessoryLayer(idx,sc,ax,ay,false);hairLayer(idx,sc,ax,ay,false);ctx.restore();return canvas;};\n</script>"+'</body>'):prepared;}
function splitSource(source){
 const scripts=[];const markup=source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,(_,attrs,body)=>{if(attrs.trim())throw Error('Bilinmeyen adaptör betiği');scripts.push(body);return '';});
 if(!scripts.length||scripts.length>2||!scripts[0].includes('window.avatarAdapter='))throw Error('Adaptör kaynak biçimi uyuşmuyor');
 return {markup:markup.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,''),code:scripts.join('\n')};
}
function cancelError(signal){signal?.throwIfAborted();}
async function waitReady(read,signal,timeoutMs){const start=performance.now();while(true){cancelError(signal);const w=read();if(w?.avatarError)throw Error('Karakter görseli çözülemedi: '+(w.avatarError.message||String(w.avatarError)));if(w?.avatarAdapter?.ready)return w.avatarAdapter;if(performance.now()-start>timeoutMs)throw Error('Adaptör yükleme zaman aşımı');await new Promise(r=>setTimeout(r,40));}}
async function detachedRuntime(ch,source,signal,readbackHint){
 const {markup,code}=splitSource(source),doc=new DOMParser().parseFromString(markup,'text/html'),win={addEventListener(){},removeEventListener(){}},storage={getItem(){return null;},setItem(){},removeItem(){}};
 const stage=doc.querySelector(ch==='gece'?'#scene':'#stage');if(!stage||typeof stage.getContext!=='function')throw Error('Karakter tuvali bulunamadı');
 // Opt-in for city outfits that actually need pixel analysis; other games retain their original context.
 if(typeof readbackHint==='function'&&readbackHint(ch)){
  const get=stage.getContext.bind(stage);stage.getContext=(type,options)=>get(type,type==='2d'?{...options,willReadFrequently:true}:options);
 }
 stage.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:640,bottom:540,width:640,height:540});
 class NoResizeObserver{observe(){}unobserve(){}disconnect(){}}
 const dispose=()=>{try{stage.width=0;stage.height=0;doc.body?.replaceChildren();}catch{}};
 const onAbort=()=>dispose();signal?.addEventListener('abort',onAbort,{once:true});
 try{
  cancelError(signal);
  // Only versioned, same-origin Avatar Lab sources are executed. No user-provided code.
  const codeWithErrors=code.replace(".catch(()=>state.textContent='Görsel yüklenemedi');",".catch(e=>{state.textContent='Görsel yüklenemedi';window.avatarError=e||true;});").replace(".catch(()=>status.textContent='Görsel yüklenemedi.');",".catch(e=>{status.textContent='Görsel yüklenemedi.';window.avatarError=e||true;});");
  const run=new Function('document','window','ResizeObserver','localStorage','devicePixelRatio','requestAnimationFrame','cancelAnimationFrame',codeWithErrors);
  run(doc,win,NoResizeObserver,storage,1,()=>0,()=>{});
  const native=await waitReady(()=>win,signal,30000);
  if(typeof native.options!=='function'||!native.options().length||typeof native.render!=='function')throw Error('Adaptör işlevleri eksik');
  const check=native.render({dir:'front',mode:'idle',pose:'stand',phase:0,age:0,emote:null,emoteAge:0});
  if(!check||check.width!==640||check.height!==540)throw Error('Karakter karesi geçersiz');
  const pixels=check.getContext('2d').getImageData(0,0,check.width,check.height).data;let visible=false;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>30){visible=true;break;}if(!visible)throw Error('Karakter karesi boş');
  return {native,dispose,backend:'detached'};
 }catch(error){dispose();throw error;}finally{signal?.removeEventListener('abort',onAbort);}
}
async function legacyRuntime(ch,source,host,signal){
 const frame=document.createElement('iframe'),dispose=()=>frame.remove();
 signal?.addEventListener('abort',dispose,{once:true});try{cancelError(signal);frame.title=ch;host.append(frame);frame.srcdoc=source;const native=await waitReady(()=>frame.contentWindow,signal,45000);return {native,dispose,backend:'iframe'};}catch(error){dispose();throw error;}finally{signal?.removeEventListener('abort',dispose);}
}
async function create(ch,host,{signal,onTiming,legacy=false,readbackHint}={}){
 const started=onTiming?performance.now():0,loaded=await window.MotionAssets691.load(ch),doc=loaded||window.AVATAR_DOCS?.[ch];
 if(typeof doc!=='string')throw Error('Karakter kaynağı eksik');
 if(onTiming)onTiming('assets',performance.now()-started);cancelError(signal);
 const start=performance.now(),source=sourceFor(ch,doc).replaceAll(".catch(()=>state.textContent='Görsel yüklenemedi');",".catch(e=>{state.textContent='Görsel yüklenemedi';window.avatarError=e||true;});").replaceAll(".catch(()=>status.textContent='Görsel yüklenemedi.');",".catch(e=>{status.textContent='Görsel yüklenemedi.';window.avatarError=e||true;});");let runtime;
 if(!legacy)try{runtime=await detachedRuntime(ch,source,signal,readbackHint);}catch(error){cancelError(signal);console.warn('KEKIP hafif adaptör; uyumlu çizime dönülüyor:',error.message);}
 if(!runtime)runtime=await legacyRuntime(ch,source,host,signal);
 const {native,dispose,backend}=runtime;
 try{cancelError(signal);if(onTiming)onTiming('adapter',performance.now()-start);let wristStyle='none',head567={},hairTint=null,eyeTint=null;const wrapped=ch==='golge'?{options:()=>[...native.options(),...GolgeHead567.fields,{id:'wristStyle',values:[{value:'none',label:'Yok'},{value:'leather',label:'Deri bant'},{value:'beads',label:'Mor taşlar'},{value:'watch',label:'Frekans Saati'}]}],restore(v){const {wristStyle:w='none',hair567=false,eye567=false,brow567=false,expression567=false,...rest}=v;const next={hair567,eye567,brow567,expression567};if(!GolgeHead567.valid(next))return false;if(hair567)rest.hair='none';if(!['none','leather','beads','watch'].includes(w))return false;if(!native.restore(rest))return false;wristStyle=w;head567=next;return true;},render:s=>GolgeHead567.render(native.render(s),s,head567,hairTint,eyeTint),duration:n=>native.duration(n)}:native;const api=HeadCore.bind(ch,wrapped);if(ch==='golge'){api.setHairTint=color=>{hairTint=color?GolgeHead567.hairTint(color):null;native.setHairTint?.(color||null);};api.setEyeTint=color=>{eyeTint=typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:null;};}api.pose555=st=>native.pose555?.(st)||null;return {api,dispose,backend};}catch(error){dispose();cancelError(signal);if(backend==='detached'&&!legacy)return create(ch,host,{signal,onTiming,legacy:true,readbackHint});throw error;}}
return {create,splitSource};})();
