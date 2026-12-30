import { vines } from "./orchard-bank.mjs";
import { aqueduct, millworks, weathered } from "./mill.mjs";
import * as T from "three";

// Bake local-space façades into one opaque batch and one lit window batch.
export function inlet(scene, low) {
  const village = new T.Group();
  scene.add(village);
  const solid = [],
    glass = [],
    vinesAt = [],
    vents = [];
  const works = millworks(solid,low);
  let structure;
  for (const side of [-1, 1])
    for (let k = 0; k < 8; k++) {
      if (side<0 && k===5) continue; // Reserved for the lighthouse foundation.
      const type = (k + (side>0 ? 1 : 0)) % 4;
      const rear = k >= 5,
        yaw = rear ? -side * 0.26 : -side * 1.34;
      const x =
          side *
          (rear ? 5 + (k - 5) * 4.45 : (side<0 && k<3?17.6:14.3) + 1.05 * Math.sin(k * 7 + side)),
        z = rear ? -19.85 - 0.9 * (k - 5) : 15 - k * 5.1;
      const cosine = Math.cos(yaw),
        sine = Math.sin(yaw);
      const local = (u, y, v) => [
        x + u * cosine + v * sine,
        y,
        z + v * cosine - u * sine,
      ];
      const dark = 0x232b32,
        beam = 0x543123,
        trim = 0xd7a775;
      const wall = [0x397677, 0xaf6144, 0xc79c67, 0x677576][(k + side + 1) % 4];
      const roof = [0x214748, 0x773d31, 0x344653][k % 3];
      const h = 3.3 + ((k * 5 + side + 1) % 4) * 0.87,
        w = 1.52 + 0.12 * (k % 3),
        peak = [2.42,1.17,1.8,1.36][type];
      const put = (c, u, y, v, a, b, d, r = 0, lit = false) => {
        const obj = new T.Object3D();
        obj.position.set(...local(u, y, v));
        obj.rotation.set(0, yaw, r, "YXZ");
        obj.scale.set(a, b, d);
        obj.updateMatrix();
        (lit ? glass : solid).push([obj.matrix, c]);
      };
      if (k!==5 && type!==3)
        vinesAt.push(local(side*w*.83,h-.16,1.82));
      works.build(put,local,yaw,h,w,type,side);
      put(wall, 0, h / 2 + 0.1, 0, 2 * w, h - 0.2, 3.1);
      put(beam, 0, 0.13, 0, 2 * w + 0.7, 0.3, 4.6);
      if (!low) {
        for (let j = 1; j < h / 0.31; j++)
          put(j % 3 ? wall : beam, 0, j * 0.31, 1.557, 2 * w, 0.024, 0.023);
        if (type!==2 && h > 4.6) {
          put(dark, 0, 1.14, 1.63, 0.89, 1.86, 0.13);
          put(roof, 0, 1.12, 1.71, 0.73, 1.72, 0.08);
          put(trim, 0.25, 1.09, 1.79, 0.08, 0.08, 0.11);
        }
      }
      for (const sign of [-1, 1]) {
        put(dark, sign * (w - 0.16), -0.45, -1.86, 0.23, 1.7, 0.23);
        put(
          beam,
          sign * w * 0.57,
          -0.36,
          1.96,
          w * 1.1,
          0.15,
          0.16,
          sign * 0.64,
        );
        if (!low) {
          put(beam, sign * w, h * 0.57, 0, 0.1, 0.121, 3.11);
          put(dark, sign * w, h * 0.5, -1.53, 0.15, h, 0.12);
          put(beam, sign * (w + 0.04), h * 0.29, 0, 0.13, 0.14, 3.12);
          put(dark, sign * (w + 0.05), h - 0.92, 0, 0.12, 1.16, 0.98);
          for (const col of [-1, 1])
            put(
              0xffcb79,
              sign * (w + 0.13),
              h - 0.92,
              col * 0.205,
              0.06,
              0.9,
              0.32,
              0,
              true,
            );
        }
        put(dark, sign * (w - 0.16), -0.45, 1.95, 0.21, 1.7, 0.21);
        put(beam, sign * w, h / 2, 1.56, 0.14, h, 0.16);
        // Structural braces below the gable and a projecting drip edge.
        const span=w+.35, slope=Math.atan2(peak,w);
        put(beam,sign*span*.5,h+peak*(1-span/(2*w)),2.01,
          span/Math.cos(slope),.17,.18,-sign*slope);
        put(trim,sign*span*.5,h+peak*(1-span/(2*w))+.072,2.105,
          span/Math.cos(slope),.035,.025,-sign*slope);
        put(dark,sign*span,h-peak*.35/w,0,.18,.14,4.33);
        if(type===2||type===3) {
          put(beam,sign*w*.53,h+peak*.24,1.62,
            Math.hypot(w*.78,peak*.48),.105,.11,-sign*Math.atan2(peak*.48,w*.78));
        }
        const rows = low ? 4 : 8;
        for (let j = 0; j < rows; j++) {
          const u = j / rows;
          if (sign === 1)
            put(
              wall,
              0,
              h + peak * (u + 0.5 / rows),
              0,
              2 * w * (1 - u),
              peak / rows + 0.01,
              3.08,
            );
          const pitch = Math.atan2(peak, w);
          const angle = -sign * pitch;
          const fall = 0.085 * Math.sin(u * Math.PI);
          put(
            j === rows-1 ? dark : roof,
            sign * (u + 0.5 / rows) * (w + 0.33),
            h + peak * (1 - (u + 0.5 / rows) * (1 + 0.33 / w)) - fall,
            0,
            Math.hypot(w + 0.33, peak * (1 + 0.33 / w)) / rows + 0.12,
            0.22,
            3.96,
            angle,
          );
        }
        for (let floor = 0; floor < (h > 5 ? 2 : 1); floor++) {
          const y = h - 1.05 - floor * 2.12,
            U = sign * w * 0.48;
          put(dark, U, y, 1.59, 0.97, 1.42, 0.15);
          put((k+floor+sign+1)%3===0?0x675446:floor?0xf39d58:0xffcf8d, U, y, 1.68, 0.74, 1.13, 0.06, 0, true);
          put(beam, U, y, 1.73, 0.064, 1.21, 0.08);
          put(beam, U, y + 0.1, 1.74, 0.83, 0.062, 0.08);
          if(!low && (type===0 || type===2)){
            put(roof,U+sign*.605,y,1.7,.239,1.34,.11);
            for(const dy of [-.41,.41])
              put(dark,U+sign*.605,y+dy,1.77,.25,.066,.05);
          }
          put(trim, U, y - 0.72, 1.72, 1.13, 0.12, 0.36);
        }
      }
      put(dark, 0, h, 1.6, w * 2, 0.16, 0.21);
      if(type>1)put(0xffd185, 0, h + 0.48, 1.58, 0.49, 0.49, 0.12, Math.PI / 4, true);
      if (type===1) {
        put(beam, 0, h - 1.86, 1.96, w * 2, 0.16, 0.95);
        put(beam, 0, h - 1.24, 2.37, w * 2, 0.09, 0.11);
        for (let j = -4; j <= 4; j++)
          put(dark, j * w * 0.24, h - 1.56, 2.37, 0.06, 0.66, 0.06);
      }
      put(dark,0,h+peak+.05,0,.27,.2,4.24);
      const top = h + peak + 0.18;
      put(beam, -0.87, top - 1, -0.39, 0.54, 2, 0.59);
      put(trim, -0.87, top, -0.39, 0.69, 0.18, 0.72);
      vents.push(local(-0.87, top, -0.39));
    }
  aqueduct(solid,glass,low);
  for (const batch of [solid, glass]) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      batch === glass
        ? new T.MeshBasicMaterial({ color: new T.Color(1.57, 1.12, 0.78) })
        : new T.MeshStandardMaterial({ roughness: 0.81 }),
      batch.length,
    );
    batch.forEach(([mat, c], j) => {
      mesh.setMatrixAt(j, mat);
      mesh.setColorAt(j, new T.Color(c));
    });
    if(batch===solid){
      structure=mesh;
      weathered(mesh.material);
      mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.computeBoundingSphere();
      mesh.boundingSphere.radius+=2;
    }
    village.add(mesh);
  }
  vents.unshift([0, 0, 0], [0, 0, 0]);
  const wind = vines(village,low,vinesAt);
  const n = low ? 4 : 10,
    geo = new T.BufferGeometry(),
    pos = new T.Float32BufferAttribute(
      new Float32Array(vents.length * n * 3),
      3,
    );
  geo.setAttribute("position", pos);
  const smoke = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying float opacity;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;opacity=.13*(1.-uv.x);gl_PointSize=clamp((190.+650.*uv.x)/max(1.,-v.z),2.,84.);}",
      fragmentShader:
        "varying float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.84,.74,.69,opacity*(1.-smoothstep(.04,.49,r)));}",
    }),
  );
  const uv = new T.Float32BufferAttribute(new Float32Array(pos.count * 2), 2);
  geo.setAttribute("uv", uv);
  smoke.frustumCulled = false;
  village.add(smoke);
  return (active, t, winch) => {
    village.visible = active;
    if (!active) return;
    structure.instanceMatrix.clearUpdateRanges();
    works.turn(structure,t);
    wind(t);
    const pressure =
      winch && !winch.open ? Math.min(winch.heat, winch.water) / 48 : 0;
    for (let j = 0; j < pos.count; j++) {
      const index = Math.floor(j / n),
        steam = index < 2;
      if (steam && pressure <= 0.15) {
        pos.setXYZ(j, 0, -100, 0);
        continue;
      }
      const [x, y, z] = vents[index],
        u = (t * (steam ? 0.83 : 0.21) + j / n + index * 0.38) % 1;
      uv.setX(j, u);
      if (steam)
        pos.setXYZ(
          j,
          (index ? 3.68 : -3.68) + u * 0.36 * Math.sin(j + t * 4),
          2.56 + u * pressure * 2.35,
          8.98 + 0.21 * u,
        );
      else
        pos.setXYZ(
          j,
          x + u * u * 2.5 + 0.21 * Math.sin(t + u * 7),
          y + 3.7 * u,
          z + u * 0.35,
        );
    }
    pos.needsUpdate = uv.needsUpdate = true;
  };
}
