import { angleFor } from "./foundry.mjs";
import { inlay } from "./inlay.mjs";
import { currents } from "./current-art.mjs";
import { wheelAngle, crew, machine } from "./sea-motion.mjs";
import { pullWeight } from "./keeper.mjs";
import { grip } from "./grip.mjs";
import * as T from "three";
import { channel } from "./passage.mjs";
import { boatZ, cleats, strokeOf, strain } from "./dock.mjs";
export function harborScene(scene, { put, rod, box, paintRing, low }) {
  const flow = currents(scene, low);
  const brass = 0xffb54a,
    rope = 0xffda94,
    wood = 0x613933,
    blue = 0x6feaf5;
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.22, 3.8, 32, 32, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;void main(){gl_FragColor=vec4(1.,.73,.37,.23*v.y*v.y);}",
    }),
  );
  const lamp = new T.PointLight(0xffc574, 0, 27);
  lamp.position.set(-6, 13, -21);
  beam.visible = false;
  scene.add(beam, lamp);
  const axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  function quay() {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = side * (13.4 + j * 1.3),
          z = -8 - j * 4.5,
          h = 3 + (j % 3) * 1.3;
        box(j % 2 ? 0xa8644e : 0x416477, x, h * 0.5, z, 3.5, h, 4);
        for (const k of [-1, 1]) {
          box(
            0x442d45,
            x + k * 0.92,
            h + 0.53,
            z,
            2.45,
            0.24,
            4.7,
            0,
            0,
            -k * 0.56,
          );
          if (!low) {
            box(wood, x - side * 1.8, h * 0.5, z + k * 1.91, 0.18, h, 0.18);
            box(
              wood,
              x + k * 0.94,
              h + 0.46,
              z + 2.03,
              2.33,
              0.16,
              0.18,
              0,
              0,
              -k * 0.56,
            );
            box(0x372941, x + k * 0.91, h + 0.72, z, 0.13, 0.12, 4.65);
          }
          for (let y = 0.85; y < h; y += 1.55) {
            if (!low) {
              box(wood, x - side * 1.94, y - 0.46, z + k, 0.39, 0.12, 1.16);
              box(wood, x - side * 1.95, y + 0.08, z + k, 0.065, 0.055, 0.73);
            }
            box(0x342e42, x - side * 1.79, y, z + k, 0.14, 1, 0.97);
            box(0xffce75, x - side * 1.87, y, z + k, 0.08, 0.66, 0.61);
            box(wood, x - side * 1.94, y, z + k, 0.07, 0.8, 0.06);
          }
        }
        put("pole", wood, x, 0, z, 1.1, 6, 1.1);
      }
      for (let i = 0; i < 9; i++) {
        const x = side * (7.7 + 0.65 * i),
          z = 2 - i * 0.92;
        put("pole", wood, x, 0.25, z, 0.33, 3, 0.33);
        paintRing(x, 1.7, z, 0.23, brass);
        if (i) rod([x, 1.44, z], [x - 0.65 * side, 1.44, z + 0.92], 0.07, rope);
      }
    }
    for (const y of [11.6, 11.9, 13.88]) {
      put("pole", wood, -6, y, -21, 5, 0.2, 5);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      put(
        "pole",
        brass,
        -6 + 1.79 * Math.sin(a),
        12.9,
        -21 + 1.79 * Math.cos(a),
        0.1,
        2,
        0.1,
      );
    }
  }
  function hull(x, y, z, sail, won, t, underway = false) {
    for (let k = -3; k <= 3; k++) {
      put(
        "board",
        k % 2 ? 0xb96942 : 0xe79f5a,
        x + k * 0.51,
        y - 0.16,
        z,
        0.5,
        0.31,
        5 - 0.16 * k * k,
      );
    }
    for (const side of [-1, 1]) {
      box(wood, x + side * 1.83, y, z, 0.19, 0.5, 3.6);
      rod([x + side * 1.8, y, z - 1.6], [x, y + 0.25, z - 3], 0.22, 0xffd077);
      for (let j = 0; j < 3; j++)
        put(
          "ring",
          rope,
          x + side * 1.93,
          y,
          z + j - 1,
          0.26,
          0.26,
          0.26,
          0,
          Math.PI / 2,
        );
    }
    const h = 1.4 + 3.3 * sail;
    put("pole", wood, x, y + h * 0.5, z - 1.65, 0.15, h, 0.15);
    if (!underway)
      for (let j = 0; j < 9; j++)
        box(
          j % 3 === 0 ? 0xef633e : 0xffdf91,
          x,
          y + h - 0.2 - j * 0.34 * sail,
          z - 1.65 - 0.43 * Math.sin(j * 0.38) * sail,
          2.7 - j * 0.05,
          0.12 + 0.25 * sail,
          0.1,
        );
    if (won) {
      put("pole", brass, x, y + h + 0.26, z - 1.65, 0.08, 0.6, 0.08);
      for (let k = 0; k < 9; k++)
        box(
          k % 3 === 0 ? 0xffeeac : blue,
          x + k * 0.14,
          y + h + 0.36 + 0.065 * Math.sin(t * 7 - k * 0.56),
          z - 1.65 + 0.09 * Math.cos(t * 7 - k * 0.56),
          0.16,
          0.47 - k * 0.04,
          0.05,
        );
    }
  }
  function draw(a, P, t) {
    flow.reset();
    const d = a.chapter === 12 && !a.skiff ? a.dock : null;
    beam.visible = !!d?.lit;
    lamp.intensity = beam.visible ? 165 : 0;
    if (!d) return;
    if (d.lit) {
      const theta = (a.age - d.litAt) * 0.012;
      dir.set(0.8 * Math.sin(theta), -0.42, 0.8 * Math.cos(theta)).normalize();
      beam.position.copy(lamp.position).addScaledVector(dir, 16);
      beam.quaternion.setFromUnitVectors(axis, dir.negate());
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const u = (k + 1) / 10,
          x = side * (6.3 + 5 * u),
          y = 4.75 - 3 * u * (1 - u),
          z = 4.5 - u * 12;
        rod(
          [x, y, z],
          [x + side * 0.5, 4.75 - 3 * (u + 0.1) * (0.9 - u), z - 1.2],
          0.038,
          wood,
        );
        put(
          "cone",
          k % 2 ? 0xea6442 : 0x52b6be,
          x + 0.11 * Math.sin(t * 3 + k),
          y - 0.36,
          z,
          0.39,
          0.7,
          0.11,
          Math.PI,
          0,
          0.27 * Math.sin(t * 3 + k),
        );
      }
    }
    for (let k = 0; k < (low ? 3 : 7); k++) {
      const x = Math.sin(t * 0.24 + k * 0.71) * 13,
        y = 8 + Math.sin(t + k) * 1.1 + k * 0.55,
        z = -16 - Math.cos(t * 0.24 + k * 0.71) * 6;
      for (const side of [-1, 1]) {
        const tip = [x + side * 0.46, y + 0.18 * Math.sin(t * 5 + k) + 0.15, z];
        rod([x, y, z], tip, 0.085, 0xffefcb);
        rod(tip, [x + side * 0.78, tip[1] - 0.16, z + 0.14], 0.065, 0xffefcb);
      }
    }
    for (const p of P) {
      const r = p.ride;
      if (r?.kind !== "throw" && r?.kind !== "board") continue;
      for (let j = 1; j <= 12; j++) {
        const v = (r.age - j * 0.75) / r.len;
        if (v <= 0) continue;
        const [x, y, z] = r.from;
        const size = 0.2 - j * 0.014;
        put(
          "ball",
          p.seat === a.fire ? brass : blue,
          x + (r.x - x) * v,
          y + (r.y - y) * v + r.h * 4 * v * (1 - v) + 0.6,
          z + (r.z - z) * v,
          size,
          size,
          size,
        );
      }
    }
    if (!d.lit) return;
    const z = boatZ(d),
      y = 0.085 * Math.sin(t * 3.9);
    const drift = d.sway || 0,
      stage = strokeOf(d);
    hull(drift, y, z, 0, d.pennant, t);
    if (d.gallery?.escape && d.gallery.phase !== "clear") return;
    if (!d.boarding) {
      for (let k = 0; k < 3; k++) {
        const tint = k < stage ? blue : k === stage ? brass : wood;
        put(
          "gem",
          tint,
          drift + (k - 1) * 0.54,
          y + 0.69,
          z + 1.91,
          0.38,
          0.58,
          0.38,
          0,
          t,
        );
      }
    }
    for (const [i, [x, cz]] of cleats.entries()) {
      const side = i ? 1 : -1;
      if (d.boarding) continue;
      const active = !d.slack && (stage === 2 || stage === i);
      const hue = d.slack
        ? rope
        : active
          ? blue
          : d.pulling?.[i]
            ? 0xff5735
            : wood;
      inlay(put, x, 0.14, cz, 1.43, hue);
      for (let k = 0; k < 20; k++) {
        put(
          "gem",
          active && k < 20 * strain(d) ? brass : hue,
          x + ((k % 10) - 4.5) * 0.175,
          0.16,
          cz + (k < 10 ? -0.7 : 0.7),
          0.17,
          0.23,
          0.17,
        );
      }
      if (active) {
        for (let k = 0; k < 3; k++) {
          const u = (t * 1.25 + k / 3) % 1;
          const px = x + (drift + side * 1.7 - x) * (1 - u),
            pz = z + 1 + (cz - z - 1) * u;
          for (const sign of [-1, 1])
            rod(
              [px, 0.44, pz],
              [px + sign * 0.17, 0.44, pz - 0.26],
              0.062,
              blue,
            );
        }
      }
      if (d.tension || Math.abs(drift) > 0.2)
        for (let k = 0; k < (low ? 8 : 18); k++) {
          const v = (t * 1.8 + k * 0.618) % 1;
          put(
            "ball",
            k % 3 ? blue : 0xfffdee,
            drift + side * (1.72 + v * 0.7),
            -0.35 + v * (1 - v) * (1.25 + Math.abs(drift)),
            z + 1.8 - 3 * Math.sin(k) * 0.66,
            0.14,
            0.23 * (1 - v),
            0.15,
          );
        }
      if (!d.pulling?.[i]) line([x, 0.2, cz], side, z, y, false, drift);
      for (let k = 0; k < 8; k++)
        put(
          "ball",
          0xe0ffff,
          drift + side * (2 + 0.07 * Math.sin(k + t)),
          -0.32,
          z + 1 - k * 0.43,
          0.34,
          0.13,
          0.29,
        );
    }
  }
  function line(start, side, z, y, taut, drift) {
    const tip = [drift + side * 1.7, y + 0.23, z + 1];
    let prev = start;
    for (let k = 1; k <= 9; k++) {
      const u = k / 9;
      const next = start.map((v, j) => v + (tip[j] - v) * u);
      next[1] -= (taut ? 0.075 : 0.31) * 4 * u * (1 - u);
      rod(prev, next, 0.063, k % 2 ? rope : 0xe5b674);
      prev = next;
    }
  }
  const rigs = new WeakMap(),
    center = new T.Vector3(),
    middle = new T.Vector3();
  function restore(actor) {
    rigs.get(actor)?.restore();
  }
  function pose(actor, i, s) {
    const a = s.tale,
      d = a.dock;
    const gallery = d?.gallery;
    if (gallery && gallery.held & (1 << i) && !gallery.escape) {
      const p = s.players[i],
        x = gallery.fire === i ? -9 : 9;
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const angle = (gallery.rotation + gallery.wash + gallery.dry) * 0.069;
      center.set(p.x, p.y + 0.99, p.z - 0.43);
      const hands = rigs
        .get(actor)
        ?.reach(
          center,
          new T.Vector3(0.21 * Math.cos(angle), 0.16 * Math.sin(angle), 0),
        );
      if (hands) {
        middle.lerpVectors(...hands, 0.5);
        rod(hands[0].toArray(), hands[1].toArray(), 0.076, brass);
        if (["dry", "wash"].includes(gallery.phase))
          flow.connect(i, middle, [x, 4.57, -8.05], i === a.fire, s.t / 60);
        rod(middle.toArray(), [x, 3.91, -7.74], 0.077, wood);
      }
      return;
    }
    if (gallery?.phase === "swing" && i === gallery.fire) {
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const p = s.players[i];
      center.set(p.x, p.y + 1.54, p.z);
      const wrists = rigs
        .get(actor)
        ?.reach(center, new T.Vector3(0, 0.067, 0.075));
      if (wrists) {
        middle.lerpVectors(wrists[0], wrists[1], 0.5);
        rod(middle.toArray(), [1, 6.4, -13], 0.075, rope);
        rod(wrists[0].toArray(), wrists[1].toArray(), 0.08, brass);
      } else rod(center.toArray(), [1, 6.4, -13], 0.075, rope);
      return;
    }
    if (a.skiff) {
      const b = a.skiff,
        p = s.players[i],
        k = b.prism?.keeper,
        helm = i === (k?.phase === "brake" ? 1 - k.fire : channel(b).helm);
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const { release } = crew(b, i, a.age);
      if (k?.phase === "free" && k.time >= 48) return;
      if (k?.phase === "pull" || k?.phase === "free") {
        center.set(p.x, p.y + 0.96, -0.58 + 0.34 * pullWeight(k, i));
        const hands = rigs.get(actor)?.reach(center, undefined, 1 - release);
        if (hands) {
          middle.lerpVectors(hands[0], hands[1], 0.5);
          rod(
            hands[0].toArray(),
            hands[1].toArray(),
            0.084 * (1 - release),
            wood,
          );
        } else middle.copy(center);
        const target = machine(b, s.t / 60, -12).arms[i].end;
        let last = middle.toArray();
        for (let j = 1; j <= 12; j++) {
          const u = j / 12;
          const tip = target.map(
            (n, h) => middle.getComponent(h) * (1 - u) + n * u,
          );
          tip[1] -=
            4 * u * (1 - u) * (0.41 - 0.37 * pullWeight(k, i) + release * 1.2);
          rod(last, tip, 0.063 * (1 - release), rope);
          last = tip;
        }
      } else if (helm) {
        center.set(p.x, p.y + 0.96, -0.49);
        const theta = wheelAngle(b);
        const axis = new T.Vector3(
          0.36 * Math.cos(theta),
          0.36 * Math.sin(theta),
          0,
        );
        const wrists = rigs.get(actor)?.reach(center, axis);
        if (k?.phase === "brake" && wrists)
          flow.connect(i, center, [0, 3.55, -7.86], false, s.t / 60);
      } else {
        center.set(p.x, p.y + 0.85 + 0.18 * b.sail, -0.51 + 0.21 * b.sail);
        const hands = rigs.get(actor)?.reach(center);
        if (hands) {
          middle.lerpVectors(hands[0], hands[1], 0.5);
          rod(hands[0].toArray(), hands[1].toArray(), 0.085, wood);
        } else middle.copy(center);
        if (k?.phase === "brake" && k.heat > 0)
          flow.connect(i, middle, [0, 3.55, -7.86], true, s.t / 60);
        rod(
          middle.toArray(),
          [b.x, p.y + 1.4 + 3.3 * b.sail, -1.65],
          0.055,
          rope,
        );
      }
      return;
    }
    if (
      a.chapter === 12 &&
      i === a.fire &&
      d?.sluice?.stage === "push" &&
      d.sluice.held & (1 << i)
    ) {
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const p = s.players[i],
        g = d.sluice,
        sign = g.bank ? -1 : 1;
      center.set(p.x + sign * 0.48, p.y + 0.94, p.z);
      const hands = rigs
        .get(actor)
        ?.reach(center, new T.Vector3(0, 0.13, 0.13));
      if (hands) {
        middle.lerpVectors(hands[0], hands[1], 0.5);
        rod(hands[0].toArray(), hands[1].toArray(), 0.1, brass);
        rod(
          middle.toArray(),
          [
            sign * (-4.6 + 0.71 + g.slide * 0.021),
            3.43,
            (g.bank ? -6 : 7) - 1.49,
          ],
          0.09,
          0x273044,
        );
      }
      return;
    }
    if (a.chapter === 12 && d?.sluice?.held & (1 << i)) {
      const p = s.players[i],
        g = d.sluice;
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const bank = p.z < 1,
        angle = angleFor(g, i === a.fire);
      center.set(
        p.x,
        p.y + 1.03 + 0.087 * Math.sin(angle),
        p.z - 0.46 + 0.045 * Math.cos(angle),
      );
      const hands = rigs
        .get(actor)
        ?.reach(
          center,
          new T.Vector3(0.18 * Math.cos(angle), 0.18 * Math.sin(angle), 0),
        );
      if (hands) {
        middle.lerpVectors(hands[0], hands[1], 0.5);
        rod(hands[0].toArray(), hands[1].toArray(), 0.085, brass);
        rod(
          middle.toArray(),
          [bank ? 4.6 : -4.6, p.y + 1.12, (bank ? -6 : 7) - 1.06],
          0.09,
          0x273044,
        );
        flow.connect(
          i,
          middle,
          [bank ? 4.6 : -4.6, p.y + 1.12, (bank ? -6 : 7) - 1.06],
          i === a.fire,
          s.t / 60,
        );
        for (const h of hands)
          put("ball", wood, h.x, h.y, h.z, 0.13, 0.13, 0.13);
      }
      return;
    }
    if (a.chapter === 12 && d?.winch?.active & (1 << i)) {
      const p = s.players[i],
        hot = a.fire === i,
        level = d.winch[hot ? "heat" : "water"] / 48;
      if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
      const force = Math.sin(level * Math.PI) * 0.13;
      const twist = (hot ? 1 : -1) * level * Math.PI * 0.34;
      center.set(p.x, p.y + 1.02 - force, p.z - 0.46 + force * 0.6);
      const hands = rigs
        .get(actor)
        ?.reach(
          center,
          new T.Vector3(
            0.175 * Math.cos(twist),
            0.155 * Math.sin(twist),
            -0.046 * Math.sin(twist),
          ),
          T.MathUtils.smoothstep(level, 0, 0.28),
        );
      if (hands) {
        middle.lerpVectors(hands[0], hands[1], 0.5);
        rod(hands[0].toArray(), hands[1].toArray(), 0.078, wood);
        rod(
          middle.toArray(),
          [hot ? 3 : -3, hot ? 1.15 : 2.6 - level * 1.35, 9.15],
          0.055,
          hot ? brass : rope,
        );
        flow.connect(
          i,
          middle,
          [hot ? 3 : -3, hot ? 1.15 : 2.6 - level * 1.35, 9.15],
          hot,
          s.t / 60,
        );
        for (const h of hands)
          put("ball", brass, h.x, h.y, h.z, 0.096, 0.096, 0.096);
      }
      return;
    }
    if (a.chapter === 12 && a.carry >= 0 && i !== a.carry) {
      const passenger = s.players[a.carry],
        r = passenger.ride;
      if (r?.kind === "carry" && r.age >= 12) {
        if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
        const yaw = s.players[i].heading;
        center.set(passenger.x, passenger.y + 0.08, passenger.z);
        rigs
          .get(actor)
          ?.reach(
            center,
            new T.Vector3(0.17 * Math.cos(yaw), 0, -0.17 * Math.sin(yaw)),
            T.MathUtils.smoothstep(r.age, 12, 20),
          );
      }
      return;
    }
    if (!d?.pulling?.[i] || d.boarding) return;
    const p = s.players[i],
      phase = strain(d);
    if (!rigs.has(actor)) rigs.set(actor, grip(actor.root));
    center.set(p.x, p.y + 0.94 + 0.13 * phase, p.z - 0.51 + 0.26 * phase);
    const hands = rigs.get(actor)?.reach(center);
    if (hands) {
      middle.lerpVectors(hands[0], hands[1], 0.5);
      rod(hands[0].toArray(), hands[1].toArray(), 0.082, wood);
      for (const point of hands)
        put("ball", brass, point.x, point.y, point.z, 0.098, 0.098, 0.098);
    } else middle.copy(center);
    put("ball", rope, middle.x, middle.y, middle.z, 0.138, 0.138, 0.138);
    line(
      middle.toArray(),
      i ? 1 : -1,
      boatZ(d),
      0.085 * Math.sin(s.t * 0.065),
      true,
      d.sway || 0,
    );
  }
  return { quay, draw, hull, restore, pose };
}
