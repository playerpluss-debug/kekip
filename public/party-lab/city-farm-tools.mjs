// Tools live in the avatar pass so the fingers, body and tool share depth.
// All temporary bone rotations are restored before the next City frame.
export function workshop(T) {
  const cache = new Map(),
    V = T.Vector3,
    Q = T.Quaternion;
  function build(key, tier = 0) {
    const token = key + ':' + tier;
    if (cache.has(token)) return cache.get(token);

    const group = new T.Group();
    const gold = 0xffbc51,
      wood = [0xb36135, 0x994834, 0x534059, 0x255875, 0x632451, 0x362058][tier],
      steel = [0x95b5da, 0xe78856, 0x84a0bc, 0xb8f4ff, 0xffc94c, 0xbbadff][tier],
      teal = tier ? steel : 0x26c1b6;
    function mesh(geometry, color, x = 0, y = 0, z = 0) {
      const m = new T.Mesh(
        geometry,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.52,
          metalness: color === gold || color === steel ? 0.36 : 0.03,
        }),
      );
      m.position.set(x, y, z);
      group.add(m);
      return m;
    }
    function tube(points, r, color) {
      return mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), 14, r, 8, false),
        color,
      );
    }
    const ring = (r, y, color) => {
      mesh(new T.TorusGeometry(r, 0.014, 7, 22), color, 0, y).rotation.x = Math.PI / 2;
    };
    if (key === 'farm_hoe') {
      mesh(new T.CylinderGeometry(0.029, 0.038, 1.03, 12), wood, 0, 0.28);
      for (let j = 0; j < 7; j++)
        mesh(
          new T.CylinderGeometry(0.036, 0.037, 0.036, 12),
          j % 2 ? 0x693150 : 0x864459,
          0,
          -0.17 + j * 0.046,
        );
      for (const h of [-0.187, 0.14, 0.69, 0.79])
        mesh(new T.CylinderGeometry(0.041, 0.041, 0.033, 12), gold, 0, h);
      const blade = new T.Shape();
      blade.moveTo(-0.048, 0);
      blade.bezierCurveTo(-0.05, 0.09, -0.133, 0.12, -0.157, 0.26);
      blade.quadraticCurveTo(0, 0.305, 0.157, 0.26);
      blade.bezierCurveTo(0.13, 0.12, 0.049, 0.09, 0.048, 0);
      blade.closePath();
      mesh(
        new T.ExtrudeGeometry(blade, {
          depth: 0.028,
          bevelThickness: 0.012,
          bevelSize: 0.009,
          bevelSegments: 2,
        }),
        steel,
        0,
        0.767,
      ).rotation.x = 1.87;
      tube(
        [
          [-0.146, 0.676, 0.254],
          [0, 0.666, 0.277],
          [0.146, 0.676, 0.254],
        ],
        0.012,
        0xeffaff,
      );
      mesh(new T.CylinderGeometry(0.065, 0.059, 0.11, 12), 0x483d63, 0, 0.745);
    } else if (key === 'farm_can') {
      const profile = [
        [0, -0.345],
        [0.152, -0.345],
        [0.182, -0.31],
        [0.175, -0.15],
        [0.146, -0.105],
        [0.126, -0.105],
        [0.123, -0.132],
        [0, -0.132],
      ];
      mesh(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          24,
        ),
        teal,
      );
      ring(0.17, -0.312, gold);
      ring(0.148, -0.104, gold);
      tube(
        [
          [0, -0.149, -0.147],
          [0, -0.026, -0.114],
          [0, 0, 0],
          [0, -0.026, 0.114],
          [0, -0.149, 0.147],
        ],
        0.021,
        gold,
      );
      tube(
        [
          [0, -0.14, -0.145],
          [0, -0.124, -0.269],
          [0, -0.23, -0.287],
          [0, -0.29, -0.137],
        ],
        0.022,
        0x227882,
      );
      tube(
        [
          [0, -0.273, 0.1],
          [0, -0.224, 0.236],
          [0, -0.034, 0.47],
        ],
        0.039,
        teal,
      );
      mesh(new T.CylinderGeometry(0.092, 0.04, 0.098, 14), gold, 0, -0.019, 0.487).rotation.x = 0.88;
      mesh(new T.CylinderGeometry(0.084, 0.084, 0.012, 14), steel, 0, 0.018, 0.53).rotation.x = 0.88;
      for (const side of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const petal = mesh(
            new T.SphereGeometry(0.025, 7, 5),
            0xffedaa,
            side * 0.176,
            -0.218 + 0.036 * Math.sin(j * 1.57),
            0.036 * Math.cos(j * 1.57),
          );
          petal.scale.x = 0.43;
        }
    } else {
      mesh(
        new T.LatheGeometry(
          [
            [0, -0.2],
            [0.098, -0.17],
            [0.11, -0.097],
            [0.045, -0.02],
            [0.077, 0.04],
          ].map((p) => new T.Vector2(...p)),
          12,
        ),
        0xd8955a,
      );
      ring(0.052, -0.018, gold);
    }
    if (tier) {
      const hoe = key === 'farm_hoe',
        jade = tier === 5 ? 0x66fbff : 0x26bca4;
      const gem = (x, y, z, r) => {
        const jewel = mesh(new T.OctahedronGeometry(r), jade, x, y, z);
        jewel.material.emissive.setHex(jade);
        jewel.material.emissiveIntensity = tier === 5 ? 0.66 : 0.15;
      };
      if (hoe) {
        // Forged socket, forked shoulder and a counterweight below the grip.
        tube(
          [
            [-0.1, 0.735, 0.12],
            [0, 0.62, 0],
            [0.1, 0.735, 0.12],
          ],
          0.018,
          gold,
        );
        mesh(new T.SphereGeometry(0.056, 12, 8), steel, 0, -0.218);
        if (tier >= 2)
          for (const side of [-1, 1]) {
            tube(
              [
                [side * 0.046, 0.74, 0],
                [side * 0.138, 0.736, 0.073],
                [side * (0.142 + tier * 0.019), 0.66, 0.247],
              ],
              0.029,
              steel,
            );
            if (tier >= 3)
              tube(
                [
                  [0, 0.46, 0],
                  [side * 0.093, 0.594, 0],
                  [side * 0.073, 0.746, 0.025],
                ],
                0.018,
                gold,
              );
          }
        if (tier >= 4) {
          for (const j of [-1, 0, 1]) gem(0.092 * j, 0.756, 0.101, 0.04);
          tube(
            [
              [-0.17, 0.66, 0.255],
              [0, 0.646, 0.296],
              [0.17, 0.66, 0.255],
            ],
            0.018,
            gold,
          );
        }
      } else {
        tube(
          [
            [0, -0.22, -0.165],
            [0, -0.08, -0.31],
            [0, 0.046, -0.21],
            [0, 0, -0.12],
          ],
          0.021,
          wood,
        );
        ring(0.182, -0.178, gold);
        if (tier >= 2) {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            tube(
              [
                [0.15 * Math.cos(a), -0.11, 0.15 * Math.sin(a)],
                [0.182 * Math.cos(a), -0.205, 0.182 * Math.sin(a)],
                [0.167 * Math.cos(a), -0.314, 0.167 * Math.sin(a)],
              ],
              0.011,
              wood,
            );
          }
        }
        if (tier >= 3)
          for (const side of [-1, 1]) {
            tube(
              [
                [side * 0.078, -0.255, 0.12],
                [side * 0.095, -0.16, 0.31],
                [side * 0.054, -0.064, 0.45],
              ],
              0.018,
              gold,
            );
            gem(side * 0.19, -0.215, 0, 0.068);
          }
        if (tier >= 4)
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5;
            mesh(
              new T.IcosahedronGeometry(0.035, 1),
              gold,
              0.102 * Math.cos(a),
              0.066 * Math.sin(a),
              0.51 - 0.08 * Math.sin(a),
            ).scale.x = 1.28;
          }
      }
      if (tier >= 3) {
        const wrap = Array.from({ length: 41 }, (_, i) => [
          0.042 * Math.cos(i * 0.6),
          0.17 + i * 0.006,
          0.042 * Math.sin(i * 0.6),
        ]);
        if (hoe) tube(wrap, 0.009, tier === 5 ? jade : gold);
        else ring(0.172, -0.288, jade);
      }
      if (tier === 5)
        for (const side of [-1, 1]) {
          const wing = new T.Shape();
          wing.moveTo(0, 0);
          wing.quadraticCurveTo(0.21, 0.03, 0.241, 0.259);
          wing.bezierCurveTo(0.12, 0.14, 0.03, 0.18, 0, 0);
          const m = mesh(
            new T.ExtrudeGeometry(wing, {
              depth: 0.02,
              bevelThickness: 0.008,
              bevelSize: 0.005,
              bevelSegments: 2,
            }),
            gold,
            side * (hoe ? 0.04 : 0.15),
            hoe ? 0.57 : -0.265,
            0,
          );
          m.scale.set(side * (hoe ? 1 : 0.6), 0.95, 1);
          gem(side * (hoe ? 0.165 : 0.24), hoe ? 0.69 : -0.14, 0.025, 0.049);
        }
    }
    cache.set(token, group);
    return group;
  }
  function render(scene, rig, pose, yaw, draw, camera, pixels) {
    if (!pose || !rig.model) return draw();
    const bone = (name) => rig.model.getObjectByName(name);
    const wrist = bone('wrist_R'),
      elbow = bone('elbow_R'),
      shoulder = bone('shoulder_R'),
      spine = bone('spine');
    if (!wrist || !elbow || !shoulder || !spine) return draw();
    const kind = pose.kind,
      hoe = pose.tool === 'farm_hoe',
      can = pose.tool === 'farm_can',
      t = pose.phase;
    const pulse = (center, span) => {
      const d = Math.min(1, Math.abs(t - center) / span);
      return (1 + Math.cos(Math.PI * d)) / 2;
    };
    const swing = kind === 'till' || kind === 'restore',
      lift = swing ? pulse(0.21, 0.21) : 0;
    const hit = swing ? pulse(0.52, 0.32) : 0,
      tip = kind === 'water' ? pulse(0.55, 0.44) : 0,
      dip = kind === 'fill' ? pulse(0.46, 0.45) : 0;
    const pluck = kind === 'harvest' ? pulse(0.41, 0.37) : 0,
      sow = kind === 'sow' ? pulse(0.49, 0.43) : 0;
    const bend = hit * 0.47 + dip * 0.63 + pluck * 0.71 + sow * 0.39;
    const sweep = pose.wide ? Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t) * 0.57 : 0;
    yaw += sweep;
    const front = new V(Math.sin(yaw), 0, Math.cos(yaw)),
      side = new V(Math.cos(yaw), 0, -Math.sin(yaw)),
      up = new V(0, 1, 0);
    const saved = [];
    function rotate(b, delta, weight = 1) {
      saved.push([b, b.quaternion.clone()]);
      const parent = b.parent.getWorldQuaternion(new Q());
      const local = parent.clone().invert().multiply(delta).multiply(parent).multiply(b.quaternion);
      b.quaternion.slerp(local, weight);
      b.updateMatrixWorld(true);
    }
    function aim(b, end, f, y, out, w) {
      const from = end.getWorldPosition(new V()).sub(b.getWorldPosition(new V())).normalize();
      const to = front
        .clone()
        .multiplyScalar(f)
        .addScaledVector(up, y)
        .addScaledVector(side, out)
        .normalize();
      rotate(b, new Q().setFromUnitVectors(from, to), w);
    }
    let held;
    try {
      rig.avatar.updateMatrixWorld(true);
      rotate(spine, new Q().setFromAxisAngle(side, bend - lift * 0.13 + Math.abs(sweep) * 0.16));
      const reach = hit + dip + pluck + sow + tip;
      const weight = kind === 'harvest' ? Math.sin(t * Math.PI) : 1;
      aim(
        shoulder,
        elbow,
        0.32 + lift * 0.62 + reach * 0.62,
        -0.86 + lift * 1.61 + tip * 0.65,
        kind === 'sow' ? 0.13 * Math.sin(t * 9) : -0.19,
        weight,
      );
      aim(elbow, wrist, 0.88, -0.25 + lift + tip * 0.55 - 0.46 * reach + pluck * 0.33, 0.18, weight);
      if (kind && bone('elbow_L') && bone('wrist_L')) {
        const assist = Math.sin(Math.PI * t);
        aim(bone('shoulder_L'), bone('elbow_L'), 0.58, -0.76 + lift, 0.18, assist);
        aim(bone('elbow_L'), bone('wrist_L'), 0.84, 0.09 - bend, -0.39, assist);
      }
      if (hoe || can || pose.tool?.startsWith('seed_')) {
        const type = hoe || can ? pose.tool : 'packet';
        held = build(type, pose.tier || 0);
        const pivot = wrist.getWorldPosition(new V());
        const hand = bone('hand_R');
        if (hand) pivot.lerp(hand.getWorldPosition(new V()), 0.75);
        else pivot.addScaledVector(pivot.clone().sub(elbow.getWorldPosition(new V())).normalize(), 0.074);
        held.position.copy(pivot);
        held.rotation.set(
          hoe ? 0.93 - lift * 0.98 + hit * 1.49 : can ? tip * 0.98 - dip * 0.74 : sow * 1.58,
          yaw + (can ? 0.9 : hoe ? 0.68 : 0) * (1 - Math.min(1, tip + dip + hit + lift)),
          hoe ? -0.21 : 0,
          'YXZ',
        );
        scene.add(held);
        if (can && pose.nozzle) {
          // Map the projected spout into the island's 48 × 24 isometric basis.
          const point = held.localToWorld(new V(0, 0.018, 0.53));
          const h = Math.max(0.14, point.y * 0.74);
          const ground = new V().project(camera);
          point.project(camera);
          const lateral = (point.x * pixels) / 192;
          const depth = (((ground.y - point.y) * pixels) / 2 + h * 48 * Math.sqrt(1.5)) / 48;
          Object.assign(pose.nozzle, { x: depth + lateral, y: depth - lateral, h });
        }
      }
      return draw();
    } finally {
      held?.removeFromParent();
      for (const [b, q] of saved) b.quaternion.copy(q);
      rig.avatar.updateMatrixWorld(true);
    }
  }
  return {
    render,
    build,
    dispose() {
      for (const group of cache.values())
        group.traverse((o) => {
          o.material?.dispose();
          o.geometry?.dispose();
        });
      cache.clear();
    },
  };
}
