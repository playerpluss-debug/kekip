import * as T from "three";
// Tapered helical streams anchored at the solved handhold and moving mechanism.
// One reusable strip buffer per player. Hidden immediately on loss of contact.
export function currents(scene, low) {
  const segments = low ? 14 : 28;
  const flows = [0, 1].map(() => {
    const geometry = new T.BufferGeometry(),
      xyz = new T.BufferAttribute(new Float32Array(3 * (segments + 1) * 6), 3);
    xyz.setUsage(T.DynamicDrawUsage);
    const uv = [],
      idx = [];
    for (let strand = 0; strand < 3; strand++)
      for (let j = 0; j <= segments; j++) {
        const a = (strand * (segments + 1) + j) * 2;
        uv.push(j / segments, 0, j / segments, 1);
        if (j) idx.push(a - 2, a - 1, a, a, a - 1, a + 1);
      }
    geometry.setIndex(idx);
    geometry.setAttribute("position", xyz);
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { heat: { value: 0 }, phase: { value: 0 } },
      vertexShader: `varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform float heat,phase;
 void main(){
 float streak=pow(.5+.5*cos(20.*st.x-phase),3.);
 float core=1.-abs(st.y*2.-1.);
 vec3 c=mix(vec3(.014,.51,1.),vec3(1.,.14,.006),heat);
 c+=mix(vec3(.42,1.,1.),vec3(1.,.85,.29),heat)*pow(core,4.);
 gl_FragColor=vec4(c,core*(.42+.57*streak));
 #include <colorspace_fragment>
 }`,
    });
    const mesh = new T.Mesh(geometry, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, xyz };
  });
  const axis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    end = new T.Vector3();
  return {
    reset() {
      for (const f of flows) f.mesh.visible = false;
    },
    connect(i, start, target, hot, t) {
      const { mesh, xyz } = flows[i];
      end.fromArray(target);
      axis.subVectors(end, start);
      if (axis.lengthSq() < 0.01) return;
      axis.normalize();
      across.set(0, 1, 0);
      if (Math.abs(axis.y) > 0.92) across.set(1, 0, 0);
      across.cross(axis).normalize();
      up.crossVectors(axis, across);
      mesh.visible = true;
      mesh.material.uniforms.heat.value = +hot;
      mesh.material.uniforms.phase.value = t * (hot ? 14 : 9);
      for (let strand = 0; strand < 3; strand++)
        for (let j = 0; j <= segments; j++) {
          const u = j / segments,
            amp = Math.sin(Math.PI * u),
            theta =
              strand * 2.094 + u * (hot ? 5.9 : 4.6) - t * (hot ? 5 : 3.8);
          const radial =
            amp * (0.17 + 0.046 * Math.sin(u * 15 - 9 * t + strand));
          const x = start.x + u * (end.x - start.x),
            y = start.y + u * (end.y - start.y) + amp * (hot ? 0.19 : -0.12),
            z = start.z + u * (end.z - start.z);
          for (let k = 0; k < 2; k++) {
            const r =
              radial + (k - 0.5) * (0.113 + 0.047 * strand) * Math.sqrt(amp);
            const a = Math.cos(theta) * r,
              b = Math.sin(theta) * r;
            xyz.setXYZ(
              (strand * (segments + 1) + j) * 2 + k,
              x + across.x * a + up.x * b,
              y + across.y * a + up.y * b,
              z + across.z * a + up.z * b,
            );
          }
        }
      xyz.needsUpdate = true;
    },
  };
}
