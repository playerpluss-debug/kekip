import { rendezvous } from "./duo.mjs";
import * as T from "three";
import { dockHint, stations, cleats, unveiling, strain } from "./dock.mjs";
import { at, station, bells } from "./winch.mjs";
import { working, heights } from "./sluice.mjs";
import { activeGallery, level, landing } from "./gallery.mjs";
import { goal, onTile } from "./relay.mjs";
import { pads, spot, fillTime } from "./wish.mjs";
import { plate } from "./launch.mjs";

// Only mark stationary objectives. The partner, boat and carried actors move.
export function beaconState(a, P, i, local, touch = false) {
  if (
    a?.chapter !== 12 ||
    a.skiff ||
    a.dock.boarding ||
    P.some((p) => ["save", "float"].includes(p.ride?.kind))
  )
    return null;
  const d = a.dock,
    p = P[i],
    q = P[1 - i],
    hot = i === a.fire;
  const key = touch ? "Etkileşim" : local == null && i === 1 ? "L" : "F";
  const [point, task] = dockHint(a, p, q, key);
  let target = point,
    r = 1.15,
    y = 0.082,
    charge = 0,
    ready = false,
    wrong = false,
    name = "",
    action = "";
  if (!point && at(p, bells) && d.photo) return null;
  if (point === bells) {
    name = "Çan";
    r = 1.25;
    ready = at(p, bells);
  } else if (!a.gate && p.floor === "pierWest") {
    target = point ?? pads[spot(p)];
    r = 0.92;
    name = "Dilek";
    ready = spot(p) >= 0 && !point;
    charge = (d.wish?.fill || 0) / fillTime;
  } else if (activeGallery(d)) {
    if (!point) return null;
    const g = d.gallery;
    name = g.phase === "cross" ? "Üst geçit" : hot ? "İç mercek" : "Dış mercek";
    if (g.phase === "stairs" && !hot) name = "Merdiveni bekle";
    if (
      point[1] === -7 &&
      Math.abs(point[0]) === landing &&
      p.floor?.startsWith("tower") &&
      p.y > level - 0.27 &&
      Math.hypot(p.x - point[0], p.z + 7) < 1.17
    ) {
      ready = true;
      if (g.phase === "stairs") action = hot ? key + " tut · Çevir" : "Bekle";
      if (g.phase === "wash") action = hot ? "Suyu bekle" : key + " tut · Yıka";
      if (g.phase === "dry")
        action = hot ? key + " tut · Kurut" : key + " bırak";
      if (g.phase === "match")
        action = hot
          ? key + " · Şekli değiştir"
          : task.split(" · ")[0] + " · " + key + " onay";
      charge =
        g.phase === "wash"
          ? g.wash / 90
          : g.phase === "dry"
            ? g.dry / 65
            : g.phase === "stairs"
              ? g.rotation / 100
              : 0;
    }
    if (Math.abs(point[0]) === landing) {
      y += level * (point[0] < 0 ? 1 : d.gallery.rotation / 100);
      r = 1.04;
    }
  } else if (d.lit) {
    if (unveiling(a)) return null;
    target = cleats[i];
    name = "Halat";
    r = 1.65;
    charge = strain(d);
  } else if (a.gate) {
    if (p.z > -3) name = "Köprü";
    else if (d.relay) {
      target = goal(d.relay, p);
      r = 0.93;
      y = 0.19;
      ready = onTile(d.relay, p);
      name = "Işık taşı";
    } else {
      name = "Mercek";
      r = 1.65;
    }
  } else if (p.ride?.kind === "throw" || (a.carry >= 0 && !hot)) {
    target = plate;
    name = "İniş";
    r = 1.15;
  } else if (a.carry >= 0 || q.ride?.kind === "throw") {
    name = "Fırlatma";
  } else if (working(d) || p.floor === "far" || q.floor === "far") {
    if (!point) return null;
    const bank = stations.indexOf(point);
    if (working(d) && bank >= 0) y += heights(d.sluice)[bank];
    r = working(d) ? 1.24 : 1.65;
    name = bank < 0 ? "Geçiş" : "Çark";
  } else if (!d.winch?.open) {
    target = station(hot);
    r = 1.25;
    ready = at(p, target);
    wrong = at(p, station(!hot));
    name = hot ? "Fren" : "Su oluğu";
    charge = Math.min(1, (d.winch?.[hot ? "heat" : "water"] || 0) / 36);
    action =
      charge >= 1 && d.winch.active & (1 << i) ? "Tutmaya devam" : key + " tut";
  } else return null;
  if (!target) return null;
  const [x, z] = target,
    dist = Math.hypot(x - p.x, z - p.z);
  if (
    !ready &&
    !wrong &&
    name !== "Fren" &&
    name !== "Su oluğu" &&
    name !== "Işık taşı"
  )
    ready = !!p.floor && dist < r && Math.abs(p.y - y) < 0.36;
  if (ready && working(d) && stations.includes(point) && !a.gate) {
    const g = d.sluice;
    if (g.stage === "prime") {
      const threshold = g.wide ? 35 : 55;
      const mate = stations[1 - stations.indexOf(point)];
      const paired =
        q.floor && !q.ride && Math.hypot(q.x - mate[0], q.z - mate[1]) < 1.24;
      charge = Math.min(1, g.heat / threshold);
      if (!hot)
        action = !paired
          ? "Ateşi bekle"
          : g.heat < threshold
            ? "Pimi bekle"
            : key + " bas";
      else if (g.heat > 80) action = key + " bırak";
    } else if (g.stage === "pump") {
      charge = g.rise / 100;
      if (hot) action = "Platformda kal";
    } else if (g.stage === "push" && hot)
      action = g.held & (1 << (1 - i)) ? key + " tut + yürü" : "Freni bekle";
  }
  if (!action && ready && task.includes(key + " "))
    action =
      key +
      (/ bırak ve tekrar/.test(task)
        ? " tekrar bas"
        : / bas-bırak/.test(task)
          ? " bas-bırak"
          : task.includes(key + " tut")
            ? " tut"
            : task.includes(key + " bırak")
              ? " bırak"
              : " bas");
  return { x, z, y, r, hot, charge, ready, wrong, name, action, dist };
}

