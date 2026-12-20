/* KEKIP Mağaza — real server-backed furniture catalog alongside the existing fashion section. */
export const SHOP_CATEGORIES = Object.freeze([
  { id: 'all', name: 'Tümü', icon: 'grid' },
  { id: 'sets', name: 'Koleksiyonlar', icon: 'gem' },
  { id: 'new-collections', name: 'Yeni koleksiyonlar', icon: 'gem' },
  { id: 'hair', name: 'Saç', icon: 'hair' },
  { id: 'face', name: 'Göz ve kaş', icon: 'face' },
  { id: 'tops', name: 'Üst giyim', icon: 'shirt' },
  { id: 'bottoms', name: 'Alt giyim', icon: 'pants' },
  { id: 'shoes', name: 'Ayakkabı', icon: 'shoe' },
  { id: 'accessories', name: 'Aksesuar', icon: 'gem' },
]);
import { COLLECTION_PREVIEWS } from './avatar-collection-preview.mjs?v=atelier2';
import { FACE_PRODUCTS } from './avatar-face-catalog.mjs?v=1';
import { COSMETIC_PRODUCTS } from './avatar-premium-catalog.mjs?v=atelier2';
const fashionCategory = {
  hair: 'hair',
  top: 'tops',
  bottom: 'bottoms',
  skirt: 'bottoms',
  shoes: 'shoes',
  hat: 'accessories',
  glasses: 'accessories',
  earrings: 'accessories',
  clip: 'accessories',
  neck: 'accessories',
  gloves: 'accessories',
};
export const SHOP_CATALOG = Object.freeze(
  COSMETIC_PRODUCTS.filter((p) => fashionCategory[p.slot]).map((p) =>
    Object.freeze({ ...p, name: p.label, category: fashionCategory[p.slot], price: null, saleEnabled: false }),
  ),
);
export const HOME_SHOP_CATEGORIES = Object.freeze([
  { id: 'home-all', name: 'Tümü', icon: 'grid' },
  { id: 'Oturma', name: 'Oturma', icon: 'sofa' },
  { id: 'Yatak odası', name: 'Yatak odası', icon: 'bed' },
  { id: 'Depolama', name: 'Depolama', icon: 'shelf' },
  { id: 'Çalışma', name: 'Çalışma', icon: 'desk' },
  { id: 'Aydınlatma', name: 'Aydınlatma', icon: 'lamp' },
  { id: 'Bitki', name: 'Bitkiler', icon: 'plant' },
  { id: 'Halı', name: 'Halılar', icon: 'rug' },
  { id: 'Mutfak', name: 'Mutfak', icon: 'desk' },
  { id: 'Dekor', name: 'Dekor', icon: 'gem' },
]);
export function furnitureProducts(catalog, category = 'home-all') {
  return (Array.isArray(catalog) ? catalog : []).filter(
    (p) =>
      typeof p?.id === 'string' &&
      typeof p.name === 'string' &&
      Number.isSafeInteger(p.price) &&
      p.price > 0 &&
      HOME_SHOP_CATEGORIES.some((c) => c.id === p.category) &&
      (category === 'home-all' || p.category === category),
  );
}
async function homeRequest(action, body = {}) {
  const r = await fetch('/api/account/' + action, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.error || 'Ev ürünleri yüklenemedi.');
  return data;
}

