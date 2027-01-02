(() => {
  const party = new URLSearchParams(location.search).get('cityScope') === 'party';
  const el = (parent, tag, text, cls) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    parent.append(node);
    return node;
  };
  const button = (p, text, fn, cls) => {
    const b = el(p, 'button', text, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const row = (p) => el(p, 'div', null, 'line');
  const style = el(document.head, 'style');
  style.textContent = `
#kcMarket,#kcLaunch{font:500 14px/1.45 system-ui;color:#fff8ee;background:linear-gradient(135deg,#402654,#20182f 65%);border:1px solid #ddbb79;border-radius:22px;box-shadow:0 14px 50px #14092170}
#kcLaunch{position:fixed;top:20%;right:12px;z-index:110;padding:11px 16px;cursor:pointer;color:#ffdd91;font-weight:800}
#kcMarket{width:min(900px,94vw);max-height:88dvh;padding:0;box-sizing:border-box;overflow:auto}
#kcMarket[open]{display:flex;flex-direction:column}
#kcMarket::backdrop{background:#150922aa;backdrop-filter:blur(4px)}
#kcMarket header,#kcMarket section{padding:16px}
#kcMarket header{background:linear-gradient(100deg,#573574,#371c4c);border-bottom:1px solid #ffffff26}
#kcMarket section{overflow:auto;min-height:100px;overscroll-behavior:contain}
#kcMarket .line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:5px 0}
#kcMarket h2{font:700 21px Georgia;color:#ffde98;margin:0 auto 0 0}
#kcMarket button,#kcMarket input,#kcMarket select{font:inherit;border:1px solid #ffffff30;border-radius:12px;background:#38264d;color:#fff;min-height:42px;padding:7px 11px;max-width:100%;box-sizing:border-box;cursor:pointer}
#kcMarket button:hover,#kcMarket button:focus-visible{border-color:#ffd894;background:#674084}
#kcMarket button.gold{background:#ffda8b;color:#392342;font-weight:750}
#kcMarket button:disabled{opacity:.55;cursor:default}
#kcMarket input[type=number]{width:100px}
#kcMarket .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px;margin-top:14px}
#kcMarket article{padding:14px;background:linear-gradient(145deg,#ffffff13,#b292f008);border:1px solid #f2d8ff28;border-radius:17px;animation:kcIn .18s ease-out}
#kcMarket img{height:54px;width:54px;filter:drop-shadow(0 4px 6px #13062188)}
#kcMarket small{color:#ddcde9;display:block;font-size:13px}
#kcMarket strong,#kcMarket output{color:#ffde98}
#kcMarket summary{cursor:pointer;color:#f8ddab;padding:6px}
#kcMarket section>button{margin:8px 6px 0 0}
#kcMarket article+article{margin-top:6px}
#kcMarket .grid article{margin:0}
#kcMarket nav{display:flex;gap:6px;overflow:auto;margin-top:12px}
#kcMarket nav button{white-space:nowrap}
#kcMarket p{margin:7px 0}
@keyframes kcIn{from{opacity:0;transform:translateY(4px)}}
@media(max-width:550px){#kcMarket header,#kcMarket section{padding:10px}#kcMarket h2{font-size:17px}#kcMarket nav button{padding:7px}#kcLaunch{top:26%}}
`;
  let dialog,
    launch,
    body,
    msg,
    data,
    tab = 'sell',
    page = 0,
    busy = false,
    at = 0,
    timer,
    closeTimer,
    noticeTimer,
    sceneId,
    filters = {},
    pending = false;
  const grades = ['◇ Normal', '◆ Kaliteli', '✦ Üstün', '♛ Mükemmel'];
  const names = {
    sell: 'Satış',
    buy: 'Alım emri',
    mine: 'İlanlarım',
    new: 'İlan ver',
    seed: 'Tohum',
    npc: 'Manav',
    swap: 'Takas',
    history: 'Geçmiş',
    fill: 'Pazar',
    reprice: 'Fiyat değişti',
    expired: 'Süresi doldu',
    cancel: 'İade',
    ended: 'İptal',
    end: 'Takas iptali',
    invite: 'Davet',
    offer: 'Teklif',
    ready: 'Hazır',
    confirm: 'Onay',
    edit: 'Düzenleme',
    accept: 'Kabul',
  };
  function init() {
    if (dialog) return;
    dialog = el(document.body, 'dialog');
    dialog.id = 'kcMarket';
    dialog.addEventListener('keydown', (e) => e.stopPropagation());
    dialog.onclose = () => {
      clearTimeout(timer);
      window.CityFarm?.event?.({ kind: 'inventory' });
    };
    launch = button(document.body, '', () => open(pending ? 'swap' : 'sell'));
    launch.id = 'kcLaunch';
    launch.hidden = true;
  }
  function open(next) {
    if (!window.IslandLand?.isScene(sceneId) || window.IslandLand.cabin(sceneId)) return;
    init();
    if (!dialog.open) {
      window.CityAudioStopInput?.();
      dialog.showModal();
    }
    pending = false;
    clearTimeout(noticeTimer);
    launch.hidden = true;
    launch.onclick = () => open('sell');
    go(next);
  }
  function go(next) {
    if (busy) return;
    tab = next;
    page = 0;
    filters = {};
    refresh();
  }
  function near(p, island) {
    if (!island || !window.IslandLand?.isScene(sceneId) || window.IslandLand.cabin(sceneId) || !window.CityOnline?.online || party) return;
    init();
    const close = Math.hypot(p.x - (island ? 18 : 14), p.y - (island ? 22.3 : 19)) < 2.48;
    if (!close) return;
    at = Date.now();
    if (!pending && launch.textContent !== (island ? '✦ Ada dükkânı' : '✦ Şehir pazarı'))
      launch.textContent = island ? '✦ Ada dükkânı' : '✦ Şehir pazarı';
    launch.hidden = dialog.open;
    if (!closeTimer)
      closeTimer = setInterval(() => {
        if (Date.now() - at > 400 && !pending) {
          launch.hidden = true;
          clearInterval(closeTimer);
          closeTimer = null;
        }
      }, 450);
  }
  function notice(action) {
    if (action?.items) {
      window.CityMarket.items = action.items;
      return;
    }
    if (action === 'refresh') return;
    if (action === 'fill' || action === 'end' || action === 'confirm')
      window.CityFarm?.event?.({ kind: 'inventory' });
    if (!window.IslandLand?.isScene(sceneId) || window.IslandLand.cabin(sceneId)) return;
    const sales = action?.sales;
    if (sales) action = 'fill';
    init();
    if (dialog.open && tab === 'swap') {
      clearTimeout(timer);
      if (action === 'offer' && body?.querySelector('input')) {
        msg.textContent = 'Teklif değişti. Güncel teklifi görmek için Yenile’ye bas.';
        timer = setTimeout(() => refresh(), 181000);
        return;
      }
      timer = setTimeout(() => refresh(), 350);
      return;
    }
    pending = true;
    launch.hidden = false;
    launch.textContent =
      action === 'fill'
        ? '✦ ' + (sales || '') + ' Pazar hareketi · Geçmiş'
        : action === 'invite'
          ? '✦ Takas isteği'
          : '✦ Takas güncellendi';
    launch.onclick = () => open(action === 'fill' ? 'history' : 'swap');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(
      () => {
        pending = false;
        launch.hidden = true;
        launch.onclick = () => open('sell');
      },
      action === 'invite' ? 55000 : 9000,
    );
  }
  function input(p, label, value, type = 'number') {
    const l = el(p, 'label');
    el(l, 'small', label);
    const a = el(l, 'input');
    a.type = type;
    a.value = value;
    if (type === 'number') a.min = 0;
    return a;
  }
  function select(p, values, current, label) {
    const s = el(p, 'select');
    s.setAttribute('aria-label', label);
    for (const [k, v] of Object.entries(values)) {
      const o = el(s, 'option', v);
      o.value = k;
    }
    s.value = String(current);
    return s;
  }
  function label(x) {
    return (
      (data.products[x.item]?.name || x.item) +
      ' · ' +
      grades[x.grade] +
      (x.fish ? ' · ' + x.fish.grams + ' g / ' + x.fish.mm + ' mm' : '')
    );
  }
  function product(p, x) {
    const a = el(p, 'article'),
      r = row(a);
    if (/^(seed|crop)_/.test(x.item) && window.CityFarm?.icon) {
      const img = el(r, 'img');
      img.alt = '';
      img.src = CityFarm.icon(x.item);
    } else el(r, 'span', x.fish ? '🐟' : '🧺').style.fontSize = '32px';
    const title = el(r, 'div');
    el(title, 'b', data.products[x.item]?.name || x.item);
    el(title, 'small', grades[x.grade] + (x.fish ? ' · ' + x.fish.grams + ' g / ' + x.fish.mm + ' mm' : ''));
    return a;
  }
  let lastCall = 0;
  async function call(payload) {
    await new Promise((done) => setTimeout(done, Math.max(0, lastCall + 155 - Date.now())));
    lastCall = Date.now();
    return CityOnline.islands({ ...payload, op: 'market' });
  }
  async function refresh(action, extra = {}) {
    if (!dialog?.open || busy) return;
    busy = true;
    clearTimeout(timer);
    try {
      if (action) {
        await call({ ...extra, action, request: crypto.randomUUID() });
        window.CityAudioEvent?.('reward.rare', { volume: 0.24, cooldown: 1 });
        await new Promise((resolve) => setTimeout(resolve, 160));
      }
      data = await call({ action: 'view', tab, page, grade: -1, min: 0, max: 100000, ...filters });
      if (!dialog.open) return;
      draw();
      if (action) msg.textContent = '✓ İşlem kaydedildi.';
    } catch (e) {
      if (!msg || !dialog.contains(msg)) {
        dialog.replaceChildren();
        msg = el(dialog, 'section');
        button(dialog, 'Yenile', () => refresh());
        button(dialog, 'Kapat', () => dialog.close());
      }
      msg.textContent = e.message + ' · Listeyi yenile.';
      if (tab === 'swap') timer = setTimeout(refresh, 2800);
    } finally {
      busy = false;
    }
  }
  function confirmDeal(action, x, summary) {
    if (!confirm(summary)) return;
    refresh(action, x);
  }
  function trade(a, x, action) {
    const r = row(a),
      qty = input(r, 'Adet', 1);
    qty.min = 1;
    qty.max = Math.min(999, x.qty || 999);
    if (x.fish) qty.disabled = true;
    const total = el(a, 'strong');
    qty.oninput = () => (total.textContent = (+qty.value * x.price).toLocaleString('tr') + ' KC');
    qty.oninput();
    const verb = action === 'npc' || x.kind === 'buy' ? 'Sat' : 'Satın al';
    button(
      r,
      verb,
      () =>
        confirmDeal(
          action,
          { ...x, expected: x.price, qty: +qty.value },
          verb + ' · ' + qty.value + ' × ' + label(x) + '\n' + total.textContent,
        ),
      'gold',
    );
  }
  function orders() {
    const details = el(body, 'details');
    el(details, 'summary', 'Arama ve filtreler');
    details.open = innerWidth > 600 || !!filters.search;
    const f = row(details),
      search = input(f, 'Ürün', filters.search || '', 'search');
    const category = select(
      f,
      { '': 'Tümü', crop: 'Tarım · Mahsul', seed: 'Tarım · Tohum', material: 'Mutfak', fish: 'Balıkçılık' },
      filters.category || '',
      'Kategori',
    );
    const grade = select(f, { '-1': 'Tüm kaliteler', ...grades }, filters.grade ?? -1, 'Kalite');
    const sort = select(
      f,
      { recent: 'En yeni', low: 'En ucuz', high: 'En pahalı' },
      filters.sort || 'recent',
      'Sırala',
    );
    const min = input(f, 'En az KC', filters.min || 0),
      max = input(f, 'En çok KC', filters.max || 100000);
    button(f, 'Ara', () => {
      filters = {
        search: search.value,
        category: category.value,
        grade: +grade.value,
        sort: sort.value,
        min: +min.value,
        max: +max.value,
      };
      page = 0;
      refresh();
    });
    const grid = el(body, 'div', null, 'grid');
    for (const x of data.orders.slice(0, 20)) {
      const a = product(grid, x);
      el(
        a,
        'small',
        x.username +
          ' · ' +
          names[x.kind] +
          ' · ' +
          new Date(x.expires).toLocaleDateString('tr') +
          ' tarihine kadar',
      );
      el(a, 'p', x.qty + ' adet × ' + x.price + ' KC');
      if (!x.mine) trade(a, x, 'fill');
      else {
        const r = row(a);
        button(r, 'İptal et', () =>
          confirmDeal('cancel', { id: x.id, expected: x.price }, 'Kalan emanet iade edilsin mi?'),
        );
        if (x.kind === 'sell')
          button(r, 'Fiyat değiştir', () => {
            const price = Number(prompt('Yeni birim fiyat', x.price));
            if (price)
              confirmDeal(
                'reprice',
                { id: x.id, price, expected: x.price },
                label(x) + ' · ' + price + ' KC?',
              );
          });
      }
    }
    pages(data.orders);
  }
  function pages(list) {
    if (!list.length) el(body, 'p', 'Burada henüz kayıt yok.');
    const r = row(body);
    if (page)
      button(r, '← Önceki', () => {
        page--;
        refresh();
      });
    if (list.length > 20)
      button(r, 'Sonraki →', () => {
        page++;
        refresh();
      });
  }
  function listing() {
    const r = row(body),
      type = select(
        r,
        data.shop ? { sell: 'Satış' } : { sell: 'Satış', buy: 'Alım emri' },
        filters.type || 'sell',
        'İlan tipi',
      );
    type.onchange = () => {
      filters = { type: type.value };
      refresh();
    };
    const buying = type.value === 'buy',
      lots = buying
        ? Object.values(data.products)
            .filter((d) => d.stackable)
            .flatMap((d) => grades.slice(0, d.bid ? 4 : 1).map((_, grade) => ({ item: d.key, grade })))
        : data.stock;
    if (!lots.length) return el(body, 'p', 'Ticarete uygun ürünün yok.');
    const idx = select(
      r,
      lots.map((x) => label(x) + (buying ? '' : ' · ' + x.qty + ' adet')),
      Math.max(
        0,
        lots.findIndex(
          (x) => x.item === filters.item && x.grade === filters.quality && x.fish?.id === filters.fishId,
        ),
      ),
      'Ürün',
    );
    const x = lots[+idx.value];
    idx.onchange = () => {
      const l = lots[+idx.value];
      filters = { type: type.value, item: l.item, quality: l.grade, fishId: l.fish?.id };
      refresh();
    };
    const a = product(body, x);
    el(
      a,
      'small',
      data.last
        ? 'Son satış ' +
            data.last +
            ' KC · ' +
            (data.median ? '30 günlük medyan ' + data.median + ' KC' : 'Medyan için veri yetersiz')
        : 'Fiyat geçmişi için veri yok.',
    );
    const controls = row(a),
      qty = input(controls, 'Adet', 1),
      price = input(controls, 'Birim KC', data.median || 1);
    qty.disabled = !!x.fish;
    const total = el(a, 'p');
    qty.oninput = price.oninput = () =>
      (total.textContent = 'Toplam ' + +qty.value * +price.value + ' KC · 7 gün · Komisyonsuz');
    price.oninput();
    button(
      a,
      'İlanı yayınla',
      () =>
        confirmDeal(
          type.value,
          { ...x, qty: +qty.value, price: +price.value },
          (x.grade > 0 ? '⚠ Kaliteyi ve fiyatı kontrol et.\n' : '') +
            type.options[type.selectedIndex].text +
            ' · ' +
            qty.value +
            ' × ' +
            label(x) +
            '\n' +
            total.textContent +
            '\n' +
            (buying ? 'KC' : 'Ürün') +
            ' emanete alınacak.',
        ),
      'gold',
    );
  }
  function barter() {
    const s = data.swap;
    if (!s) {
      const r = row(body),
        name = input(r, 'Aynı bölgedeki arkadaşının kullanıcı adı', '', 'text');
      button(r, 'Davet et', () => refresh('invite', { name: name.value.trim(), rev: 0 }), 'gold');
      button(body, data.muted ? 'İstekleri aç' : 'İstekleri kapat', () =>
        refresh('mute', { value: !data.muted }),
      );
      return;
    }
    timer = setTimeout(() => refresh(), Math.max(500, Date.parse(s.expires) - Date.now() + 500));
    const d = s.data,
      side = s.first ? 'a' : 'b',
      me = d[side],
      other = d[s.first ? 'b' : 'a'],
      frozen = me.ready && other.ready;
    const step = (action, extra = {}) => refresh(action, { ...extra, id: s.id, rev: d.rev });
    el(
      body,
      'p',
      s.sender + ' ↔ ' + s.recipient + ' · ' + new Date(s.expires).toLocaleTimeString('tr') + ' sonuna kadar',
    );
    if (!d.accepted) {
      if (!s.first) button(body, 'Kabul et', () => step('accept'), 'gold');
      else el(body, 'small', 'Yanıt bekleniyor…');
    } else {
      const g = el(body, 'div', null, 'grid');
      for (const offer of [me, other]) {
        const a = el(g, 'article');
        el(a, 'strong', (offer === me ? 'Sen' : s.first ? s.recipient : s.sender) + ' · ' + offer.kc + ' KC');
        for (const x of offer.lines) el(a, 'p', x.qty + ' × ' + label(x));
        el(a, 'small', offer.confirm ? '✓ Onaylandı' : offer.ready ? '✓ Hazır' : 'Teklif düzenleniyor');
      }
      if (!other.lines.length && !other.kc) el(body, 'strong', 'Karşılıksız hediye veriyorsun.');
      if ([me, other].some((o) => o.kc >= 1000 || o.lines.some((x) => x.grade > 1 || x.qty > 50)))
        el(body, 'p', '⚠ Yüksek değerli teklif. Miktarları kontrol et.');
      if (!frozen) {
        const r = row(body),
          choices = [...data.stock, ...me.lines],
          kc = input(r, 'KC', me.kc),
          lines = [];
        el(body, 'small', 'Hazır olmadan önce değişikliklerini kaydet. Teklifler 3 dakika sonra çözülür.');
        const list = el(body, 'div');
        function add(x) {
          const wrap = row(list),
            sel = select(wrap, choices.map(label), Math.max(0, choices.indexOf(x)), 'Ürün'),
            n = input(wrap, 'Adet', x?.qty || 1);
          const read = () => ({ ...choices[+sel.value], qty: +n.value });
          lines.push(read);
          button(wrap, 'Çıkar', () => {
            lines.splice(lines.indexOf(read), 1);
            wrap.remove();
          });
        }
        me.lines.forEach(add);
        if (choices.length)
          button(r, '+ Ürün', () => {
            if (lines.length < 6) add();
          });
        button(r, 'Teklifi kaydet', () =>
          step('offer', { lines: lines.map((read) => read()), kc: +kc.value }),
        );
        if (!me.ready) {
          const ready = button(body, 'Kayıtlı teklife hazırım', () => step('ready'), 'gold');
          body.oninput = () => {
            ready.disabled = true;
          };
          body.addEventListener('click', (event) => {
            if (['+ Ürün', 'Çıkar'].includes(event.target.textContent)) ready.disabled = true;
          });
        }
      } else {
        button(body, 'Kilidi aç', () => step('edit'));
        if (!me.confirm)
          button(
            body,
            'Son onay',
            () => {
              if (
                confirm(
                  'Vereceğin teklif · ' +
                    me.kc +
                    ' KC\n' +
                    me.lines.map((x) => x.qty + ' × ' + label(x)).join('\n') +
                    '\nTakas tamamlansın mı?',
                )
              )
                step('confirm');
            },
            'gold',
          );
      }
    }
    button(body, d.accepted ? 'Takası iptal et' : 'Vazgeç / reddet', () => step('end'));
  }
  function draw() {
    dialog.replaceChildren();
    const h = el(dialog, 'header'),
      r = row(h);
    el(r, 'h2', data.shop ? 'Ada dükkânı' : 'Şehir pazarı');
    el(r, 'strong', data.kc + ' KC');
    button(r, 'Yenile', () => refresh());
    button(r, 'Kapat', () => dialog.close());
    const nav = el(h, 'nav');
    for (const k of [
      'sell',
      ...(!data.shop ? ['buy'] : []),
      ...(data.own ? ['mine', 'new', 'seed', 'npc'] : []),
      'swap',
      'history',
    ])
      button(nav, names[k] + (k === 'swap' && data.swap ? ' •' : ''), () => go(k), k === tab ? 'gold' : '');
    msg = el(h, 'output');
    body = el(dialog, 'section');
    if (data.orders) return orders();
    if (tab === 'new') return listing();
    if (tab === 'swap') return barter();
    if (tab === 'history') {
      for (const x of data.history.slice(0, 20)) {
        const d = x.detail;
        const a = el(body, 'article');
        el(
          a,
          'small',
          new Date(x.created).toLocaleString('tr') +
            ' · ' +
            (x.island ? 'Ada · ' : '') +
            (x.action === 'fill' ? (x.mine ? 'Alış' : 'Satış') : names[x.action] || x.action),
        );
        if (d.item)
          el(
            a,
            'p',
            label(d) +
              ' · ' +
              d.qty +
              ' × ' +
              (d.newPrice || d.price) +
              ' KC = ' +
              d.qty * (d.newPrice || d.price) +
              ' KC',
          );
        if (x.action === 'swap')
          for (const key of ['a', 'b'])
            el(
              a,
              'p',
              ((key === 'a') === x.mine ? 'Verdin' : 'Aldın') +
                ' · ' +
                d[key].kc +
                ' KC ' +
                d[key].lines.map((v) => v.qty + ' × ' + label(v)).join(', '),
            );
      }
      return pages(data.history);
    }
    const seed = tab === 'seed';
    el(body, 'small', seed ? 'Tohumlar doğrudan çantana eklenir.' : 'Manav · Son 24 saatte en fazla 250 KC');
    const grid = el(body, 'div', null, 'grid');
    const list = seed
      ? Object.values(data.products)
          .filter((d) => d.cost)
          .map((d) => ({ item: d.key, grade: 0, price: d.cost }))
      : data.stock
          .filter((x) => data.products[x.item]?.bid)
          .map((x) => ({ ...x, price: data.products[x.item].bid * (1 + x.grade) }));
    if (!list.length) el(body, 'p', 'Çantanda satılacak mahsul yok.');
    for (const x of list) {
      const a = product(grid, x);
      el(a, 'small', (x.qty ? x.qty + ' adet · ' : '') + x.price + ' KC / adet');
      trade(a, x, tab);
    }
  }
  function stall(g, P, t, z, p) {
    near(p, false);
    const [x, y] = P(14, 19);
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    function rect(x, y, w, h, color, r = 3) {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    }
    function dot(x, y, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    rect(-67, -9, 134, 20, '#22172e69', 10);
    for (const s of [-1, 1]) {
      rect(52 * s - 4, -104, 8, 105, '#72414a');
      rect(52 * s - 3, -98, 2, 98, '#da9968');
      g.shadowColor = '#ffb440';
      g.shadowBlur = 14;
      dot(s * 49, -62 + 2 * Math.sin(t * 0.003), 7, '#ffe5a4');
      g.shadowBlur = 0;
    }
    for (let j = 0; j < 5; j++) rect(-57, -34 + 7 * j, 114, 7, j % 2 ? '#84504d' : '#a96049');
    rect(-61, -41, 122, 10, '#f3b76e');
    for (let j = -1; j <= 1; j++) {
      for (let i = 0; i < 6; i++) {
        const a = j * 34 + ((i % 3) - 1) * 8,
          b = -46 - 7 * Math.floor(i / 3);
        dot(a, b, 6, ['#e3555b', '#91bf5b', '#ffb637'][j + 1]);
        dot(a - 2, b - 3, 2, '#fff8');
      }
      rect(j * 34 - 15, -47, 30, 8, '#d99155');
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 15 - 67.5,
        color = i % 2 ? '#c188e6' : '#6b388a';
      rect(a, -108, 16, 31, color, 6);
      dot(a + 8, -80, 8, color);
      rect(a, -83, 16, 3, '#ffd77d');
    }
    rect(-51, -128, 102, 24, '#352345', 11);
    g.fillStyle = '#ffe4a3';
    g.font = 'bold 12px system-ui';
    g.textAlign = 'center';
    g.fillText('Şehir pazarı', 0, -112);
    g.restore();
  }
  window.CityMarket = {
    open,
    stall,
    near,
    notice,
    items: [],
    color(key) {
      return (
        window.FarmCatalog?.crops?.[key.split('_')[1]]?.color ||
        { tomato: '#ee4936', lettuce: '#8ec848', carrot: '#ff822e', strawberry: '#ee3558', wheat: '#edb13c' }[
          key.split('_')[1]
        ] ||
        '#f6c675'
      );
    },
    scene(next) {
      if (sceneId !== next) {
        if (!window.IslandLand?.isScene(next)) this.items = [];
        pending = false;
        clearTimeout(noticeTimer);
        dialog?.close();
        if (launch) launch.hidden = true;
        sceneId = next;
      }
    },
  };
})();
