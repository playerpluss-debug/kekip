'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { address } = require('../city-identity');
const wardrobe = require('../wardrobe');
test('verified addresses and aliases', () => {
  assert.equal(address(' A.b+city@googlemail.com '), 'ab@gmail.com');
  assert.equal(address('Ada+city@Example.org'), 'ada+city@example.org');
  assert.equal(address('ada@example.org\nBcc: x@example.org'), '');
});
test('only valid starter looks for both City characters', () => {
  for (const character of ['gece', 'golge']) {
    const eligible = wardrobe
      .collection(character)
      .items.filter((i) => i.onboardingEligible && !i.chestOnly)
      .map((i) => i.id);
    const look = wardrobe.validate(character, require('../city-starter')(character), eligible);
    assert.equal(look.character, character);
  }
  assert.throws(() => require('../city-starter')('unknown'));
});
// Opt-in only, with a disposable PostgreSQL instance. No external calls.
test(
  'approval, verified registration, login, replay, linking, OAuth and session revocation',
  { skip: !process.env.CITY_TEST_DATABASE },
  async (t) => {
    const crypto = require('node:crypto'),
      express = require('express'),
      accounts = require('../accounts');
    const suffix = crypto.randomBytes(5).toString('hex'),
      admin = 'admin' + suffix,
      name = 'city' + suffix;
    const password = 'sample-password',
      email = name + '@gmail.com',
      adminKey = crypto.randomBytes(32).toString('hex');
    Object.assign(process.env, {
      DATABASE_URL: process.env.CITY_TEST_DATABASE,
      KEKIP_ADMIN_USERNAMES: admin,
      KEKIP_ADMIN_KEY: adminKey,
      CITY_PUBLIC_URL: 'https://localhost',
      GOOGLE_CLIENT_ID: 'test',
      GOOGLE_CLIENT_SECRET: 'test',
      CITY_MAIL_FROM: 'test@example.org',
      BREVO_API_KEY: 'test',
    });
    const app = express();
    app.use((req, res, next) => {
      req.headers.host = 'localhost';
      next();
    });
    accounts.attachAccounts(app);
    const db = await accounts.database();
    const server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');
    const realFetch = global.fetch;
    t.after(async () => {
      global.fetch = realFetch;
      server.close();
      await db.end();
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    let code,
      googleProfile = { email, email_verified: true, sub: suffix };
    global.fetch = async (url, args) => {
      if (url === 'https://api.brevo.com/v3/smtp/email') {
        code = JSON.parse(args.body).textContent.match(/\d{8}/)[0];
        return Response.json({});
      }
      if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'test' });
      if (url === 'https://openidconnect.googleapis.com/v1/userinfo') return Response.json(googleProfile);
      throw Error('Unexpected request');
    };
    const jar = {};
    async function request(path, data = {}, status = 200) {
      const callback = path.startsWith('/city/google/');
      const r = await realFetch(origin + (callback ? path : '/api/' + path), {
        method: callback ? 'GET' : 'POST',
        redirect: 'manual',
        headers: {
          cookie: Object.entries(jar)
            .map((pair) => pair.join('='))
            .join('; '),
          'content-type': 'application/json',
        },
        body: callback ? undefined : JSON.stringify(data),
      });
      for (const item of r.headers.getSetCookie()) {
        const [k, v] = item.split(';')[0].split('=');
        jar[k] = v;
      }
      const result = callback ? r.headers.get('location') : await r.json();
      assert.equal(r.status, status, path + ' ' + JSON.stringify(result));
      return result;
    }
    const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
    await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$1,$2)', [
      admin,
      await accounts.passwordHash(password),
    ]);
    await db.query("INSERT INTO kekip_football_sessions VALUES($1,$2,now()+interval '1 hour')", [
      hash('a'.repeat(48)),
      admin,
    ]);
    await request('city-id/send', { email });
    const original = jar.city_proof;
    await request('city-id/verify', { code: '00000000' }, 400);
    await request('city-id/verify', { code });
    const ticket = jar.city_proof;
    jar.city_proof = original;
    await request('city-id/verify', { code }, 400);
    jar.city_proof = ticket;
    await request('city-id/apply', { email, username: name, password }, 202);
    jar.city_proof = ticket;
    await request('city-id/apply', { email, username: name + '2', password }, 400);
    await request('account/login', { username: email, password }, 403);
    jar.kekip_session = 'a'.repeat(48);
    await request('account/admin-registration-approve', { adminKey, username: name });
    jar.kekip_session = '';
    await request('account/login', { username: email, password });
    assert.equal((await request('account/me')).user.onboarded, false);
    await request(
      'account/onboarding-complete',
      { username: name, character: 'bogus', cityStarter: true },
      400,
    );
    await request('account/onboarding-complete', { username: name, character: 'golge', cityStarter: true });
    assert.ok(
      (await request('account/onboarding-complete', { username: name, character: 'gece', cityStarter: true }))
        .alreadyCompleted,
    );
    assert.equal((await request('account/avatar')).appearance.character, 'golge');
    assert.equal(
      (await request('account/home-wardrobe-read', { character: 'golge' })).look.hair.style,
      'naturalLayers',
    );
    const old = jar.kekip_session;
    await request('city-id/send', { email, reset: true });
    await request('city-id/verify', { code });
    await request('city-id/reset', { password: password + '2' });
    jar.kekip_session = old;
    assert.equal((await request('account/me')).user, null);
    await request('account/login', { username: name, password }, 401);
    await request('account/login', { username: name, password: password + '2' });
    assert.ok((await request('account/me')).user.onboarded);
    async function google(outcome = 'ok') {
      const auth = new URL((await request('city-id/google')).url);
      const state = auth.searchParams.get('state');
      assert.equal(auth.searchParams.get('code_challenge_method'), 'S256');
      const cb = '/city/google/callback?code=sample&state=';
      assert.equal(await request(cb + 'invalid', {}, 303), '/welcome.html?google=error');
      assert.equal(await request(cb + state, {}, 303), '/welcome.html?google=' + outcome);
    }
    await google();
    assert.ok((await request('city-id/resume')).existing);
    await request('city-id/link', { email, username: name, password }, 403);
    await request('city-id/link', { email, username: name, password: password + '2' });
    await google();
    assert.equal((await request('city-id/resume')).user.username, name);
    // A different Google identity must not take over a verified address.
    googleProfile = { ...googleProfile, sub: suffix + 'other' };
    await google();
    assert.equal((await request('city-id/resume')).user, undefined);
    await request('city-id/apply', { email, username: 'other' + suffix, password }, 409);
    // A third-party address requires fresh mailbox proof.
    googleProfile = { ...googleProfile, email: suffix + '@example.org' };
    await google('code');
    await request('city-id/verify', { code });
    const verified = await request('city-id/resume');
    assert.equal(verified.email, googleProfile.email);
    assert.equal(verified.existing, false);
  },
);
