import * as T from "three";
// Shared noise fields. All surface edges are either displaced or alpha clipped.
const clock = { value: 0 };
const noise = `
varying vec2 st;
uniform float time;
uniform float progress;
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
  shaft: `
 float x=st.x+.025*sin(st.y*6.+time*.28);
 float band=grain(vec2(x*23.,time*.096));
 float d=exp(-16.*pow(abs(x-.5),2.));
 gl_FragColor=vec4(1.,.94,.72,d*st.y*(.12+.36*smoothstep(.33,.86,band))*sin(st.y*3.14));`,
  glass: `
 vec2 bevel=abs(st-.5);
 float rim=smoothstep(.43,.5,max(bevel.x,bevel.y));
 float cut=abs(fract(st.x*.7+st.y*.32-time*.21)-.5);
 float reflection=1.-smoothstep(.02,.09,cut);
 vec3 tint=mix(vec3(.25,.38,.52),vec3(1.,.77,.47),st.y);
 gl_FragColor=vec4(tint+reflection*.46+rim*.28,.42+.29*reflection+.25*rim);`,
  prism: `
 vec2 q=vec2(st.x*5.,st.y*2.);
 float a=field(q+.29*grain(q*4.));
 float f=abs(a-.5);
 float fissure=(1.-smoothstep(.003,.033,f));
 float shine=pow(max(0.,sin(q.x+q.y*.63-time*1.8)),18.);
 vec3 ice=mix(vec3(.04,.41,.74),vec3(.54,.99,1.),st.y*.8+a*.25);
 gl_FragColor=vec4(ice+fissure*.56+shine*.37,(.55+.4*fissure)*smoothstep(0.,.45,st.y));`,
  veil: `
 vec2 p=st*2.-1.;
 float n=field(vec2(p.x*2.3,p.y*2.-time*1.7)+.6*field(p*3.-time*.46));
 float f=1.-smoothstep(.24,.96,length(p)+.62*(.5-n));
 gl_FragColor=vec4(mix(vec3(.35,.64,.72),vec3(1.),n),f*n*.72);`,
  surge: `
 vec2 p=st*2.-1.;
 float n=field(vec2(st.x*5.-time*6.,st.y*4.));
 float y=p.y+.24*(n-.5)+sin(p.x*7.-time*8.)*.12;
 float w=.08+.44*st.x+.17*n;
 float v=abs(y)/w;
 vec3 c=mix(vec3(.015,.24,.76),vec3(.18,.88,1.),n+.46*v);
 float crest=1.-smoothstep(.02,.18,abs(v-.78));
 gl_FragColor=vec4(c+crest*.72+pow(n,4.),smoothstep(0.,.32,st.x)*(1.-smoothstep(.82,1.,v))*(1.-smoothstep(.75,1.,st.x)));`,
  flash: `
 vec2 p=st*2.-1.;
 float r=length(p);
 float a=atan(p.y,p.x);
 float v=abs(r+.046*sin(a*6.+time*2.)-.7);
 gl_FragColor=vec4(1.,.88,.46,.84*exp(-v*24.)*(.65+.35*sin(12.*a)));`,
  cinder: `
 vec2 p=st*2.-1.;
 float r=length(p*vec2(2.4,1.));
 gl_FragColor=vec4(1.,.44+.5*exp(-r*r*6.),.13,(1.-smoothstep(.1,.95,r)));`,
  spray: `
 vec2 p=st*2.-1.;
 float r=length(vec2(p.x*1.86,p.y)*(1.+.31*p.y));
 gl_FragColor=vec4(.22+.7*smoothstep(.31,.77,r),.88,1.,.94*(1.-smoothstep(.65,.92,r)));`,

  jet: `
 float n=field(vec2(st.x*8.-time*9.,st.y*6.));
 float d=abs(st.y-.5+.065*st.x*st.x+.11*(n-.5)+.04*sin(st.x*13.-time*8.));
 float spec=exp(-abs(d-.13)*46.)+.55*pow(max(0.,sin(n*16.+time*2.)),6.);
 float rim=1.-smoothstep(.11,.24,d);
 gl_FragColor=vec4(mix(vec3(.06,.52,.94),vec3(.85,1.,1.),n+.12*rim)+spec*.54,rim*(1.-smoothstep(.72,1.,st.x)));`,
  torch: `
 float n=field(vec2(st.x*6.-time*5.,st.y*5.));
 float d=abs(st.y-.5-.12*st.x+.18*(n-.5));
 float f=1.-smoothstep(.04,.12+.3*st.x+.14*n,d);
 f*=.68+.32*smoothstep(.18,.52,n+.28-d);
 gl_FragColor=vec4(mix(vec3(1.,.13,.01),vec3(1.,.94,.51),f*n+.35*f)+vec3(.6,.53,.47)*pow(f,7.),f*(1.-smoothstep(.56,1.,st.x)));`,
  // Inward-moving embers versus two opposing standing waves.
  kindle: `
    vec2 p=st*2.-1.;
    float r=length(p), a=atan(p.y,p.x);
    float n=field(p*4.+vec2(time,-time*2.));
    float curl=sin(a*5.+r*11.+time*6.+n*4.);
    float rim=abs(r-.52-.17*curl-.14*(n-.5));
    float fire=exp(-rim*14.)*(.25+.75*n);
    float coal=pow(max(0.,sin(a*17.+5.*n)),20.)*pow(max(0.,sin(15.*r+time*8.)),6.);
    gl_FragColor=vec4(1.,.18+fire,.025+.44*fire,(fire+coal+.36*exp(-5.*r))*(1.-smoothstep(.73,1.,r))); `,
  pressure: `
    vec2 p=st*2.-1.;
    float r=length(p), a=atan(p.y,p.x)+time*3.;
    float n=field(st*8.+time*.4);
    float d=abs(r-.58-.14*sin(2.*a+.8*n));
    float foam=exp(-d*44.);
    float ribbon=exp(-d*12.)*(.4+.6*cos(2.*a-1.2));
    float spray=smoothstep(.67,.79,n)*smoothstep(.4,.75,r);
    gl_FragColor=vec4(vec3(.14,.75,1.)+foam*.85,(foam*.62+ribbon+spray)*(1.-smoothstep(.81,.98,r))); `,
  breaker: `
    vec2 p=st*2.-1.;
    float n=field(vec2(p.x*5.-time*5.,p.y*4.));
    float edge=.45-p.y*p.y*1.1+.18*(n-.5);
    float d=edge-p.x;
    float crest=exp(-abs(d)*30.);
    float wave=smoothstep(-.04,.05,d)*exp(-max(0.,d)*3.5);
    float foam=smoothstep(.57,.73,n)*exp(-abs(d-.13)*4.);
    gl_FragColor=vec4(vec3(.05,.52,.99)+vec3(.88,.66,.38)*(crest+foam+.38*wave),(crest+wave+foam)*smoothstep(0.,.25,st.x)*(1.-smoothstep(.78,.99,abs(p.y))));`,
  temper: `
    vec2 p=2.*st-1.;
    float n=field(p*4.+vec2(0.,-time*.94));
    float r=length(p);
    float vein=exp(-abs(n-.49)*66.);
    float edge=progress*1.14+.14*(n-.5);
    vec3 col=mix(vec3(1.,.32,.06),vec3(.25,.92,1.),smoothstep(-.07,.07,edge-r));
    float wave=exp(-abs(edge-r)*19.);
    gl_FragColor=vec4(col+.6*wave+.42*vein,(wave+vein*.76)*(1.-smoothstep(.58,1.,r))*(1.-progress));`,
  vapor: `
  float age=clamp(progress,0.,1.);
  float rise=smoothstep(0.,.61,age);
  vec2 p=st-vec2(.5,.18+.48*rise+.07*age);
  float n=field(vec2(st.x*5.+sin(8.*st.y+age*4.),st.y*6.-age*5.));
  float swirl=field(vec2(st.x*10.-age,st.y*8.-age*7.)+n);
  p.x+=.08*(swirl-.5)+.035*sin(st.y*12.+age*5.);
  float d=length(p/vec2(.13+.32*age,.1+.21*rise));
  float fog=1.-smoothstep(.32,1.1,d+.78*(.5-n));
  float flash=exp(-d*d*2.-age*12.);
  vec3 hue=mix(vec3(.37,.83,1.),vec3(1.,.67,.29),smoothstep(.26,.74,st.x));
  vec3 tint=mix(hue,vec3(.93,.99,1.),.42+.48*swirl);
  gl_FragColor=vec4(tint+flash,(flash+.76*fog)*smoothstep(0.,.07,age+.02)*(1.-smoothstep(.5,1.,age))); `,
  wind: `
  float a=field(vec2(st.x*12.+sin(st.y*7.-time*2.),st.y*3.-time*3.));
  float w=sin(st.y*3.14159)*sin(st.x*3.14159);
  gl_FragColor=vec4(.8,.97,1.,w*smoothstep(.44,.74,a)*.73);`,
  ripple: `
  vec2 q=st*2.-1.;
  float a=length(q);
  gl_FragColor=vec4(.7,1.,1.,.86*(1.-smoothstep(.015,.09,abs(.75-a))));`,
  frost: `
  vec2 p=st*vec2(9.,3.);
  float c=field(p+.22*field(p*3.));
  float edge=1.-smoothstep(.01,.045,abs(c-.51));
  gl_FragColor=vec4(.42+.58*edge,.78+.22*edge,1.,.78*smoothstep(.05,.42,st.y));`,
  portal: `
  vec2 p=st*2.-1.;float r=length(p);
  float n=field(vec2(r*6.-time*2.,sin(atan(p.y,p.x)*4.+time*2.)+r*4.));
  float a=1.-smoothstep(.78,.99,r+n*.09);
  gl_FragColor=vec4(mix(vec3(.36,.06,.55),vec3(1.,.88,.33),n)+pow(r,4.),a*(.46+.52*n));`,
  cloud: `
  float v=field(vec2(st.x*6.+time*.095,st.y*3.));
  gl_FragColor=vec4(1.,.92,.92,.67*smoothstep(.06,.34,v-length((st-.5)*1.1)));`,
  ember: `
  float v=field(vec2(st.x*11.,st.y*3.-time*.75));
  float rim=1.-smoothstep(.1,.57,length(st-.5));
  gl_FragColor=vec4(1.,.45,.12,rim*max(0.,v-.35));`,
  shadow: `gl_FragColor=vec4(.02,.01,.06,.71*(1.-smoothstep(.08,.48,length(st-.5))));`,
  light: `float ray=st.x+.08*sin(time*.3+st.y);float l=field(vec2(ray*14.,time*.12));gl_FragColor=vec4(1.,.96,.71,.32*l*sin(st.x*3.14)*sin(st.y*3.14));`,
  halo: `float a=length(st-.5);gl_FragColor=vec4(1.,.54,.12,.65*exp(-18.*a*a));`,
  sand: `float n=field(vec2(st.x*9.+time*1.9,st.y*25.));gl_FragColor=vec4(.61+n*.44,.29+n*.53,.11+n*.22,.95);`,
  fire: `
 vec2 p=st*2.-1.;
 float h=st.y;
 vec2 q=vec2(3.*p.x,5.*h-time*3.7);
 float n=field(q+field(q*1.32)*1.4);
 float x=p.x+.07*h*sin(h*24.-time*9.+n*6.)+(n-.5)*(.13+.72*h)+.15*sin(9.*h-time*4.)*h;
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
 float glint=grain(vec2(st.x*42.+n*2.,st.y*2.+time));
 col+=vec3(.42,.73,.9)*smoothstep(.56,.82,glint)*pow(st.y,3.);
 col+=vec3(.66)*smoothstep(.91,1.,st.y+n*.044);
 vec2 split=vec2(n-.5,band)*.78;
 float reflection=field(q*vec2(.74,2.9)+split+vec2(0.,-time*.78));
 float caustic=1.-smoothstep(.0,.035,abs(reflection-.47));
 col+=vec3(.20,.54,.61)*caustic*(.26+.74*st.y);
 col=mix(col,vec3(.83,1.,.95),smoothstep(.72,.91,reflection)*st.y);
 gl_FragColor=vec4(col,.24+.20*st.y+.21*smoothstep(.9,1.,st.y));
 `,
  lava: `
 vec2 q=st*vec2(9.,4.)+vec2(time*.28,-time*.55);
 float n=field(q+field(q*2.2+time*.34)*2.);
 float cracks=1.-smoothstep(.025,.102,abs(n-.55));
 vec3 col=mix(vec3(.16,.023,.071),vec3(1.,.23,.013),smoothstep(.19,.52,n));
 col=mix(col,vec3(1.,.86,.21),cracks*.92);
 float crust=field(q*.73+vec2(time*.13,0.));
 col=mix(col,vec3(.096,.042,.087),smoothstep(.57,.66,crust)*(1.-cracks));
 vec2 cell=fract(q*1.25)-.5;
 float bubble=length(cell)-.17*(.5+.5*sin(time*4.+floor(q.x)*8.));
 col+=vec3(1.,.64,.08)*(1.-smoothstep(.01,.055,abs(bubble)))*smoothstep(.28,.58,n);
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
        uniforms: { time: clock, progress: { value: 0 } },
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
  const sin = new Float64Array(n), cos = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    sin[i] = Math.sin(i * 19.41);
    cos[i] = Math.cos(i * 19.41);
  }
  geo.attributes.position.setUsage(T.DynamicDrawUsage);
  return (x, y, z, t, spread = 1, wake = 1) => {
    for (let i = 0; i < n; i++) {
      const a = i * 19.41,
        u = (t * (0.67 + 0.19 * cos[i]) + i * 0.618) % 1;
      points[3 * i] =
        x + spread * (cos[i] * 0.21 + Math.sin(a + u * 4) * u * 0.4);
      points[3 * i + 1] =
        y +
        wake *
          (water
            ? u * (1 - u) * (1.1 + sin[i])
            : u * (1.13 + sin[i] * 0.44));
      points[3 * i + 2] = z + sin[i] * 0.26;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
export { patch, clock, motes };
