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
      : Math.max(contact, 0.35 * running, Math.min(1, (p.pulse || 0) / 15)),
  };
}
const vertexShader = `
varying vec2 v;
uniform float strength,scaleFX;
void main(){
 v=uv;
 vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
 eye.xy+=position.xy*vec2(.43,.61)*scaleFX*(1.+strength*.55);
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
  vec2 uv=vec2(p.x*2.3,h*3.-time*3.8);
  float f=.68*noise(uv)+.32*noise(uv*2.72);
  float x=p.x+.42*h*sin(8.*h-time*5.)+(f-.5)*h*.84;
  float taper=1.-smoothstep(.05,.96,h);
  float field=(.64-abs(x))*.93*taper+.46*(f-.48)-.17*h;
  float flame=smoothstep(.015,.23,field)*smoothstep(.02,.27,h)*(1.-smoothstep(.76,1.,h));
  float ember=exp(-7.*p.x*p.x-12.*pow(abs(h-.31),2.));
  alpha=clamp(flame+.29*ember,0.,1.);
  col=mix(vec3(1.7,.084,.008),vec3(2.5,1.03,.07),smoothstep(.02,.4,field));
  col+=vec3(1.,1.1,.57)*smoothstep(.37,.63,field);
 }else{
  // Travelling sheet, crest and a smaller counter-flow below the palm.
  float x=p.x;
  float phi=x*3.7+time*4.8;
  float mask=max(0.,1.-x*x);
  float center=.36+.1*sin(phi)+.08*x+.055*sin(time*7.+x*7.);
  float dist=abs(p.y-center);
  float width=mask*(.09+.053*cos(phi*1.7)+.04*noise(vec2(time*2.,x*3.)));
  float liquid=1.-smoothstep(width,width+.025,dist);
  float rim=1.-smoothstep(.0,.026,abs(dist-width));
  float glint=pow(max(0.,cos(phi*1.36)),5.);
  float crest=1.-smoothstep(.008,.03,abs(p.y-.47+.16*sin(phi+.75)));
  alpha=mask*(.83*liquid+.7*crest+.27*exp(-dist*6.));
  col=mix(vec3(.008,.21,.62),vec3(.02,.91,1.28),liquid);
  col+=vec3(.75,1.,1.28)*(rim+.62*crest+glint*.59);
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
          transparent: true,
          depthWrite: false,
        }),
      );
      mesh.renderOrder = 3;
      scene.add(mesh);
      return { mesh, bone, uniforms, flow: low ? null : stream(scene, j) };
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
    for (const [j, { bone, mesh, uniforms, flow }] of hands.entries()) {
      mesh.visible = active;
      if (bone) bone.getWorldPosition(mesh.position);
      else mesh.position.set(p.x + (j ? 1 : -1) * 0.27, p.y + 0.65, p.z);
      light.position.addScaledVector(mesh.position, 0.5);
      mesh.position.y += scale * (hot ? 0.103 : 0.075);
      flow?.(active && !hot, mesh.position, s.t, scale);
      uniforms.scaleFX.value = scale;
      uniforms.time.value = t + i * 3.17 + j * 0.67;
      uniforms.strength.value = strength;
      uniforms.heat.value = hot ? 1 : 0;
    }
    light.position.y += 0.11;
    light.position.x += Math.sin(p.heading ?? Math.PI) * 0.29;
    light.position.z += Math.cos(p.heading ?? Math.PI) * 0.29;
    light.color.setHex(hot ? 0xff712b : 0x42caff);
    light.intensity = active
      ? scale *
        (0.34 + strength * 0.78) *
        (hot ? 1 + 0.11 * Math.sin(t * 21) + 0.09 * Math.sin(t * 14) : 0.88)
      : 0;
    spray.visible = active;
    if (!active) return;
    spray.material.emissive.setHex(hot ? 0xff6409 : 0x0478b5);
    spray.material.emissiveIntensity = hot ? 1.42 : 0.72;
    for (let j = 0; j < count; j++) {
      const seed = j * 2.39996,
        side = j % 2;
      const u = (t * (hot ? 1.76 : 1.31) + j * 0.618) % 1;
      const radius =
        scale * (0.043 + 0.12 * u) * (0.75 + 0.33 * Math.cos(seed));
      const size =
        scale *
        (hot ? 0.014 : 0.023) *
        (1 + strength) *
        Math.sin(Math.PI * u) ** 0.55;
      tmp.position.copy(hands[side].mesh.position);
      const travel = burst ? 1.62 * u : running * 0.27 * u;
      const phi = seed + t * (hot ? 2.5 : 4.6);
      tmp.position.x += radius * Math.cos(phi) - Math.sin(p.heading ?? Math.PI) * travel;
      tmp.position.z += radius * Math.sin(phi) - Math.cos(p.heading ?? Math.PI) * travel;
      tmp.position.y +=
        scale *
        (hot
          ? u * (0.39 + 0.19 * Math.sin(seed) + 0.28 * strength) - 0.12
          : (0.21 + 0.14 * Math.cos(seed) + 0.2 * strength) * 4 * u * (1 - u) -
            0.34 * u -
            0.06);
      tmp.scale.set(size, size * (hot ? 2.2 : 1 + u * 0.8), size);
      tmp.rotation.z = 0.26 * Math.cos(phi);
      tmp.updateMatrix();
      spray.setMatrixAt(j, tmp.matrix);
      spray.setColorAt(
        j,
        tint.setHex(
          hot ? (j % 3 ? 0xff8c24 : 0xffe184) : j % 4 ? 0x46ccff : 0xdeffff,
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
  const n = 12,
    track = Array.from({ length: n + 1 }, () => new T.Vector3());
  const g = new T.PlaneGeometry(1, 1, n, 1);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
 void main(){
 float v=abs(2.*st.y-1.);
 float edge=smoothstep(.35,.82,v);
 gl_FragColor=vec4(mix(vec3(.01,.26,.87),vec3(.54,1.1,1.3),edge),.74*(1.-st.x)*(1.-smoothstep(.81,1.,v)));
 #include <colorspace_fragment>
 }`,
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
        theta = side * 2.1 + t * 0.092 - u * 3.6;
      const radius = scale * (0.064 + 0.126 * u),
        width = scale * (1 - u * 0.83) * 0.059;
      for (const j of [0, 1]) {
        const d = radius + (j ? 1 : -1) * width;
        attr.setXYZ(
          i + j * (n + 1),
          a.x + d * Math.cos(theta),
          a.y +
            scale * (0.061 * Math.sin(theta * 1.75) - 0.29 * u * u) +
            width * (j - 0.5),
          a.z + d * Math.sin(theta),
        );
      }
    }
    attr.needsUpdate = true;
  };
}
