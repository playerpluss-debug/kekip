import { sculpt } from './crown-workshop.mjs';
// Local coordinates within each reserved landmark. The road faces negative Z.
const brass = 0xeab04b,
  wood = 0x884e43,
  silk = 0xffedcd,
  slate = 0x41304a;
export function marvel(T, k, group, geometry, material, animated) {
  function piece(build, glow = 0) {
    const mesh = new T.Mesh(
      geometry(sculpt(T, build)),
      material(0xffffff, { vertexColors: true, roughness: 0.58, emissive: glow, emissiveIntensity: 0.38 }),
    );
    group.add(mesh);
    return mesh;
  }
  const sides = [-1, 1];
  switch (k) {
    case 0: {
      // Ropewalk, bollards and a working harbour crane.
      piece(({ box, drum, cord, hoop }) => {
        for (let i = 0; i < 13; i++)
          box(i % 2 ? 0xd68a51 : 0xb06746, 1.24, 0.31, i * 0.19 - 1.14, 0.68, 0.1, 0.18);
        for (const x of [0.98, 1.52])
          for (const z of [-1, 0, 1]) {
            drum(wood, x, 0.32, z, 0.115, 0.72, 0.115);
            drum(silk, x, 0.62, z, 0.14, 0.05, 0.14);
          }
        cord(
          silk,
          0.026,
          [1.52, 0.6, -1],
          [1.52, 0.46, -0.5],
          [1.52, 0.6, 0],
          [1.52, 0.46, 0.5],
          [1.52, 0.6, 1],
        );
        box(wood, 1.25, 1.04, 0.52, 0.14, 1.45, 0.14);
        box(brass, 1.25, 1.6, 0.04, 0.12, 0.13, 1.4, 0, 0.18);
        hoop(slate, 1.25, 1.62, -0.56, 0.23, 0.23, 0.23, 0, 0, 1.57);
        drum(slate, 1.25, 1.34, -0.56, 0.035, 0.55, 0.035);
      });
      const crate = piece(({ box }) => {
        box(wood, 0, 0, 0, 0.36);
        for (const x of [-0.12, 0.12]) box(brass, x, 0, 0, 0.04, 0.384, 0.384);
      });
      animated.push((t) => {
        crate.position.set(1.25, 0.91 + 0.08 * Math.sin(t * 2), -0.56);
        crate.rotation.y = 0.14 * Math.sin(t);
      });
      break;
    }
    case 1: {
      piece(({ drum, cone, box, cord, egg }) => {
        drum(wood, 0, 1.76, 0, 2.06, 0.14, 2.06);
        for (let i = 0; i < 18; i++) {
          const a = i * 0.34;
          box(
            i % 2 ? 0xcd809e : 0xf6c884,
            0.84 * Math.sin(a),
            0.1 + i * 0.095,
            -0.84 * Math.cos(a),
            0.41,
            0.085,
            0.36,
            0,
            0,
            -a,
          );
          if (i % 3 === 0)
            cord(
              0x5f4167,
              0.074,
              [0.04, 0.34, 0],
              [0.43 * Math.sin(a), 0.16, -0.43 * Math.cos(a)],
              [1.48 * Math.sin(a), 0.08, -1.48 * Math.cos(a)],
            );
        }
        for (const s of sides) {
          const x = 0.77 * s;
          drum(0x9465b1, x, 2.12, -0.56, 0.61, 0.66, 0.61);
          cone(0xe36da8, x, 2.7, -0.56, 0.92, 0.66, 0.92);
          egg(0xffdb70, x, 2.12, -0.85, 0.22, 0.35, 0.11);
        }
      });
      const wisps = piece(({ gem }) => {
        for (let i = 0; i < 7; i++)
          gem(
            0x71fff0,
            1.38 * Math.sin(i * 0.897),
            0.15 * Math.sin(i * 4),
            1.38 * Math.cos(i * 0.897),
            0.105,
            0.23,
            0.105,
          );
      }, 0x39cebc);
      animated.push((t) => {
        wisps.rotation.y = t * 0.6;
        wisps.position.y = 1.36 + 0.22 * Math.sin(2 * t);
      });
      break;
    }
    case 2: {
      piece(({ cord, cone, egg }) => {
        egg(0x18466d, 0, 0.45, -1.36, 1.31, 1.5, 0.38);
        cord(
          0x88c8ee,
          0.18,
          [-0.79, 0, -1.4],
          [-0.62, 0.85, -1.4],
          [0, 1.35, -1.4],
          [0.62, 0.85, -1.4],
          [0.79, 0, -1.4],
        );
        for (let i = -4; i <= 4; i++) {
          const y = 1.34 - 0.028 * i * i;
          cone(0xd4ffff, i * 0.145, y - 0.16, -1.58, 0.17, 0.42 + 0.23 * Math.cos(i * 4), 0.16, Math.PI);
          cord(
            i % 2 ? 0x82ddfa : 0xf6ffff,
            0.078,
            [i * 0.126, 1.84, -0.47],
            [i * 0.128, 1.58, -1.08],
            [i * 0.146, y, -1.4],
          );
        }
      });
      const aurora = piece(({ egg }) => {
        for (let i = 0; i < 5; i++) egg(0x56fafd, (i - 2) * 0.16, 0, 0, 0.1, 0.34, 0.09);
      }, 0x00ceff);
      aurora.position.set(0, 0.38, -1.56);
      animated.push((t) => (aurora.scale.y = 1 + 0.5 * Math.cos(t * 2)));
      break;
    }
    case 3: {
      piece(({ drum, cone, box, gem }) => {
        for (let i = 0; i < 5; i++)
          box(i % 2 ? brass : silk, 0, 0.05 + i * 0.066, -1.87 + i * 0.15, 1.26, 0.1, 0.18);
        for (const s of sides) {
          drum(silk, 1.51 * s, 1, -0.54, 0.63, 2, 0.63);
          for (const y of [0.4, 1.77, 2]) drum(brass, 1.51 * s, y, -0.54, 0.72, 0.11, 0.72);
          cone(0x723da0, 1.51 * s, 2.5, -0.54, 0.88, 1, 0.88);
          gem(brass, 1.51 * s, 3.05, -0.54, 0.18, 0.38, 0.18);
          box(0xab284e, s * 1.51, 1.32, -0.87, 0.31, 0.75, 0.05);
          gem(brass, s * 1.51, 1.35, -0.92, 0.18, 0.31, 0.06);
        }
      });
      const sun = piece(({ hoop, gem }) => {
        hoop(brass, 0, 0, 0, 1.32);
        for (let i = 0; i < 8; i++) gem(brass, 0, 0, 0, 0.095, 1.13, 0.095, i * 0.393);
        gem(0xffe393, 0, 0, 0, 0.48);
      }, 0xcd6413);
      sun.position.set(0, 3.62, 0);
      animated.push((t) => (sun.rotation.z = t * 0.24));
      break;
    }
    case 4: {
      piece(({ cord, box }) => {
        for (const s of sides) {
          const path = [
            [s * 0.36, 2.19, -0.31],
            [s * 0.67, 1.44, -0.6],
            [s * 0.58, 0.82, -1.05],
            [s * 0.95, 0.21, -1.42],
            [s * 1.14, 0.11, -1.66],
          ];
          cord(0x992735, 0.17, ...path);
          cord(0xff9d19, 0.094, ...path.map(([x, y, z]) => [x, y + 0.085, z - 0.06]));
          for (let i = 0; i < 5; i++)
            box(
              slate,
              s * (1.33 + i * 0.09),
              0.24 + i * 0.08,
              -0.9 + i * 0.26,
              0.31,
              0.8 + i * 0.17,
              0.34,
              -s * 0.24,
            );
        }
      });
      const embers = piece(({ gem }) => {
        for (let i = 0; i < 11; i++)
          gem(0xffac21, 0.25 * Math.sin(i * 7), i * 0.049, 0.25 * Math.cos(i * 7), 0.14, 0.24, 0.12);
      }, 0xff4110);
      animated.push((t) => {
        const u = (t * 0.4) % 1;
        embers.position.y = 1.92 + 4.8 * u * (1 - u);
        embers.scale.set(1 + u, 1 - u, 1 + u);
        embers.rotation.y = t;
      });
      break;
    }
    case 5: {
      piece(({ box, cord }) => {
        for (const s of sides) {
          box(0x91a380, 1.39 * s, 0.94, -1.05, 0.45, 1.88, 0.44, -s * 0.105);
          for (let i = 0; i < 4; i++)
            box(brass, s * (1.37 + i * 0.024), 0.83 + i * 0.24, -1.28, 0.22, 0.07, 0.09, s * 0.47);
          cord(
            0x507857,
            0.055,
            [1.5 * s, 1.85, -1.23],
            [1.16 * s, 1.34, -1.12],
            [1.26 * s, 0.7, -0.98],
            [1.62 * s, 0.11, -1.1],
          );
        }
      });
      const wheel = piece(({ hoop, gem, box }) => {
        hoop(brass, 0, 0, 0, 1.95);
        hoop(0x69ffe8, 0, 0, 0, 1.58);
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8;
          box(i % 2 ? slate : brass, 0.95 * Math.cos(a), 0.95 * Math.sin(a), 0, 0.23, 0.14, 0.16, a);
        }
        for (let i = 0; i < 4; i++)
          gem(0xb1ffec, 0.83 * Math.cos(i * 1.57), 0.83 * Math.sin(i * 1.57), 0.12, 0.14, 0.22, 0.18);
      });
      wheel.position.set(0, 1.44, -0.39);
      animated.push(
        (t) => (wheel.rotation.z = ((Math.floor(t) + Math.min(1, (t % 1) * 4) ** 2) * Math.PI) / 8),
      );
    }
  }
}

