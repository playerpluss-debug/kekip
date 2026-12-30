import * as T from "three";

// All distances measured from the waterline. The two mill wheels and their
// paddles share the village batch. Only the moving matrices change.
export function millworks(solid, low) {
  const wheels = [];
  function build(put, local, yaw, h, w, type, side) {
    const oak = 0x563526, tar = 0x233239, rim = 0xb67c42, lime = 0xd4bb8d;
    const lintel = (x,y,X,Y,z,d,c) =>
      put(c,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),d,d,Math.atan2(Y-y,X-x));
    if (type === 0) {
      // A hoist projects from a recessed loft. The tackle hangs in front
      // of the closed doors, well behind the walkable pier.
      put(tar,0,h+.46,1.62,1.25,1.41,.13);
      for (const s of [-1,1]) {
        put(oak,s*.29,h+.43,1.71,.54,1.23,.1);
        lintel(0,h-.1,s*.55,h+.95,1.8,.068,rim);
        put(tar,s*.48,h+1.17,2.2,.12,.16,1.64);
      }
      put(oak,0,h+1.19,2.91,1.17,.19,.19);
      put(tar,0,h+.48,2.91,.056,1.38,.056);
      put(rim,0,h-.16,2.91,.2,.31,.18);
    } else if (type === 1) {
      // Offset clerestory with a copper ventilator.
      put(oak,0,h+1.39,0,1.32,1.7,2.54);
      for(let j=0;j<5;j++)
        put(tar,0,h+1.57+j*.135,1.32,1.15,.08,.17);
      for(const s of [-1,1])
        put(0x38615b,s*.39,h+2.35,0,.97,.16,2.91,-s*.37);
    } else if (type === 2) {
      const pivot = new T.Object3D(), piece = new T.Object3D();
      pivot.position.set(...local(0,1.02,2.26));
      pivot.rotation.y = yaw;
      pivot.updateMatrix();
      const parts = [];
      function part(c,x,y,z,a,b,d,r) {
        piece.position.set(x,y,z);
        piece.rotation.z=r;
        piece.scale.set(a,b,d);
        piece.updateMatrix();
        parts.push([solid.length,piece.matrix.clone()]);
        solid.push([new T.Matrix4().multiplyMatrices(pivot.matrix,piece.matrix),c]);
      }
      const n=low?12:20;
      for(let j=0;j<n;j++) {
        const r=j*2*Math.PI/n, x=Math.cos(r), y=Math.sin(r);
        part(j%2?oak:0x84502e,x*1.48,y*1.48,0,.44,.09,.81,r+.26);
        for(const s of [-1,1]) {
          part(tar,x*1.39,y*1.39,s*.41,.15,8.96/n,.1,r);
          if(j%2===0)part(rim,x*1.38,y*1.38,s*.48,.088,.088,.06,r);
        }
        if(j%2===0)part(oak,x*.7,y*.7,0,1.44,.14,.32,r);
      }
      part(rim,0,0,0,.46,.46,1.56,.78);
      wheels.push({parts,base:pivot.matrix.clone(),side});
    } else {
      // Salt drying rack beneath striped canvas.
      for(let j=-4;j<=4;j++) {
        const x=j*w*.215, c=j%2?lime:0x2b6866;
        put(c,x,h-.23,2.08,w*.22,.09,1.05);
        put(c,x,h-.39,2.58,w*.22,.29+.06*Math.cos(j*2),.07);
      }
      for(const s of [-1,1]) {
        put(oak,s*w*.94,h*.5,2.52,.095,h,.095);
        lintel(s*w*.93,h-.97,s*w*.41,h-.28,2.51,.09,oak);
      }
    }
  }
  const spin=new T.Matrix4(), result=new T.Matrix4();
  function turn(mesh,t) {
    for(const {parts,base,side} of wheels) {
      spin.makeRotationZ(t*.28*side).premultiply(base);
      for(const [id,m] of parts)mesh.setMatrixAt(id,result.multiplyMatrices(spin,m));
      mesh.instanceMatrix.addUpdateRange(parts[0][0]*16,parts.length*16);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {build,turn};
}

// Metric surface coordinates prevent stretching on posts and rafters.
export function weathered(mat, metal=false) {
  mat.customProgramCacheKey=()=>metal?"salt-metal":"salt-oak";
  mat.onBeforeCompile=shader=>{
    const decl="varying vec3 millP; varying vec3 millN; varying float millY;\n";
    shader.vertexShader=decl+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      millP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      millN=normal;
      millY=(instanceMatrix*vec4(position,1.)).y;`);
    shader.fragmentShader=decl+shader.fragmentShader.replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      vec2 faceUV=abs(millN.y)>.65?millP.xz:(abs(millN.x)>.65?millP.zy:millP.xy);
      float pattern=sin(faceUV.x*4.7+sin(faceUV.y*6.))+cos(faceUV.y*9.3-faceUV.x*3.);
      float flecks=sin(dot(faceUV,vec2(47.,61.))+pattern*6.);
      float wetLine=1.-smoothstep(-.4,1.25,millY+.09*pattern);
      ${metal?`
      float oxide=smoothstep(.74,1.87,pattern+.31*flecks);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.114,.103),oxide*.49);
      roughnessFactor=clamp(.27+.41*oxide+.06*flecks,.21,.76);`:`
      float grain=faceUV.y*79.+pattern*2.4;
      float course=millY*3.57+.06*sin(faceUV.x*3.);
      float joint=abs(fract(course)-.5);
      float bed=1.-smoothstep(.012,.034+fwidth(course),joint);
      float salt=smoothstep(.64,1.67,pattern+.24*flecks);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.331,.286,.211),salt*.18);
      diffuseColor.rgb*=1.-.29*bed;
      float cut=sin(grain)/(1.+fwidth(grain));
      diffuseColor.rgb*=.94+.067*pattern+.072*cut+.035*flecks;
      roughnessFactor=mix(.81,.39,wetLine);`}
      diffuseColor.rgb*=1.-.35*wetLine;`);
  };
}

