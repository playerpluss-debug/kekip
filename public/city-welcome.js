const $ = (s) => document.querySelector(s),
  form = $('form'),
  nav = $('nav'),
  notice = $('#notice');
const query = new URLSearchParams(location.search);
const next = window.KEKIPCityEntry.resolveNext(
  query.has('google') ? sessionStorage.getItem('cityReturn') : query.get('next'),
  JSON.parse($('#routes').textContent),
);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lean = reduce || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
let mode = '',
  providers = {},
  account,
  stage,
  selected = 'gece',
  busy = false,
  verified,
  reset = false;
function viewport() {
  const v = window.visualViewport,
    h = v?.height || innerHeight;
  document.documentElement.style.setProperty('--vh', h + 'px');
  document.documentElement.style.setProperty('--top', (v?.offsetTop || 0) + 'px');
  document.body.classList.toggle('compact', h < 295);
}
window.visualViewport?.addEventListener('resize', viewport);
window.visualViewport?.addEventListener('scroll', viewport);
window.addEventListener('resize', viewport);
viewport();
if (!lean)
  for (let i = 0; i < 21; i++) {
    const star = document.createElement('i');
    star.style.cssText =
      'left:' +
      Math.random() * 95 +
      '%;top:' +
      (28 + Math.random() * 72) +
      '%;animation-delay:-' +
      Math.random() * 7 +
      's';
    $('#sky').append(star);
  }
