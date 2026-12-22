const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../public/element/engine");
const Story = require("../public/element/story");
const drive = require("./forest-pilot.cjs");
const step = (s, keys = [0, 0]) => Story.step(s, keys, E.tick);
const clone = (s) => JSON.parse(JSON.stringify(s));
const plain = ({ story, ...physics }) => physics;

test("Seven original scenes and guardian entrance, full routes, three modes and identical playable ticks with unanimous skip", () => {
  for (const id of [0, 1])
    for (const mode of [0, 1, 2]) {
      const play = (skip) => {
        let s = Story.start(E.start(id, mode)),
          keys,
          lines = new Set(),
          lastCut = null,
          held,
          observed = [];
        for (let j = 0; j < 20000 && !s.won; j++) {
          const r = s.story;
          if (r.cut) {
            if (lastCut !== r.cut) {
              lastCut = r.cut;
              held = JSON.stringify(plain(s));
              observed.push(lastCut);
              assert.equal(r.votes, 0);
            }
            const cue = Story.read(s);
            assert.ok(cue?.line[1]);
            lines.add(lastCut + cue.index);
            if (skip) {
              Story.vote(s, 1, lastCut);
              Story.vote(s, 0, lastCut);
            }
            if (r.age === 75) s = clone(s);
            step(s, [31, 31]);
            if (s.story.cut) assert.equal(JSON.stringify(plain(s)), held);
            continue;
          }
          if (s.t % 3 === 0) keys = [drive(s, 0), drive(s, 1)];
          step(s, keys);
        }
        assert.ok(s.won);
        assert.deepEqual(
          observed,
          id
            ? ["rain", "truth", "vigil", "dawn"]
            : ["call", "gate", "mural", "pact"],
        );
        assert.deepEqual(s.story.done, observed);
        if (!skip)
          assert.equal(
            lines.size,
            observed.reduce((n, k) => n + Story.films[k].length, 0),
          );
        assert.equal(new Set(s.story.heard).size, s.story.heard.length);
        assert.equal(s.story.checkpoint, 10 * id + 4);
        return plain(s);
      };
      assert.deepEqual(clone(play(false)), clone(play(true)));
    }
});
test("A duplicate or stale vote cannot skip, a reconnect retains the right cue", () => {
  const s = Story.start(E.start(0));
  Story.vote(s, 0, "call");
  Story.vote(s, 0, "call");
  Story.vote(s, 1, "gate");
  for (let i = 0; i < 235; i++) step(s, [16, 16]);
  const back = clone(s);
  assert.equal(s.t, 0);
  assert.equal(back.story.votes, 1);
  assert.deepEqual(Story.read(back), Story.read(s));
  Story.vote(back, 1, "call");
  step(back);
  assert.equal(back.story.cut, null);
  step(back);
  assert.equal(back.t, 1);
});
test("A rescue queues one exchange; falling and respawning preserve checkpoint and scene history", () => {
  const s = Story.start(E.start(0));
  for (const i of [0, 1]) Story.vote(s, i, "call");
  step(s);
  s.p[0].x = 2.8;
  s.p[1].x = 3.65;
  step(s);
  s.p[1].down = 120;
  s.p[1].y = -0.5;
  step(s, [8, 0]);
  for (let j = 0; j < 60; j++) step(s);
  assert.equal(s.story.say, "rescue0");
  s.p[0].down = 2;
  step(s);
  step(s);
  assert.equal(s.deaths, 1);
  assert.deepEqual(s.story.done, ["call"]);
  assert.equal(s.story.say, "rescue0");
  assert.equal(s.story.heard.filter((k) => k === "rescue0").length, 1);
});
test("Other worlds keep bare engine state", () => {
  for (let id = 2; id < 12; id++) {
    const p = E.start(id),
      s = Story.start(E.start(id));
    for (let i = 0; i < 100; i++) {
      step(s, [18, 17]);
      E.tick(p, [18, 17]);
    }
    assert.deepEqual(s, p);
  }
});