const fragmentShader = `
 varying vec2 uv0;
 uniform float clock,ready,charge,hot,winch;
 void main(){
 vec2 q=(uv0-.5)*2.5;
 float d=length(q),a=atan(q.x,q.y);
 float aa=max(.006,fwidth(d));
 float pulse=.5+.5*sin(clock*3.);
 float rim=1.-smoothstep(.012,.026+aa,abs(d-1.));
 float glow=exp(-abs(d-1.)*13.);
 float sweep=pow(max(0.,cos(a*2.-clock*2.3)),8.);
 float cut=smoothstep(-.9,-.65,cos(a*8.));
 float wave=.77+.13*fract(clock*.69);
 float ripple=(1.-smoothstep(.0,.025+aa,abs(d-wave)))*sin(fract(clock*.69)*3.14159);
 float lit=step(fract(a/6.283185+1.),charge)*step(.001,charge);
 float tick=step(.948,cos(a*32.))*(1.-smoothstep(.01,.04+aa,abs(d-.91)));
 vec3 tint=mix(vec3(.012,.72,1.),vec3(1.,.27,.018),hot);
 float shine=rim*cut*(.62+.38*sweep)+.45*tick;
 float alpha=shine+glow*(.37+.29*pulse)+.23*ripple+.105*(1.-smoothstep(.2,1.,d));
 vec3 col=mix(tint,vec3(1.,.97,.75),clamp(.48*sweep+ready*.23+lit*.9,0.,1.)*shine);
 // In the opening lane, guide toward the machine with two inlaid chevrons.
 if(winch>.5){
 float u=abs(q.x);
 float line=abs(abs(q.y-.66+u*.44)-.096);
 float edge=1.-smoothstep(.024,.042+aa,line);
 float metal=1.-smoothstep(.064,.081+aa,line);
 float mask=smoothstep(.03,.11,u)*(1.-smoothstep(.56,.67,u));
 float fill=1.-smoothstep(charge*.61,charge*.61+.06,u);
 col=mix(vec3(.48,.23,.082),tint,edge)*(.85+.32*pulse+fill);
 alpha=mask*metal;
 }
 gl_FragColor=vec4(col*(1.+.38*ready+.35*sweep),min(1.,alpha));
 #include <colorspace_fragment>
 }`;