export const FACE_SHOP_CATALOG = Object.freeze(
  FACE_PRODUCTS.map((p) => Object.freeze({ ...p, face: true, name: p.label, category: 'face', price: null })),
);
export function shopProducts(category, character) {
  if (category === 'new-collections') {
    const ids = new Set([...Object.keys(season), ...Object.keys(mantles), 'meadow', 'harbor']);
    return [
      ...COLLECTION_PREVIEWS.filter((p) => p.character === character && ids.has(p.collection)),
      ...SHOP_CATALOG.filter((p) => p.character === character && ids.has(p.collection)),
    ];
  }
  if (category === 'sets') return COLLECTION_PREVIEWS.filter((p) => p.character === character);
  if (category === 'face') return FACE_SHOP_CATALOG.filter((p) => p.character === character);
  return SHOP_CATALOG.filter(
    (p) => (category === 'all' || p.category === category) && (p.character === 'both' || p.character === character),
  );
}
const art = {
  sofa: '<path d="M4 13V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5M4 11H2v8h20v-8h-2v5H4zM5 19v2m14-2v2"/>',
  bed: '<path d="M3 20V5m0 11h18v4m0-4V9h-9v7M3 9h6v7M3 20h18"/>',
  shelf: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M9 4v5m6-5v5M9 10v5m6-5v5"/>',
  desk: '<path d="M3 8h18v4H3zM5 12v9m14-9v9M12 12v6h7"/>',
  lamp: '<path d="M8 3h8l4 10H4zM12 13v7m-5 1h10"/>',
  plant: '<path d="M6 15h12l-2 6H8zM12 15V4m0 8C5 12 4 7 4 4c5 0 8 3 8 8Zm0-3c0-4 4-6 8-6 0 4-3 7-8 7Z"/>',
  rug: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M2 7h3M2 12h3m-3 5h3m14-10h3m-3 5h3m-3 5h3M12 7l4 5-4 5-4-5z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  hair: '<path d="M5 17V10a7 7 0 0 1 14 0v7l-3 2v-7c-4 0-6-2-7-4v11z"/>',
  face: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  shirt: '<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z"/>',
  pants: '<path d="M6 3h12l2 18h-6l-2-12-2 12H4z"/>',
  shoe: '<path d="M3 8h6l4 7 7 2a2 2 0 0 1 1 4H3zM3 17h8"/>',
  gem: '<path d="m7 3-5 6 10 12L22 9l-5-6zM2 9h20M7 3l5 18 5-18"/>',
  bag: '<path d="M4 8h16l1 13H3zM8 9V6a4 4 0 0 1 8 0v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="m9 7 0 10m6-10-6 5 6 5"/>',
};
import { createCards,liveCard,cardDetail } from './nocturne-cards.mjs';
import { season, mantles } from './atelier-cuts.mjs';
import { neutral, trial } from './market-look.mjs';
import { WARDROBE_SLOTS } from './avatar-premium-wardrobe.mjs?v=atelier2';
import { canPreviewHeadwear } from './avatar-headwear-compatibility.mjs?v=9';
const labels = { ...WARDROBE_SLOTS, hair: 'Saç', iris: 'Göz rengi', brow: 'Kaş', shape: 'Göz şekli' };
const packs = new Map();
function images(key) {
  if (!packs.has(key))
    packs.set(
      key,
      fetch(new URL('./atelier-' + key + '.json?v=runway1', import.meta.url))
        .then((r) => {
          if (!r.ok) throw Error('Görsel yüklenemedi');
          return r.json();
        })
        .catch((e) => {
          packs.delete(key);
          throw e;
        }),
    );
  return packs.get(key);
}
function node(tag, cls = '', text) {
  const e = document.createElement(tag);
  e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
export function createKekipShopUI({
  canOpen = () => true,
  onOpen = () => {},
  onClose = () => {},
  getCharacter = () => 'gece',
  requestFurniture = homeRequest,
  requestOwnership = (character) => homeRequest('city-fashion-list', { character }),
  requestFashionBuy = (body) => homeRequest('city-fashion-buy', body),
} = {}) {
  const dialog = node('dialog');
  dialog.id = 'kekipFashionShop';
  dialog.setAttribute('aria-label', 'KEKIP Mağaza');
  const link = node('link');
  link.rel = 'stylesheet';
  link.href = new URL('./atelier.css?v=runway1', import.meta.url);
  document.head.append(link);
  dialog.innerHTML = `<header><b>KEKIP <i>Mağaza</i></b><strong></strong><button aria-label="Kapat">×</button></header>
 <nav></nav><div class="work"><section><div class="filters"></div><div class="meta"></div><div class="cards"></div><div class="pages"></div></section>
 <aside><div class="stage"><canvas width="384" height="384"></canvas><div class="still"></div><div class="tools"></div></div><div class="info"></div><div class="checkout"></div></aside></div><footer role="status"></footer>`;
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s),
    canvas = $('canvas'),
    ctx = canvas.getContext('2d'),
    grid = $('.cards'),
    status = $('footer');
  const say = (t) => (status.textContent = t);
  let ch,
    session = 0,
    base,
    tries,
    dept,
    cat,
    selected,
    page,
    user,
    wallet,
    favs,
    owned,
    offers,
    home,
    speech,
    equipped,
    ready,
    busy,
    controller,
    table,
    version = 0,
    queue,
    angle,
    drag,
    zoom,
    frame,
    view,
    initialCategory;
  const livingShop=document.documentElement?.classList?.contains('living-city');
  let availableOnly=false;
  const symbols={
    fashion:'M8 3Q12 9 16 3L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
    home:'M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21',
    speech:'M7 4H17Q22 4 22 9V13Q22 18 17 18H11L5 22V18Q2 17 2 13V9Q2 4 7 4ZM7 10H17M7 14H13',
    fav:'M12 21L4 13C-2 6 7 0 12 7C17 0 26 6 20 13ZM12 10V15M9.5 12.5H14.5',
    look:'M9 6A3 3 0 1 1 12 9V11L2 17V19H22V17L12 11'
  };
  function departmentTab([id,label]){
    const tab=button(livingShop&&id==='fav'?'Favoriler':label,()=>switchTo(id),'',dept===id);
    if(livingShop){
      const ns='http://www.w3.org/2000/svg', icon=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
      icon.setAttribute('viewBox','0 0 24 24');
      icon.setAttribute('aria-hidden','true');
      path.setAttribute('d',symbols[id]);
      icon.append(path);
      tab.prepend(icon);
    }
    return tab;
  }
  const kc = (n) => n.toLocaleString('tr-TR') + ' KC';
  const has = (p) => p.starter || p.id === 'default' || owned.has(p.id);
  const price = (p) => p.price ?? offers.get(p.id)?.priceKC;
  const sell = (p) => (p.home ? home.saleEnabled : p.speech ? !p.retired : offers.get(p.id)?.saleEnabled);
  const cost = (list) => list.reduce((v, p) => v + (has(p) ? 0 : price(p) || 0), 0);
  const liked = () => [...SHOP_CATALOG, ...FACE_SHOP_CATALOG, ...home.catalog, ...speech].filter((p) => favs.has(p.id));
  const wearing = () => trial(base, [...tries.values()]);
  const fullSet = (p) => p.pieces.map((id) => SHOP_CATALOG.find((v) => v.id === id));
  const sessions = new Map();
  function adopt(data) {
    for (const item of [...data.catalog, ...data.faceCatalog]) offers.set(item.id, item);
    for (const id of [...data.owned, ...data.faceOwned]) owned.add(id);
  }
  function otherCharacter() {
    const next = ch === 'gece' ? 'golge' : 'gece';
    run(async () => {
      if (!sessions.has(next)) {
        const [fashion, wardrobe] = await Promise.all([
          requestOwnership(next),
          homeRequest('home-wardrobe-read', { character: next }),
        ]);
        if (fashion.username !== user || wardrobe.username !== user) throw Error('Hesap değişti.');
        adopt(fashion);
        sessions.set(next, { original: wardrobe.look, base: wardrobe.look, tries: new Map() });
      }
      sessions.set(ch, { original, base, tries });
      ch = next;
      ({ original, base, tries } = sessions.get(ch));
      version++;
      controller.abort();
    cards.reset();
      controller = new AbortController();
      table?.dispose();
      table = null;
      selected = null;
      page = 0;
      zoom = false;
      angle = 0.21;
      preview();
      return ch === 'gece' ? 'Gece seçildi.' : 'Gölge seçildi.';
    });
  }
  function button(label, fn, cls = '', active) {
    const b = node('button', cls, label);
    b.type = 'button';
    b.disabled = busy;
    if (active !== undefined) b.setAttribute('aria-pressed', String(active));
    b.onclick = () => {
      if (!busy) fn();
    };
    return b;
  }
  const cards=createCards();
  function picture(p) {
    if (p.speech) {
      const c = node('canvas');
      c.width = 260;
      c.height = 154;
      globalThis.CitySpeech.preview(c.getContext('2d'), p.id, 260, 154);
      return c;
    }
    const wrap = node('div', 'shot loading'),
      img = node('img');
    img.alt = p.name;
    async function load() {
      wrap.replaceChildren();
      wrap.classList.add('loading');
      try {
        if(liveCard(p)){
          const src=await cards.get(p,wrap,controller.signal);
          if(src){img.src=src;await img.decode();wrap.replaceChildren(img)}
          return;
        }
        const pack = await images(p.home ? 'home' : p.character);
        if (!pack[p.id]) throw Error();
        img.src = 'data:image/webp;base64,' + pack[p.id];
        await img.decode();
        wrap.replaceChildren(img);
      } catch {
        const retry = node('span', 'retry', '↻ Yenile');
        retry.onclick = (e) => {
          e.stopPropagation();
          load();
        };
        wrap.replaceChildren(retry);
      } finally {
        wrap.classList.remove('loading');
      }
    }
    load();
    return wrap;
  }
  function paint() {
    if (view === 'fashion' && table?.draw && !$('.stage').classList.contains('loading')) table.draw(ctx, angle);
  }
  function preview() {
    const n = ++version,
      s = session,
      p = selected;
    cancelAnimationFrame(frame);
    $('.still').replaceChildren();
    $('.tools').replaceChildren();

    view = p?.home ? 'home' : p?.speech ? 'speech' : 'fashion';
    canvas.hidden = view === 'home';

    $('.stage').classList.remove('loading');
    if (view === 'home') {
      $('.still').append(picture(p));
      return;
    }
    if (view === 'speech') {
      canvas.hidden=true;
      const bubble=node('canvas');
      bubble.width=bubble.height=384;
      $('.still').append(bubble);
      const bubbleContext=bubble.getContext('2d');
      let at = 0;
      const start = performance.now();
      function draw(now) {
        if (n !== version) return;
        if (now - at > 45 || !at) {
          globalThis.CitySpeech.preview(bubbleContext, p.id, 384, 384, now - start + 1500);
          at = now;
        }
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) frame = requestAnimationFrame(draw);
      }
      draw(start);
      return;
    }
    const look = wearing(),
      detail = zoom;
    // Keep the catalogue image visible while a cold GLB or hairstyle loads.
    if (p && !table) $('.still').append(picture(p));
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Karakteri ok tuşlarıyla döndür');
    $('.tools').append(
      button('↶', () => {
        angle -= Math.PI / 4;
        paint();
      }),
      button(zoom ? 'Boydan' : 'Detay', () => {
        zoom = !zoom;
        preview();
      }),
      button('↷', () => {
        angle += Math.PI / 4;
        paint();
      }),
    );
    $('.stage').classList.add('loading');
    queue = queue
      .then(async () => {
        if (n !== version) return;
        if (!table) {
          const { createShopTurntable } = await import('./city-kekip-shop-preview.mjs?v=atelier2');
          if (n !== version) return;
          const nextCharacter = ch,
            next = await createShopTurntable({ character: ch, faceCore: ch === 'gece', signal: controller.signal });
          if (s !== session || nextCharacter !== ch) {
            next.dispose();
            return;
          }
          table = next;
        }
        if (n !== version) return;
        await table.dress(look, detail);
        if (n === version && !table.draw(ctx, angle)) {
          table.dispose();
          table=null;
          throw Error();
        }
      })
      .catch(() => {
        if (n === version) {
          say('Ürün yüklenemedi. Yeniden deneyebilirsin.');
          $('.tools').replaceChildren(button('Tekrar yükle', preview));
        }
      })
      .finally(() => {
        if (n === version) {
          $('.stage').classList.remove('loading');
          if (table) $('.still').replaceChildren();
        }
      });
  }
  canvas.onkeydown = (e) => {
    if (view === 'fashion' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      angle += e.key === 'ArrowLeft' ? -0.32 : 0.32;
      paint();
    }
  };
  canvas.onpointerdown = (e) => {
    if (view === 'fashion') {
      canvas.setPointerCapture(e.pointerId);
      drag = e.clientX;
    }
  };
  canvas.onpointermove = (e) => {
    if (drag != null && canvas.hasPointerCapture(e.pointerId)) {
      angle += (drag - e.clientX) * 0.024;
      drag = e.clientX;
      paint();
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  function choose(p) {
    selected = p;
    say('');
    if (!p.home && !p.speech) {
      if (p.set) {
        tries.clear();
        // Include a compatible hairstyle as a removable trial when the set needs one.
        const hat = fullSet(p).find((v) => v.slot === 'hat');
        if (hat && !canPreviewHeadwear(hat.collection, base.hair?.style)) {
          const hair = SHOP_CATALOG.find((v) => v.character === ch && v.slot === 'hair' && v.style === p.hair);
          if (hair) {
            tries.set('hair', hair);
            say('Uyumlu saç da denemeye eklendi.');
          }
        }
      }
      for (const item of p.set ? fullSet(p) : [p]) {
        const k = item.slot;
        if (p.set && k === 'clip' && fullSet(p).some(v=>v.slot==='hat')) continue;
        if (p.set && k === 'skirt' && tries.has('bottom')) continue;
        if (k === 'hat' && !canPreviewHeadwear(item.collection, wearing().hair?.style)) {
          say('Bu saçla şapka uyumsuz. Şapka için önce saçı değiştir.');
          selected = null;
          render();
          return;
        }
        if (k === 'hair' && !canPreviewHeadwear(wearing().items.hat, item.style)) {
          tries.delete('hat');
          say('Uyumsuz başlık denemeden çıkarıldı.');
        }
        for (const pair of [
          ['hat', 'clip'],
          ['bottom', 'skirt'],
        ])
          if (pair.includes(k)) tries.delete(pair.find((v) => v !== k));
        tries.set(k, item);
      }
    }
    render();
    preview();
  }
  let collection='';
  function switchTo(next, category = 'all') {
    collection='';
    availableOnly=false;
    dept = next;
    cat = category;
    page = 0;
    selected = null;
    say('');
    if (dept === 'home') selected = productList()[0];
    if (dept === 'speech') selected = speech.find((p) => p.id === equipped) || speech[0];
    render();
    preview();
  }
  function productList() {
    if (dept === 'fav') return liked().filter((p) => !p.character || p.character === ch);
    if (dept === 'look') return [...tries.values()];
    if (dept === 'speech') return speech;
    if (dept === 'home')
      return cat === 'all' ? home.catalog : home.catalog.filter((p) => p.category === cat || p.collection === cat);
    if(collection){
      const set=shopProducts('sets',ch).find(v=>v.collection===collection);
      if(set)return [set,...fullSet(set),...SHOP_CATALOG.filter(p=>mantles[p.collection]?.parent===collection)];
    }
    return shopProducts(cat, ch);
  }
  async function run(task) {
    if (busy) return;
    const s = session;
    busy = true;
    say('İşlem sürüyor…');
    render();
    try {
      const msg = await task();
      if (s === session) say(msg || '');
    } catch (e) {
      if (s === session) say(e.message || 'İşlem tamamlanamadı.');
    } finally {
      if (s === session) {
        busy = false;
        render();
      }
    }
  }
  function heart(p) {
    const active = favs.has(p.id);
    const b = button(
      active ? '♥' : '♡',
      () =>
        run(async () => {
          const data = await homeRequest('market-favorites', { username: user, id: p.id, active: !active });
          favs = new Set(data.ids);
          if (dept === 'fav' && selected && !favs.has(selected.id)) {
            selected = null;
            preview();
          }
        }),
      'heart',
      active,
    );
    b.setAttribute('aria-label', p.name + (active ? ' favorilerden çıkar' : ' favorilere ekle'));
    return b;
  }
  function purchase(list) {
    const order = list.filter((p) => !has(p)),
      total = cost(order),
      p = order[0];
    if (
      !p ||
      order.some((v) => !sell(v)) ||
      total > wallet ||
      !confirm(
        order.map((v) => v.name + ' · ' + kc(price(v))).join('\n') +
          '\n\nToplam ' +
          kc(total) +
          '   /   Bakiye ' +
          kc(wallet) +
          '\nSatın almak istiyor musun?',
      )
    )
      return;
    run(async () => {
      const one = { username: user, id: p.id, expectedPrice: price(p) };
      let result;
      if (p.home) result = await requestFurniture('home-furniture-buy', one);
      else if (p.speech) {
        await homeRequest('shop-buy', one);
        result = await homeRequest('shop');
      } else
        result = await requestFashionBuy({
          username: user,
          character: ch,
          items: order.map((v) => ({ id: v.id, expectedPrice: price(v) })),
        });
      const ids = new Set([...result.owned, ...(result.faceOwned || [])]);
      if (result.username !== user || !order.every((v) => ids.has(v.id))) throw Error('Envanteri yenile.');
      wallet = result.balance;
      for (const v of ids) owned.add(v);
      globalThis.CityAudioEvent?.('trade.buy');
      return 'Envantere eklendi. Mevcut kombinin korundu.';
    });
  }
  function buyButton(list, caption) {
    const total = cost(list),
      unavailable = list.some((p) => !has(p) && !sell(p));
    const b = button(
      unavailable ? 'Satış kapalı' : total > wallet ? 'Yetersiz KC · ' + kc(total) : caption + ' · ' + kc(total),
      () => purchase(list),
      'primary',
    );
    b.disabled = busy || unavailable || !total || total > wallet;
    return b;
  }
  function render() {
    if (!ready) return;
    $('header button').disabled = busy;
    $('header strong').textContent = kc(wallet);
    const outfit = [...tries.values()],
      p = selected,
      catalog = productList(),
      filterable = livingShop && ['fashion','home','speech','fav'].includes(dept) && !collection && !catalog.some(item=>item.set),
      products = filterable && availableOnly ? catalog.filter(item=>has(item)||(!item.set&&sell(item)&&Number.isSafeInteger(price(item))&&price(item)<=wallet)) : catalog;
    $('nav').replaceChildren(
      ...[
        ['fashion', 'Moda'],
        ['home', 'Ev & Bina'],
        ['speech', 'Sohbet'],
        ['fav', '♥ Favoriler'],
        ['look', 'Kombin (' + outfit.length + ')'],
      ].map(departmentTab),
    );
    const filters = $('.filters');
    filters.replaceChildren();
    if (dept === 'fashion' || dept === 'home') {
      const cats = dept === 'fashion' ? SHOP_CATEGORIES : HOME_SHOP_CATEGORIES;
      for (const c of cats) {
        const id = c.id === 'home-all' ? 'all' : c.id;
        const short = {sets:'Setler','new-collections':'Yeniler',face:'Yüz',shoes:'Ayakkabı',accessories:'Aksesuar',tops:'Üst',bottoms:'Alt'};
        const compact=matchMedia('(max-width:700px), (max-height:540px)').matches;
        const b = button(compact && short[id] || c.name, () => switchTo(dept, id), '', !collection && cat === id);
        b.setAttribute('aria-label',c.name);
        const icon = node('span');
        icon.innerHTML = '<svg viewBox="0 0 24 24">' + art[c.icon] + '</svg>';
        b.prepend(icon);
        filters.append(b);
      }
    } else if (dept === 'look') {
      filters.append(
        button('Denemeleri temizle', () => switchToClean(false)),
        button('Kendi kombinim', () => switchToClean(true)),
      );
    } else if (dept === 'fav') {
      filters.append(
        button(ch === 'gece' ? 'Gölge’ye geç' : 'Gece’ye geç', otherCharacter),
        node('small', '', 'Tüm favoriler ' + kc(cost(liked()))),
      );
    } else filters.append(node('b', '', 'Sohbet baloncukları'));
    const meta = $('.meta');
    meta.replaceChildren(node('span', '', products.length + ' ürün'));
    if (dept === 'fashion') {
      const menu=node('select');
      menu.setAttribute('aria-label','Koleksiyona göre filtrele');
      menu.add(new Option('Tüm koleksiyonlar',''));
      for(const set of shopProducts('sets',ch))menu.add(new Option(set.name,set.collection));
      menu.value=collection;
      menu.disabled=busy;
      menu.onchange=()=>{collection=menu.value;page=0;render()};
      meta.append(menu,button(ch==='gece'?'Gece ⇄':'Gölge ⇄',()=>{collection='';otherCharacter()}));
    } else if (dept === 'home') {
      const menu = node('select');
      menu.setAttribute('aria-label', 'Ev koleksiyonu');
      menu.add(new Option('Tüm koleksiyonlar', 'all'));
      for (const [id, label] of Object.entries(roomLabels)) menu.add(new Option(label, id));
      menu.value = roomLabels[cat] ? cat : 'all';
      menu.disabled = busy;
      menu.onchange = () => switchTo('home', menu.value);
      meta.append(menu);
    } else
      meta.append(
        node('span', '', dept === 'look' ? 'Eksik parçalar ' + kc(cost(outfit)) : ch === 'gece' ? 'Gece' : 'Gölge'),
      );
    if(filterable){
      const toggle=button('Bütçeme uygun',()=>{availableOnly=!availableOnly;page=0;render();$('.lw-budget')?.focus();},'lw-budget',availableOnly);
      toggle.title='Sahip olduklarım ve bakiyemle alabileceklerim';toggle.disabled=busy;meta.append(toggle);
    }
    const per = matchMedia('(max-width:700px), (max-height:540px)').matches ? 4 : 6,
      pages = Math.max(1, Math.ceil(products.length / per));
    page = Math.min(pages - 1, Math.max(0, page));
    grid.replaceChildren();
    if(!products.length&&filterable&&availableOnly)
      grid.append(button('Tüm ürünleri göster',()=>{availableOnly=false;render();},'empty'));
    else if (!products.length)
      grid.append(
        button(dept === 'fav' ? '♡ Moda ürünlerini keşfet' : 'Parça dene', () => switchTo('fashion'), 'empty'),
      );
    for (const item of products.slice(page * per, (page + 1) * per)) {
      const wrap = node('article'),
        card = button('', () => choose(item), 'product', item === p);
      const theme = season[item.collection] || mantles[item.collection];
      if(item.set){
        wrap.className='ensemble';
        wrap.style.setProperty('--accent','#'+(theme?.palette.split(' ')[1]||'edcda1'));
      }
      if(item.set||item.slot==='hair'){
        const style=item.style||item.hair;
        card.onpointerenter=e=>{
          if(e.pointerType==='mouse')import('./city-hair-selection.mjs?v=9').then(m=>m.warmHair(style)).catch(()=>{});
        };
      }
      if (theme) wrap.style.setProperty('--tint', '#' + theme.palette.split(' ')[0] + '55');
      card.append(
        picture(item),
        node('b', '', item.name),
        node(
          'small',
          has(item) ? 'mine' : '',
          item.set
            ? item.pieceCount + ' parça · Dene'
            : has(item)
              ? item.id === equipped
                ? 'Takılı'
                : item.starter
                  ? 'Ücretsiz'
                  : '✓ Sahipsin'
              : price(item)
                ? kc(price(item))
                : 'Önizleme',
        ),
      );
      if (dept === 'look')
        card.append(node('em', '', labels[item.slot] + (has(item) ? ' · ' + kc(price(item) || 0) : ' · Denemede')));
      wrap.append(card);
      if (!item.set && !item.starter && item.id !== 'default' && !item.retired) wrap.append(heart(item));
      if (dept === 'look') {
        const remove = button(
          '×',
          () => {
            tries.delete(item.slot);
            selected = null;
            render();
            preview();
          },
          'remove',
        );
        remove.setAttribute('aria-label', item.name + ' çıkar');
        wrap.append(remove);
      }
      grid.append(wrap);
    }
    const prev = button('‹', () => {
        page--;
        render();
      }),
      next = button('›', () => {
        page++;
        render();
      });
    prev.disabled = busy || page === 0;
    next.disabled = busy || page === pages - 1;
    $('.pages').replaceChildren(prev, node('span', '', page + 1 + ' / ' + pages), next);
    $('.info').replaceChildren(
      node('b', '', p?.name || 'Kombin önizlemesi'),
      node(
        'small',
        '',
        p?.home
          ? cardDetail(p) || roomLabels[p.collection] + ' · ' + p.category
          : p?.speech
            ? p.description
            : p?.set
              ? 'Parçaları Kombin bölümünde düzenle'
              : (p && cardDetail(p)) || (labels[p?.slot] || '360°') + ' · Sürükleyerek döndür',
      ),
    );
    const actions = $('.checkout');
    actions.replaceChildren();
    if (p?.set) {
      if(!collection)actions.append(button('Parçaları gör',()=>{collection=p.collection;page=0;render()}));
      const style = SHOP_CATALOG.find((v) => v.character === ch && v.slot === 'hair' && v.style === p.hair);
      if (style && wearing().hair?.style !== p.hair) actions.append(button('Kapaktaki saçı dene', () => choose(style)));
    }
    if (p?.speech && has(p)) {
      const b = button(
        equipped === p.id ? 'Takılı' : 'Tak',
        () =>
          run(async () => {
            await homeRequest('shop-equip', { username: user, slot: 'chat', id: p.id === 'default' ? '' : p.id });
            equipped = p.id;
            return 'Baloncuk seçildi.';
          }),
        'primary',
      );
      b.disabled = busy || equipped === p.id;
      actions.append(b);
    } else if (p && !p.set && !has(p)) actions.append(buyButton([p], 'Satın al'));
    if (dept === 'look' && outfit.length) {
      if (outfit.some((v) => !has(v))) actions.append(buyButton(outfit, 'Kombini al'));
      else
        actions.append(
          button(
            'Kombini kuşan',
            () =>
              run(async () => {
                const result = await homeRequest('home-wardrobe-save', {
                  username: user,
                  character: ch,
                  look: wearing(),
                });
                original = base = result.look;
                tries.clear();
                selected = null;
                preview();
                return 'Kombin kaydedildi.';
              }),
            'primary',
          ),
        );
    } else if (dept !== 'look' && !p?.home && !p?.speech)
      actions.append(button('Kombin · ' + kc(cost(outfit)), () => switchTo('look')));
  }
  let original;
  function switchToClean(reset) {
    base = reset ? structuredClone(original) : neutral();
    tries.clear();
    selected = null;
    render();
    preview();
  }
  const roomLabels = {
    ...Object.fromEntries(Object.entries(globalThis.AtelierHome.districts).map(([key,[label]])=>[key,label])),
    dune:'Kum Avlusu',fjord:'Fiyort',shell:'Sedef',lunar:'Ay Üssü',jazz:'Plak Odası',
    'lavender-life': 'Lavanta Yaşam',
    midnight: 'Gece Atlası',
    ivory: 'Art Deco',
    cedar: 'Sedir Evi',
    signal: 'Sinyal',
    fable: 'Peri Korusu',
  };
  async function load() {
    const token = session;
    grid.replaceChildren(node('div', 'loading empty'));
    say('Katalog hazırlanıyor…');
    try {
      const [fashion, room, shop, favorites, wardrobe] = await Promise.all([
        requestOwnership(ch),
        requestFurniture('home-furniture-list'),
        homeRequest('shop'),
        homeRequest('market-favorites'),
        homeRequest('home-wardrobe-read', { character: ch }),
      ]);
      if (token !== session) return;
      user = fashion.username;
      if ([room, shop, favorites, wardrobe].some((d) => d.username !== user)) throw Error('Hesap değişti.');
      home = { ...room, catalog: furnitureProducts(room.catalog).map((p) => ({ ...p, home: true })) };
      favs = new Set(favorites.ids);
      wallet = fashion.balance;
      offers = new Map([...fashion.catalog, ...fashion.faceCatalog].map((p) => [p.id, p]));
      owned = new Set([...fashion.owned, ...fashion.faceOwned, ...room.owned, ...shop.owned]);
      if ([...favs].some((id) => id.startsWith('avatar.') && !id.startsWith('avatar.' + ch + '.'))) {
        const other = await requestOwnership(ch === 'gece' ? 'golge' : 'gece');
        if (token !== session) return;
        if (other.username !== user) throw Error('Hesap değişti.');
        adopt(other);
      }
      equipped = shop.equipped.chat || 'default';
      speech = [
        { name: 'Klasik', id: 'default', price: 0, description: 'Orijinal baloncuk' },
        ...shop.catalog.filter((p) => p.slot === 'chat' && !p.retired),
        ...(shop.retired || []),
      ].map((p) => ({ ...p, speech: true }));
      original = base = wardrobe.look;
      ready = true;
      switchTo(
        initialCategory === 'speech'
          ? 'speech'
          : HOME_SHOP_CATEGORIES.some((c) => c.id === initialCategory)
            ? 'home'
            : 'fashion',
        initialCategory === 'home-all' ? 'all' : initialCategory,
      );
    } catch (e) {
      if (token === session) {
        say(e.message);
        grid.replaceChildren(button('Tekrar dene', load));
      }
    }
  }
  function open(initial = 'all') {
    if (dialog.open || !canOpen()) return false;
    sessions.clear();
    ch = getCharacter() === 'golge' ? 'golge' : 'gece';
    session++;
    ready = busy = false;
    availableOnly=false;
    initialCategory = initial === 'all' ? 'sets' : initial;
    angle = 0.21;
    zoom = false;
    tries = new Map();
    queue = Promise.resolve();
    controller = new AbortController();
    dialog.showModal();
    onOpen();
    load();
    return true;
  }
  function close() {
    if (!dialog.open || busy) return false;
    ready = false;
    session++;
    version++;
    controller.abort();
    cards.reset();
    table?.dispose();
    table = null;
    cancelAnimationFrame(frame);
    dialog.close();
    onClose();
    ctx.clearRect(0, 0, 384, 384);
    for (const key of [
      'nav',
      '.filters',
      '.meta',
      '.pages',
      '.cards',
      '.info',
      '.checkout',
      '.tools',
      '.still',
      'header strong',
    ])
      $(key).replaceChildren();
    return true;
  }
  $('header button').onclick = close;
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  window.addEventListener('resize', () => {
    if (ready) render();
  });
  return Object.freeze({
    open,
    close,
    get isOpen() {
      return dialog.open;
    },
  });
}
