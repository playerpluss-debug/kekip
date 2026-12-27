const test = require("node:test");
const assert = require("node:assert/strict");

for (const fire of [0, 1]) {
  test("Independent cameras through the entire pier, fire seat " + fire, async () => {
    const { world, tick, camera, follow } = await import("../public/element/v5/world.mjs");
    const { story } = await import("../public/element/v5/story.mjs");
    const { pilot } = await import("./iskele-pilot.mjs");
    const s = story(world(), fire);
    const rigs = s.players.map(camera);
    const visited = new Set();
    for (let frame = 0; frame < 42000; frame++) {
      tick(s, [pilot(s, 0), pilot(s, 1)]);
      visited.add(s.tale.chapter);
      for (const [i, rig] of rigs.entries()) {
        const player = s.players[i];
        // Rotate only one view, periodically returning it behind that player.
        const turn = i === fire && frame % 300 < 145 ? 1 : 0;
        follow(rig, player, s.solids, turn, i === fire && frame % 300 === 175);
        if (i !== fire) assert.equal(rig.yaw, 0);
        assert.equal(rig.scene, player.scene);
        assert.ok(rig.d > 0 && rig.d <= 5.3);
        assert.ok(rig.eye.every(Number.isFinite) && rig.target.every(Number.isFinite));
        assert.ok(Math.hypot(...rig.eye.map((v, j) => v - rig.target[j])) > 0.05);
      }
      if (s.tale.chapter === 7) break;
    }
    assert.deepEqual([...visited], [0, 1, 2, 3, 4, 5, 6, 7]);
  });
}
