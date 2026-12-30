const { test } = require("node:test");
const assert = require("node:assert/strict");
const { world, tick } = require("../public/element/v5/world.mjs");
const { story } = require("../public/element/v5/story.mjs");
const { keyboard } = require("../public/element/v5/keys.mjs");
const { pilot } = require("./tide-pilot.mjs");

function start(role) {
  const s = story(world(), 4 + role);
  s.singleChapter = true;
  return s;
}
function advance(s, check) {
  for (let n = 0; n < 8000; n++) {
    if (check(s.tale.dock)) return;
    tick(s, [pilot(s,0), pilot(s,1)]);
  }
  assert.fail(String(check));
}

for (const role of [0, 1]) {
  test("held forward through brake, latch and descent, fire " + role, () => {
    const s = start(role);
    advance(s, d => d.sluice?.stage === "pump" && d.sluice.rise > 55);
    const g = s.tale.dock.sluice;
    for (let n=0; n<200 && g.stage==="pump"; n++) {
      const k = [pilot(s,0),pilot(s,1)];
      for (const v of k) v.z = -1;
      tick(s,k);
      assert.ok(s.players.every(p=>p.floor));
    }
    assert.equal(g.stage, "push");
    const el = new EventTarget(), keys = keyboard(el);
    const button = (code, type="keydown") =>
      el.dispatchEvent(Object.assign(new Event(type), {code}));
    const run = n => {
      while (n--) {
        tick(s,[0,1].map(seat=>keys.read({seat,yaw:0})));
        for (const p of s.players) {
          assert.ok(p.floor);
          assert.equal(p.deaths,0);
          assert.ok(!p.ride);
        }
      }
    };
    button("KeyW");
    button("ArrowUp");
    run(15);
    assert.equal(g.slide,0);
    button(role ? "KeyL" : "KeyF");
    run(180);
    assert.equal(g.stage,"catch");
    assert.equal(s.players[role].y,2.4);
    assert.equal(s.players[1-role].y,1.4);
    button(role ? "KeyF" : "KeyL");
    run(100);
    assert.equal(g.stage,"done");
    assert.ok(s.players.every(p=>p.y===0));
    keys.clear();
    run(1);
    const z = s.players[0].z;
    button("KeyW");
    run(6);
    assert.ok(s.players[0].z < z);
    keys.dispose();
  });

  test("holding direction while turning the upper wheel does not walk off the gallery, fire " + role, () => {
    const s = start(role);
    advance(s, d=>d.gallery?.rotation>5);
    for(let n=0;n<150;n++){
      const k=[{},{}];
      k[role]={use:true,z:-1};
      tick(s,k);
      assert.ok(s.players[role].floor?.startsWith("tower"));
    }
    assert.equal(s.tale.dock.gallery.phase,"wash");
  });

  for (const period of [1,2,3,4,5,6,8,10]) {
    test("single chapter, fire "+role+", input every "+period+" ticks", () => {
      const s = start(role), phases = new Set();
      let keys;
      for(let n=0;n<12000 && !s.tale.finished;n++){
        if(n%period===0) keys=[pilot(s,0),pilot(s,1)];
        tick(s,keys);
        for(const k of keys) k.press=k.jump=k.swap=k.dash=false;
        const a=s.tale;
        phases.add(a.dock.sluice?.stage);
        phases.add(a.dock.gallery?.phase);
        phases.add(a.skiff?.prism?.keeper.phase);
      }
      for(const name of ["pump","push","catch","return","stairs","wash","match","dry","cross","swing","hook","brake","wave","align","pull","free"])
        assert.ok(phases.has(name), name);
      assert.ok(s.tale.finished);
      assert.equal(s.tale.chapter,12);
      assert.equal(s.tale.dock.pins,2);
      assert.equal(s.tale.dock.relay.round,3);
      assert.equal(s.tale.falls,0);
    });
  }
}

test("seized winch never tells the fire player to keep heating", () => {
  const {beaconState} = require("../public/element/v5/beacon.mjs");
  const s = start(0);
  s.tale.age = 120;
  s.players.forEach((p,i)=>Object.assign(p,{x:i?-3:3,z:10,floor:"jetty"}));
  for(let n=0;n<60;n++) tick(s,[{use:true},{}]);
  assert.equal(s.tale.dock.winch.jammed,true);
  assert.match(beaconState(s.tale,s.players,0).action,/F bırak/);
  assert.match(beaconState(s.tale,s.players,1).action,/L tut/);
  for(let n=0;n<24;n++) tick(s,[{},{use:true}]);
  assert.equal(s.tale.dock.winch.jammed,false);
});