export function beacon(scene, s, local, signal) {
  const uniforms = {
    clock: { value: 0 },
    winch: { value: 0 },
    hot: { value: 0 },
    charge: { value: 0 },
    ready: { value: 0 },
  };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2.5, 2.5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      fragmentShader,
      vertexShader:
        "varying vec2 uv0; void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);
  // A label rendered in the same viewport survives canvas-only fullscreen.
  const tags = s.players.map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 80;
    const ctx = canvas.getContext("2d"),
      map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.minFilter = T.LinearFilter;
    map.generateMipmaps = false;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    sprite.renderOrder = 1000;
    sprite.visible = false;
    scene.add(sprite);
    return { ctx, map, sprite };
  });
  signal.addEventListener(
    "abort",
    () => {
      for (const { sprite, map } of tags) {
        scene.remove(sprite);
        sprite.material.dispose();
        map.dispose();
      }
    },
    { once: true },
  );
  const pos = new T.Vector3();
  const still = document.querySelector("#still"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  return (lens, i, left, w, h) => {
    for (const tag of tags) tag.sprite.visible = false;
    const el = tags[i],
      a = s.tale,
      touch = document.body.classList.contains("touch");
    const b =
      beaconState(a, s.players, i, local, touch) ??
      rendezvous(a, s.players, i, local, touch);
    if (!b || (!still?.checked && !a.dock.freeLook && a.age < 53)) {
      mesh.visible = false;
      return;
    }
    const t = reduced.matches ? 0 : s.t / 60;
    mesh.visible = !b.partner;
    mesh.position.set(b.x, b.y, b.z);
    mesh.scale.setScalar(b.r);
    uniforms.winch.value = +(
      a.chapter === 12 &&
      !a.dock.winch?.open &&
      b.z === 10 &&
      Math.abs(b.x) === 3
    );
    uniforms.clock.value = t;
    uniforms.hot.value = +b.hot;
    uniforms.ready.value = +b.ready;
    uniforms.charge.value = b.charge;
    lens.updateMatrixWorld();
    pos
      .set(
        b.x,
        b.y +
          (b.partner
            ? 1.88
            : b.ready
              ? activeGallery(a.dock)
                ? -0.52
                : 1.82
              : 1.06) +
          0.064 * Math.sin(t * 3),
        b.z,
      )
      .applyMatrix4(lens.matrixWorldInverse);
    const behind = pos.z > -0.05;
    if (behind) pos.z = -Math.max(0.1, pos.z);
    pos.applyMatrix4(lens.projectionMatrix);
    const edge = behind || Math.abs(pos.x) > 0.82 || Math.abs(pos.y) > 0.77;
    const arrow =
      Math.abs(pos.x) < 0.82
        ? behind || pos.y < 0
          ? "↓"
          : "↑"
        : pos.x > 0
          ? "→"
          : "←";
    const label = b.ready
      ? b.action || b.name
      : b.wrong
        ? b.name + " burada"
        : b.name;
    const text =
      (edge ? arrow + " " : "") +
      (b.partner || w < 345 || (b.ready && activeGallery(a.dock))
        ? ""
        : (b.hot ? "Ateş" : "Su") + " · ") +
      label;
    const tint = b.ready ? "#fff2bd" : b.hot ? "#ffad50" : "#67ecff";
    const { ctx, map, sprite } = el;
    if (el.last !== text + tint) {
      el.last = text + tint;
      ctx.clearRect(0, 0, 512, 80);
      ctx.font = "bold 30px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = Math.min(502, ctx.measureText(text).width + 50);
      el.size = size;
      ctx.beginPath();
      ctx.roundRect(256 - size / 2, 6, size, 68, 30);
      ctx.fillStyle = "#081426";
      ctx.fill();
      ctx.strokeStyle = tint;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = tint;
      ctx.fillText(text, 256, 39, 450);
      map.needsUpdate = true;
    }
    const pixels = Math.min(w < 345 ? 0.36 : 0.43, (w - 8) / el.size);
    const pad = el.size * pixels * 0.5 + 3;
    const x = T.MathUtils.clamp(((pos.x + 1) * w) / 2, pad, w - pad);
    let y = T.MathUtils.clamp(
      ((1 - pos.y) * h) / 2,
      Math.min(123, h * 0.29),
      h * (touch ? 0.64 : 0.81),
    );
    // Reuse the projection scratch vector. Protect both faces per viewport.
    for (let pass = 0; pass < 2; pass++)
      for (const player of s.players) {
        pos
          .set(player.x, player.y + 1.31, player.z)
          .applyMatrix4(lens.matrixWorldInverse);
        if (pos.z >= -0.1) continue;
        const radius = Math.min(
          h * 0.155,
          (0.17 * h * lens.projectionMatrix.elements[5]) / -pos.z,
        );
        pos.applyMatrix4(lens.projectionMatrix);
        const px = (1 + pos.x) * w * 0.5,
          py = (1 - pos.y) * h * 0.5;
        if (
          Math.abs(px - x) < pad + radius &&
          Math.abs(py - y) < radius + 42 * pixels
        )
          y = Math.max(Math.min(123, h * 0.29), py - radius - 43 * pixels);
      }
    if (uniforms.winch.value && b.ready) y = Math.min(y, h * 0.285);
    const depth = 1.5;
    const unit = (2 * depth) / (lens.projectionMatrix.elements[5] * h);
    sprite.position
      .set((x - w / 2) * unit, (h / 2 - y) * unit, -depth)
      .applyMatrix4(lens.matrixWorld);
    sprite.scale.set(512 * pixels * unit, 80 * pixels * unit, 1);
    sprite.visible = w >= 155 && h >= 270;
  };
}
