'use strict';
const crypto = require('node:crypto');
const history = require('./account-history');
const schema = `
CREATE TABLE IF NOT EXISTS city_identities (
 email text PRIMARY KEY, username text UNIQUE NOT NULL, google_sub text UNIQUE,
 account_id text UNIQUE REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS city_challenges (
 digest text PRIMARY KEY, purpose text NOT NULL, email text, fingerprint text,
 subject text, attempts int DEFAULT 0, expires timestamptz NOT NULL DEFAULT now()+interval '10 minutes'
);
CREATE INDEX IF NOT EXISTS city_challenge_expiry ON city_challenges(expires);
CREATE TABLE IF NOT EXISTS city_mail_budget (day date PRIMARY KEY, sent int NOT NULL);
`;
const random = () => crypto.randomBytes(32).toString('base64url');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function address(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  if (
    email.length > 254 ||
    email.includes('..') ||
    !/^[a-z0-9_+%-][a-z0-9._+%-]{0,63}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)
  )
    return '';
  let [local, domain] = email.split('@');
  if (['gmail.com', 'googlemail.com'].includes(domain)) {
    local = local.split('+')[0].replaceAll('.', '');
    return local ? local + '@gmail.com' : '';
  }
  return email;
}
function config() {
  const {
    CITY_PUBLIC_URL: url,
    GOOGLE_CLIENT_ID: id,
    GOOGLE_CLIENT_SECRET: secret,
    BREVO_API_KEY: key,
    CITY_MAIL_FROM: sender,
  } = process.env;
  let google = false;
  try {
    google = !!(id && secret && new URL(url).origin === url && url.startsWith('https://'));
  } catch {}
  return {
    url,
    id,
    secret,
    key,
    sender,
    google,
    mail: !!(key && address(sender)),
    redirect_uri: url + '/city/google/callback',
  };
}
async function transaction(db, fn) {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const result = await fn(c);
    await c.query('COMMIT');
    return result;
  } catch (error) {
    await c.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    c.release();
  }
}
async function remote(url, params) {
  const r = await fetch(url, { ...params, signal: AbortSignal.timeout(9000), redirect: 'error' });
  if (!r.ok) throw Error('Provider unavailable');
  return r.json();
}
function attach(
  app,
  {
    database,
    safeRequest,
    throttle,
    fail,
    adminNames,
    passwordHash,
    verifyPassword,
    cookie,
    sessionToken,
    clearLegacy,
    options,
  },
) {
  const read = (req) => req.headers.cookie?.match(/(?:^|;\s*)city_proof=([\w-]{43})(?:;|$)/)?.[1] || '';
  function set(req, res, value, oauth = false) {
    res.cookie('city_proof', value, {
      path: '/',
      httpOnly: true,
      secure: !['localhost', '127.0.0.1'].includes(req.hostname),
      sameSite: oauth ? 'lax' : 'strict',
      maxAge: value ? 600000 : 0,
    });
  }
  const expired = () => fail('Kod geçersiz veya süresi doldu. Yeniden dene.', 400);
  async function issue(
    db,
    req,
    res,
    purpose,
    email = null,
    subject = null,
    fingerprint = null,
    proof = random(),
  ) {
    await db.query('DELETE FROM city_challenges WHERE expires<=now() OR digest=$1', [sha(read(req))]);
    await db.query(
      'INSERT INTO city_challenges(digest,purpose,email,subject,fingerprint) VALUES($1,$2,$3,$4,$5)',
      [sha(proof), purpose, email, subject, fingerprint],
    );
    set(req, res, proof, purpose === 'state');
    return proof;
  }
  async function dispatch(db, req, res, cfg, email, reset, subject = null) {
    const {
      rows: [owner],
    } = await db.query(
      'SELECT a.password_hash FROM city_identities i JOIN kekip_football_accounts a ON i.account_id=a.id WHERE i.email=$1 AND a.blocked_at IS NULL',
      [email],
    );
    const code = String(crypto.randomInt(10000000, 100000000)),
      nonce = random();
    const fingerprint = sha(nonce + code);
    const quota = await db.query(
      'INSERT INTO city_mail_budget(day,sent) VALUES(current_date,1) ON CONFLICT(day) DO UPDATE SET sent=city_mail_budget.sent+1 WHERE city_mail_budget.sent<250 RETURNING sent',
    );
    if (!quota.rowCount) fail('Günlük e-posta sınırına ulaşıldı. Yarın tekrar dene.', 429);
    await issue(
      db,
      req,
      res,
      reset ? 'reset' : 'verify',
      email,
      reset ? (owner ? sha(owner.password_hash) : null) : subject,
      fingerprint,
      nonce,
    );
    // Send the same neutral message for unknown addresses to avoid disclosing membership.
    try {
      await remote('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': cfg.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { name: 'KEKIP City', email: cfg.sender },
          to: [{ email }],
          subject: 'KEKIP City · ' + (reset ? 'Şifre yenileme' : 'E-posta doğrulama'),
          textContent:
            'Kodun ' +
            code +
            '. Bu kod 10 dakika boyunca yalnızca işlemi başlattığın tarayıcıda geçerlidir. Kimseyle paylaşma. İşlemi sen başlatmadıysan bu mesajı yok say.',
        }),
      });
    } catch {
      fail('E-posta gönderilemedi. Daha sonra tekrar dene.', 503);
    }
  }
  // The public callback cannot pass the same-origin /api guard. Bind state to
  // the initiating browser and redeem it exactly once before calling Google.
  app.get('/city/google/callback', async (req, res) => {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    try {
      const cfg = config(),
        proof = read(req);
      if (
        !cfg.google ||
        req.get('Host') !== new URL(cfg.url).host ||
        !proof ||
        typeof req.query.code !== 'string' ||
        typeof req.query.state !== 'string'
      )
        expired();
      const db = await database();
      const {
        rows: [state],
      } = await db.query(
        "DELETE FROM city_challenges WHERE digest=$1 AND purpose='state' AND fingerprint=$2 AND expires>now() RETURNING subject",
        [sha(proof), sha(req.query.state)],
      );
      if (!state) expired();
      const grant = await remote('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: cfg.id,
          client_secret: cfg.secret,
          redirect_uri: cfg.redirect_uri,
          code: req.query.code,
          grant_type: 'authorization_code',
          code_verifier: state.subject,
        }),
      });
      if (!grant.access_token) expired();
      const profile = await remote('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: 'Bearer ' + grant.access_token },
      });
      const email = address(profile.email);
      if (!email || profile.email_verified !== true || typeof profile.sub !== 'string' || !profile.sub)
        expired();
      // Google does not control third-party mailboxes. On first association
      // require a separate inbox challenge, even for a verified Google profile.
      if (
        !email.endsWith('@gmail.com') &&
        !profile.hd &&
        !(await db.query('SELECT 1 FROM city_identities WHERE google_sub=$1', [profile.sub])).rowCount
      ) {
        if (!cfg.mail) return res.redirect(303, '/welcome.html?google=mail');
        throttle(req, 'city:send:' + sha(email));
        await dispatch(db, req, res, cfg, email, false, profile.sub);
        return res.redirect(303, '/welcome.html?google=code');
      }
      await issue(db, req, res, 'verified', email, profile.sub);
      return res.redirect(303, '/welcome.html?google=ok');
    } catch {
      return res.redirect(303, '/welcome.html?google=error');
    }
  });
  let busy = 0;
  app.post('/api/city-id/:action', require('express').json({ limit: '3kb' }), async (req, res) => {
    try {
      safeRequest(req);
      const { action } = req.params,
        b = req.body || {},
        cfg = config();
      const google = cfg.google && req.get('Host') === new URL(cfg.url).host;
      if (action === 'config') return res.json({ google, mail: cfg.mail });
      const email = address(b.email),
        proof = read(req);
      throttle(req, 'city:' + action + ':' + sha(email || proof || random()));
      const db = await database();
      if (action === 'google' && google) {
        const state = random(),
          verifier = random();
        await issue(db, req, res, 'state', null, verifier, sha(state));
        const query = new URLSearchParams({
          client_id: cfg.id,
          redirect_uri: cfg.redirect_uri,
          response_type: 'code',
          scope: 'openid email',
          prompt: 'select_account',
          state,
          code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
          code_challenge_method: 'S256',
        });
        return res.json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + query });
      }
      if (action === 'send' && cfg.mail) {
        if (!email) fail('Geçerli bir e-posta adresi yaz.');
        const reset = b.reset === true;
        await dispatch(db, req, res, cfg, email, reset);
        return res.json({ sent: true });
      }
      if (!proof) expired();
      if (action === 'verify') {
        const {
          rows: [row],
        } = await db.query(
          "UPDATE city_challenges SET attempts=attempts+1 WHERE digest=$1 AND purpose IN ('verify','reset') AND expires>now() AND attempts<5 RETURNING *",
          [sha(proof)],
        );
        if (
          !row ||
          typeof b.code !== 'string' ||
          !/^\d{8}$/.test(b.code) ||
          row.fingerprint !== sha(proof + b.code)
        )
          expired();
        await transaction(db, async (c) => {
          if (!(await c.query('DELETE FROM city_challenges WHERE digest=$1', [sha(proof)])).rowCount)
            expired();
          if (row.purpose === 'reset') await issue(c, req, res, 'recover', row.email, null, row.subject);
          else await issue(c, req, res, 'verified', row.email, row.subject);
        });
        return res.json({ reset: row.purpose === 'reset' });
      }
      const {
        rows: [ticket],
      } = await db.query(
        "SELECT * FROM city_challenges WHERE digest=$1 AND purpose IN ('verified','recover') AND expires>now()",
        [sha(proof)],
      );
      if (!ticket) expired();
      async function consume(c) {
        if (
          !(await c.query('DELETE FROM city_challenges WHERE digest=$1 AND expires>now()', [ticket.digest]))
            .rowCount
        )
          expired();
      }
      const password = b.password,
        username = typeof b.username === 'string' ? b.username.trim().toLowerCase() : '';
      if (
        action !== 'resume' &&
        (typeof password !== 'string' || password.length < 10 || password.length > 128)
      )
        fail('Şifren 10–128 karakter olmalı.');
      if (busy >= 3) fail('Sunucu yoğun. Tekrar dene.', 429);
      busy++;
      try {
        if (action === 'reset' && ticket.purpose === 'recover') {
          const digest = await passwordHash(password);
          const id = await transaction(db, async (c) => {
            await consume(c);
            const {
              rows: [a],
            } = await c.query(
              'SELECT a.id,a.password_hash FROM city_identities i JOIN kekip_football_accounts a ON a.id=i.account_id WHERE i.email=$1 AND a.blocked_at IS NULL FOR UPDATE OF a',
              [ticket.email],
            );
            if (!a || sha(a.password_hash) !== ticket.fingerprint)
              fail('Bu adresle şifre yenilenemedi. Bağlı adresini kontrol et.');
            await c.query('UPDATE kekip_football_accounts SET password_hash=$2 WHERE id=$1', [a.id, digest]);
            await c.query('DELETE FROM kekip_football_sessions WHERE account_id=$1', [a.id]);
            await history.recordAccountEvent(c, a.id, 'password-change');
            return a.id;
          });
          options.disconnectAccount?.(id);
          set(req, res, '');
          return res.json({ reset: true });
        }
        if (ticket.purpose !== 'verified') expired();
        const { email: verified, subject } = ticket;
        const {
          rows: [identity],
        } = await db.query(
          'SELECT * FROM city_identities WHERE email=$1 OR google_sub=$2 ORDER BY (google_sub=$2) DESC NULLS LAST',
          [verified, subject],
        );
        if (identity && !identity.account_id) fail('Başvurun yönetici onayı bekliyor.', 403);
        if (action === 'resume' && (!subject || identity?.google_sub !== subject)) {
          if (identity && !subject) return res.json({ signIn: true });
          return res.json({ email: verified, existing: !!identity });
        }
        if (action === 'apply' || action === 'link') {
          if (email !== verified) fail('Doğrulanan adres değişti. Tekrar başla.', 409);
          if (!/^[a-z0-9_]{3,24}$/.test(username))
            fail('Kullanıcı adı için 3–24 İngilizce harf, rakam veya alt çizgi kullan.');
          throttle(req, username);
        }
        if (action === 'apply') {
          if (identity || adminNames().includes(username))
            fail('Bu adres veya kullanıcı adı kayıtlı. Mevcut hesabını kullan.', 409);
          const digest = await passwordHash(password);
          await transaction(db, async (c) => {
            await consume(c);
            if (
              (await c.query('SELECT 1 FROM kekip_football_accounts WHERE username=$1', [username])).rowCount
            )
              fail('Bu kullanıcı adı alınmış.', 409);
            await c.query('INSERT INTO kekip_registration_requests(username,password_hash) VALUES($1,$2)', [
              username,
              digest,
            ]);
            await c.query('INSERT INTO city_identities(email,username,google_sub) VALUES($1,$2,$3)', [
              verified,
              username,
              subject,
            ]);
          });
          set(req, res, '');
          return res.status(202).json({ status: 'pending' });
        }
        if (action !== 'resume' && action !== 'link') expired();
        const sid = crypto.randomBytes(24).toString('hex'),
          old = sessionToken(req);
        const user = await transaction(db, async (c) => {
          await consume(c);
          const {
            rows: [a],
          } = await c.query(
            'SELECT id,username,password_hash FROM kekip_football_accounts WHERE username=$1 AND blocked_at IS NULL FOR UPDATE',
            [action === 'link' ? username : identity.username],
          );
          if (!a || (identity && identity.account_id !== a.id)) fail('Hesap eşleştirilemedi.', 403);
          if (action === 'link') {
            if (!(await verifyPassword(password, a.password_hash))) fail('Hesap eşleştirilemedi.', 403);
            if (identity) {
              if (identity.google_sub || !subject) fail('Hesap zaten bağlı.');
              if (
                !(
                  await c.query(
                    'UPDATE city_identities SET google_sub=$1 WHERE account_id=$2 AND google_sub IS NULL',
                    [subject, a.id],
                  )
                ).rowCount
              )
                expired();
            } else
              await c.query(
                'INSERT INTO city_identities(email,username,google_sub,account_id) VALUES($1,$2,$3,$4)',
                [verified, username, subject, a.id],
              );
          }
          if (old) await c.query('DELETE FROM kekip_football_sessions WHERE token_hash=$1', [sha(old)]);
          await c.query(
            "INSERT INTO kekip_football_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '30 days')",
            [sha(sid), a.id],
          );
          await history.recordAccountEvent(c, a.id, 'login');
          return { username: a.username };
        });
        if (old) options.disconnectSession?.(old);
        cookie(res, req, sid, 2592000);
        clearLegacy(res, req);
        set(req, res, '');
        return res.json({ user });
      } finally {
        busy--;
      }
    } catch (e) {
      if (e.code === '23505') return res.status(409).json({ error: 'Bu ad veya adres zaten kullanılıyor.' });
      return res
        .status(e.status || 503)
        .json({ error: e.status ? e.message : 'Bağlantı kurulamadı. Lütfen tekrar dene.' });
    }
  });
}
module.exports = { attach, schema, address };
