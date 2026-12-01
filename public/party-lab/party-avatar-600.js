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
    .replace('Uint8Array.from(atob(v),c=>c.charCodeAt(0))', `(() => {
      if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(v);
      const binary = atob(v);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    })()`);
}
async function create(ch, host, {signal,onTiming}={}){const started=onTiming?performance.now():0;await window.MotionAssets691?.load(ch);if(onTiming)onTiming('assets',performance.now()-started);signal?.throwIfAborted();const frame=document.createElement('iframe');const remove=()=>frame.remove();signal?.addEventListener('abort',remove,{once:true});try{frame.title=ch;host.append(frame);frame.srcdoc=ch==='gece'?prepareSceneDocument(ch,window.AVATAR_DOCS[ch]).replace('</body>',"<script>\nwindow.avatarAdapter.pose555=function(s){if(!ready||!['left','right'].includes(s.dir))return null;const idx=51,[ax,ay]=anchors[idx]||[180,384],sc=.86;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,640,540);hairSwing=hairTip=0;direction=s.dir;face=s.dir==='left'?-1:1;mode='idle';emoteActive=null;age=s.age;ctx.save();ctx.translate(320,460);ctx.scale(face,1);accessoryLayer(idx,sc,ax,ay,true);hairLayer(idx,sc,ax,ay,true);ctx.drawImage(look,idx%8*W,Math.floor(idx/8)*H,W,H,-ax*sc,-ay*sc,W*sc,H*sc);faceLayer(idx,sc,ax,ay);accessoryLayer(idx,sc,ax,ay,false);hairLayer(idx,sc,ax,ay,false);ctx.restore();return canvas;};\n</script>"+'</body>'):window.AVATAR_DOCS[ch];const start=performance.now();while(!frame.contentWindow?.avatarAdapter?.ready){signal?.throwIfAborted();if(performance.now()-start>60000)throw Error('Adaptör yükleme zaman aşımı');await new Promise(r=>setTimeout(r,75));}signal?.throwIfAborted();if(onTiming)onTiming('adapter',performance.now()-start);const native=frame.contentWindow.avatarAdapter;let wristStyle='none',head567={},hairTint=null;const wrapped=ch==='golge'?{options:()=>[...native.options(),...GolgeHead567.fields,{id:'wristStyle',values:[{value:'none',label:'Yok'},{value:'leather',label:'Deri bant'},{value:'beads',label:'Mor taşlar'},{value:'watch',label:'Frekans Saati'}]}],restore(v){const {wristStyle:w='none',hair567=false,eye567=false,brow567=false,expression567=false,...rest}=v;const next={hair567,eye567,brow567,expression567};if(!GolgeHead567.valid(next))return false;if(hair567)rest.hair='none';if(!['none','leather','beads','watch'].includes(w))return false;if(!native.restore(rest))return false;wristStyle=w;head567=next;return true;},render:s=>GolgeHead567.render(native.render(s),s,head567,hairTint),duration:n=>native.duration(n)}:native;const api=HeadCore.bind(ch,wrapped);if(ch==='golge')api.setHairTint=color=>{hairTint=color?GolgeHead567.hairTint(color):null;};api.pose555=st=>frame.contentWindow.avatarAdapter.pose555?.(st)||null;return {api,dispose:remove};}catch(error){remove();throw error;}finally{signal?.removeEventListener('abort',remove);}}
return {create};})();
