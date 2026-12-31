import { bracer } from "./regalia.mjs";
import * as T from "three";
import { fireSeat } from "./powers.mjs";

// Both cameras use the same pose and simulation tick. Nothing here drives input.
export function stateFor(s, i) {
  const p = s.players[i],
    a = s.tale,
    hot = fireSeat(s) === i;
  const running = Math.min(1, Math.hypot(p.vx || 0, p.vz || 0) / 5);
  const burst = !!(p.power || p.dash || p.strike);
  const winch = a?.dock?.winch;
  const pump = a?.dock?.sluice;
  const load =
    pump?.held & (1 << i)
      ? 0.38 + (0.42 * (hot ? pump.heat : pump.flow)) / 100
      : 0;
  const contact =
    winch?.active & (1 << i) && !winch.open
      ? Math.min(1, (winch[hot ? "heat" : "water"] || 0) / 48)
      : 0;
  return {
    hot,
    running,
    burst,
    strength: burst
      ? 1
      : Math.max(
          load,
          winch?.jammed && contact ? (hot ? .08 : 1) : contact,
          0.35 * running,
          Math.min(1, (p.pulse || 0) / 15),
        ),
  };
}
const vertexShader = `
varying vec2 v;
uniform vec3 drift; uniform float strength,scaleFX;
void main(){
 v=uv;
 vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
 eye.xy+=position.xy*vec2(.46,.69)*scaleFX*(1.+strength*.55);
 eye.x-=(mat3(viewMatrix)*drift).x*uv.y*uv.y*scaleFX*.027;
 gl_Position=projectionMatrix*eye;
}`;
const fragmentShader = `
varying vec2 v;
uniform float time,strength,heat;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
 mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
}
void main(){
 vec2 p=vec2(v.x*2.-1.,v.y);
 vec3 col;float alpha;
 if(heat>.5){
  float h=p.y;
  vec2 adv=vec2(p.x*3.4,h*4.-time*4.7);
  float f=noise(adv)*.62+noise(adv*2.1)*.26+noise(adv*4.2)*.12;
  float x=p.x+h*(.25*sin(h*9.-time*6.)+.82*(f-.5));
  float field=-1.;
  for(int j=-1;j<=1;j++){
    float k=float(j);
    float height=.87-.22*abs(k)+.1*sin(time*7.+k*3.);
    float y=(h-.27)/height;
    float tip=k*.32*(1.-y)+.12*sin(8.*h-time*5.+4.*k);
    float tongue=1.-length(vec2((x-tip)/(.23-.06*abs(k)),(y-.21)*2.1));
    field=max(field,tongue+.84*(f-.55)-max(y,0.)*.56);
  }
  // Integrate the density of the coiling core along the camera ray.
  float optical=0.;
  for(int j=0;j<DEPTH_STEPS;j++){
    float z=(float(j)+.5)/float(DEPTH_STEPS)*2.-1.;
    float bend=.17*sin(z*3.+time*6.-h*9.)*h;
    float depth=length(vec2(x+bend,z*.56));
    float fuel=.44*(1.-smoothstep(.26,.93,h))+.36*(f-.56);
    optical+=smoothstep(.0,.21,fuel-depth)/float(DEPTH_STEPS);
  }
  field+=.39*optical;
  float base=smoothstep(.085,.29,h)*(1.-smoothstep(.83,1.,h));
  alpha=base*(.9*smoothstep(-.16,.12,field)+.45*optical+.032*exp(-4.*x*x));
  col=mix(vec3(1.22,.03,.001),vec3(2.1,.46,.012),smoothstep(-.1,.38,field));
  col+=vec3(.7,1.22,.54)*smoothstep(.35,.82,field+.35-h);
 }else{
  // Refract a moving sky/water gradient through a rippling liquid meniscus.
  vec2 q=vec2(p.x*1.34,(p.y-.38)*4.35);
  float n=noise(q*2.2+vec2(time*1.42,-time*1.56));
  q+=.12*vec2(sin(q.y*4.+time*4.),cos(q.x*3.+time*4.))+.21*(n-.5);
  float phase=atan(q.y,q.x);
  float r=length(q)+.075*sin(phase*3.-time*5.);
  float gap=smoothstep(.33,.68,r+.12*sin(phase*2.+time*3.));
  float curl=smoothstep(-.91,-.17,cos(phase-time*3.7));
  vec3 normal=normalize(vec3(q,sqrt(max(.001,1.-r*r))));
  float facing=pow(1.-normal.z,1.6);
  float band=sin(refract(vec3(0.,0.,-1.),normal,.75).y*17.+n*4.+time*2.);
  float foam=smoothstep(.78,.95,r)*smoothstep(.43,.73,n);
  float glint=pow(max(dot(normal,normalize(vec3(-.43,.64,.72))),0.),35.);
  col=mix(vec3(.004,.078,.22),vec3(.018,.54,.81),.45+.35*band+.2*n);
  col+=vec3(.44,.85,1.)*facing+vec3(.96,1.1,1.18)*(glint+foam);
  alpha=(.024+(.36+.5*strength)*gap*curl)*(1.-smoothstep(.9,1.,r))*(.47+.46*facing+.3*glint+.22*n);
 }
 gl_FragColor=vec4(col,min(1.,alpha)*(.87+.13*strength));
 #include <colorspace_fragment>
}`;
export function elements(scene, actors, low) {
  const players = actors.map(({ root }, i) => {
    const light = new T.PointLight(0xffffff, 0, 2.8);
    if (!low) scene.add(light);
    const hands = ["L", "R"].map((side, j) => {
      const bone = root.getObjectByName("wrist_" + side);
      const uniforms = {
        scaleFX: { value: 1 },
        drift: { value: new T.Vector3() },
        time: { value: 0 },
        strength: { value: 0 },
        heat: { value: 0 },
      };
      const mesh = new T.Mesh(
        new T.PlaneGeometry(),
        new T.ShaderMaterial({
          uniforms,
          vertexShader,
          fragmentShader,
          defines: { DEPTH_STEPS: low ? 3 : 9 },
          transparent: true,
          depthWrite: false,
        }),
      );
      mesh.renderOrder = 3;
      scene.add(mesh);
      return {
        mesh,
        bone,
        uniforms,
        cuff: bracer(scene, root, side),
        flow: low ? null : stream(scene, j),
      };
    });
    const count = low ? 12 : 32;
    const spray = new T.InstancedMesh(
      new T.SphereGeometry(1, 7, 5),
      new T.MeshStandardMaterial({
        roughness: 0.14,
        transparent: true,
        opacity: 0.87,
        depthWrite: false,
      }),
      count,
    );
    spray.frustumCulled = false;
    scene.add(spray);
    return { hands, light, spray, count };
  });
  const tmp = new T.Object3D(),
    tint = new T.Color();
  return (s, i) => {
    const { hands, light, spray, count } = players[i],
      p = s.players[i];
    const { hot, strength, burst, running } = stateFor(s, i);
    const a = s.tale,
      k = a?.skiff?.prism?.keeper;
    const close =
      a?.chapter === 12 &&
      ((!a.skiff && !a.dock.freeLook && a.age < 53) ||
        (k?.phase === "free" && k.time >= 44 && k.time < 91));
    const scale = close ? 0.42 : 1;
    const t = s.t / 60,
      active = !p.swim && p.ride?.kind !== "float";
    light.position.set(0, 0, 0);
    for (const [j, { bone, mesh, uniforms, flow, cuff }] of hands.entries()) {
      cuff?.(a?.chapter === 12, hot, strength);
      mesh.visible = active;
      if (bone) bone.getWorldPosition(mesh.position);
      else mesh.position.set(p.x + (j ? 1 : -1) * 0.27, p.y + 0.65, p.z);
      light.position.addScaledVector(mesh.position, 0.5);
      mesh.position.y += scale * (hot ? 0.103 : 0.075);
      flow?.(active && !hot, mesh.position, s.t, scale);
      uniforms.scaleFX.value = scale;
      uniforms.drift.value.set(p.vx || 0, 0, p.vz || 0).clampLength(0, 7);
      uniforms.time.value = t + i * 3.17 + j * 0.67;
      uniforms.strength.value = strength;
      uniforms.heat.value = hot ? 1 : 0;
    }
    light.position.y -= 0.09;
    light.position.x += Math.sin(p.heading ?? Math.PI) * 0.44;
    light.position.z += Math.cos(p.heading ?? Math.PI) * 0.44;
    light.color.setHex(hot ? 0xff712b : 0x42caff);
    light.intensity = active
      ? scale *
        ((hot ? 0.18 : 0.105) + strength * 0.39) *
        (hot ? 1 + 0.11 * Math.sin(t * 21) + 0.09 * Math.sin(t * 14) : 0.88)
      : 0;
    spray.visible = active;
    if (!active) return;
    spray.material.emissive.setHex(hot ? 0xff6409 : 0x0478b5);
    spray.material.emissiveIntensity = hot ? 1.42 : 0.72;
    spray.count = document.body.classList.contains("noFX") ? Math.ceil(count * .35) : count;
    for (let j = 0; j < spray.count; j++) {
      const seed = j * 2.39996,
        side = j % 2;
      const u = (t * (hot ? 1.76 : 1.31) + j * 0.618) % 1;
      const radius =
        (hot ? 1-.43*u : 1+.55*strength*u) * scale * (0.043 + 0.12 * u) * (0.75 + 0.33 * Math.cos(seed));
      const size =
        scale *
        (hot ? 0.012 : 0.029) *
        (1 + strength) *
        Math.sin(Math.PI * u) ** 0.55;
      tmp.position.copy(hands[side].mesh.position);
      const travel = burst ? 1.62 * u : running * 0.27 * u;
      const phi = seed + t * (hot ? 2.5 : 4.6);
      tmp.position.x +=
        radius * Math.cos(phi) - Math.sin(p.heading ?? Math.PI) * travel;
      tmp.position.z +=
        radius * Math.sin(phi) - Math.cos(p.heading ?? Math.PI) * travel;
      tmp.position.y +=
        scale *
        (hot
          ? u * (0.39 + 0.19 * Math.sin(seed) + 0.28 * strength) - 0.12
          : (0.21 + 0.14 * Math.cos(seed) + 0.2 * strength) * 4 * u * (1 - u) -
            0.34 * u -
            0.06);
      tmp.scale.set(size, size * (hot ? 2.2 : 1 + u * 0.8), size);
      // Droplets turn into their falling arc. Embers rise with a cross draft.
      tmp.rotation.z = hot ? .32*Math.cos(phi)+.21*Math.sin(t*8+seed)
        : Math.atan2(.16*Math.sin(phi),.32+Math.abs(1-2*u))*(1-2*u)*2;
      if(hot) tmp.position.x += .096*scale*u*u*Math.sin(t*5+seed);
      tmp.updateMatrix();
      spray.setMatrixAt(j, tmp.matrix);
      spray.setColorAt(
        j,
        tint.setHex(
          hot ? (u>.64 ? 0xdc4017 : j % 3 ? 0xff8c24 : 0xffe184) : j % 4 ? 0x46ccff : 0xdeffff,
        ),
      );
    }
    spray.instanceMatrix.needsUpdate = true;
    spray.instanceColor.needsUpdate = true;
  };
}

