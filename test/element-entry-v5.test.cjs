const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const entry = require("../element-entry");
const server = fs.readFileSync("server.js", "utf8");

test("City accepts only the current Element entry", async () => {
  const { games, hiddenCityGames, gameSceneHref } =
    await import("../public/party-lab/game-center-games.mjs");
  assert.equal(games.some((g) => g.id === "element"), false);
  const card = hiddenCityGames.find((g) => g.id === "element");
  assert.equal(card.scene, "/element/v5/index.html");
  assert.equal(gameSceneHref(card), null);
  assert.equal(gameSceneHref({ ...card, scene: "/element/index.html" }), null);
  const html = fs.readFileSync("public" + card.scene, "utf8");
  assert.match(html, /Kopuk Halat/);
  assert.doesNotMatch(html, /Köklerin Kalbi|Göğe Asılı Bahçe|İlk rota/);
  assert.match(html, /play\.mjs/);
  assert.ok(fs.existsSync("public" + card.cover));
});
test("retired client and socket cannot launch", () => {
  assert.match(server, /require\('\.\/element-v5-live'\)/);
  assert.doesNotMatch(server, /require\('\.\/element-live'\)/);
  for (const file of [
    "element-live.js",
    "public/element/index.html",
    "public/element/game.mjs",
    "public/element/engine.js",
  ])
    assert.equal(fs.existsSync(file), false, file);
});
test("old bookmarks go to the protected V5 page, never a redirect loop", async () => {
  assert.match(server, /if\(elementEntry\(pathname,res\)\)return/);
  for (const url of [
    "/element",
    "/element/",
    "/element/index.html",
    "/element/v5",
    "/element/v5/",
    "/element/v5/index.html",
    "/element/v5/play.mjs",
    "/element/cover.svg",
  ]) {
    let target = null;
    const redirected = entry(url, {
      set(k, v) {
        assert.equal(v, "no-store");
        return this;
      },
      redirect(code, dest) {
        assert.equal(code, 302);
        target = dest;
      },
    });
    const legacy = [
      "/element",
      "/element/",
      "/element/index.html",
      "/element/v5",
    ].includes(url);
    assert.equal(redirected, legacy);
    assert.equal(target, legacy ? "/element/v5/" : null);
  }
});
