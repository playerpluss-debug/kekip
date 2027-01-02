'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
// Opt-in only, with a disposable PostgreSQL instance. No external calls.
test(
  'Classic registration, approval, starter outfit, wardrobe save and login',
  { skip: !process.env.CITY_TEST_DATABASE },
  async (t) => {
    const crypto = require('node:crypto'),
      express = require('express'),
      accounts = require('../accounts');
    const suffix = crypto.randomBytes(5).toString('hex'),
      admin = 'admin' + suffix,
      name = 'city' + suffix;
    const password = 'sample-password',
      adminKey = crypto.randomBytes(32).toString('hex');
    Object.assign(process.env, {
      DATABASE_URL: process.env.CITY_TEST_DATABASE,
      KEKIP_ADMIN_USERNAMES: admin,
      KEKIP_ADMIN_KEY: adminKey,
      CITY_PUBLIC_URL: 'https://localhost',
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
      server.close();
      await db.end();
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const adminSession=crypto.randomBytes(24).toString('hex');
    const jar = {};
    async function request(path, data = {}, status = 200) {
      const r = await realFetch(origin + '/api/' + path, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          cookie: Object.entries(jar)
            .map((pair) => pair.join('='))
            .join('; '),
          'content-type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      for (const item of r.headers.getSetCookie()) {
        const [k, v] = item.split(';')[0].split('=');
        jar[k] = v;
      }
      const result = await r.json();
      assert.equal(r.status, status, path + ' ' + JSON.stringify(result));
      return result;
    }
    const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');
    await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$1,$2)', [
      admin,
      await accounts.passwordHash(password),
    ]);
    await db.query("INSERT INTO kekip_football_sessions VALUES($1,$2,now()+interval '1 hour')", [
      hash(adminSession),
      admin,
    ]);
    await request('account/register',{username:name,password},202);
    jar.kekip_session = adminSession;
    await request('account/admin-registration-approve', { adminKey, username: name });
    jar.kekip_session = '';
    await request('account/login', { username: name, password });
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
    const saved=await request('account/home-wardrobe-read',{character:'golge'});
    await request('account/home-wardrobe-save',{username:name,character:'golge',look:saved.look});
    await request('account/logout');
    await request('account/login',{username:name,password});
    assert.deepEqual((await request('account/home-wardrobe-read',{character:'golge'})).look,saved.look);
  }
);