// Advect a narrow stream along the actual wrist path. Reject long edges after
// respawn, reconnect or a change of power. Different cameras share this history.
function stream(scene, side) {
  const n = 18,
    track = Array.from({ length: n + 1 }, () => new T.Vector3());
  const g = new T.PlaneGeometry(1, 1, n, 7);
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      color: 0x44bde6,
      emissive: 0x064c76,
      roughness: 0.13,
      metalness: 0.12,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  let last = -100;
  return (enabled, pos, t, scale) => {
    m.visible = enabled;
    if (!enabled) {
      last = -100;
      return;
    }
    const step = t - last;
    if (step < 0 || step >= n || track[0].distanceTo(pos) > 2.3) {
      for (const p of track) p.copy(pos);
    } else if (step > 0) {
      for (let i = n; i >= step; i--) track[i].copy(track[i - step]);
      for (let i = 0; i < step; i++)
        track[i].lerpVectors(pos, track[step], i / step);
    }
    last = t;
    const attr = g.attributes.position;
    for (let i = 0; i <= n; i++) {
      const a = track[i],
        u = i / n,
        theta = side * 2.1 + t * 0.088 - u * 5.6;
      const radius = scale * (0.078 + 0.059 * u),
        width =
          scale * (1 - u * 0.96) * (0.036 + 0.007 * Math.sin(t * 0.2 - u * 8));
      for (let j = 0; j <= 7; j++) {
        const angle = (j * Math.PI * 2) / 7,
          d = radius + Math.cos(angle) * width;
        attr.setXYZ(
          i + j * (n + 1),
          a.x + d * Math.cos(theta),
          a.y +
            scale * (0.051 * Math.sin(theta) - 0.34 * u * u) +
            width * Math.sin(angle),
          a.z + d * Math.sin(theta),
        );
      }
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  };
}
