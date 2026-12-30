const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
const { inlet } = require("../public/element/v5/inlet.mjs");

for (const low of [true, false]) {
  test("Mill paddles turn outside the work decks, low=" + low, () => {
    const scene = new T.Scene();
    const animate = inlet(scene, low);
    const group = scene.children[0];
    const [structure, windows] = group.children;
    const original = structure.instanceMatrix.array.slice();
    const matrix = new T.Matrix4(), box = new T.Box3();
    for (const time of [0, 1, 2, 3, 4, 5]) {
      animate(true, time, null);
      for (const mesh of [structure, windows]) {
        mesh.geometry.computeBoundingBox();
        for (let j = 0; j < mesh.count; j++) {
          mesh.getMatrixAt(j, matrix);
          assert.ok(matrix.elements.every(Number.isFinite));
          box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
          for (const [x,z,w,d] of [[0,11,14,14],[-10,11,6,5],[0,-9,15,14],[0,1,6,6]]) {
            assert.ok(box.max.x < x-w/2 || box.min.x > x+w/2 ||
              box.max.z < z-d/2 || box.min.z > z+d/2, JSON.stringify({j,x,z,box}));
          }
        }
      }
    }
    assert.notDeepEqual(original, structure.instanceMatrix.array);
    assert.equal(structure.instanceMatrix.updateRanges.length, 4);
    animate(false, 6, null);
    assert.equal(group.visible, false);
  });
}
