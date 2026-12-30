import { crankPose } from "./load-path.mjs";
import { tideClock } from "./tide-clock.mjs";
// The suspended net lifts clear of the throw lane. No separate render clock for progress.
export function gantry({ put, rod, paintRing, low }) {
  const brass = 0xf6b850,
    iron = 0x273044,
    hemp = 0xdeaa68;
  return (d, t, step = 0) => {
    const w = d.winch,
      u = (w?.turn || 0) / 30,
      lift = u * u * (3 - 2 * u);
    const level = (w?.water || 0) / 48,
      hot = (w?.heat || 0) / 48;
    tideClock({put,rod,low},w,lift,t);
    const y = 2.6 - 1.35 * level;
    const boomY = 3.42 + 0.66 * lift,
      boomZ = 6 + 0.25 * lift;
    for (const sign of [-1, 1]) {
      const x = sign * 5.92;
      put("board", 0x623735, x, 1.98, 8.8, 0.21, 3.96, 0.23);
      put("board", 0x885038, sign * 4.5, 4.02, 8.8, 3.2, 0.16, 0.22);
      rod([x, 2.12, 8.8], [sign * 4.39, 3.99, 8.8], 0.15, iron);
      for (let i = 0; i < 6; i++) {
        paintRing(x, 0.42 + i * 0.078, 8.8, 0.2, hemp);
        put("ball", brass, sign * (3.22 + i * 0.5), 3.96, 8.94, 0.1, 0.1, 0.1);
      }
      for (let i = 0; i < 4; i++)
        paintRing(sign * 5.32, 0.08 + i * 0.082, 9.48, 0.42 + 0.018 * i, hemp);
      put("pole", iron, sign * 5.32, 0.31, 9.48, 0.25, 0.61, 0.25);
      put("pole", brass, sign * 5.32, 0.63, 9.48, 0.38, 0.1, 0.38);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 3,
        color = sign > 0 ? 0xff9142 : 0x5df6f8;
      put("board", 0x885038, x, 2.1, 8.8, 0.31, 4.2, 0.36);
      rod([x + sign * 1.1, 0, 8.8], [x, 2.5, 8.8], 0.17, iron);
      for (const h of [0.26, 1, 3.9]) paintRing(x, h, 8.8, 0.26, brass);
      put("ring", iron, x, 3.8, 9, 0.38, 0.38, 0.38);
      // The left pulley is driven by the reservoir, the right by the fire brake.
      const drive=sign>0?hot:level;
      const angle=sign*(drive+lift)*4;
      put("brassPole",iron,x,3.8,8.93,.95,.12,.95,Math.PI/2);
      put("brassRing",brass,x,3.8,9.08,.445,.445,.57);
      put("brassPole",brass,x,3.8,9.12,.178,.24,.178,Math.PI/2);
      const gaugeX=x+sign*.41;
      rod([x,2.72,8.81],[gaugeX,2.72,8.81],.12,iron);
      put("brassPole",iron,gaugeX,2.72,8.92,.56,.19,.56,Math.PI/2);
      put("brassRing",brass,gaugeX,2.72,9.04,.236,.236,.48);
      const needle=2.75-drive*2.37;
      rod([gaugeX,2.72,9.05],[gaugeX+.205*Math.cos(needle),2.72+.205*Math.sin(needle),9.05],.04,color);
      for (let j = 0; j < 3; j++)
        put(
          "board",
          brass,
          x,
          3.8,
          9,
          0.71,
          0.055,
          0.09,
          0,
          0,
          angle + (j * Math.PI) / 3,
        );
      if (!w?.open) {
        const charge = sign > 0 ? hot : level;
        for (let j = 0; j < 5; j++)
          put(
            "lamp",
            charge * 5 > j ? 0xffefbc : color,
            x,
            1.98 + j * 0.123,
            9.008,
            0.086,
            0.078,
            0.058,
          );
        put("board", iron, x, 2.22, 8.985, 0.17, 0.71, 0.045);
      }
      rod([x, 3.8, 9], [x, boomY, boomZ], 0.065, hemp);
      rod([x, boomY, boomZ], [sign * 1.65, 1.43 + lift * 2.13, 6], 0.05, hemp);
      if (!low && !w?.open && w?.active)
        for (let j = 0; j < 9; j++) {
          const v = (j / 9 + t * 0.8) % 1;
          if (sign > 0 ? hot : w.flow && level)
            put(
              "ball",
              color,
              x + 0.2 * Math.sin(j * 12 + t),
              sign > 0 ? 1 + v : y + 1 - v,
              9.25,
              0.05,
              0.12,
              0.05,
            );
        }
    }
    put("board", 0x75402a, 0, 4.05, 8.8, 6.7, 0.24, 0.38);
    // Paired curved braces carry the crossbeam without closing the central lane.
    for(const s of [-1,1]){
      let last=[s*3,2.95,8.8];
      for(let j=1;j<=6;j++){
        const a=j*Math.PI/12;
        const pt=[s*(1.84+1.16*Math.cos(a)),2.95+Math.sin(a),8.8];
        rod(last,pt,.155,0x713f24);
        if(j%2===0)put("brassPole",brass,pt[0],pt[1],8.91,.085,.09,.085,Math.PI/2);
        last=pt;
      }
    }
    // Open staves expose the actual water surface and a narrow sight glass.
    put("pole", 0x573429, -3, y - 0.39, 9.15, 0.79, 0.08, 0.79);
    for (let j = 1; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      put(
        "board",
        j % 2 ? 0x995936 : 0x754124,
        -3 + 0.402 * Math.sin(a),
        y,
        9.15 + 0.402 * Math.cos(a),
        0.153,
        0.82,
        0.054,
        0,
        a,
        0,
      );
    }
    if (level > 0)
      put(
        "pole",
        0x28b9eb,
        -3,
        y - 0.35 + level * 0.35,
        9.15,
        0.72,
        level * 0.7,
        0.72,
      );
    const source = [-3.18, 3.28, 9.21];
    for (const dz of [-0.1, 0.1])
      rod([-4.54, 3.58, 9.21 + dz], [-3.18, 3.28, 9.21 + dz], 0.11, brass);
    rod([-4.54, 3.5, 9.21], [-3.18, 3.2, 9.21], 0.14, iron);
    if (!w?.open && w?.flow && level > 0 && level < 1) {
      rod(source, [-3.12, y - 0.32 + level * 0.71, 9.21], 0.082, 0x6bdafa);
    }
    // Toothed wheel and pawl track the thermal brake.
    // Equal pitch radii. The second casting sits half a tooth out of phase.
    const crank = crankPose(true,hot);
    const spin = -crank.angle;
    rod([3,1.15,9.29],crank.pin,.092,iron);
    put("brassPole",brass,...crank.pin,.148,.18,.148,Math.PI/2);
    for (const j of [0, 1]) {
      const x = 3 + j * 0.98,
        rotation = j ? spin + Math.PI / 16 : -spin;
      put(
        "brassCog",
        j ? 0x48848b : hot > 0.75 ? 0xff7430 : 0xbb6737,
        x,
        1.15,
        9.14,
        0.525,
        0.525,
        1,
        0,
        0,
        rotation,
      );
      put("brassRing", brass, x, 1.15, 9.226, 0.388, 0.388, 0.388);
      put("brassPole", iron, x, 1.15, 9.13, 0.215, 0.41, 0.215, Math.PI / 2);
      put("brassPole", brass, x, 1.15, 9.35, 0.143, 0.055, 0.143, Math.PI / 2);
      rod([x, 0.09, 8.89], [x, 1.15, 8.89], 0.17, iron);
      for (let k = 0; k < 6; k++) {
        const a = rotation + (k * Math.PI) / 3;
        put(
          "ball",
          brass,
          x + 0.39 * Math.sin(a),
          1.15 - 0.39 * Math.cos(a),
          9.251,
          0.052,
          0.052,
          0.044,
        );
      }
    }
    const pressure = Math.min(level, hot);
    for (const side of [-1, 1]) {
      const x = side * 3.68;
      put("brassPole", iron, x, 1.98, 8.98, 0.67, 0.12, 0.67, Math.PI / 2);
      put("brassRing", brass, x, 1.98, 9.06, 0.31, 0.31, 0.31);
      const angle = (side < 0 ? level : hot) * 4.2 - 2.1;
      rod(
        [x, 1.98, 9.09],
        [x + 0.23 * Math.sin(angle), 1.98 + 0.23 * Math.cos(angle), 9.09],
        0.033,
        side < 0 ? 0x75eeff : 0xff7635,
      );
      rod([x, 1.68, 8.98], [3 * side, 1.52, 8.98], 0.07, brass);
      put(
        "brassPole",
        brass,
        x,
        2.39 + pressure * 0.09,
        8.98,
        0.15,
        0.28,
        0.15,
      );
    }
    rod([3.44, 0.34, 9.17], [3.42 + 0.21 * hot, 1.01, 9.17], 0.1, brass);
    put("pole", brass, 3, 1.15, 9.12, 0.165, 0.34, 0.165, Math.PI / 2);
    for (const h of [-0.35, 0.34]) paintRing(-3, y + h, 9.15, 0.435, brass);
    put("pole", 0x46cfea, -3, y - 0.32 + level * 0.71, 9.15, 0.79, 0.03, 0.79);
    rod([-3, 3.8, 9], [-3, y + 0.45, 9.15], 0.055, hemp);
    put(
      "ring",
      hot > 0.73 ? 0xffe589 : hot ? 0xff6222 : brass,
      3,
      1.15,
      9.14,
      0.46,
      0.46,
      0.46,
    );
    put("board", iron, 3, 1.15, 9.15, 0.14, 1, 0.15, 0, 0, -hot * 1.3);
    for (const side of [-1, 1]) {
      const end = [side * 3, boomY, boomZ];
      rod([side * 3, 4, 8.8], end, 0.16, iron);
      rod([side * 3, 2, 8.8], end, 0.12, brass);
    }
    const top = 1.43 + lift * 2.13;
    rod([-1.65, top, 6], [1.65, top, 6], 0.11, hemp);
    const fall = 1.18 * (1 - lift) + 0.09;
    for (let row = 0; row < 3; row++) {
      for (let j = 0; j < 12; j++) {
        const x = -1.65 + j * 0.275;
        for (const sign of [-1, 1]) {
          const z = 6 + 0.05 * Math.sin(j * 0.4 + t);
          rod(
            [x, top - (fall * (row + (sign > 0 ? 1 : 0))) / 3, z],
            [x + 0.275, top - (fall * (row + (sign < 0 ? 1 : 0))) / 3, z],
            0.021,
            hemp,
          );
        }
        if (!row && !(j % 2))
          put(
            "pole",
            j % 4 ? brass : 0xb3382b,
            x,
            top - fall,
            6,
            0.13,
            0.19,
            0.13,
            0,
            0,
            Math.PI / 2,
          );
      }
    }
    rod([-1.65, top - fall, 6], [1.65, top - fall, 6], 0.057, iron);
    put("board", 0x884f33, 5.9, 1.12, 14.5, 0.19, 2.24, 0.19);
    rod([5.9, 2.2, 14.5], [4.85, 2.2, 14.5], 0.14, iron);
    const age = d.bellAt ? Math.max(0, step - d.bellAt) : 120;
    const swing =
      Math.sin(t) * 0.04 + Math.sin(age * 0.36) * 0.42 * Math.exp(-age * 0.055);
    put("bell", brass, 4.95, 1.76, 14.5, 1, 1, 1, 0, 0, swing);
    put("ball", iron, 4.95 + swing, 1.5, 14.5, 0.16, 0.2, 0.16);
    if (!d.photo) put("lamp", 0xffdf86, 4.95, 1.42, 14.51, 0.086, 0.13, 0.086);
    else {
      put("board", 0xffefd6, 5.9, 1.3, 14.63, 0.78, 0.63, 0.04);
      put("board", 0xac6e55, 5.9, 1.34, 14.66, 0.69, 0.45, 0.02);
      for (const x of [5.8, 6])
        put("ball", iron, x, 1.33, 14.69, 0.18, 0.25, 0.04);
    }
  };
}
