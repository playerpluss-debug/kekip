import {ownerColors} from './arena-world-property-view.mjs?v=1';
const levels=['Şehir','Ev','Villa','Malikâne'];
const errors={NOT_YOUR_TURN:'Sıra sende değil.',PHASE_LOCKED:'Şu anda işlem yapılamaz.',INSUFFICIENT_CASH:'Altının yetersiz.',NOT_AVAILABLE:'Şehir artık satılık değil.',UPGRADE_LOCKED:'Geliştirme hakkı yok.',UNEQUAL_BUILDING:'Önce diğer şehirleri geliştir.',RENT_PENDING:'Önce kira borcunu kapat.',SELL_LOCKED:'Önce bölgedeki yapıları sat.',OFFLINE:'Bağlantı kesildi.',STALE_OR_INVALID_TURN:'Sıra değişti.'};
export function mountEconomyUI({host,nodes,send}){
 const byId=new Map(nodes.map(n=>[n.id,n]));let state=null,busy=false,tab='action',message='',selected=null;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function button(text,fn,disabled=false,id){const b=el('button',text);b.disabled=disabled||busy;if(id)b.id=id;b.onclick=fn;return b;}
 function line(parent,a,b){const r=el('div',null,'eco-line');r.append(el('span',a),el('strong',b));parent.append(r);}
 function action(name,extra={}){if(busy)return;busy=true;message='İşlem gönderiliyor…';render();send(name,extra,result=>{busy=false;message=result?.ok?'İşlem tamamlandı.':errors[result?.error]||'İşlem tamamlanamadı.';render();});}
 function render(){
  host.replaceChildren();if(!state?.economy){host.hidden=true;return;}host.hidden=false;
  const e=state.economy,me=e.players.find(p=>p.slot===state.you),mine=e.properties.filter(p=>p.ownerSlot===state.you),active=e.active,own=state.connected&&state.phase==='property-action'&&active?.slot===state.you;
  const title=el('div',null,'eco-head');title.append(el('span','KRALİYET HAZİNESİ'),el('strong',(me?.cash??0)+' KA'));host.append(title);
  const roster=el('div',null,'eco-roster');for(const p of e.players){const badge=el('div',null,'eco-seat');const dot=el('i');dot.style.background=ownerColors[p.slot];badge.append(dot,el('span',String(p.slot+1)),el('b',String(p.cash)));if(p.slot===state.activeSlot)badge.classList.add('active');roster.append(badge);}host.append(roster);
  const tabs=el('div',null,'eco-tabs');for(const [key,label] of [['action','Durak'],['assets','Mülkler ('+mine.length+')']]){const b=button(label,()=>{tab=key;render();});b.classList.toggle('selected',tab===key);tabs.append(b);}host.append(tabs);
  const body=el('div',null,'eco-body');host.append(body);
  if(tab==='action'){
   const n=byId.get(active?.node??state.players.find(p=>p.slot===state.you)?.node),p=e.properties.find(p=>p.id===n?.id);
   body.append(el('h3',n?.name||'Kraliyet Kapısı'));
   if(p){line(body,'Değer',p.price+' KA');line(body,'Sahip',p.ownerSlot===null?'Satılık':'Oyuncu '+(p.ownerSlot+1));line(body,'Yapı',levels[p.level]);line(body,'Kira',p.rent+' KA');}
   if(own){if(active.arrivalDelta)line(body,'Durak etkisi',(active.arrivalDelta>0?'+':'')+active.arrivalDelta+' KA');if(active.due)line(body,'Ödenecek kira',active.due+' KA');if(active.buyOpen&&p)body.append(button('Şehri satın al · '+p.price+' KA',()=>action('buy'),me.cash<p.price,'eco-buy'));body.append(button(active.due?'Kirayı öde ve bitir':'Turu bitir',()=>action('finish'),false,'eco-finish'));}
   else body.append(el('p',state.phase==='minigame-pending'?'Mini oyun bekleniyor.':state.phase==='finished'?'Maç tamamlandı.':'Sıranı bekle.'));
  }else{
   if(!mine.length)body.append(el('p','Henüz şehrin yok.'));
   for(const p of mine){const b=button(byId.get(p.id).name+' · '+levels[p.level],()=>{selected=p.id;render();});b.className='eco-property';body.append(b);}
   const p=mine.find(p=>p.id===selected);
   if(p){const group=e.properties.filter(q=>q.group===p.group),complete=group.every(q=>q.ownerSlot===state.you),nextCost=p.build?.[p.level];line(body,'Seçili şehir',byId.get(p.id).name);line(body,'Bölge',group.filter(q=>q.ownerSlot===state.you).length+'/3');line(body,'Kira',p.rent+' KA');if(own){
    if(p.level<3&&complete)body.append(button(levels[p.level+1]+' yap'+(nextCost?' · '+nextCost+' KA':''),()=>action('upgrade',{node:p.id}),active.upgraded||active.due>0||group.some(q=>p.level+1-q.level>1)||(nextCost&&me.cash<nextCost),'eco-upgrade'));
    if(p.level>0)body.append(button('Yapıyı sat',()=>action('sellBuilding',{node:p.id}),group.some(q=>q.level-p.level+1>1)));
    if(group.every(q=>q.level===0))body.append(button('Şehri bankaya sat · '+Math.floor(p.price*.6)+' KA',()=>action('sellCity',{node:p.id})));
   }}
  }
  if(message)host.append(el('div',message,'eco-message'));
 }
 return {update(s){if(!state||state.turn!==s.turn||state.phase!==s.phase){message='';if(s.phase==='property-action'&&s.activeSlot===s.you)tab='action';}state=s;render();},dispose(){host.replaceChildren();host.hidden=true;}};
}
