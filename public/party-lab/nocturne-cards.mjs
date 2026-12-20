import './atelier-home.js';
import {runway} from './runway.mjs';
import {mantles,season} from './atelier-cuts.mjs';

export const liveCard = p => Boolean(globalThis.AtelierHome.models[p.id] ||
  runway[p.collection]?.design != null || mantles[p.collection]);

// Serialize thumbnail work independently of the interactive fitting room.
// Do not build actors or furniture for unseen pages.
export function createCards(){
  const cache=new Map(), jobs=new Map();
  let turntable, room, character, queue=Promise.resolve(), epoch=0;
  function reset(){
    ++epoch;
    turntable?.dispose();
    room?.dispose();
    turntable=room=null;
    jobs.clear();
  }
  async function draw(p,signal,token){
    const check=()=>{if(signal.aborted||token!==epoch)throw Error('Önizleme kapandı')};
    check();
    if(p.home){
      if(!room){
        const {createRoomCards}=await import('./room-cards.mjs');
        check();
        room=createRoomCards();
      }
      return room.draw(p.id);
    }
    if(!turntable||character!==p.character){
      turntable?.dispose();
      turntable=null;
      const {createShopTurntable}=await import('./city-kekip-shop-preview.mjs?v=atelier2');
      check();
      const next=await createShopTurntable({character:p.character,faceCore:p.character==='gece',signal});
      if(signal.aborted||epoch!==token){next.dispose();check()}
      character=p.character;
      turntable=next;
    }
    await turntable.selectProduct(p.id);
    check();
    const raw=document.createElement('canvas'),out=document.createElement('canvas');
    raw.width=raw.height=320;
    out.width=out.height=192;
    const [x,y,w,angle]={
      hair:[79,0,162,.38],clip:[103,4,136,.71],glasses:[90,13,140,.12],
      top:[96,122,128,.28],bottom:[100,171,120,.29],shoes:[117,238,86,.56]
    }[p.slot]||[0,0,320,.23];
    if(!turntable.draw(raw.getContext('2d'),angle)){
      turntable.dispose();turntable=null;throw Error('Görsel hazırlanamadı');
    }
    out.getContext('2d').drawImage(raw,x,y,w,w,0,0,192,192);
    return out.toDataURL('image/webp',.84);
  }
  function get(p,element,signal){
    if(cache.has(p.id))return Promise.resolve(cache.get(p.id));
    if(jobs.has(p.id)){
      const job=jobs.get(p.id);
      job.nodes.add(element);
      return job.promise;
    }
    const token=epoch,job={nodes:new Set([element])};
    jobs.set(p.id,job);
    job.promise=queue.then(async()=>{
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(![...job.nodes].some(node=>node.isConnected))return null;
      const src=await draw(p,signal,token);
      if(cache.size>=96)cache.delete(cache.keys().next().value);
      cache.set(p.id,src);
      return src;
    }).finally(()=>{if(jobs.get(p.id)===job)jobs.delete(p.id)});
    queue=job.promise.catch(()=>{});
    return job.promise;
  }
  return {get,reset};
}

const roomDetails={
  sofa:'Yastıklı geniş oturma alanı',chair:'Tek kişilik dinlenme köşesi',
  bench:'Alçak sırtlı ikili bank',stool:'Kompakt oturma minderi',
  bed:'Çift yastıklı geniş yatak',table:'Salon için ana masa',side:'Koltuk yanı servis sehpası',
  light:'Açılıp kapanan ayaklı lamba',twin:'Açılıp kapanan vurgu ışığı',
  shelf:'Çok katlı sergileme rafı',cabinet:'Alçak iki kapılı dolap',
  tech:'Dekoratif eğlence ünitesi',console:'Kompakt teknoloji dekoru',
  plant:'Seramik saksıda bitki',tree:'Boylu salon bitkisi',
  art:'Ayaklı duvar panosu',banner:'Dar ayaklı duvar dekoru',
  rug:'Mobilya altına serilebilir',relic:'Kaide üstü oda dekoru',model:'Masaüstü tarzı minyatür',
  kitchen:'Yemek hazırlama tezgâhı',bar:'Tekerlekli servis dekoru'
};
export function cardDetail(p){
  const shape=globalThis.AtelierHome.models[p.id];
  if(shape)return globalThis.AtelierHome.themes[p.collection][0]+' · '+roomDetails[shape.kind];
  const parent=mantles[p.collection]?.parent;
  const design=runway[parent||p.collection];
  if(!design||design.design==null)return '';
  if(parent)return mantles[p.collection].label+(design.design<15?' · Dış giyim':' · Kostüm üstü');
  const note={clip:'Mine ve altın toka',glasses:'Renkli cam, metal çerçeve',
    hair:'Boyanabilir saç',shoes:'Kontrast taban',top:'Desenli üst',bottom:'İşlemeli paça'};
  return note[p.slot]?season[p.collection].label+' · '+note[p.slot]:'';
}
