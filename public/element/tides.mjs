import * as T from "three";
// Shared noise fields. All surface edges are either displaced or alpha clipped.
const clock = { value: 0 };
const noise = `
varying vec2 st;
uniform float time;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.11369,.13787));
 p3+=dot(p3,p3.yzx+19.19);
 return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float field(vec2 p){return .56*grain(p)+.28*grain(2.12*p+3.2)+.16*grain(4.7*p-1.4);}
`;
const fragments = {
  fire: `
 vec2 p=st*2.-1.;
 float h=st.y;
 vec2 q=vec2(3.*p.x,5.*h-time*3.7);
 float n=field(q+field(q*1.32)*1.4);
 float x=p.x+(n-.5)*(.13+.72*h)+.15*sin(9.*h-time*4.)*h;
 float a=length(vec2(x*1.64,(h-.24)*1.37))+.35*h+.88*(.5-n)+.15*sin(19.*x+7.*h+time*3.)*h;
 vec3 col=mix(vec3(1.,.19,.018),vec3(1.,.79,.08),smoothstep(.14,.46,.83-a));
 col=mix(col,vec3(1.,1.,.83),1.-smoothstep(.2,.37,a));
 float mask=(1.-smoothstep(.68,.76,a))*smoothstep(.0,.14,h);
 float glow=exp(-4.*dot(p-vec2(0,-.35),p-vec2(0,-.35)))*.5;
 gl_FragColor=vec4(col,max(mask,glow)*smoothstep(0.,.12,h)*(1.-smoothstep(.86,1.,h)));
 `,
  drop: `
 vec2 p=st*2.-1.;
 float a=atan(p.y,p.x),r=length(p);
 float swirl=a+time*3.1+r*3.;
 float wave=sin(swirl*3.)*.052+.044*sin(5.*a+time*4.);
 float edge=.57+wave+p.y*.11;
 float v=r/edge;
 float ribbon=smoothstep(.72,.96,sin(swirl*2.+wave*6.))*(1.-smoothstep(.84,.98,r));
 float fres=smoothstep(.43,.99,v);
 vec3 col=mix(vec3(.018,.35,.93),vec3(.13,1.,1.),fres);
 col+=vec3(.8)*smoothstep(.88,.96,v)+vec3(.9)*exp(-120.*dot(p-vec2(-.16,.22),p-vec2(-.16,.22)));
 gl_FragColor=vec4(mix(col,vec3(.68,1.,1.),ribbon),max((1.-smoothstep(.95,1.03,v))*.96,ribbon));
 `,
  smoke: `
 float n=field(vec2(st.x*5.,st.y*4.-time*.85));
 float op=(1.-smoothstep(.08,.48,length(st-.5)))*smoothstep(.22,.77,n);
 gl_FragColor=vec4(.78,.92,1.,.46*op);
 `,
  fall: `
 float u=st.x+.034*sin(st.y*13.+time)+.026*grain(vec2(st.y*12.+time));
 float n=field(vec2(u*18.,st.y*4.+time*3.2));
 float l=grain(vec2(u*60.,st.y*2.+time*1.6));
 vec3 col=mix(vec3(.04,.41,.65),vec3(.51,.96,1.),n);
 col+=smoothstep(.62,.78,.6*n+.4*l);
 float alpha=smoothstep(.02,.19,u)*(1.-smoothstep(.8,.97,u))*smoothstep(0.,.1,st.y)*(1.-smoothstep(.88,1.,st.y));
 gl_FragColor=vec4(col,alpha*(.45+.48*l));
 `,
  sea: `
 vec2 q=st*vec2(10.,5.)+vec2(time*.67,time*.16);
 float n=field(q+field(q*1.76+time*.43));
 float band=abs(n-.47);
 float foam=1.-smoothstep(.0,.04,band);
 vec3 col=mix(vec3(.015,.2,.52),vec3(.05,.89,.99),n*st.y+.14);
 col+=vec3(.4,.64,.72)*foam*.55*st.y;
 col+=vec3(.66)*smoothstep(.91,1.,st.y+n*.044);
 gl_FragColor=vec4(col,.48+.44*st.y);
 `,
  lava: `
 vec2 q=st*vec2(9.,4.)+vec2(time*.28,-time*.55);
 float n=field(q+field(q*2.2+time*.34)*2.);
 float cracks=1.-smoothstep(.025,.102,abs(n-.55));
 vec3 col=mix(vec3(.16,.023,.071),vec3(1.,.23,.013),smoothstep(.19,.52,n));
 col=mix(col,vec3(1.,.86,.21),cracks*.92);
 col+=vec3(.65,.18,.01)*smoothstep(.9,1.,st.y);
 gl_FragColor=vec4(col,1.);
 `,
};
const shaders = new Map();
function patch(parent, kind, w, h, x, y, z, surface = false) {
  const key = kind + surface;
  if (!shaders.has(key)) {
    shaders.set(
      key,
      new T.ShaderMaterial({
        uniforms: { time: clock },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        vertexShader: `varying vec2 st;uniform float time;
 void main(){
 st=uv;vec3 p=position;
 ${surface ? "p.y+=uv.y*(.079*sin(uv.x*31.+time*3.7)+.036*sin(uv.x*57.-time*6.));" : ""}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:
          noise +
          "void main(){" +
          fragments[kind] +
          "if(gl_FragColor.a<.008)discard;}",
      }),
    );
  }
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h, surface ? 88 : 1, 1),
    shaders.get(key),
  );
  o.position.set(x, y, z);
  o.renderOrder = kind === "smoke" ? 3 : 4;
  parent.add(o);
  return o;
}
function motes(parent, n, water = false) {
  const geo = new T.BufferGeometry(),
    points = new Float32Array(n * 3);
  geo.setAttribute("position", new T.BufferAttribute(points, 3));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: new T.Color(water ? 0x87fcff : 0xffac32) } },
    vertexShader: `void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(52./max(.1,-mv.z),1.,10.);}`,
    fragmentShader: `uniform vec3 tint;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint+.4*(1.-smoothstep(.0,.16,d)),1.-smoothstep(.13,.48,d));}`,
  });
  const o = new T.Points(geo, m);
  o.frustumCulled = false;
  o.renderOrder = 6;
  parent.add(o);
  return (x, y, z, t, spread = 1, wake = 1) => {
    for (let i = 0; i < n; i++) {
      const a = i * 19.41,
        u = (t * (0.67 + 0.19 * Math.cos(a)) + i * 0.618) % 1;
      points[3 * i] =
        x + spread * (Math.cos(a) * 0.21 + Math.sin(a + u * 4) * u * 0.4);
      points[3 * i + 1] =
        y +
        wake *
          (water
            ? u * (1 - u) * (1.1 + Math.sin(a))
            : u * (1.13 + Math.sin(a) * 0.44));
      points[3 * i + 2] = z + Math.sin(a) * 0.26;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
export function atmosphere(scene) {
  const g = new T.Group();
  scene.add(g);
  const fire = patch(g, "fire", 1.62, 1.92, 0, 0, 0),
    smoke = patch(g, "smoke", 2.3, 3, 0, 0, 0);
  const hands = [
    patch(g, "fire", 1.05, 1.29, 0, 0, 0),
    patch(g, "drop", 0.84, 0.84, 0, 0, 0),
  ];
  const embers = [motes(g, 27), motes(g, 23, true)],
    splash = motes(g, 46, true);
  const missiles = Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 5 }, () =>
      patch(g, i % 2 ? "drop" : "fire", 0.89, 1.1, 0, 0, 0),
    ),
  );
  const burst = [
    patch(g, "fire", 2, 2.2, 0, 0, 0),
    patch(g, "drop", 1.76, 1.76, 0, 0, 0),
  ];
  const pool = ["sea", "lava"].map((k) => {
    const main = new T.Group();
    g.add(main);
    patch(main, k, 8.04, 2.65, 7, -1.325, 0.72, true);
    const surface = patch(main, k, 8.04, 2, 7, 0, -0.28, true);
    surface.rotation.x = -Math.PI * 0.5;
    return main;
  });
  const steam = Array.from({ length: 6 }, () =>
    patch(g, "smoke", 2.7, 3, 0, 0, 0),
  );
  const riverSpray = motes(g, 80, false);
  const flow = [
    patch(g, "fall", 2.38, 16, -1.8, 1, -3.4),
    patch(g, "fall", 3.9, 17, 10, 1, -7.5),
  ];
  const under = new T.PointLight(0xff5419, 11, 8);
  under.position.set(7, 0.42, 1);
  g.add(under);
  let wake = 0;
  return (s, t, k, light, preview) => {
    const cameo = preview != null;
    if (cameo) s = { id: 0, age: 0, shots: [], p: [{}, {}] };
    clock.value = t;
    g.visible = !!s;
    if (!s) return;
    const w = Temple.levels[s.id].world;
    flow.forEach((o, i) => {
      o.visible = w === 0 || w === 2;
      o.position.x =
        (i ? 10 : -1.8) +
        Math.sin(((s.p[0].x || 0) + (s.distance || 0)) * 0.15) * 1.8 +
        (s.p[0].x || 0) * 0.65;
    });
    const hot = ["lava", "obsidian", "tide", "smelt"].includes(k);
    const cold = ["river", "stream", "wheel", "douse"].includes(k);
    pool[0].visible = cold;
    pool[1].visible = hot;
    pool[0].position.y = k === "river" ? 0.04 : -0.61;
    pool[1].position.y =
      k === "tide"
        ? Math.sin((s.age / 60) * 1.65) * 1.1 - 0.1
        : k === "lava"
          ? 0.02
          : -0.51;
    under.visible = hot || cold;
    under.color.setHex(hot ? 0xff5016 : 0x25ceff);
    fire.visible = smoke.visible =
      (k === "douse" && !s.active) ||
      (k === "torch" && !!s.active) ||
      (k === "smelt" && !s.seal && !s.active) ||
      (k === "forge" && !!s.active);
    fire.position.set(k === "forge" ? 2 : 6, 1.66, -0.58);
    smoke.position.copy(fire.position);
    smoke.position.y += 1.12;
    missiles.flat().forEach((o) => (o.visible = false));
    let idx = [0, 1];
    for (const q of s.shots) {
      const track = missiles[idx[q.i]];
      idx[q.i] += 2;
      if (!track) continue;
      track.forEach((o, j) => {
        const [x, y] = Temple.project({ ...q, a: Math.max(0, q.a - j * 0.91) });
        o.visible = true;
        o.rotation.z = (q.to > q.x ? 1 : -1) * 1.39;
        o.scale.set(
          (q.i ? 0.68 : 0.93) * (1 - j * 0.16),
          (q.i ? 0.89 : 1.04) * (1 - j * 0.12),
          1,
        );
        o.position.set(x, y, 0.59);
      });
    }
    burst.forEach((o, i) => {
      const a = s.impact ? (s.t - s.impact.t) / 22 : 2;
      o.visible = a < 1 && s.impact?.i === i;
      if (o.visible) {
        o.position.set(...s.impact.pos, 0.34);
        o.scale.setScalar(Math.sin(Math.PI * a) * 1.1);
      }
    });
    hands.forEach((o, i) => {
      const v = s.p[i],
        p = light[i].position;
      o.visible = !cameo || preview === i;
      o.position.copy(p);
      o.position.y += i ? 0.04 : 0.21;
      o.scale.setScalar(v.cast ? 1.17 : 0.86);
      embers[i](
        p.x,
        o.visible ? p.y - 0.11 : -25,
        0.46,
        t,
        0.75,
        v.cast ? 1 : 0.71,
      );
    });
    const v = s.p[1];
    if (v.swim) wake = t + 0.52;
    riverSpray(7, hot ? pool[1].position.y : -35, 0.28, t * 0.94, 6.2, 0.96);
    steam.forEach((o, j) => {
      o.visible =
        (k === "steam" || k === "mist" || k === "obsidian") && !!s.active;
      const u = (t * 0.54 + j / 6) % 1;
      o.position.set(
        k === "steam" ? 2.4 + Math.sin(j * 5 + t) * 0.69 : 3.7 + j * 1.28,
        u * (k === "steam" ? 5 : 2.5),
        0.5,
      );
      o.scale.setScalar(Math.sin(u * Math.PI) * 1.3);
    });
    splash(v.x ?? 0, t < wake ? 0.03 : -30, 0.66, t * 2, 1.6, 1.85);
  };
}
