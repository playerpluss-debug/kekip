const { test } = require("node:test");
const assert = require("node:assert/strict");
const { world, tick } = require("../public/element/v5/world.mjs");
const { story } = require("../public/element/v5/story.mjs");
const { pilot } = require("./tide-pilot.mjs");
const {
  sceneCue,
  tracks,
  bank,
  effects,
} = require("../public/element/v5/soundings.mjs");
const { logbook } = require("../public/element/v5/logbook.mjs");
for (const fire of [0, 1])
  test(
    "Kopuk Halat score follows actual keeper and ends on victory " + fire,
    () => {
      const s = story(world(), 4 + fire);
      s.singleChapter = true;
      const states = new Set();
      for (let n = 0; n < 8000 && !s.tale.finished; n++) {
        states.add(sceneCue(s.tale));
        tick(s, [pilot(s, 0), pilot(s, 1)]);
      }
      states.add(sceneCue(s.tale));
      assert.ok(s.tale.finished);
      assert.deepEqual(
        [...states].sort((a, b) => a - b),
        [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
      );
      assert.equal(tracks.length, 18);
      assert.ok(logbook(s.tale, s.t).join(" ").includes("Birlikte çekiş · 2"));
    },
  );
test("all local cues have files and provenance", () => {
  const fs = require("node:fs");
  for (const v of Object.values(effects)) {
    const a = bank[v];
    assert.ok(a.author && a.license);
    assert.ok(
      fs.statSync(
        __dirname +
          "/../public/" +
          (a.source ? "party-lab/kekipoly-audio/" : "element/v5/") +
          a.file,
      ).size > 0,
    );
  }
});