// Old elevated water supply, seen behind both portraits. All supports
// are beyond the back edge of the playable wharf, at z >= 21.
export function aqueduct(solid, glass, low) {
  const obj = new T.Object3D();
  function add(c,x,y,z,w,h,d,r=0,lit=false) {
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    obj.rotation.z=r;
    obj.updateMatrix();
    (lit?glass:solid).push([obj.matrix.clone(),c]);
  }
  const stone=0x72695d, cap=0xb6966a, iron=0x283839;
  for(let i=-3;i<=3;i++) {
    const x=6*i;
    add(stone,x,1.3,23,1.41,4.4,2.1);
    add(cap,x,3.23,23,1.77,.34,2.53);
    add(iron,x,.13,23,1.77,.76,2.6);
    add(iron,x,6.97,23,.19,1.35,.19);
    add(0xffad59,x,7.57,23,.32,.49,.32,0,true);
    add(iron,x,7.86,23,.46,.12,.46);
    if (i===3) break;
    const steps=low?9:15;
    for(let j=0;j<steps;j++) {
      const a=(j+.5)*Math.PI/steps;
      const key=j===(steps-1)/2;
      add(key?cap:j%3?stone:0x826e59,x+3+2.73*Math.cos(a),
        3.31+2.73*Math.sin(a),23,key?1.29:.89,9.94/steps,2.14,a);
      if(!low) {
        const u=6*(j+.5)/steps-3;
        const rise=Math.sqrt(Math.max(0,8.7-u*u));
        add(0x5a504a,x+3+u,4.91+rise*.5,23,6/steps,3.23-rise,1.92);
      }
    }
    add(iron,x+3,6.53,23,6,.39,2.51);
    add(0x925334,x+3,6.86,23,6,.36,1.76);
    add(cap,x+3,7.14,23,6,.18,1.87);
  }
}
