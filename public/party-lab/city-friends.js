/* KEKIP City — shared account friendships, without a duplicate social database. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityFriends=api;})(globalThis,()=>{
 'use strict';
 const ACTIONS={none:['request'],incoming:['accept','reject'],outgoing:['cancel'],friend:['remove']};
 const LABELS={request:'Ekle',accept:'Kabul et',reject:'Reddet',cancel:'İptal et',remove:'Kaldır'};
 const cleanName=value=>typeof value==='string'&&/^[a-z0-9_]{3,24}$/.test(value)?value:null;
 function mergePeople(people,presence){
  const online=new Map((Array.isArray(presence)?presence:[]).filter(a=>cleanName(a?.username)).map(a=>[a.username,a.activity]));
  return (Array.isArray(people)?people:[]).filter(a=>cleanName(a?.username)&&Object.hasOwn(ACTIONS,a.state)).map(a=>({username:a.username,state:a.state,online:a.state==='friend'&&online.has(a.username)&&online.get(a.username)!=='offline'}));
 }
 function create({doc=document,fetchImpl=fetch,stopMovement=()=>{},canOpen=()=>true,schedule=setInterval,unschedule=clearInterval}={}){
  let people=[],presence=[],results=[],tab='friends',active=false,busy=false,epoch=0,searchEpoch=0,listVersion=0,timer=null,refreshing=false,presenceTask=null;
  const el=(tag,text)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  const style=el('style');
  style.textContent=`
  #cityFriendsButton{position:fixed;z-index:8;right:max(12px,env(safe-area-inset-right));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 65px);background:#281e3aee;color:#f5eeff;border:1px solid #c9b1f65c;border-radius:12px;min-height:40px;padding:8px 12px;font:500 13px system-ui;cursor:pointer}
  #cityFriendsDialog{width:min(430px,calc(100vw - 28px));max-height:80dvh;box-sizing:border-box;background:#281e3a;color:#f5eeff;border:1px solid #c9b1f675;border-radius:18px;padding:16px;font:14px system-ui;box-shadow:0 16px 60px #100a2477}
  #cityFriendsDialog::backdrop{background:#100a2455}
  #cityFriendsDialog header{position:static;display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
  #cityFriendsDialog h2{font-size:18px;margin:0}
  #cityFriendsDialog button{background:#7952bf;color:white;border:0;border-radius:9px;padding:8px 11px;min-height:36px;cursor:pointer;font:500 12px system-ui}
  #cityFriendsDialog button:disabled{opacity:.55;cursor:default}
  #cityFriendsDialog [data-active=false]{background:#392b4e}
  #cityFriendsTabs,#cityFriendsSearch{display:flex;gap:6px;margin:8px 0}
  #cityFriendsTabs button{flex:1}
  #cityFriendsSearch input{flex:1;min-width:0;padding:10px;border:1px solid #c9b1f655;border-radius:9px;background:#1c152b;color:white;font:inherit}
  #cityFriendsRows{max-height:46dvh;overflow:auto;overscroll-behavior:contain}
  .cityFriendRow{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #c9b1f622;flex-wrap:wrap}
  .cityFriendInfo{flex:1;min-width:85px;overflow-wrap:anywhere}
  .cityFriendInfo small{display:block;color:#c9b1f6;margin-top:4px}
  #cityFriendsStatus{min-height:20px;font-size:12px;color:#f4c5cf}
  #cityFriendsDialog [hidden]{display:none!important}
  @media(pointer:coarse),(max-width:600px){#cityFriendsButton{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 112px)}#cityFriendsSearch input{font-size:16px}}
  `;
  doc.head.append(style);
  const button=el('button','Arkadaşlar');button.type='button';button.id='cityFriendsButton';
  const dialog=el('dialog');dialog.id='cityFriendsDialog';dialog.setAttribute('aria-label','Arkadaşlar');
  const header=el('header'),heading=el('h2','Arkadaşlar'),closeButton=el('button','×');closeButton.type='button';closeButton.setAttribute('aria-label','Kapat');header.append(heading,closeButton);
  const tabs=el('div');tabs.id='cityFriendsTabs';const tabButtons=new Map();
  for(const [key,label] of [['friends','Arkadaşlar'],['requests','İstekler'],['search','Oyuncu ara']]){const b=el('button',label);b.type='button';b.onclick=()=>{if(busy)return;tab=key;render();if(key==='search')input.focus();};tabs.append(b);tabButtons.set(key,b);}
  const search=el('form');search.id='cityFriendsSearch';const input=el('input');input.placeholder='Kullanıcı adı';input.maxLength=24;input.setAttribute('aria-label','Kullanıcı adı');const find=el('button','Ara');find.type='submit';search.append(input,find);
  const rows=el('div');rows.id='cityFriendsRows';const status=el('div');status.id='cityFriendsStatus';status.setAttribute('role','status');
  dialog.append(header,tabs,search,rows,status);doc.body.append(button,dialog);
  async function api(action,body={}){
   const r=await fetchImpl('/api/account/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   const data=await r.json().catch(()=>null);if(!r.ok||!data)throw Error(data?.error||'Arkadaşlık işlemi başarısız.');return data;
  }
  function render(){
   const count=people.filter(a=>a.state==='incoming').length;button.textContent='Arkadaşlar'+(count?' ('+count+')':'');
   if(!active)return;
   for(const [key,b] of tabButtons){b.dataset.active=String(key===tab);b.setAttribute('aria-pressed',String(key===tab));b.disabled=busy;}
   search.hidden=tab!=='search';find.disabled=busy;rows.replaceChildren();
   const merged=mergePeople(tab==='search'?results:people,presence);
   const visible=merged.filter(a=>tab==='friends'?a.state==='friend':tab==='requests'?a.state==='incoming'||a.state==='outgoing':true).sort((a,b)=>Number(b.online)-Number(a.online)||a.username.localeCompare(b.username));
   const living=doc.documentElement?.classList?.contains('living-city');
   if(living){
    const requests=tabButtons.get('requests');
    requests.textContent=count?'İstekler ('+count+')':'İstekler';
    if(visible.length&&tab==='friends'){
     const summary=el('p',visible.filter(v=>v.online).length+' çevrimiçi · '+visible.length+' arkadaş');
     summary.className='lw-presence';rows.append(summary);
    }
   }
   if(!visible.length){rows.append(el('p',tab==='friends'?'Henüz arkadaşın yok.':tab==='requests'?'Bekleyen istek yok.':'Kullanıcı adıyla oyuncu ara.'));return;}
   for(const p of visible){const row=el('div');row.className='cityFriendRow';
    if(living){
     const seal=el('span',p.username.slice(0,2).toLocaleUpperCase('tr-TR'));
     seal.className='lw-initials';seal.setAttribute('aria-hidden','true');
     row.dataset.relation=p.state;row.dataset.online=String(p.online);row.append(seal);
    }
    const info=el('div');info.className='cityFriendInfo';info.append(el('strong',p.username),el('small',p.state==='friend'?(p.online?'● Çevrimiçi':'○ Çevrimdışı'):p.state==='incoming'?'Gelen istek':p.state==='outgoing'?'İstek gönderildi':'Oyuncu'));row.append(info);
    for(const action of ACTIONS[p.state]){const b=el('button',LABELS[action]);b.type='button';b.disabled=busy;b.onclick=()=>mutate(action,p.username);row.append(b);}rows.append(row);}
  }
  function showError(error){status.textContent=String(error?.message||error);}
  async function pulse(){if(presenceTask)return presenceTask;presenceTask=api('social-pulse',{activity:'home'}).then(data=>{presence=data.friends||[];}).catch(()=>{presence=[];}).finally(()=>{presenceTask=null;render();});return presenceTask;}
  async function refresh(){if(refreshing||busy||doc.hidden)return;refreshing=true;const version=listVersion;try{const data=await api('friends-list');if(version===listVersion){people=data.people||[];render();}}catch(e){if(active&&version===listVersion)showError(e);}finally{refreshing=false;}}
  async function doSearch(){const query=input.value.trim().toLowerCase();if(!/^[a-z0-9_]{2,24}$/.test(query)){status.textContent='En az iki harf veya rakam yaz.';return;}const token=++searchEpoch,session=epoch;status.textContent='';try{const data=await api('friends-search',{query});if(active&&session===epoch&&token===searchEpoch){results=data.people||[];render();}}catch(e){if(active&&session===epoch&&token===searchEpoch)showError(e);}}
  async function mutate(action,username){if(busy||!active||!cleanName(username))return;busy=true;const token=epoch;searchEpoch++;listVersion++;status.textContent='';render();try{await api('friends-'+action,{username});const data=await api('friends-list');people=data.people||[];if(token!==epoch)return;const newState=people.find(a=>a.username===username)?.state||'none';results=results.map(a=>a.username===username?{...a,state:newState}:a);await pulse();}catch(e){if(token===epoch){showError(e);try{const data=await api('friends-list');if(token===epoch)people=data.people||[];}catch{}}}finally{busy=false;render();}}
  function open(){if(active||!canOpen())return;epoch++;active=true;stopMovement();status.textContent='';dialog.showModal();render();refresh();pulse();}
  function onClose(){epoch++;searchEpoch++;active=false;stopMovement();}
  closeButton.onclick=()=>dialog.close();dialog.addEventListener('close',onClose);button.onclick=open;
  search.addEventListener('submit',e=>{e.preventDefault();if(!busy)doSearch();});
  for(const event of ['keydown','keyup'])dialog.addEventListener(event,e=>e.stopPropagation());
  function start(){if(timer!==null)return;refresh();pulse();timer=schedule(()=>{if(!doc.hidden){refresh();pulse();}},30000);}
  function stop(){if(timer!==null)unschedule(timer);timer=null;}
  return {start,stop,open,refresh,get active(){return active;}};
 }
 return {create,mergePeople,ACTIONS};
});
