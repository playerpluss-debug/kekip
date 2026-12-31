import { breeze } from "./wind.mjs";
import { fillTime } from "./wish.mjs";
import * as T from "three";

// World-sized camera-facing lights, one draw for the entire quay.
export function dusk(scene, { put, rod, low, focusPoint }) {
  const geo = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry();
  geo.index = quad.index;
  geo.setAttribute("position", quad.attributes.position);
  const bulbs = new T.InstancedBufferAttribute(new Float32Array(160 * 4), 4);
  geo.setAttribute("bulb", bulbs);
  const halo = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { focusPoint },
      vertexShader: `uniform vec4 focusPoint; attribute vec4 bulb;varying float mist;varying vec2 st;
  void main(){mist=step(bulb.w,0.);st=position.xy*2.;vec4 p=viewMatrix*vec4(bulb.xyz,1.);
  float visibility=1.;
  if(focusPoint.w>0. && p.z>focusPoint.z+.35){
   float r=length(p.xy*focusPoint.z/min(-.01,p.z)-focusPoint.xy);
   visibility=smoothstep(.94,2.4,r);
  }
  p.xy+=position.xy*bulb.w*visibility;p.z+=.22;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float mist;varying vec2 st;
  void main(){float r=length(st);float a=max(0.,1.-r);
  vec3 c=vec3(1.,.44,.1)*a*a*.34+vec3(1.,.89,.52)*(1.-smoothstep(.035,.14,r));
  gl_FragColor=vec4(mix(c,vec3(.13,.17,.21)*a*a,mist),1.);}`,
    }),
  );
  halo.frustumCulled = false;
  scene.add(halo);
  const lamps = [-1, 1].map((side) => {
    const l = new T.PointLight(0xff9b40, 0, 9);
    l.position.set(side * 5.55, 2.7, 10);
    scene.add(l);
    return l;
  });
  const fill = new T.DirectionalLight(0xffe0c4, 0);
  fill.position.set(7, 6, 16);
  scene.add(fill);
  const stormTint=new T.Color(0x91c6ff),fogTint=new T.Color(0x759ab3);
  const duskSky = new T.Color(0x436d87),
    horizon = new T.Color(0xffce9c),
    sea = new T.Color(0x115761);
  return function (a, t, u, sun, ambient) {
    const active = a.chapter === 12 && !a.skiff;
    const close = !document.querySelector("#still")?.checked;
    halo.visible = active;
    fill.intensity = active ? 0.57 : 0;
    ambient.color.setHex(active ? 0xc5e9ff : 0xfff3ec);
    ambient.intensity = active ? 1.03 : 1.32;
    sun.intensity = active ? 3.05 : 2.34;
    sun.position.set(-12, active ? 15 : 24, active ? -18 : 14);
    for (const l of lamps)
      l.intensity =
        active && !low ? 23 + Math.sin(t * 3 + l.position.x) * 1.3 : 0;
    // Reuse the two lanterns at the waterfall. Fade in over the final
    // approach so the cast changes continuously without adding shadow maps.
    if (!active) {
      if(a.chapter===12 && a.skiff) {
        const reach=T.MathUtils.smoothstep(a.skiff.index,5,11);
        const release=T.MathUtils.smoothstep(a.skiff.prism?.open||0,0,62);
        const storm=reach*(1-release);
        scene.fog.density=.016+.003*storm;
        ambient.color.setHex(0xfff3ec).lerp(u.zen.value,.47*storm);
        sun.intensity=2.55-1.19*storm+.8*release;
        sun.color.setHex(0xffda9c).lerp(stormTint,storm);
        scene.fog.color.setHex(0xffdfb7).lerp(fogTint,storm);
        ambient.intensity=1.4-.26*storm;
      }
      const b = a.skiff;
      if (b?.index === 11) {
        const weight =
          (1 - T.MathUtils.smoothstep(b.d, 0, 20)) *
          (1 - T.MathUtils.smoothstep(b.prism?.open || 0, 12, 73));
        fill.color.setHex(0x95e9ff);
        fill.position.set(4, 7, -14);
        fill.intensity = 1.43 * weight;
        if (
          close &&
          b.prism?.keeper?.phase === "free" &&
          b.prism.open >= 44 &&
          b.prism.open < 91
        ) {
          fill.position.set(-2, 4, -6);
          fill.color.setHex(0xffe4c4);
          fill.intensity = 1.54;
        }
        for (const [i, l] of lamps.entries()) {
          l.position.set(i ? 3.3 : -3.3, 4.1, -6.1);
          l.color.setHex(i ? 0x64dfff : 0xff983b);
          l.intensity = low ? 0 : weight * (14 + 3 * Math.sin(t * 3 + i));
        }
      }
      return;
    }
    fill.color.setHex(0xffe8d9);
    fill.position.set(7, 6, 16);
    if (close && a.age < 53 && !a.dock.freeLook) {
      fill.position.set(2, 5, -8);
      fill.intensity = 1.72;
    }
    for (const [i, l] of lamps.entries()) {
      l.position.set(i ? 5.55 : -5.55, 2.7, 10);
      l.color.setHex(0xff9b40);
      const w=a.dock.winch;
      if(w && !w.open){
        const strength=(i?w.heat:w.water)/48;
        l.position.x+=(i?-2.55:2.55)*strength;
        l.position.y-=strength;
        l.color.lerp(new T.Color(i?0xff4a10:0x37e6ff),strength);
        if(!low) l.intensity+=strength*16;
      }
    }
    // The lens pair wakes with the bridge. Reuse the quay lights.
    const transfer = a.gate
      ? T.MathUtils.smoothstep(a.age - (a.dock.openedAt ?? 0), 0, 90)
      : 0;
    for (const [i, l] of lamps.entries()) {
      l.position.z -= transfer * 22.6;
      l.position.x *= 1 - 0.27 * transfer;
      l.color.lerp(new T.Color(i ? 0x42dfff : 0xff6122), transfer);
      l.intensity *= 1 + transfer * 0.68;
      const brake = a.dock.winch;
      if (brake && !brake.open) {
        const strength = (i ? brake.heat : brake.water) / 48;
        l.position.x += (i ? -1 : 1) * 2.26 * strength;
        l.position.y -= 1.18 * strength;
        l.color.lerp(new T.Color(i ? 0xff5017 : 0x48cfff), strength);
        l.intensity *= 1 - 0.42 * strength;
      }
    }
    scene.fog.density = 0.016;
    const dawn = a.dock.lit
      ? T.MathUtils.smoothstep(a.age - a.dock.litAt, 0, 118)
      : 0;
    u.zen.value.setHex(0x77add0).lerp(duskSky, 1 - dawn);
    u.sun.value.setHex(0xffc487).lerp(horizon, 1 - dawn);
    u.sea.value.setHex(0x137985).lerp(sea, 1 - dawn);
    scene.fog.color.setHex(0x8caaa9).lerp(u.sun.value, 0.14 + dawn * 0.22);
    sun.color.setHex(0xffd09c).lerp(u.sun.value, dawn * 0.5);
    let count = 0;
    const g = a.dock.gallery;
    if (g?.phase === "dry" && g.held && !low) {
      for (let j = 0; j < 16; j++) {
        const v = (t * 0.91 + j * 0.618) % 1;
        glow(
          -9 + (j % 2 ? 1 : -1) * (0.68 + 0.18 * Math.sin(t * 3 + j + v * 4)),
          4.32 + v * 1.74,
          -7.98,
          -(0.42 + v) * Math.sin(v * Math.PI),
        );
      }
    }
    function glow(x, y, z, r) {
      bulbs.setXYZW(count++, x, y, z, r);
    }
    for (const side of [-1, 1]) {
      // Pendant lights follow a sagging cable along the edges of the jetty.
      let prev;
      for (let j = 0; j <= 16; j++) {
        const x = side * 6.48,
          z = 4.5 + 0.8 * j,
          y = 4.5 - 0.93 * Math.sin(((j % 8) * Math.PI) / 8);
        if (j % 8 === 0) put("pole", 0x463142, x, 2.26, z, 0.15, 4.55, 0.15);
        if (prev) rod(prev, [x, y, z], 0.036, 0x352342);
        prev = [x, y, z];
        if (j % 2 === 0) continue;
        const swing =
          0.065 * Math.sin(t * 2.4 + j * 0.8 + side) +
          0.18 * breeze(a.age / 60 - 0.17, x, z);
        rod(prev, [x + swing, y - 0.33, z], 0.025, 0x492639);
        put(
          "pole",
          0xffb544,
          x + swing,
          y - 0.48,
          z,
          0.32,
          0.45,
          0.32,
          0,
          0,
          swing,
        );
        for (const cap of [-1, 1])
          put(
            "pole",
            0x46283b,
            x + swing - cap * swing * 0.2,
            y - 0.48 + cap * 0.23,
            z,
            0.36,
            0.065,
            0.36,
          );
        // Brass ribs and a small pendulum below the lantern.
        for (const dx of [-0.13, 0.13])
          rod(
            [x + swing + dx, y - 0.27, z + 0.08],
            [x + swing * 1.22 + dx, y - 0.7, z + 0.08],
            0.018,
            0x703e2b,
          );
        put(
          "gem",
          0xf6b850,
          x + swing * 1.48,
          y - 0.81,
          z,
          0.086,
          0.18,
          0.086,
          0,
          t + swing,
        );
        glow(x + swing, y - 0.48, z, 2.6 + 0.12 * Math.sin(t * 3 + j));
      }
      for (let j = 0; j < 4; j++) {
        const x = side * (13.4 + j * 1.3 - 1.97),
          z = -8 - j * 4.5,
          h = 3 + (j % 3) * 1.3;
        for (const k of [-1, 1])
          for (let y = 0.85; y < h; y += 1.55) glow(x, y, z + k, 2.3);
      }
      for (let k = 0; k < (low ? 5 : 13); k++) {
        const v = (t * 0.046 + k * 0.618) % 1,
          x = side * (9 + (k % 6) * 2.7) + Math.sin(4 * v + k),
          y = v * 15,
          z = -24 + ((k * 7) % 32);
        put(
          "pole",
          0xff9e53,
          x,
          y,
          z,
          0.48,
          0.74,
          0.48,
          0,
          0,
          0.1 * Math.sin(k + t),
        );
        glow(x, y, z, 3.8);
      }
    }
    const w = a.dock.wish;
    if (w?.fill) {
      const lift = w.lit ? (a.age - w.lit) / 120 : 0;
      if (lift < 1.76)
        glow(
          -10.1 + lift * Math.sin(t),
          1.03 +
            (0.76 * w.fill) / fillTime +
            0.09 * Math.sin(t * 2) +
            4.9 * lift,
          10.58 - 3 * lift,
          (4 * w.fill) / fillTime,
        );
    }
    if (a.dock.lit) {
      const age = a.age - a.dock.litAt;
      glow(-6, 13, -19.1, 10 * T.MathUtils.smoothstep(age, 0, 22));
      if (age < 100)
        for (let j = 0; j < (low ? 24 : 54); j++) {
          const v = (age - (j % 15)) / 85;
          if (v <= 0 || v >= 1) continue;
          const angle = j * 2.4 + v * 0.8,
            rad = 2.1 + v * (5 + (j % 6));
          glow(
            -6 + rad * Math.cos(angle),
            13 + v * (9 + (j % 6)) - 17 * v * v,
            -21 + rad * Math.sin(angle),
            1.85 * (1 - v),
          );
        }
    }
    geo.instanceCount = count;
    bulbs.needsUpdate = true;
  };
}
export function opening(lens, rig, i, age) {
  const v = T.MathUtils.smoothstep(age, 15, 90),
    side = i ? 1 : -1;
  const eye = new T.Vector3(side * (3.95 - v), 1.48 + v * 1.8, 15.35 + v * 3.6);
  const target = new T.Vector3(0, 1.18, 13.85);
  const reveal = 1 - T.MathUtils.smoothstep(age, 0, 54);
  eye.lerp(new T.Vector3(side * 0.64, 3.36, 11.35), reveal);
  target.lerp(new T.Vector3(0, 3.22, 8.85), reveal);
  eye.y += 1.35 * Math.sin(Math.PI * reveal);
  eye.z += 1.75 * Math.sin(Math.PI * reveal);
  lens.position.lerp(eye, 1 - v);
  lens.lookAt(target.lerp(new T.Vector3(...rig.target), v));
}
