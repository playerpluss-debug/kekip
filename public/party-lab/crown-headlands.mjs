// Continue the last row of the biome mesh out over the underlying island.
// A single indexed strip includes the grass lip, cliff strata and tide line.
export function headlands(T, root, geometry, material, edge, animated) {
  const positions = [],
    colors = [],
    indices = [],
    flow = [];
  const levels = [0, 0.36, 0.72, 1, 1.01, 0.97, 1.04, 1.12, 1.16];
  const heights = [0.19, 0.26, 0.67, 0.44, 0.02, -1.9, -4.5, -5.47, -5.85];
  const rock = ['#916550', '#554062', '#668db2', '#a67860', '#442e47', '#536665'];
  const cap = ['#efd097', '#70569c', '#d9f6ff', '#e1b876', '#755266', '#8fa865'];
  const relief = [0.28, 1.8, 3.65, 0.69, 2.98, 1.3];
  const count = edge.length - 1,
    L = levels.length;
  for (let i = 0; i <= count; i++) {
    const { x, z, k, color } = edge[i % count],
      a = Math.atan2(z, x);
    const fold = Math.sin(9 * a + Math.sin(5 * a)) + 0.57 * Math.sin(21 * a) + 0.25 * Math.cos(47 * a);
    const promontory = Math.max(0, fold);
    const extension = 4.7 + Math.max(-1, fold) * 2 + promontory * 2.4;
    const nx = Math.cos(a),
      nz = Math.sin(a);
    const stream = [0, 2, 4].includes(k) && Math.abs(Math.sin(3 * a + 0.5)) < 0.107;
    for (let j = 0; j < L; j++) {
      const distance = levels[j] * extension;
      const rise = stream ? 0 : relief[k] * promontory;
      const y = heights[j] + (j === 2 ? rise : j === 3 ? rise * 0.5 : j === 5 ? fold * 0.6 : 0);
      positions.push(x + nx * distance, y, z + nz * distance);
      const c = j === 0 ? color.clone() : new T.Color(j < 4 ? cap[k] : rock[k]);
      c.multiplyScalar(
        [1, 0.85, 1, 0.84, 0.75, 0.5, 0.87, 0.56, 0.36][j] * (1 + 0.09 * Math.sin(41 * a + j)),
      );
      if (stream && j > 0) c.set(k === 4 ? '#ff7238' : '#63d9e8');
      colors.push(c.r, c.g, c.b);
      flow.push(stream && j > 0 ? (k === 4 ? 2 : 1) : 0, distance - y);
      if (j && i) {
        const p = i * L + j;
        indices.push(p - L - 1, p - L, p, p - L - 1, p, p - 1);
      }
    }
  }
  const g = geometry(new T.BufferGeometry());
  for (const [key, array, size] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['current', flow, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(array, size));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = material(0xffffff, { vertexColors: true, side: T.DoubleSide, roughness: 0.924 });
  const time = { value: 0 };
  animated.push((t) => (time.value = t));
  m.onBeforeCompile = (s) => {
    s.uniforms.tideTime = time;
    s.vertexShader =
      'attribute vec2 current; varying vec2 river; varying vec3 shore;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nriver=current;shore=position;');
    s.fragmentShader =
      'uniform float tideTime; varying vec2 river; varying vec3 shore;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   float strata=sin(shore.y*5.+sin(shore.x*.63)+cos(shore.z*.79));
   diffuseColor.rgb*=1.+.095*strata;
   if(shore.y < -4.55){
    float surf=sin(shore.x*1.3+shore.z*.87+tideTime*1.35);
    float wash=1.-smoothstep(-5.54,-5.18+surf*.18,shore.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.81,.84),wash*.91);
    // Broken foam crests travel along the shoreline without extra geometry.
    float edge=shore.y+5.32-.11*surf;
    float lace=sin(shore.x*4.1+shore.z*2.7-tideTime*1.6)+cos(shore.z*5.3+tideTime);
    float foam=(1.-smoothstep(.025,.115,abs(edge+.025*lace)))*smoothstep(-1.2,.55,lace);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.98,1.),foam*.74);
   }
   if(river.x>.24){
    float hot=step(1.2,river.x);
    float wave=sin(river.y*5.-tideTime*mix(5.,1.7,hot));
    diffuseColor.rgb+=mix(vec3(.34,.55,.6),vec3(.75,.21,.015),hot)*smoothstep(.6,1.,wave);
    totalEmissiveRadiance+=vec3(.68,.075,.01)*hot;
   }`,
      );
  };
  const cliff = new T.Mesh(g, m);
  cliff.receiveShadow = true;
  root.add(cliff);
  return g;
}
