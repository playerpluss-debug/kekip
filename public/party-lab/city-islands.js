(function () {
  'use strict';
  const L = IslandLand,
    modes = { private: 'Özel', invite: 'Davetliler', friends: 'Arkadaşlar', public: 'Herkes' };
  let view,
    loading,
    scene,
    dialog,
    content,
    notice,
    busy = false,
    page = 0,
    disposeTimer,
    failed = false;
  let fromHome = false;
  let home = new URLSearchParams(location.search).get('islandHome') === '1';
  const prepare = () =>
    (loading ??= import('./city-island-view.mjs?v=market04')
      .then((m) => (view = m.createView()))
      .catch(() => {
        failed = true;
        loading = null;
      }));
  function pulse() {
    window.CityAudioEvent?.('reward.rare', { volume: 0.36, cooldown: 1 });
    document
      .querySelector('canvas')
      .animate(
        [
          { filter: 'brightness(1)' },
          { filter: 'brightness(1.65) saturate(1.35) hue-rotate(18deg)' },
          { filter: 'brightness(1)' },
        ],
        { duration: 490 },
      );
  }
  function releaseWhenAway() {
    clearTimeout(disposeTimer);
    disposeTimer = setTimeout(() => {
      if (!L.isScene(scene)) {
        view?.dispose();
        loading = view = null;
        failed = false;
      }
    }, 12000);
  }
  function state(next) {
    if (next === scene) return;
    const was = L.isScene(scene);
    scene = next;
    window.CityMarket?.scene(next);
    window.CityFarm?.state(next);
    if (L.isScene(next)) {
      fromHome = false;
      clearTimeout(disposeTimer);
      prepare();
      pulse();
      dialog?.close();
    } else if (was) {
      dialog?.close();
      pulse();
      releaseWhenAway();
    }
    if (home && scene === 'city') {
      home = false;
      const url = new URL(location.href);
      url.searchParams.delete('islandHome');
      history.replaceState(null, '', url);
      setTimeout(() => {
        if (scene === 'city') open(true);
      }, 220);
    }
  }
  function element(parent, type, value, cls) {
    const node = document.createElement(type);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function button(parent, text, fn, cls) {
    const b = element(parent, 'button', text, cls);
    b.type = 'button';
    b.onclick = () => run(fn);
    return b;
  }
  function init() {
    const link = element(document.head, 'link');
    link.rel = 'stylesheet';
    link.href = '/party-lab/city-islands.css';
    dialog = element(document.body, 'dialog');
    dialog.id = 'tideTravel';
    dialog.setAttribute('aria-label', 'Ada Yolculuk Merkezi');
    const header = element(dialog, 'header');
    element(header, 'strong', 'Ada Yolculuk Merkezi');
    const close = element(header, 'button', '×');
    close.setAttribute('aria-label', 'Kapat');
    close.onclick = () => dialog.close();
    content = element(dialog, 'section');
    notice = element(dialog, 'output');
    notice.setAttribute('aria-live', 'polite');
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    notice.textContent = '';
    dialog.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch (e) {
      notice.textContent = e.message;
    } finally {
      busy = false;
      dialog.removeAttribute('aria-busy');
    }
  }
  let last = 0;
  async function call(op, params = {}) {
    await new Promise((r) => setTimeout(r, Math.max(0, 105 + last - performance.now())));
    const result = await CityOnline.islands({ op, ...params });
    last = performance.now();
    return result;
  }
  async function go(id) {
    notice.textContent = 'Kıyı hazırlanıyor…';
    await prepare();
    releaseWhenAway();
    if (!dialog.open) return;
    if (!view) throw Error('3D ada yüklenemedi. WebGL desteğini kontrol et.');
    await call('go', { id, home: fromHome && !id });
    dialog.close();
  }
  async function refresh(tab = 'travel', auto = false) {
    const data = await call('list', { page }),
      { mine, contacts, visitors, destinations } = data;
    if (!dialog.open) return;
    if (auto && mine.name) return go();
    if (!mine.name && auto) tab = 'manage';
    content.replaceChildren();
    const inside = L.isScene(scene);
    const nav = element(content, 'nav');
    for (const [key, title] of [
      ['travel', 'Yolculuk'],
      ['manage', 'Ayarlar'],
      ['guests', 'Ziyaretçiler'],
    ])
      button(nav, title, () => refresh(key), tab === key ? 'active' : '');
    const list = element(content, 'div', null, 'scroll');
    function row(title, subtitle, art = false) {
      const item = element(list, 'article');
      if (art) {
        const pic = element(item, 'canvas');
        pic.width = 156;
        pic.height = 116;
        pic.setAttribute('aria-hidden', 'true');
        preview(pic.getContext('2d'));
      }
      const copy = element(item, 'div');
      element(copy, 'b', title);
      element(copy, 'small', subtitle);
      return item;
    }
    async function mutate(op, params) {
      await call(op, params);
      await refresh(tab);
    }
    if (tab === 'travel') {
      if (!inside) {
        const self = row(mine.name || 'İlk adanı oluştur', 'Senin adan · ' + modes[mine.mode], true);
        button(
          self,
          mine.name ? 'Adama git' : 'İsim ver',
          () => (mine.name ? go() : refresh('manage')),
          'primary',
        );
      }
      for (const dest of destinations) {
        const item = row(
          dest.name,
          dest.username + ' · ' + (dest.pending ? 'Davet' : modes[dest.mode]),
          true,
        );
        if (dest.pending) {
          button(item, 'Kabul', () => mutate('accept', { id: dest.id }), 'primary');
          button(item, 'Reddet', () => mutate('decline', { id: dest.id }));
        } else if (!inside && dest.available) button(item, 'Ziyaret et', () => go(dest.id), 'primary');
        else element(item, 'small', inside ? 'Şehirden ziyaret et' : 'Şu an kapalı');
      }
      if (page)
        button(list, 'Önceki', () => {
          page--;
          return refresh();
        });
      if (data.more)
        button(list, 'Sonraki', () => {
          page++;
          return refresh();
        });
    } else if (tab === 'manage') {
      const label = element(list, 'label', 'Ada adı');
      const name = element(label, 'input');
      name.value = mine.name || '';
      name.placeholder = 'Örn. Ayçiçeği Koyu';
      name.maxLength = 24;
      const mode = element(element(list, 'label', 'Kimler gelebilir?'), 'select');
      for (const [key, title] of Object.entries(modes)) mode.add(new Option(title, key));
      mode.value = mine.mode;
      const allow = element(list, 'label', 'Çevrimdışıyken ziyarete izin ver');
      const offline = element(allow, 'input');
      offline.type = 'checkbox';
      offline.checked = mine.offline;
      button(
        list,
        mine.name ? 'Kaydet' : inside ? 'Ücretsiz oluştur' : 'Oluştur ve git',
        async () => {
          await call('save', { name: name.value, mode: mode.value, offline: offline.checked });
          if (!mine.name && !inside) return go();
          await refresh('manage');
          notice.textContent = 'Kaydedildi.';
        },
        'primary',
      );
    } else {
      if (!mine.name || mine.mode === 'private')
        button(list, 'Davetler için erişimi düzenle', () => refresh('manage'));
      for (const username of visitors)
        button(row(username, 'Şu anda adanda'), 'Çıkar ve engelle', () => mutate('kick', { username }));
      const { friends } = await call('farmFriends');
      if (!list.isConnected) return;
      element(list, 'small', 'Tarım izinleri • Tohumu eken harcar. Hasat ada sahibine gider.');
      for (const { username, status, friend } of contacts) {
        const item = row(
          username,
          { pending: 'Davet gönderildi', blocked: 'Engelli', accepted: 'Davet kabul edildi' }[status] ||
            'Arkadaş',
        );
        if (friend && status !== 'blocked' && mine.name) {
          const rights = new Set(friends.find((f) => f.username === username)?.rights || []);
          const field = element(list, 'div', null, 'farmRights');
          for (const [id, label] of Object.entries(FarmCatalog.rights)) {
            const b = button(field, label, async () => {
              const next = new Set(rights);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              await call('farmRights', { username, rights: [...next] });
              if (rights.has(id)) rights.delete(id);
              else rights.add(id);
              b.setAttribute('aria-pressed', String(rights.has(id)));
            });
            b.setAttribute('aria-pressed', String(rights.has(id)));
          }
        }
        const action = (op, label) => button(item, label, () => mutate(op, { username }));
        if (status === 'blocked') action('allow', 'Engeli kaldır');
        else if (status === 'pending') action('cancel', 'İptal et');
        else if (status) action('revoke', 'İzni kaldır');
        else if (friend && mine.mode !== 'private') action('invite', 'Davet et');
      }
      if (!contacts.length && !visitors.length)
        element(list, 'small', 'Şehirde arkadaş ekleyerek adana davet edebilirsin.');
    }
  }
  function open(auto = false) {
    // A verified residential-home route and existing island management stay available.
    if (busy || (!auto && !L.isScene(scene))) return;
    if (!dialog) init();
    if (dialog.open) return;
    fromHome = auto;
    window.CityAudioStopInput?.();
    page = 0;
    content.replaceChildren();
    dialog.showModal();
    run(() => refresh(L.isScene(scene) ? 'guests' : 'travel', auto));
  }
  function preview(g) {
    const grad = g.createLinearGradient(0, 0, 0, 116);
    grad.addColorStop(0, '#ecc1a8');
    grad.addColorStop(0.35, '#a7dcda');
    grad.addColorStop(1, '#1b7696');
    g.fillStyle = grad;
    g.fillRect(0, 0, 156, 116);
    for (const [y, c, w] of [
      [81, '#cef6e9', 71],
      [76, '#f4ca8c', 65],
      [70, '#7db471', 61],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(78, y, w, 19, 0, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? '#4b8360' : '#9464ad';
      g.beginPath();
      g.arc(33 + i * 15, 52 + 6 * Math.sin(i), 15, 0, 7);
      g.fill();
    }
    g.fillStyle = '#e49d69';
    g.fillRect(55, 43, 46, 31);
    g.fillStyle = '#563764';
    g.beginPath();
    g.moveTo(46, 47);
    g.lineTo(77, 19);
    g.lineTo(111, 47);
    g.fill();
    g.fillRect(72, 55, 11, 19);
    g.fillStyle = '#ffe98e';
    g.fillRect(59, 54, 8, 9);
    g.fillRect(87, 54, 8, 9);
  }
  function portal(g, x, y, t, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    const ellipse = (a, b, w, h, color) => {
      g.beginPath();
      g.ellipse(a, b, w, h, 0, 0, 7);
      g.fillStyle = color;
      g.fill();
    };
    const gradient = (a, b, r, c) => {
      const l = g.createRadialGradient(a, b, 1, a, b, r);
      l.addColorStop(0, c);
      l.addColorStop(1, '#ce78ff00');
      return l;
    };
    ellipse(0, 3, 100, 46, '#382a514a');
    for (let j = 0; j < 3; j++) {
      ellipse(0, -4 * j, 94 - 9 * j, 44 - 4 * j, '#5e466a');
      ellipse(0, -4 * j - 3, 94 - 9 * j, 44 - 4 * j, j === 2 ? '#8c739e' : '#d4bfdc');
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      ellipse(67 * Math.cos(a), -11 + 30 * Math.sin(a), 4, 2, '#fce3a0');
    }
    ellipse(0, -74, 112, 122, gradient(0, -74, 112, '#df97ffd9'));
    for (let j = 0; j < 6; j++)
      ellipse(
        0,
        -76,
        56 - j * 3,
        72 - j * 3,
        ['#443055', '#f2b05d', '#713f87', '#af6fcb', '#542584', '#381d66'][j],
      );
    g.save();
    g.translate(0, -76);
    g.scale(1, 1.39);
    for (let j = 0; j < 4; j++) {
      g.rotate(t / 2400 + j * 1.57);
      g.beginPath();
      g.arc(0, 0, 31 - j * 6, 0, 4.7);
      g.lineWidth = 2.6;
      g.strokeStyle = ['#db88f9', '#a186ff', '#fab2fc', '#ffefca'][j];
      g.stroke();
    }
    g.restore();
    ellipse(0, -76, 40, 40, gradient(0, -76, 40, '#fff7ce'));
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const a = 0.27 * j;
        g.save();
        g.translate(side * 56 * Math.cos(a), -75 - 74 * Math.sin(a));
        g.rotate(-side * a);
        g.fillStyle = '#513765';
        g.fillRect(-9, -11, 18, 22);
        g.fillStyle = '#9772aa';
        g.fillRect(-7, -10, 11, 20);
        g.fillStyle = '#ffcf79';
        g.fillRect(-10, 7, 20, 3);
        g.restore();
      }
      for (let j = 0; j < 11; j++)
        ellipse(
          side * (63 + 12 * Math.cos(j * 2)),
          -18 + Math.sin(j) * 9,
          12,
          8,
          j % 2 ? '#366b61' : '#719556',
        );
      for (let j = 0; j < 13; j++)
        ellipse(
          side * (63 + 13 * Math.cos(j * 2)),
          -29 + Math.sin(j) * 8,
          4,
          4,
          j % 2 ? '#ffb1cd' : '#eac5ff',
        );
      g.fillStyle = '#493457';
      g.fillRect(side * 55 - 7, -75, 14, 60);
      for (const h of [-76, -31, -19]) {
        g.fillStyle = '#ffd078';
        g.fillRect(side * 55 - 11, h, 22, 6);
      }
      ellipse(side * 55, -57, 32, 32, gradient(side * 55, -57, 32, '#ffbc52'));
      ellipse(side * 55, -57, 6, 11, '#fff1ad');
    }
    const star = (a, b, r) => {
      g.beginPath();
      for (let j = 0; j < 8; j++) {
        const d = j % 2 ? r * 0.33 : r;
        g.lineTo(a + Math.cos((j * Math.PI) / 4) * d, b + Math.sin((j * Math.PI) / 4) * d * 1.4);
      }
      g.closePath();
      g.fillStyle = '#ffdf8b';
      g.fill();
    };
    star(0, -151 + 3 * Math.sin(t / 620), 16);
    star(0, -76, 9);
    for (let j = 0; j < 28; j++) {
      const v = (j * 0.618 + t / 3400) % 1;
      g.globalAlpha = Math.sin(v * Math.PI);
      star(77 * Math.cos(j * 7 + t / 2400), -15 - 156 * v, 1.4 + (j % 3));
    }
    g.restore();
  }
  function hub(g, P, t, z, p) {
    const [x, y] = P(L.hub.x, L.hub.y);
    if (Math.hypot(p.x - 12, p.y - 17) > 21) return;
    portal(g, x, y, t, z * 0.83);
    g.save();
    g.translate(x, y - z * 157);
    g.fillStyle = '#30203fe8';
    g.beginPath();
    g.roundRect(-82, -15, 164, 28, 14);
    g.fill();
    g.fillStyle = '#ffe7a5';
    g.textAlign = 'center';
    g.font = 'bold 13px system-ui';
    g.fillText('Ada Yolculuk Merkezi', 0, 4);
    g.restore();
  }
  function paint(frame) {
    const { g, width, height } = frame;
    if(!L.cabin(frame.scene)) window.CityMarket?.near(frame.p,true);
    if (view) view.draw({ ...frame, inside: L.cabin(frame.scene), drawPortal: portal });
    else {
      if (!failed) prepare();
      g.fillStyle = '#376578';
      g.fillRect(0, 0, width, height);
      g.fillStyle = 'white';
      g.fillText(failed ? 'Ada yüklenemedi. Şehre dönmek için E.' : 'Kıyıya yaklaşıyorsun…', 20, 90);
    }
  }
  async function interact(target) {
    if(!L.isScene(scene))return;
    if(target.id==='market04')return window.CityMarket.open('sell');
    if (target.id === 'recover') {
      await window.CityOnline.toggle();
      location.reload();
      return;
    }
    if (target.id === 'hub' || target.id === 'board') return open();
    if (busy) return;
    busy = true;
    try {
      await call(target.id);
    } catch (e) {
      window.cityEntryNotice?.(e.message);
    } finally {
      busy = false;
    }
  }
  function nearby(world, player) {
    if (!window.CityOnline?.online || busy) return null;
    if (failed && !view) return { action: 'islands', id: 'recover', label: 'Şehre dön' };
    return view ? world.nearby(player) : null;
  }
  window.CityIslands = { state, open, hub, paint, interact, nearby };
})();
