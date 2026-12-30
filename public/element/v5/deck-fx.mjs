import * as T from "three";
export function deckFX(scene, low) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    }),
    192,
  );
  // Shared, bounded history of thermal imprints. Only the two stationary
  // wooden decks accept marks, so they cannot float over a moving lift.
  const marks = [],
    stamp = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 st;varying vec3 state;void main(){
   st=uv-.5;state=instanceColor;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
        fragmentShader: `varying vec2 st;varying vec3 state;void main(){
    float r=length(st)*(1.+.078*sin(st.x*31.+st.y*9.));
    float t=state.x;
    float ripple=exp(-62.*abs(r-.08-.4*t))*(1.-t);
    float base=1.-smoothstep(.12,.32,r);
    float hot=state.y;
    vec3 shade=mix(vec3(.012,.072,.091),vec3(.085,.022,.012),hot);
    vec3 rim=mix(vec3(.23,.79,1.),vec3(1.8,.39,.016),hot);
    gl_FragColor=vec4(mix(shade,rim,ripple),(.62*base+ripple)*(1.-t));
    #include <colorspace_fragment>
   }`,
      }),
      24,
    );
  stamp.frustumCulled = false;
  stamp.count = 0;
  stamp.visible = false;
  scene.add(stamp);
  const pulls = [0, 0];
  const tmp = new T.Object3D(),
    color = new T.Color(),
    events = [];
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return (s, p, i, gait, enabled) => {
    if (!i) mesh.count = stamp.count = 0;
    if (!enabled) {
      events.length = marks.length = 0;
      stamp.visible = false;
      mesh.visible = false;
      return;
    }
    const k = s.tale?.skiff?.prism?.keeper;
    const step = k
      ? {
          contact: 0,
          launch: false,
          landing: k.pulls > pulls[i] && k.time < 24,
        }
      : gait.deck;
    pulls[i] = k?.pulls || 0;
    if (step.landing || step.launch || step.contact) {
      const offset = step.contact * 0.16;
      events.push({
        seat: i,
        t: s.t,
        x: p.x + Math.cos(p.heading) * offset,
        z: p.z - Math.sin(p.heading) * offset,
        y: step.launch ? 0 : p.y,
        hot: s.tale.fire === i,
        wide: step.landing || step.launch,
        heading: p.heading,
      });
    }
    if (
      !low &&
      !k &&
      (step.contact || step.landing) &&
      ["jetty", "far"].includes(p.floor)
    ) {
      marks.push(events.at(-1));
      if (marks.length > 24) marks.shift();
    }
    if (i === 1) {
      for (let j = marks.length - 1; j >= 0; j--) {
        const e = marks[j],
          u = (s.t - e.t) / 76;
        if (u < 0 || u >= 1) {
          marks.splice(j, 1);
          continue;
        }
        tmp.position.set(e.x, e.y + 0.061, e.z);
        tmp.rotation.set(-Math.PI / 2, e.heading, 0, "YXZ");
        const size = (e.wide ? 1.61 : 0.5) * (1 + 0.47 * u);
        tmp.scale.set(size, e.wide ? size : size * 1.45, 1);
        tmp.updateMatrix();
        stamp.setMatrixAt(stamp.count, tmp.matrix);
        stamp.setColorAt(stamp.count++, color.setRGB(u, +e.hot, 0));
      }
      stamp.visible = stamp.count > 0;
      stamp.instanceMatrix.needsUpdate = true;
      if (stamp.instanceColor) stamp.instanceColor.needsUpdate = true;
    }
    for (let k = events.length - 1; k >= 0; k--) {
      const e = events[k],
        u = (s.t - e.t) / (e.wide ? 26 : 16);
      if (u >= 1 || u < 0) {
        events.splice(k, 1);
        continue;
      }
      if (e.seat !== i) continue;
      const count = e.wide ? (low ? 12 : 26) : low ? 3 : 6;
      for (let j = 0; j < count && mesh.count < 192; j++) {
        const angle =
          e.heading + Math.PI + (e.wide ? j * 2.4 : Math.sin(j * 7) * 0.9);
        const radius =
          (0.13 + u * (e.wide ? 1.15 : 0.48)) * (0.9 + 0.18 * Math.cos(4 * j));
        const lift =
          4 * u * (1 - u) * (e.wide ? 0.54 : 0.17) * (0.45 + (j % 4) * 0.23);
        tmp.position.set(
          e.x + radius * Math.sin(angle),
          e.y + 0.05 + (e.hot ? lift * 0.63 + u * 0.27 : lift),
          e.z + radius * Math.cos(angle),
        );
        const size = (1 - u) * (e.wide ? 0.042 : 0.025);
        tmp.scale.set(size, size * (e.hot ? 2.2 : 1.35), size);
        tmp.rotation.set(u * 4, angle, j + u);
        tmp.updateMatrix();
        mesh.setMatrixAt(mesh.count, tmp.matrix);
        mesh.setColorAt(
          mesh.count++,
          color.setHex(
            e.hot ? (j % 3 ? 0xff9438 : 0xffed91) : j % 3 ? 0x45daff : 0xc9ffff,
          ),
        );
      }
    }
    mesh.visible = mesh.count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}