// Fixtures sit at the edge of hazard tiles. Fire only on the server's
// landing cue; an idle animation cannot predict damage or make a safe hit.
export function sentries(T, root, nodes, still) {
  const ink = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.49 });
  const units = new Map(),
    list = [];
  function build(n) {
    const k = Math.floor(((n.id - 1) * 6) / 44);
    const base = sculpt(T, ({ box, drum, cone, gem, hoop, egg }) => {
      drum(slate, 0, 0.09, 0, 0.74, 0.18, 0.74);
      drum(0xff5249, 0, 0.18, 0, 0.7, 0.06, 0.7);
      if (k === 0) {
        for (const s of [-1, 1]) drum(wood, s * 0.24, 0.29, 0, 0.45, 0.11, 0.45, 1.57);
        drum(slate, 0, 0.51, 0, 0.39, 0.94, 0.39, 0, 1.34);
        drum(brass, 0, 0.59, 0.4, 0.44, 0.11, 0.44, 0, 1.34);
        drum(0x21162e, 0, 0.607, 0.455, 0.3, 0.018, 0.3, 0, 1.34);
      } else if (k === 1) {
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4;
          gem(0xd375ff, 0.24 * Math.sin(a), 0.5, 0.24 * Math.cos(a), 0.24, 0.64, 0.22, 0, 0.48, a);
        }
        egg(0x92efbd, 0, 0.68, 0, 0.39);
      } else if (k === 2) {
        for (const s of [-1, 1]) gem(0x80def8, s * 0.21, 0.43, 0, 0.35, 0.85, 0.38, -s * 0.43);
        gem(0xdaffff, 0, 0.57, 0, 0.33, 1, 0.32);
      } else if (k === 3) {
        box(slate, 0, 0.36, 0, 0.33, 0.52, 0.33);
        hoop(brass, 0, 0.8, 0, 0.66);
        gem(0xf02b60, 0, 0.8, 0, 0.41, 0.53, 0.38);
      } else if (k === 4) {
        for (let i = 0; i < 6; i++)
          cone(slate, 0.26 * Math.sin(i * 1.047), 0.31, 0.26 * Math.cos(i * 1.047), 0.27, 0.57, 0.3);
        gem(0xff7222, 0, 0.39, 0, 0.42, 0.54, 0.42);
      } else {
        box(0x627067, 0, 0.5, 0, 0.53, 0.74, 0.47);
        box(brass, 0, 0.89, 0, 0.64, 0.1, 0.54);
        for (const x of [-0.12, 0.12]) gem(0xff533d, x, 0.62, 0.24, 0.18, 0.14, 0.08);
        box(slate, 0, 0.4, 0.24, 0.35, 0.119, 0.09);
      }
    });
    const bolt = sculpt(T, ({ egg, gem }) => {
      if (k === 0) egg(slate, 0, 0, 0, 0.41);
      else gem([brass, brass, 0xacecff, 0xff4466, 0xff8722, 0x8fffd4][k], 0, 0, 0, 0.31, 0.62, 0.31);
    });
    const tower = new T.Mesh(base, ink),
      shot = new T.Mesh(bolt, ink);
    const a = n.yaw + 0.78;
    tower.position.set(n.x + 1.29 * Math.sin(a), n.y, n.z + 1.29 * Math.cos(a));
    tower.rotation.y = a + Math.PI;
    root.add(tower, shot);
    list.push(base, bolt);
    const unit = { tower, shot, n };
    units.set(n.id, unit);
    return unit;
  }
  return {
    frame(t, state, network) {
      const e = state.economy;
      if (e?.branching && e.hazards)
        for (const node of Object.keys(e.hazards))
          if (!units.has(+node) && nodes[node - 1]) build(nodes[node - 1]);
      for (const { tower, shot, n } of units.values()) {
        tower.visible = !!e?.hazards?.[n.id] && state.phase !== 'finished';
        const hit = state.landingCue,
          u = hit ? (t - hit.start) / 360 : 2;
        shot.visible = false;
        if (!tower.visible || still) continue;
        const fire = state.connected && e.arrival?.node === n.id && u >= 0 && u < 1;
        tower.rotation.x = fire ? -0.32 * Math.sin(Math.PI * u) : 0;
        if (fire) {
          const pawn = network?.getPawn(hit.slot);
          if (!pawn || Math.hypot(pawn.position.x - n.x, pawn.position.z - n.z) > 3) continue;
          shot.visible = true;
          shot.position.copy(tower.position).lerp(pawn.position, u);
          shot.position.y += 0.67 + 0.87 * Math.sin(Math.PI * u);
          shot.rotation.z = u * 6;
        }
      }
    },
    dispose() {
      for (const g of list) g.dispose();
      ink.dispose();
    },
  };
}
