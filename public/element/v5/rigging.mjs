import { garlands } from "./garland.mjs";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { breeze } from "./wind.mjs";
import * as T from "three";

// One indexed canvas per side. The seams and patch are woven into the mesh;
// only the free hem moves. Pin the upper corners to the timber frame.
function canvas(side, low) {
  const columns = low ? 10 : 20,
    rows = low ? 8 : 16;
  const cloth = new T.PlaneGeometry(1, 1, columns, rows);
  const pos = cloth.attributes.position;
  const colors = [],
    dye = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = (i % (columns + 1)) / columns,
      v = Math.floor(i / (columns + 1)) / rows;

    const hem = v > 0.9 || u < 0.06 || u > 0.94;
    dye.setHex(hem ? 0xe4ad68 : side < 0 ? 0x166e78 : 0x963d29);
    dye.multiplyScalar(0.85 + 0.15 * Math.cos(8 * Math.PI * u));
    colors.push(dye.r, dye.g, dye.b);
    pos.setXYZ(
      i,
      side * (3.15 + 2.72 * u),
      3.95 - v * (1.32 + 0.21 * Math.sin(3.14 * u) + 0.05 * Math.sin(31 * u)),
      8.82,
    );
  }
  cloth.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.96,
  });
  // Thread, double hem and two emblems share the original cloth UVs.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 weaveUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n weaveUV=uv;",
      );
    shader.fragmentShader =
      "varying vec2 weaveUV;uniform float flame;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=weaveUV-.5;
      p.x*=1.78;
      float rr=length(p);
      float hem=max(abs(p.x)/1.78,abs(p.y));
      float line=abs(hem-.416);
      float motif=abs(rr-.312);
      float a=atan(p.y,p.x);
      float dots=step(.45,cos(32.*a))*(1.-smoothstep(.005,.018,abs(rr-.359)));
      float tip=smoothstep(-.16,.23,p.y);
      float bend=flame*.067*sin(p.y*15.)*tip;
      float drop=length(vec2((p.x-bend)*(1.31+tip*1.65),p.y))-.209;
      float cut=length(vec2((p.x+.032)*1.8,p.y+.074))-.10;
      float ink=max(1.-smoothstep(-.005,.009,max(drop,-cut)),dots);
      ink=max(ink,1.-smoothstep(.003,.014,min(line,motif)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.69,.25),ink*.92);
      diffuseColor.rgb*=.96+.04*sin(weaveUV.x*360.)/(1.+fwidth(weaveUV.x)*330.);
    `,
      );
    shader.uniforms.flame = { value: side > 0 ? 1 : 0 };
  };
  const mesh = new T.Mesh(cloth, material);
  mesh.castShadow = !low;
  mesh.receiveShadow = true;
  return {
    mesh,
    update(t, seconds) {
      for (let i = 0; i < pos.count; i++) {
        const u = (i % (columns + 1)) / columns,
          v = Math.floor(i / (columns + 1)) / rows;
        const gust = breeze(seconds - v * 0.22, side * (3.15 + 2.72 * u), 8.82);
        pos.setX(i, side * (3.15 + 2.72 * u) + 0.24 * v * v * gust);
        pos.setY(
          i,
          3.95 -
            v * (1.32 + 0.21 * Math.sin(3.14 * u) + 0.05 * Math.sin(31 * u)) +
            0.17 * v * v * gust * gust,
        );
        pos.setZ(
          i,
          8.82 +
            v *
              (0.29 * Math.sin(t * 1.6 + side * u * 4) +
                0.074 * Math.sin(24 * u + v * 2 + t * 2.2) +
                0.12 *
                  Math.sin(u * 14 - v * 5 + t * 3.2) *
                  Math.sin(Math.PI * u)),
        );
      }
      pos.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}
export function rigging(scene, low) {
  const group = new T.Group(),
    cloths = [canvas(-1, low), canvas(1, low)];
  scene.add(group);
  for (const { mesh } of cloths) group.add(mesh);
  // Twisted strands around a sagging cable, with staggered frayed ends.
  const strands = [];
  for (const side of [-1, 1])
    for (let strand = 0; strand < 3; strand++) {
      const points = [];
      for (let j = 0; j <= 48; j++) {
        const v = j / 48,
          angle = v * 39 + (strand * 2 * Math.PI) / 3;
        const end = Math.max(0, (v - 0.92) / 0.08);
        points.push(
          new T.Vector3(
            side * (2.97 - v * (2.5 + 0.09 * strand)),
            3.91 - 0.68 * v * v + 0.04 * Math.sin(angle) - end * strand * 0.08,
            8.98 + 0.04 * Math.cos(angle) + end * (strand - 1) * 0.12,
          ),
        );
      }
      strands.push(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points),
          low ? 32 : 80,
          0.044,
          low ? 4 : 6,
          false,
        ),
      );
    }
  const ropeMaterial = new T.MeshStandardMaterial({
    color: 0xc58347,
    roughness: 0.93,
  });
  const gustTime = { value: 0 };
  group.add(garlands(low,gustTime));
  ropeMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.gustTime = gustTime;
    shader.vertexShader =
      "uniform float gustTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    float tail=pow(clamp((2.97-abs(position.x))/2.5,0.,1.),2.);
    transformed.y+=tail*.078*sin(gustTime*3.1+position.x);
    transformed.z+=tail*(.1*sin(gustTime*1.86+position.x*.63)+.04*sin(gustTime*4.6));
    `,
      );
  };
  group.add(new T.Mesh(mergeGeometries(strands),ropeMaterial));
  for(const strand of strands) strand.dispose();
  let lastTime;
  return (a, t, concealed = false) => {
    group.visible = !concealed && a.chapter === 12 && !a.skiff;
    if (group.visible && lastTime !== t) {
      gustTime.value = t;
      lastTime = t;
      for (const cloth of cloths) cloth.update(t, a.age / 60);
    }
  };
}
