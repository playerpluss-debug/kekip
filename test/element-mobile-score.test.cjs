const { test } = require("node:test");
const assert = require("node:assert/strict");
const { world, tick } = require("../public/element/v5/world.mjs");
const { story } = require("../public/element/v5/story.mjs");
const { scoreDirector } = require("../public/element/v5/soundings.mjs");
const { pilot } = require("./tide-pilot.mjs");

for (const mode of [4,5]) for (const seat of [0,1]) {
  for(const delay of [15,24]) test("Input lag "+delay+" ticks, mode "+mode+" seat "+seat, () => {
    const s = story(world(),mode), queue = [];
    s.singleChapter = true;
    while (!s.tale.finished && s.t < 18000) {
      const keys = [pilot(s,0),pilot(s,1)];
      if(delay === 15 || (s.tale.dock.relay && !s.tale.dock.lit)){
        queue.push(keys[seat]);
        keys[seat] = queue.length > delay ? queue.shift() : {};
      }
      tick(s, keys);
    }
    assert.equal(s.tale.dock.relay.round,3);
    assert.ok(s.tale.finished);
  });
}
test("Brief lever contact, retries and stale snapshots do not restart music",()=>{
  const score = scoreDirector();
  const a = {age:120,dock:{winch:{active:0}}};
  assert.equal(score(a),3);
  a.age=520;
  a.dock.winch.active=3;
  assert.equal(score(a),3);
  a.age+=35;
  assert.equal(score(a),3);
  a.dock.winch.active=0;
  assert.equal(score(a),3);
  a.dock.winch.active=3;
  score(a);
  a.age+=36;
  assert.equal(score(a),4);
  a.dock.winch.open=true;
  a.age+=400;
  assert.equal(score(a),4);
  assert.equal(score({...a,age:12}),4);
  assert.equal(score({...a,finished:true}),17);
});
test("Fast play does not start a rescue cue immediately before daylight",()=>{
  const score=scoreDirector(),keeper={phase:"align"};
  const a={age:100,skiff:{prism:{keeper,open:0}}};
  assert.equal(score(a),13);
  keeper.phase="pull"; a.age+=500;
  assert.equal(score(a),13);
  a.age+=60;
  assert.equal(score(a),13);
  keeper.phase="free";
  assert.equal(score(a),15);
  a.skiff.prism.open=50; a.age+=50;
  assert.equal(score(a),15);
});
