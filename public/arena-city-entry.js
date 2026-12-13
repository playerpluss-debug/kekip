/* City-only entry hall. Reuse the original forms and room discovery, not duplicate handlers. */
(()=>{
 function init(){
 if(window.CityArenaEntry||new URLSearchParams(location.search).get('city')!=='1')return;
 const entry=document.getElementById('arenaEntry'),create=document.getElementById('arenaCreate'),join=document.getElementById('arenaJoin'),status=document.getElementById('arenaStatus'),main=document.getElementById('arena');
 const directory=entry?.querySelector('.kl-directory');if(!entry||!create||!join||!directory||!main)return;
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node};
 const hall=el('section','cae-hall');hall.hidden=true;hall.setAttribute('aria-label','KEKIP City Arena giriş salonu');
 const back=el('a','cae-back','← Şehre Dön');back.href='/party-lab/city.html';
 const title=el('h1','cae-title','KEKIP CITY Arena');const heading=el('header','cae-head');heading.append(back,title);
 const pane=el('div','cae-pane'),intro=el('div','cae-intro');intro.append(el('span','cae-kicker','2–8 OYUNCU · ÇOK OYUNCULU'),el('h2','','Arena’ya hoş geldin'),el('p','','Arkadaşlarınla yeni bir oda kur veya açık bir odaya katıl.'));
 const forms=el('div','cae-forms');
 function card(form,icon,heading,copy,button){form.className='cae-card';form.querySelector('h2').textContent=heading;form.prepend(el('div','cae-icon',icon));const p=el('p','cae-copy',copy);form.querySelector('h2').after(p);form.querySelector('button[type=submit]').textContent=button;return form}
 forms.append(card(create,'＋','Oda Oluştur','Kendi Arena lobini kur, arkadaşlarını davet et.','Oda Oluştur'),card(join,'↗','Odaya Katıl','Arkadaşının paylaştığı 5 karakterli oda kodunu gir.','Odaya Katıl'));
 const input=document.getElementById('arenaCode');input.placeholder='Örn. ABC23';input.pattern='[A-Za-z2-9]{5}';input.addEventListener('input',()=>{input.value=input.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,5)});
 const footer=directory.querySelector('.kl-directory-footer');footer?.remove();directory.className='cae-directory';directory.querySelector('h2').textContent='Açık Odalar';
 const message=el('p','cae-message');message.setAttribute('role','status');
 entry.replaceChildren(intro,forms,directory,message);entry.className='cae-content';pane.append(entry);hall.append(heading,pane);document.body.append(hall);
 const sync=()=>{const visible=!entry.hidden;hall.hidden=!visible;document.documentElement.classList.toggle('cae-active',visible);message.textContent=status?.textContent||'';if(visible)main.inert=true;else main.inert=false};
 new MutationObserver(sync).observe(entry,{attributes:true,attributeFilter:['hidden']});
 if(status)new MutationObserver(sync).observe(status,{childList:true,characterData:true,subtree:true});
 window.CityArenaEntry={sync};sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
