import { spillway } from "./spillway.mjs";
import { spindrift } from "./spindrift.mjs";
import {lockworks, gather} from "./lockworks.mjs";
import { inlay } from "./inlay.mjs";
import { wheelAngle } from "./sea-motion.mjs";
import { automaton } from "./keeper-art.mjs";
import { command, deadline } from "./keeper.mjs";
import { clearance } from "./passage.mjs";
import * as T from "three";
import {
  route,
  mill,
  windSide,
  crosswind,
  reef,
  channel,
  aim,
  lenses,
  crest,
  cuts,
  safeSail,
  waveAhead,
  heave,
  breakers,
} from "./passage.mjs";
const gold = 0xffc66a,
  foam = 0xd7ffff,
  jade = 0x3ae4cc,
  red = 0xff6541,
  wood = 0x533643,
  iron = 0x273044;
export function sailing(scene, { put, box, rod, rock, paintRing, low }) {
  // One continuous sheet. The outer edges stay attached to the yard as the centre fills.
  const grid = new T.PlaneGeometry(1, 1, low ? 12 : 24, low ? 14 : 28);
  const canvas = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { reefed:{value:0}, lift: { value: 0 }, wind: { value: 0 }, clock: { value: 0 } },
      vertexShader: `varying vec2 cloth; varying float belly;
 uniform float lift,wind,clock,reefed;
 void main(){
 cloth=uv; float a=uv.x*2.-1.;
 belly=sin(uv.y*3.14159)*(1.-a*a);
 float fold=sin(uv.y*37.+.5*sin(clock*3.+a))*(1.-lift)*.17;
 vec3 p=vec3(a*(.86+.45*uv.y),.28+uv.y*(1.03+3.28*lift),fold-belly*(.4+.48*lift)+a*wind*.19);
 p.y+=.09*a*wind+.04*sin(clock*5.+a*6.)*belly;
 float yard=1.31+3.28*lift;
 vec3 folded=vec3(a*1.28,yard-.22*(1.-uv.y)+.032*sin(a*15.),.071*cos(uv.y*18.));
 p=mix(p,folded,reefed);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec2 cloth;varying float belly;
 void main(){
 vec2 p=cloth-.5;
 float edge=max(abs(p.x),abs(p.y));
 float emblem=abs(p.x)*1.1+abs(p.y);
 vec3 c=vec3(.87,.671,.397);
 if(abs(abs(p.x)-.34)<.006)c*=.47;
 if(edge>.45||abs(p.y)>.33&&abs(p.y)<.36)c=vec3(.73,.115,.055);
 float rose=atan(p.y,p.x);
 float compass=length(p)-.038*cos(8.*rose)-.019*cos(4.*rose);
 if(compass<.239)c=vec3(.025,.151,.148);
 if(abs(length(p)-.295)<.004)c=vec3(.41,.15,.042);
 if(compass<.167)c=vec3(1.,.49,.13);
 if(compass<.086)c=vec3(.85,1.,.87);
 float seam=abs(fract(cloth.y*6.+.035*sin(cloth.x*5.))-.5);
 float fold=sin(23.*p.x+2.2*sin(4.*p.y))+.37*sin(p.x*47.-p.y*5.);
 c*=.79+.24*belly+.089*fold;
 float yarn=sin(437.*cloth.x)*sin(347.*cloth.y);
 c*=1.+.12*yarn/(1.+fwidth(cloth.x)*437.);
 c*=1.-.23*smoothstep(.397,.5,edge);
 c*=1.-.23*(1.-smoothstep(.004,.028,seam));
 if(seam<.012&&fract(cloth.x*37.)<.52)c+=vec3(.22,.16,.09);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  canvas.frustumCulled = false;
  canvas.visible = false;
  scene.add(canvas);
  const wave = new T.Mesh(
    new T.PlaneGeometry(1, 1, low ? 48 : 96, 24),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { clock: { value: 0 } },
      vertexShader: `uniform float clock;varying float level;varying vec2 v;
 void main(){
 v=uv;
 float x=position.x*27.;
 float bend=sin(x*.66+clock*4.)*.18+.12*cos(x*1.6-clock*2.);
 float u=uv.y*2.-1.;
 float curl=smoothstep(-.46,.04,u)*(1.-smoothstep(.04,.31,u));
 level=exp(-u*u*(u<0.?4.:13.));
 vec3 point=vec3(x,-.57+level*(1.49+bend),u*2.8+level*.6+bend*1.8);
 point.z+=curl*(.48+.13*sin(x*1.5-clock*3.));
 point.y+=curl*.115*sin(x*3.7+clock*4.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
 }`,
      fragmentShader: `varying float level;varying vec2 v;uniform float clock;
 void main(){
 float rip=sin(v.x*232.+sin(v.y*20.+clock*4.)*2.)*.07+cos(v.x*172.-clock*3.)*.04;
 vec3 c=mix(vec3(.015,.17,.24),vec3(.035,.61,.64),level);
 float striation=sin(v.x*88.+v.y*12.-clock*1.2+sin(v.x*63.))*sin(161.*v.y-clock*7.+rip*9.);
 float flume=sin(v.x*172.+sin(v.y*16.-clock*3.)+rip*6.);
 c*=.76+.24*flume+.16*striation;
 c+=vec3(.08,.37,.29)*smoothstep(.24,.89,level)*smoothstep(.36,.83,flume);
 c=mix(c,vec3(.85,1.,1.),smoothstep(.67,.93,level+rip+.11*striation));
 c*=.84+.16*sin(v.y*22.+rip);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  wave.frustumCulled = false;
  wave.visible = false;
  scene.add(wave);
  const veil = new T.Mesh(
    new T.PlaneGeometry(17, 10),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 }, part: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float clock,part; varying vec2 v;
    void main(){
      float x=abs(v.x-.5)*2.;
      float y=v.y+clock*.78;
      float edge=x-part*(.92-.28*v.y+.03*sin(y*12.));
      if(edge<0.) discard;
      float u=v.x+.003*sin(y*9.+x*12.)+.015*part*sin(7.*v.y);
      float chute=sin(u*52.+.65*sin(y*6.));
      float ribbons=sin(242.*u+.66*sin(9.*y+chute))+sin(u*467.+3.*chute);
      float flow=.16*chute+.084*ribbons+.12*sin(y*17.+u*62.+chute);
      float spray=smoothstep(.59,1.,1.-v.y+.044*ribbons);
      flow+=.16*spray+.11*sin(u*97.-2.*y);
      vec3 col=mix(vec3(.006,.055,.145),vec3(.06,.5,.55),.48+flow);
      col=mix(col,vec3(.58,1.,1.),smoothstep(.74,1.,1.-v.y+flow*.27)+.4*part*(1.-smoothstep(0.,.06,edge)));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  scene.add(veil);
  function reveal(b, t, z) {
    const age = b.prism.open;
    const spread = T.MathUtils.smoothstep(age, 0, 58);
    const fade = 1 - T.MathUtils.smoothstep(age, 80, 112);
    const pulse = spread * fade;
    // The red and ivory lighthouse emerges between the two ribbons of water.
    const h = 3.4,
      px = -3.5,
      pz = z - 12;
    put("pole", 0xffdfaa, px, h, pz, 2.3, 7, 2.3);
    for (let j = 0; j < 3; j++)
      put("pole", red, px, 1 + j * 2, pz, 2.4 - j * 0.08, 0.68, 2.4 - j * 0.08);
    put("pole", iron, px, 7, pz, 3, 0.42, 3);
    put("pole", age > 24 ? gold : iron, px, 7.86, pz, 1.75, 1.42, 1.75);
    put("gem", red, px, 8.75, pz, 3.15, 1.28, 3.15);
    if (age > 24)
      rod(
        [px, 7.84, pz],
        [px + Math.sin(t * 2) * 6, 6, pz + 6],
        0.12,
        0xfff1a9,
      );

    // Each successful wave leaves a distinct illuminated arch in the tunnel.
    for (let j = 0; j < 3; j++) {
      const depth = z - 1.7 - 4 * j;
      const won = b.medals & (1 << j);
      const radius = 5.6 + 0.4 * Math.sin(t * 1.7 - j);
      let prev;
      const segments = low ? 12 : 24;
      for (let k = 0; k <= segments; k++) {
        const angle = (Math.PI * k) / segments;
        const point = [
          radius * Math.cos(angle),
          0.18 + radius * Math.sin(angle),
          depth,
        ];
        if (prev) rod(prev, point, 0.11, won ? gold : jade);
        if (k % 3 === 0)
          put(
            "gem",
            won ? foam : jade,
            ...point,
            0.38,
            0.74,
            0.38,
            0,
            t,
            angle - Math.PI / 2,
          );
        prev = point;
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < (low ? 18 : 42); j++) {
        const u = (j * 0.618 + t * 0.57) % 1;
        const x = side * (2.5 + 2.1 * Math.cos(u * 4.2 + j) + 1.8 * spread);
        const y = 0.1 + u * 7;
        const size = pulse * (1 - u) * 0.23;
        put(
          "ball",
          j % 4 ? foam : gold,
          x,
          y,
          z + 0.6 + Math.sin(j) * 1.6,
          size,
          size * 2,
          size,
        );
      }
    }
  }
  const mist = spindrift(scene,low);
  const drawMaster = automaton({ box, rod, put, low, mist });
  function waterfall(b, t, z) {
    const r = b.prism,
      part = Math.min(1, (r?.open || 0) / 60);
    // Remains of the floodgate behind the curtain, outside the steering lanes.
    for(const side of [-1,1]){
      const x=side*6.78;
      put("brassPole",0x29464c,x,4.17,z+1.5,1.27,9.3,1.27);
      for(const y of [.5,2.9,6.6,8.68])
        put("brassPole",0xbd8043,x,y,z+1.5,1.52,.25,1.52);
      const hinge=[x,6.6,z+1.5];
      rod(hinge,[side*4.92,9.21,z+1.5],.41,0x263c43);
      rod([x,8.7,z+1.5],[side*.12,9.73,z+1.5],.46,0x7e492d);
      put("brassRing",0xb47b40,x,6.6,z+2.17,.68,.68,.68);
    }
    spillway({put,rod,box,low},z,part,r?.step || 0);
    veil.visible = true;
    veil.position.set(0, 4.4, z);
    veil.material.uniforms.clock.value = t;
    veil.material.uniforms.part.value = part;
    mist.falls(t,z,part);
    for (const [j, [x, h]] of lenses.entries()) {
      if (r?.keeper && j === 2 && r.step < 2) continue;
      const front = r?.keeper ? (j === 2 ? 4.6 : 3.6) : 0,
        active = r?.step === j,
        lit = r?.step > j,
        y = 2.15 + h * 4.55 + part * 10 - (r?.keeper && j === 2 ? 1.14 : 0);
      put(
        "gem",
        lit ? jade : active ? gold : iron,
        x,
        y,
        z + front + 0.46,
        1.1,
        1.75,
        1.1,
        0,
        t,
      );
      for (let k = 0; k < 24; k++) {
        const angle = (k * Math.PI) / 12;
        put(
          "gem",
          lit || (active && k * 54 < r.fill * 24) ? jade : active ? gold : wood,
          x + 1.12 * Math.sin(angle),
          y + 1.12 * Math.cos(angle),
          z + front + 0.58,
          0.19,
          0.19,
          0.22,
        );
      }
    }
    drawMaster(b, t, z);
    if (r?.open) reveal(b, t, z);
    if (!r || r.open || !aim(b)) return;
    const y = 2.15 + b.sail * 4.55 - (r.keeper ? 1.14 : 0),
      tip = [r.x, y, z + (r.keeper ? 5.7 : 1.1)],
      target = aim(b);
    const color = target.horizontal && target.vertical ? jade : foam;
    rod([b.x, 1.65 + 3.3 * b.sail, -1.72], tip, 0.055, color);
    put("ball", color, ...tip, 0.52, 0.52, 0.52);
    for (const sign of [-1, 1]) {
      rod(
        [r.x + sign * 0.36, y, tip[2]],
        [r.x + sign * 0.73, y, tip[2]],
        0.065,
        target.horizontal ? jade : gold,
      );
      rod(
        [r.x, y + sign * 0.36, tip[2]],
        [r.x, y + sign * 0.73, tip[2]],
        0.065,
        target.vertical ? jade : gold,
      );
    }
  }
  function gate(b, index, d, t) {
    const alt = mill(index);
    opening(b, index, d, t, false);
    if (alt === null) return;
    opening(b, index, d, t, true);
    // Paddle wheel in the divider, driven by the current.
    const cx = (cuts[index] + alt) / 2,
      z = -d;
    for (const h of [-1, 1]) {
      const depth = z + h * 0.52;
      put("ring", wood, cx, 3.8, depth, 1.55, 1.55, 1.55);
      put("ring", gold, cx, 3.8, depth, 1.28, 1.28, 1.28);
      for (let i = 0; i < 8; i++) {
        const theta = t * 1.6 * Math.sign(alt) + (i * Math.PI) / 4,
          px = cx + 1.55 * Math.cos(theta),
          py = 3.8 + 1.55 * Math.sin(theta);
        rod([cx, 3.8, depth], [px, py, depth], 0.16, wood);
        if (h === 1)
          box(i % 2 ? gold : wood, px, py, z, 0.35, 0.68, 1.45, 0, 0, theta);
      }
    }
    put("ball", gold, cx, 3.8, z + 0.58, 0.78, 0.78, 0.78);
    for (let k = 0; k < (low ? 6 : 16); k++) {
      const u = (k * 0.618 + t * 1.1) % 1;
      put(
        "ball",
        foam,
        cx + Math.sin(k * 5) * u,
        2.35 * (1 - u * u),
        z + 0.5 + u,
        0.13,
        0.3,
        0.13,
      );
    }
  }
  function opening(b, index, d, t, bonus) {
    const base = channel({ index }),
      x = bonus ? mill(index) : base.x,
      arch = bonus ? !base.low : base.low,
      z = -d,
      active = b.index === index;
    const good = active && safeSail(b) && Math.abs(x - b.x) <= clearance(bonus);
    const hue = bonus ? gold : arch ? red : jade;
    if (bonus) {
      const y = arch ? 4.85 : 6.1;
      // Brass water doors retract when the crew trims the sail for this lane.
      const trim = arch ? 1 - b.sail : b.sail;
      for (const side of [-1, 1]) {
        const px =
          x + side * (2.55 + 1.25 * T.MathUtils.smoothstep(trim, 0.18, 0.78));
        box(wood, px, 1, z, 1.32, 2.55, 1.4);
        for (let k = 0; k < 3; k++)
          box(gold, px, 0.42 + 0.78 * k, z, 1.42, 0.14, 1.54);
        put("gem", good ? foam : gold, px, 1.23, z + 0.78, 0.82, 1.23, 0.45);
      }
      put("ring", gold, x, y, z, 1.18, 1.18, 1.18);
      put("gem", good ? foam : gold, x, y, z, 0.92, 1.54, 0.92, 0, t * 2);
      for (let j = 0; j < 8; j++) {
        const u = (j / 8 + t * 0.3) % 1;
        put(
          "ball",
          gold,
          x + 1.7 * Math.sin(6.28 * u),
          0.46 + 0.28 * Math.cos(t + j),
          z + u * 5,
          0.24,
          0.24,
          0.24,
        );
      }
    }
    for (const side of [-1, 1]) {
      const edge = x + side * 4.2;
      put("pole", iron, edge, 1.65, z, 0.8, 4.9, 0.8);
      for (let j = 0; j < 4; j++)
        put("pole", j % 2 ? gold : hue, edge, 0.32 + j * 0.9, z, 1, 0.26, 1);
      put("brassPole",iron,edge,3.97,z,1.46,.26,1.46);
      put("lamp",good ? foam : hue,edge,4.61,z,.69,1.18,.69);
      for(const k of [-1,1])
        box(gold,edge+k*.46,4.6,z+.1,.08,1.11,.12);
      put("cone",iron,edge,5.41,z,1.36,.78,1.36);
      put("brassPole",gold,edge,5.84,z,.13,.58,.13);
      if (mill(index) === null || side === Math.sign(x))
        for (let j = 0; j < 6; j++)
          rock(
            0x3b4059,
            edge + side * (1 + j * 1.85),
            -0.4,
            z,
            2.9,
            3 + (j % 3),
            3,
            0.1,
            j,
          );
      for (let j = 0; j < 3; j++) {
        const y = 1.45 + j * 0.66;
        for (const k of [-1, 1])
          rod(
            [edge - side * 0.92, y + (arch ? -0.21 : 0.21), z + 0.4],
            [edge - side * 0.92 + k * 0.29, y, z + 0.4],
            0.105,
            hue,
          );
      }
      if (active)
        for (let j = 0; j < 10; j++) {
          const v = (j / 10 + t * 0.36) % 1;
          put(
            "ball",
            good ? foam : hue,
            x + side * clearance(bonus),
            -0.24,
            z + v * Math.min(d, 10),
            0.18,
            0.15,
            0.47,
          );
        }
    }
    lockworks({put,box,rod,low},{x,z,index,arch,hue,good,t,active});
  }
  function draw(a, t) {
    const b = a.skiff;
    mist.reset(b,t);
    veil.visible = false;
    wave.visible = false;
    canvas.visible = !!b;
    if (!b) return;
    const { helm } = channel(b),
      x = b.x,
      y = heave(b, a.age);
    for (let j = 0; j < b.lights; j++) {
      const px = x + (j ? 1 : -1) * 1.48,
        py = y + 1.25 + 0.18 * Math.sin(t * 4 + j);
      rod([px, y, 1], [px, py, 1], 0.06, wood);
      put("gem", gold, px, py, 1, 0.54, 0.82, 0.54, 0, t);
      put("ring", gold, px, py, 1, 0.42, 0.42, 0.42, 0, t);
    }
    if (b.guard && b.surge) {
      const u = 1 - b.surge / 48;
      // Leave the camera-facing side clear so the deck remains readable.
      for (const side of [-1, 1]) {
        let prev;
        const count = low ? 12 : 24;
        for (let j = 0; j <= count; j++) {
          const angle = (j / count) * 2.35,
            radius = 2.1 + u * 0.95;
          const tip = [
            x + side * radius * Math.sin(angle),
            y + 0.2 + (1 - j / count) * (1.2 + u),
            -radius * Math.cos(angle),
          ];
          if (prev) rod(prev, tip, 0.095 * (1 - u * u), j % 5 ? gold : foam);
          prev = tip;
        }
      }
      for (let j = 0; j < (low ? 12 : 32); j++) {
        const theta = j * 2.4 + t * 3;
        put(
          "gem",
          gold,
          x + 2.3 * Math.sin(theta),
          y + u * (2 + (j % 4)),
          2.3 * Math.cos(theta),
          0.25 * (1 - u),
          0.68 * (1 - u),
          0.25 * (1 - u),
        );
      }
    }
    canvas.position.set(x, y, -1.72);
    const u = canvas.material.uniforms;
    u.lift.value = b.sail;
    u.reefed.value=gather(b);
    const side = windSide(b),
      gust = crosswind(b);
    u.wind.value = b.wheel * 0.85 + gust * 0.88 + side * 0.34;
    if (side) {
      const lift = Math.min(1, (27 - b.d) / 2, (b.d - 10) / 2);
      // Wind streamers follow the same signed field as the helm.
      const speed = Math.abs(gust);
      for (const bank of [-1, 1]) {
        const px = x + bank * 1.68,
          top = y + 0.18 + 2.17 * lift;
        rod([px, y + 0.18, 0.66], [px, top + 0.04, 0.66], 0.062, wood);
        let from = [px, top, 0.66];
        for (let k = 1; k <= 10; k++) {
          const v = (lift * k) / 10;
          const tip = [
            px + side * v * (1.1 + 0.67 * speed),
            top + v * (0.14 * Math.sin(k * 0.72 - t * 11) - 0.5 * (1 - speed)),
            0.66 + 0.2 * v * Math.cos(k * 0.57 - t * 8),
          ];
          rod(from, tip, k < 4 ? 0.17 : 0.13, k % 4 < 2 ? red : foam);
          from = tip;
        }
      }
      for (let j = 0; j < (low ? 6 : 13); j++) {
        const phase = (t * 1.12 + j * 0.618) % 1,
          z = -2 - ((j * 7) % 15),
          height = j % 3 ? 0.17 : 1.75;
        let from;
        for (let k = 0; k < 10; k++) {
          const dx = side * (phase * 24 - 12 + 0.27 * k);
          const next = [
            dx,
            height + 0.14 * Math.sin(dx * 1.31 + t * 4 + j),
            z + 0.32 * Math.sin(0.56 * dx + j),
          ];
          if (k)
            rod(from, next, 0.045 * Math.sin(k * 0.31) * (0.55 + speed), foam);
          from = next;
        }
      }
    }
    u.clock.value = t;
    const h = 1.4 + 3.3 * b.sail;
    rod(
      [x - 1.48, y + h - 0.12 * b.wheel, -1.69],
      [x + 1.48, y + h + 0.12 * b.wheel, -1.69],
      0.09,
      wood,
    );
    for (const side of [-1, 1])
      rod(
        [x + side * 1.32, y + h, -1.68],
        [x + side * 1.78, y + 0.27, -0.36],
        0.035,
        gold,
      );
    if(b.prism){
      // The targeting lantern now sits at the origin of the sight line.
      put("brassRing",gold,x,y+h+.2,-1.72,.23,.23,.23);
      put("lamp",aim(b)?.vertical?jade:0xffad54,x,y+h+.2,-1.72,.29,.29,.22);
    }
    const wheel =
      x +
      ((b.prism?.keeper?.phase === "brake" ? 1 - b.prism.keeper.fire : helm)
        ? 1
        : -1);
    put("pole", wood, wheel, y + 0.43, -0.49, 0.17, 0.91, 0.17);
    put("ring", gold, wheel, y + 0.96, -0.49, 0.39, 0.39, 0.39);
    put(
      "brassPole",
      gold,
      wheel,
      y + 0.96,
      -0.49,
      0.21,
      0.21,
      0.21,
      Math.PI / 2,
    );
    for (let k = 0; k < 8; k++) {
      const angle = (k * Math.PI) / 4 + wheelAngle(b);
      put(
        "ball",
        k % 4 ? wood : gold,
        wheel + 0.46 * Math.cos(angle),
        y + 0.96 + 0.46 * Math.sin(angle),
        -0.49,
        0.093,
        0.093,
        0.093,
      );
      rod(
        [wheel, y + 0.96, -0.49],
        [
          wheel + 0.49 * Math.cos(angle),
          y + 0.96 + 0.49 * Math.sin(angle),
          -0.49,
        ],
        0.062,
        wood,
      );
    }
    for (let j = 0; j < 3; j++)
      put(
        "gem",
        b.medals & (1 << j) ? gold : iron,
        x + (j - 1) * 0.36,
        y + 0.21,
        1.44,
        0.32,
        0.44,
        0.32,
        0,
        t,
      );
    if (!b.prism) gate(b, b.index, b.d, t);
    if (b.index + 1 < cuts.length) gate(b, b.index + 1, b.d + 27, t);
    else {
      const z = -b.d - 12 + Math.max(0, (b.prism?.open || 0) - 50) * 0.24;
      waterfall(b, t, z);
      // A shaded inlet behind the cascade masks the open sea as the boat enters.
      box(0x102239, 0, 6, z - 19, 35, 22, 1);
      for (let row = 0; row < 4; row++) {
        const depth = z - 4 - row * 4;
        box(iron, 0, 12, depth, 24, 5, 5);
        for (const side of [-1, 1]) {
          rock(iron, side * 10, 2, depth, 6, 15, 6, 0, row);
          for (let j = 0; j < 3; j++) {
            put(
              "gem",
              j === 1 ? jade : 0x36789b,
              side * (6.6 + j * 0.54),
              1 + j * 0.5,
              depth + j * 0.52,
              1,
              3 + j,
              1,
              0,
              row,
              side * 0.32,
            );
          }
        }
      }
      for (let k = 0; k < 15; k++) {
        const angle = (k * Math.PI) / 14;
        rock(
          iron,
          10 * Math.cos(angle),
          12.8 * Math.sin(angle),
          z - 1.8,
          5,
          6,
          7,
          0,
          k,
        );
      }
    }
    const k = b.prism?.keeper;
    const giant = k?.phase === "wave";
    if (giant || (breakers.includes(b.index) && b.d > crest - 4)) {
      const waveTime = giant ? (k.grace ? 1 : k.time / deadline(k)) : 0;
      const z = giant
        ? -8.52 * Math.min(1, (1 - waveTime) / 0.79)
        : (crest - b.d) * 1.5;
      wave.scale.y = giant ? T.MathUtils.smoothstep(waveTime, 0.16, 0.29) : 1;
      wave.visible = wave.scale.y > 0.005;
      wave.position.y = -0.57 * (1 - wave.scale.y);
      wave.position.z = z;
      wave.material.uniforms.clock.value = t;
      for (let j = 0; j < (low ? 50 : 100); j++) {
        if (giant && waveTime < 0.21) break;
        const xx = Math.sin(j * 4.3) * 13,
          dy =
            0.18 * Math.sin(xx * 0.66 + t * 4) +
            0.12 * Math.cos(xx * 1.6 - t * 2),
          u = (t * 2.6 + 0.618 * j) % 1;
        put(
          "ball",
          foam,
          xx,
          -0.49 + wave.scale.y * (1.4 + dy + u * (1 - u) * 1.56),
          z + 0.6 + dy * 1.8 + u * 0.5,
          0.14,
          0.23 * (1 - u),
          0.15,
        );
      }
    }
    if (b.surge) {
      const v = 1 - b.surge / 48;
      for (let j = 0; j < 36; j++) {
        const a = j * 2.4;
        put(
          "ball",
          j % 4 || !b.surf ? foam : gold,
          x + Math.sin(a) * (1.7 + v * 2),
          0.18 + v * (1 - v) * (5 + (j % 7)),
          Math.cos(a) * (2 + v * 2),
          0.13,
          0.48 * (1 - v),
          0.13,
        );
      }
    }
    for (let j = 0; j < 2; j++)
      if (waveAhead(b))
        inlay(
          put,
          x + (j ? 1 : -1),
          y + 0.08,
          0,
          0.6,
          b.braced[j] ? jade : red,
        );
  }
  return draw;
}
import { braceHint } from "./undertow.mjs";
export function sailingHint(b, i, key, jump, fire) {
  if (!b.prism && fire != null && waveAhead(b)) {
    const hint = braceHint(b, i, fire, jump);
    if (hint) return hint;
  }
  const { helm, x, low } = route(b);
  const task = command(b, i, key, jump);
  if (task) return task;
  if (b.prism) {
    const target = aim(b);
    if (!target) return "Şelale açıldı · Geçiyoruz";
    const ok = i === helm ? target.horizontal : target.vertical;
    const act =
      i === helm
        ? target.dx < 0
          ? "← Sola"
          : "Sağa →"
        : target.dy > 0
          ? key + " tut"
          : key + " bırak";
    return (
      (i === helm ? "Dümen" : "Yelken") +
      " · " +
      (ok
        ? i === helm
          ? "Dümeni bırak"
          : b.prism.step === 2
            ? key + " bas-bırak"
            : b.prism.step === 0
              ? key + " tut"
              : key + " bırak"
        : act) +
      " · %" +
      Math.floor((b.prism.fill * 100) / 54)
    );
  }
  if (b.reason) return b.reason;
  if (reef(b)) {
    const gust = windSide(b) < 0 ? "← Rüzgâr" : "Rüzgâr →";
    if (i !== helm)
      return b.sail > 0.05
        ? key + " bırak · Yelkeni indir"
        : gust + " · Yelkeni kapalı tut";
    const error = x - b.x - b.v * 7;
    return (
      gust +
      " · " +
      (Math.abs(error) < 0.94
        ? "Rotayı koru"
        : error < 0
          ? "Sola kır"
          : "Sağa kır")
    );
  }
  if (
    i !== helm &&
    (b.index === 5 || b.index === 8) &&
    b.d <= 12 &&
    !safeSail(b)
  )
    return key + " tut · Yelkeni şimdi aç";
  if (waveAhead(b) && !b.braced[i])
    return "Dalga geliyor · " + jump + " ile tutun";
  if (waveAhead(b) && b.braced[i] && !b.braced[1 - i])
    return "Tutundun · Eşini bekle";
  if (b.steamGuard && b.guard && b.surge) return "Buhar korudu · Hız kaybı yok";
  if (b.guard && b.surge) return "Fener korudu · Hız kaybı yok";
  if (b.surge > 24)
    return b.surf
      ? "Dalga desteği · Hızlandınız"
      : "Dalga vurdu · Yavaşladınız";
  const delta = x - b.x - b.v * 7;
  return i === helm
    ? "Dümen · " +
        (Math.abs(delta) < 0.94 ? "Rotadasın" : delta < 0 ? "← Sola" : "Sağa →")
    : (low ? key + " bırak · Kemer" : key + " tut · Akıntı") +
        " %" +
        Math.round(b.sail * 100);
}