async function post(action, body = {}, base = 'city-id') {
  const response = await fetch('/api/' + base + '/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'İşlem tamamlanamadı.');
  return result;
}
const api = (a, b) => post(a, b, 'account');
function message(text = '', style = '') {
  notice.textContent = text;
  notice.className = style;
}
function lock(value) {
  busy = value;
  document.querySelectorAll('button').forEach((el) => (el.disabled = value || (el.id === 'enter' && !stage)));
}
async function run(task) {
  if (busy) return;
  lock(true);
  message('Bir an lütfen…', 'busy');
  try {
    await task();
  } catch (e) {
    message(
      e instanceof TypeError || e.name === 'TimeoutError' || e instanceof SyntaxError
        ? 'Bağlantı kurulamadı. Tekrar dene.'
        : e.message,
      'error',
    );
  } finally {
    lock(false);
  }
}
const button = (key, label, style = 'quiet') =>
  '<button type="button" data-go="' + key + '" class="' + style + '">' + label + '</button>';
const primary = (text) => '<button type="submit" class="primary">' + text + '</button>';
const google = () =>
  providers.google ? '<button type="button" data-go="google" id="google">Google ile devam et</button>' : '';
const field = (id, label, hint, auto, type = 'text') =>
  '<label>' +
  label +
  '<span><input id="' +
  id +
  '" name="' +
  id +
  '" type="' +
  type +
  '" autocomplete="' +
  auto +
  '" placeholder="' +
  hint +
  '" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="' +
  (id === 'code' ? 8 : id === 'password' ? 128 : 254) +
  '" ' +
  (id === 'code' ? 'inputmode="numeric"' : '') +
  ' required>' +
  (id === 'password'
    ? '<button type="button" id="eye" aria-label="Şifreyi göster" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>'
    : '') +
  '</span></label>';
const pass = (fresh) =>
  field(
    'password',
    fresh ? 'Şifre belirle' : 'Şifre',
    fresh ? 'En az 10 karakter' : 'Şifren',
    '' + (fresh ? 'new' : 'current') + '-password',
    'password',
  );
const name = (fresh) =>
  field(
    'username',
    fresh ? 'Kullanıcı adı' : 'Kullanıcı adı veya e-posta',
    fresh ? '3–24 harf, rakam veya alt çizgi' : 'Kullanıcı adın veya e-postan',
    'username',
  );
const back = button('login', '← Girişe dön');
function show(key, note = '') {
  mode = key;
  message(note);
  if (['login', 'pending', 'pick'].includes(key)) sessionStorage.removeItem('cityStep');
  else if (['choice', 'apply', 'link', 'code', 'reset'].includes(key))
    sessionStorage.setItem('cityStep', JSON.stringify({ key, reset, time: Date.now() }));
  nav.hidden = !['login', 'register'].includes(mode);
  nav
    .querySelectorAll('button')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.go === mode)));
  const screen = (title, html) => {
    $('h1').textContent = title;
    form.innerHTML = html;
  };
  switch (key) {
    case 'login':
      screen(
        'Tekrar hoş geldin',
        name(false) +
          pass(false) +
          primary('Şehre gir  →') +
          google() +
          (providers.mail || providers.google
            ? '<div class="links">' +
              (providers.mail ? button('forgot', 'Şifremi unuttum') : '') +
              button('connect', 'Hesabımı bağla') +
              '</div>'
            : ''),
      );
      break;
    case 'register':
      if (providers.mail || providers.google)
        screen(
          'Şehre katıl',
          '<p>İlk adımını at. Yönetici onayından sonra karakterini seçebilirsin.</p>' +
            google() +
            (providers.mail ? button('mail', 'E-posta ile kayıt ol', 'primary') : '') +
            button('classic', 'Kullanıcı adıyla kayıt ol', '') +
            button('connect', 'Zaten hesabım var'),
        );
      else
        screen(
          'Şehre katıl',
          name(true) +
            pass(true) +
            primary('Başvuru gönder') +
            '<p>Yönetici onayından sonra karakterini seçebilirsin.</p>',
        );
      break;
    case 'connect':
      screen(
        'Hesabını bağla',
        '<p>Önce adresini doğrula. Ardından mevcut kullanıcı adını ve şifreni girerek ilerlemeni koru.</p>' +
          google() +
          (providers.mail ? button('mail', 'E-posta bağla', 'primary') : '') +
          back,
      );
      break;
    case 'mail':
    case 'forgot':
      reset = key === 'forgot';
      screen(
        reset ? 'Şifreni yenile' : 'Adresini doğrula',
        '<p>' +
          (reset
            ? 'Hesabına bağlı adrese tek kullanımlık kod gönderelim.'
            : 'Sana göndereceğimiz kodu bu tarayıcıda gir.') +
          '</p>' +
          field('email', 'E-posta', 'ornek@posta.com', 'email', 'email') +
          primary('Kod gönder') +
          back,
      );
      break;
    case 'code':
      screen(
        'Postanı kontrol et',
        '<p>Kod 10 dakika geçerli. Gereksiz posta klasörüne de bak.</p>' +
          field('code', 'Doğrulama kodu', '8 haneli kod', 'one-time-code') +
          primary('Doğrula') +
          button(reset ? 'forgot' : 'mail', 'Yeniden kod iste') +
          back,
      );
      break;
    case 'choice':
      screen(
        'Adresin doğrulandı',
        '<p></p>' +
          button('link', 'Mevcut hesabımı bağla', 'primary') +
          (verified.existing ? '' : button('apply', 'Yeni hesap oluştur', '')) +
          back,
      );
      $('form p').textContent = verified.email;
      break;
    case 'classic':
    case 'apply':
    case 'link':
      screen(
        key === 'link' ? 'Hesabını bağla' : 'Profilini oluştur',
        name(true) +
          pass(key !== 'link') +
          primary(key === 'link' ? 'Bağla ve giriş yap' : 'Başvuru gönder') +
          back,
      );
      if (key === 'link' || key === 'apply') message(verified.email);
      break;
    case 'reset':
      screen('Yeni şifren', pass(true) + primary('Şifremi yenile') + back);
      break;
    case 'pending':
      screen(
        'Başvurun alındı',
        '<p>Hesabın yönetici onayı bekliyor. Onaydan sonra giriş yaparak Gece ve Gölge ile tanışabilirsin.</p>' +
          back,
      );
      break;
    case 'retry':
      screen('Tekrar deneyelim', button('reload', 'Yeniden yükle', 'primary'));
      break;
    case 'pick':
      document.body.classList.add('pick');
      $('#scene').hidden = false;
      screen(
        'Karakterini seç',
        '<p>Seçtiğin saç hediyemiz. Şehirde karakterini değiştirebilirsin.</p><div class="row">' +
          button('gece', 'Gece', '') +
          button('golge', 'Gölge', '') +
          '</div><div class="row">' +
          button('left', '↶  Sola', 'quiet') +
          button('right', 'Sağa  ↷', 'quiet') +
          '</div><button class="primary" id="enter" disabled>Şehre gir</button>' +
          button('logout', 'Çıkış yap'),
      );
      choose(selected);
      break;
  }
  viewport();
}
function choose(ch) {
  selected = ch;
  for (const id of ['gece', 'golge'])
    $('form [data-go=' + id + ']').setAttribute('aria-pressed', String(ch === id));
  $('#enter').textContent = (ch === 'gece' ? 'Gece' : 'Gölge') + ' ile şehre gir';
  document.querySelectorAll('#scene img').forEach((img) => (img.hidden = img.dataset.model !== ch));
  stage?.choose?.(ch);
}
async function preview() {
  const rotateRow = $('[data-go=left]').parentNode;
  rotateRow.hidden = true;
  $('#stageInfo').textContent = '3D görünüm hazırlanıyor…';
  try {
    const { mount } = await import('/city-welcome-stage.mjs');
    const live = await mount($('canvas'), { lean, reduce });
    stage = live;
    choose(selected);
    document.querySelectorAll('#scene img').forEach((img) => img.remove());
    rotateRow.hidden = false;
    $('#stageInfo').textContent = '';
  } catch (e) {
    console.warn('3D', e);
    $('#stageInfo').textContent = 'Sabit önizleme · 3D yüklenemedi';
    $('canvas').hidden = true;
    rotateRow.replaceChildren();
    const again = document.createElement('button');
    again.className = 'quiet';
    again.type = 'button';
    again.dataset.go = 'reload';
    again.textContent = '3D görünümü tekrar dene';
    rotateRow.append(again);
    rotateRow.hidden = false;
  }
}
async function enter() {
  const { user } = await api('me');
  if (!user) {
    show('login');
    return;
  }
  sessionStorage.removeItem('cityStep');
  if (user.onboarded) {
    location.replace(next);
    return;
  }
  account = user;
  for (const ch of ['gece', 'golge']) {
    const img = new Image();
    img.alt = ch === 'gece' ? 'Gece' : 'Gölge';
    img.dataset.model = ch;
    img.src = '/first-light/' + ch + '.webp';
    $('#scene').prepend(img);
  }
  stage = {};
  show('pick');
  preview();
}
async function resume(step = 'choice') {
  verified = await post('resume');
  if (verified.user) return enter();
  if (verified.signIn) return show('login', 'Adres zaten kayıtlı. Şifrenle giriş yap.');
  show(step);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;

  if (busy) return;
  if (el.id === 'eye') {
    const input = $('#password'),
      visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    el.setAttribute('aria-pressed', String(visible));
    el.setAttribute('aria-label', visible ? 'Şifreyi gizle' : 'Şifreyi göster');
    return;
  }
  const key = el.dataset.go;
  if (!key) return;
  if (key === 'google')
    return run(async () => {
      sessionStorage.setItem('cityReturn', next);
      location.assign((await post('google')).url);
    });
  if (key === 'reload') return location.reload();
  if (key === 'logout')
    return run(async () => {
      await api('logout');
      location.replace('/welcome.html');
    });
  if (['gece', 'golge'].includes(key)) return choose(key);
  if (['left', 'right'].includes(key)) return stage?.rotate?.(key === 'left' ? -1 : 1);
  show(key);
});
form.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  run(async () => {
    if (data.username !== undefined && !data.username.trim()) throw Error('Kullanıcı adını yaz.');
    if (data.password !== undefined && data.password.length < 10)
      throw Error('Şifren en az 10 karakter olmalı.');
    switch (mode) {
      case 'login':
        await api('login', data);
        return enter();
      case 'classic':
      case 'register':
        await api('register', data);
        return show('pending');
      case 'mail':
      case 'forgot':
        await post('send', { ...data, reset });
        return show('code');
      case 'code':
        if ((await post('verify', data)).reset) return show('reset');
        return resume();
      case 'reset':
        await post('reset', data);
        return show('login', 'Şifren yenilendi. Yeni şifrenle giriş yap.');
      case 'apply':
        await post('apply', { ...data, email: verified.email });
        return show('pending');
      case 'link':
        await post('link', { ...data, email: verified.email });
        return enter();
      case 'pick': {
        if (!stage) return;
        const result = await api('onboarding-complete', {
          username: account.username,
          character: selected,
          cityStarter: true,
        });
        if (!result.alreadyCompleted && !reduce) {
          $('#arrival b').textContent = account.username;
          $('#arrival').hidden = false;
          await new Promise((r) => setTimeout(r, 1230));
        }
        location.replace(next);
        break;
      }
    }
  });
};
run(async () => {
  try {
    providers = await post('config');
    document.body.classList.toggle('basic', !providers.google && !providers.mail);
    if (query.has('google')) {
      history.replaceState(null, '', '/welcome.html?next=' + encodeURIComponent(next));
      if (query.get('google') === 'code') return show('code');
      if (query.get('google') === 'mail')
        return show(
          'login',
          'Bu Google adresi için e-posta doğrulaması gerekiyor. Şimdilik kullanıcı adınla giriş yap.',
        );
      if (query.get('google') !== 'ok') return show('login', 'Google girişi tamamlanamadı.');
      show('login');
      return await resume();
    }
    const step = JSON.parse(sessionStorage.getItem('cityStep') || 'null');
    if (step && Date.now() - step.time < 600000) {
      reset = step.reset;
      if (['code', 'reset'].includes(step.key)) return show(step.key);
      if (['choice', 'apply', 'link'].includes(step.key)) {
        show('login');
        return await resume(step.key);
      }
    }
    await enter();
  } catch (e) {
    if (!form.children.length) show('retry');
    throw e;
  }
});
