import { deadline } from "./keeper.mjs";
import { machine, ease } from "./sea-motion.mjs";
const clamp = (v) => Math.min(1, Math.max(0, v));

const brass = 0xe6a44b,
  copper = 0xae5236,
  iron = 0x182838,
  enamel = 0x16616a,
  light = 0x8effed,
  rope = 0xd39c67;
export function automaton({ box, rod, put, low, mist }) {
  return (b, t, z) => {
    const r = b.prism,
      k = r?.keeper;
    if (!k || r.open > 62) return;
    const { arms, y, depth, slam, drop, back, f, lift } = machine(b, t, z);
    const hook = k.phase === "hook",
      brake = k.phase === "brake";
    const glow = hook ? 0xff6b32 : light;
    // Paired exhaust stacks fold back as the lock is released. A bank of
    // pressure shutters on the striking side opens before the hook drops.
    const vent = k.phase==="steam" || k.phase==="vent";
    for (const side of [-1,1]) {
      const warning = hook && side===-k.side ? ease(f/.68)*(1-drop) : 0;
      const spread = .26 + .47*warning + .56*lift;
      const base = [side*1.64,y+.23,depth-.78];
      const top = [side*(2.18+spread),y+2.89-.85*lift,depth-.96];
      rod(base,top,.48,iron);
      for(let j=0;j<3;j++) {
        const u=.74+.12*j;
        put("brassPole",j===1?enamel:brass,base[0]+(top[0]-base[0])*u,
          base[1]+(top[1]-base[1])*u,depth-.78-.18*u,.81,.17,.81,0,0,-side*spread*.61);
      }
      for(let j=0;j<5;j++) {
        const a=.23+j*.23+spread;
        const x=side*(1.66+Math.sin(a)*1.12), h=y+.51+Math.cos(a)*1.14;
        box(j%2?enamel:copper,x,h,depth+.21,.45,1.43,.42,0,0,-side*a);
        box(warning>.34?0xff6622:brass,x+side*Math.sin(a)*.57,
          h+Math.cos(a)*.57,depth+.46,.42,.11,.1,0,0,-side*a);
      }
      mist?.exhaust(top,side,t,vent);
    }
    // Follow the hook during the wind-up, brace just before the splash
    // and soften the face when the last coil falls away.
    const follow=hook?ease(f/.39)*(1-drop):0;
    const squint=slam*.59+.32*drop;
    const blink=(1-squint)*(1-.94*Math.pow(Math.max(0,Math.cos(t*1.8)),72));
    // Spun enamel hull, copper diving hood, fluted shoulder armour.
    put("housing", enamel, 0, y, depth, 1, 1, 0.93);
    put("hood", copper, 0, y + 0.81, depth, 1, 1, 1);
    for (const [h, radius] of [
      [-3.61, 2.48],
      [-3.28, 2.28],
      [-0.26, 2.04],
      [0.96, 2.12],
      [1.18, 2.08],
    ]) {
      put(
        "brassRing",
        brass,
        0,
        y + h,
        depth,
        radius,
        radius * 0.94,
        0.84,
        Math.PI / 2,
      );
    }
    for (let j = -5; j <= 5; j++) {
      let a = j * 0.27;
      put(
        "ball",
        brass,
        1.98 * Math.sin(a),
        y - 0.17,
        depth + 1.85 * Math.cos(a),
        0.115,
        0.115,
        0.115,
      );
      if (j % 2 === 0)
        rod(
          [2 * Math.sin(a), y + 1.21, depth + 1.97 * Math.cos(a)],
          [0.67 * Math.sin(a), y + 2.47, depth + 0.67 * Math.cos(a)],
          0.071,
          brass,
        );
    }
    put("brassPole", iron, 0, y + 2.56, depth, 1.54, 0.26, 1.54);
    put("lamp", glow, 0, y + 2.98, depth, 0.65, 0.84, 0.65);
    put("brassPole", brass, 0, y + 3.41, depth, 0.94, 0.19, 0.94);
    for (const { s, joint, elbow, end } of arms) {
      mist?.impact(end,slam,t);
      const eye = s * 0.72,
        ex = eye + b.x*.028*(1-follow)-k.side*.18*follow,
        ey = y + .44 - .1*drop + .12*follow - .11*slam;
      put(
        "brassPole",
        iron,
        eye,
        y + 0.45,
        depth + 1.78,
        1.38,
        0.74,
        1.38,
        Math.PI / 2,
      );
      put("brassRing", brass, eye, y + 0.45, depth + 2.17, 0.66, 0.66, 0.95);
      put("lamp", glow, ex, ey, depth + 2.2, 0.68, 0.68 * blink, 0.18);
      put("ball", iron, ex, ey, depth + 2.3, 0.26, 0.36 * blink, 0.12);
      put(
        "lamp",
        0xfff7c3,
        ex - 0.13,
        ey + 0.15 * blink,
        depth + 2.4,
        0.12,
        0.12 * blink,
        0.1,
      );
      box(
        copper,
        eye,
        y + .94 + .16*lift - .1*slam + .13*follow,
        depth + 2.34,
        1.44,
        0.22,
        0.4,
        0,
        0,
        -s * (.37*follow - .12 + .22*slam),
      );
      // Split copper cheek guards close before contact and unlock
      // in succession as the two players free the pressure core.
      const guard = hook ? ease((f-.22)/.46)*(1-drop) : slam;
      const recoil = .22*back + .14*drop;
      for (let j=0;j<4;j++) {
        const a=.24+j*.24+.18*guard;
        const cx=s*(1.36+.36*Math.cos(a)+.23*lift);
        const cy=y+.32-.385*j+.36*guard-recoil;
        const cz=depth+1.38+.24*Math.sin(a);
        box(j%2?enamel:iron,cx,cy,cz,.61,.43,.48,0,s*.54,s*(a-.71));
        box(brass,cx,cy+.16,cz+.22,.56,.057,.082,0,s*.54,s*(a-.71));
      }
      const brow=[s*1.38,y+1.31+lift*.22,depth+1.52];
      const tip=[s*(2.18+.56*guard),y+1.8+.66*guard,depth+.56];
      rod(brow,tip,.18,brass);
      rod(tip,[tip[0],tip[1]-.51,tip[2]],.13,iron);
      // Piston rods slide inside thicker sleeves. Caps rotate with the elbow.
      put("ball", iron, ...joint, 1.91, 1.91, 1.91);
      const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
      for (const [a, b] of [
        [joint, elbow],
        [elbow, end],
      ]) {
        rod(a, b, 0.48, brass);
        rod(mix(a, b, 0.16), mix(a, b, 0.71), 0.87, enamel);
        for (const u of [0.19, 0.64])
          rod(mix(a, b, u), mix(a, b, u + 0.055), 0.96, copper);
        const offset = (v) => [v[0], v[1], v[2] + 0.5];
        rod(offset(mix(a, b, 0.21)), offset(mix(a, b, 0.88)), 0.105, brass);
      }
      put("ball", iron, ...elbow, 1.65, 1.65, 1.65);
      put(
        "brassRing",
        brass,
        elbow[0],
        elbow[1],
        elbow[2] + 0.67,
        0.61,
        0.61,
        0.94,
      );
      put(
        "brassPole",
        copper,
        elbow[0],
        elbow[1],
        elbow[2] + 0.73,
        0.74,
        0.26,
        0.74,
        Math.PI / 2,
      );
      put("ball", enamel, ...end, 1.19, 1.19, 1.19);
      put("brassRing", brass, end[0], end[1], end[2] + 0.35, 0.57, 0.57, 0.93);
      for (const finger of [-1, 1]) {
        const start = [end[0] + finger * 0.38, end[1], end[2]];
        const mid = [
          end[0] + finger * (0.75 - 0.3 * slam),
          end[1] - 0.75,
          end[2] + 0.22,
        ];
        rod(start, mid, 0.32, copper);
        rod(
          mid,
          [end[0] + finger * 0.25, end[1] - 1.13, end[2] + 0.4],
          0.21,
          brass,
        );
      }
      // Coils loosen under load, but stay attached to the moving wrist.
      for (let j = 0; j < 3 - r.step; j++) {
        const at = [-s * 1.69, y - 1 + j * 0.34, depth + 2.08];
        let last = end;
        for (let m = 1; m <= 8; m++) {
          const u = m / 8,
            p = mix(end, at, u);
          p[1] -=
            4*u*(1-u)*(.28+.12*j+.08*Math.sin(t*3+j))
              *(1-.78*slam-.52*follow);
          p[2] += 0.46 * Math.sin(u * Math.PI);
          rod(last, p, 0.079, rope);
          last = p;
        }
        rod(at, [-s * 6.8, 0.2, z + 0.1], 0.082, rope);
      }
      if (s === -k.side && (hook || back > 0)) {
        const tip = mix(
          [end[0], end[1] - 0.74, end[2]],
          [s * 0.84, 4.4 - 3.75 * (drop + back), -1.68],
          hook ? ease(f / 0.42) : back,
        );
        rod(end, tip, 0.115, iron);
        for (let j = 1; j <= 8; j++) {
          put(
            "brassRing",
            j % 2 ? brass : iron,
            ...mix(end, tip, j / 9),
            0.126,
            0.25,
            0.54,
            0,
            j % 2 ? 1.18 : 0,
          );
        }
        let last = tip;
        for (let j = 1; j <= 15; j++) {
          const a = j * 0.31,
            next = [
              tip[0] + s * (1 - Math.cos(a)) * 0.62,
              tip[1] - 0.68 * Math.sin(a),
              tip[2],
            ];
          rod(last, next, 0.23 - j * 0.011, brass);
          last = next;
        }
      }
      if (hook && s === -k.side) {
        for (let j = 0; j < 12; j++) {
          const dz = 2 - j * 0.74;

          box(0xff5832, s * -3.27, -0.19, dz, 0.14, 0.1, 0.62);
          for (const sign of [-1, 1])
            box(
              light,
              k.side * 4.9 + sign * 0.36,
              -0.19,
              dz,
              0.89,
              0.1,
              0.14,
              0,
              -sign * 0.5,
            );
        }
      }
      if (slam > 0.4 || (back > 0.36 && s === -k.side)) {
        const u = slam > 0.4 ? k.time / deadline(k) : k.time / 42;
        for (let j = 0; j < (low ? 10 : 24); j++) {
          const a = j * 2.4,
            age = clamp((u - (slam > 0.4 ? 0.19 : 0)) * 2.7);
          if (age <= 0 || age >= 1) continue;
          put(
            "ball",
            0xb6fffb,
            (slam > 0.4 ? s * 5.7 : -k.side * 0.84) + Math.sin(a) * age * 3,
            4 * age * (1 - age) * (1 + (j % 4)),
            (slam > 0.4 ? depth + 2 : -1.68) + Math.cos(a) * age * 3,
            0.16,
            0.45 * (1 - age),
            0.16,
          );
        }
      }
    }
    // A brass pointer sweeps across the safe enamel band. The two halves
    // of the rim light in opposite directions as the crew reverses.
    if(brake){
      const face=depth+2.57,cy=y-1.26;
      for(let i=0;i<=25;i++){
        const angle=(i/25-.5)*3.8;
        const safe=i>=8&&i<=19;
        box(i>=11&&i<=16?0xffe69b:safe?light:i>19?0xff5822:brass,1.48*Math.sin(angle),cy+1.48*Math.cos(angle),face,.11,safe?.27:.15,.09,0,0,-angle);
      }
      const theta=(k.heat/100-.5)*3.8;
      rod([0,cy,face+.12],[1.46*Math.sin(theta),cy+1.46*Math.cos(theta),face+.12],.105,0xffeacc);
      for(let j=0;j<14;j++){
        const x=(j<7?-1:1)*(.22+(j%7)*.19);
        box(k.turn>=(j+1)*6?light:iron,x,cy-.74,face+.15,.14,.17,.11);
      }
    }
    const ring = brake
      ? k.heat > 76
        ? 0xff4223
        : k.heat >= 32
          ? light
          : copper
      : brass;
    put("pole", iron, 0, y - 1.26, depth + 1.94, 2.21, 0.44, 2.21, Math.PI / 2);
    put("ring", ring, 0, y - 1.26, depth + 2.26, 1, 1, 1);
    for(let leaf=0;leaf<6;leaf++) {
      const open=ease((r.step+lift)/3);
      const a=leaf*Math.PI/3+open*.69;
      box(leaf%2?enamel:copper,Math.cos(a)*(.43+open*.39),
        y-1.26+Math.sin(a)*(.43+open*.39),depth+2.24,.52,.24,.11,0,0,a+.78);
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + Math.min(k.turn, 84 - k.turn) * 0.066;
      box(
        j % 3 ? ring : enamel,
        Math.sin(a) * 1.13,
        y - 1.26 + Math.cos(a) * 1.13,
        depth + 2.22,
        0.31,
        0.39,
        0.32,
        0,
        0,
        -a,
      );
    }
    if (["vent", "steam"].includes(k.phase)) {
      for (let j = 0; j < (low ? 14 : 36); j++) {
        const u = (k.time / 48 + j * 0.618) % 1;
        put(
          "ball",
          0xe1fbff,
          (j % 2 ? 1 : -1) * (2 + u * 2),
          y + u * u * 3,
          depth + 1 + Math.sin(j) * u,
          0.49 * u,
          0.8 * u,
          0.54 * u,
        );
      }
    }
  };
}
