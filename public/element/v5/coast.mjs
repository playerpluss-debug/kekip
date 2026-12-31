import { signals } from "./signals.mjs";
import {watchlights} from "./watchlights.mjs";
import { signalHouse, living, stern } from "./tide-house.mjs";
import { stack, headlands, wreck } from "./promontory.mjs";
import { front, squall, whitewater } from "./weather.mjs";
import { boatyard } from "./drydock.mjs";
import { shale, landmarks } from "./headlands.mjs";
import { weathered } from "./mill.mjs";
import { banks } from "./banks.mjs";
import { inlet } from "./inlet.mjs";
import { quayside, gear } from "./quayside.mjs";
import { casting, patina } from "./foundry.mjs";
import { cedar, gulls } from "./craft.mjs";
import { portrait } from "./performance.mjs";
import { deadline } from "./keeper.mjs";
import { activeGallery, escaping } from "./gallery.mjs";
import { working, shore } from "./sluice.mjs";
import { stations as liftStations } from "./dock.mjs";
import { rigging } from "./rigging.mjs";
import { guide, guidance } from "./guidance.mjs";
import { crosswind } from "./passage.mjs";
import { lineHint, castTime, canGrab } from "./lifeline.mjs";
import { fillTime } from "./wish.mjs";
import { wishArt } from "./wish-art.mjs";
import { dusk, opening } from "./dusk.mjs";
import { sailing, sailingHint } from "./sailing.mjs";
import { heave } from "./passage.mjs";
import { flightArt } from "./flight-art.mjs";
import { timber, shoreline } from "./wharf.mjs";
import { boatZ } from "./dock.mjs";
import { harborScene } from "./harbor-scene.mjs";
import { pierArt } from "./pier-art.mjs";
import { dockHint } from "./dock.mjs";
import { pad } from "./passage.mjs";
import * as T from "three";
import {
  anchor,
  relic,
  chapters,
  lines,
  distance,
  rescued,
  threat,
} from "./tide.mjs";
const palettes = [
  [0x38476c, 0xffc487, 0x137985, 0xffcf89],
  [0x101739, 0x7dccce, 0x084460, 0x76feeb],
  [0x284469, 0xe9ca99, 0x287675, 0xe2ed90],
  [0x482952, 0xf88960, 0x433568, 0xff905a],
  [0x100e35, 0xa35b85, 0x253664, 0xff7952],
  [0x627fd1, 0xffdd96, 0x289d9f, 0xffdaa4],
];
function shader(geometry, vertexShader, fragmentShader, uniforms) {
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
    }),
  );
}
function atmosphere(scene) {
  const uniforms = {
    frontWeight: { value: 0 },
    feet: { value: new T.Vector4(100,100,100,100) },
    brake: { value: new T.Vector4() },
    zen: { value: new T.Color() },
    sun: { value: new T.Color() },
    sea: { value: new T.Color() },
    time: { value: 0 },
    dock: { value: new T.Vector3() },
    voyage: { value: new T.Vector4() },
    danger: { value: new T.Vector2() },
  };
  const sky = shader(
    new T.SphereGeometry(90, 32, 18),
    `
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `
 uniform vec3 zen,sun,dock;uniform float time,frontWeight;varying vec3 dir;
 ${squall}
 void main(){
 vec3 v=normalize(dir);float h=smoothstep(-.09,.6,v.y);
 float az=atan(v.x,-v.z);
 float d=length(v-normalize(vec3(-.36,.22,-1.)));
 vec3 c=mix(sun,zen,h)+sun*(.46*exp(-d*5.)+1.7*(1.-smoothstep(.08,.083,d)));
 if(dock.x>0.){
 float w=az+time*.008;
 float ridge=.075+.042*sin(w*6.)+.028*sin(w*13.+1.3)+.011*sin(w*35.)+.004*sin(w*88.);
 float farBank=1.-smoothstep(ridge+.061,ridge+.066,v.y);
 float nearBank=1.-smoothstep(.106-ridge*.4,.111-ridge*.4,v.y);
 float strata=sin(v.y*52.+sin(w*8.)+sin(w*18.)*.65)+.45*sin(v.y*116.+w*33.);
 c=mix(c,mix(vec3(.85,.29,.22),zen,h),smoothstep(.3,1.45,strata)*.52*smoothstep(.02,.18,v.y));
 c+=vec3(1.,.54,.24)*(.38*exp(-d*8.)+1.-smoothstep(.068,.071,d));
 c=mix(c,mix(vec3(.28,.41,.48),sun,.34),farBank*.76);
 c=mix(c,vec3(.14,.26,.31),nearBank*.71);
 }else {
   float land=.047+.041*sin(5.*az)+.017*sin(11.*az+2.)+.009*sin(27.*az)+.003*sin(76.*az);
   float bank=1.-smoothstep(land,land+.004,v.y);
   float distant=1.-smoothstep(.13-land*.51,.134-land*.51,v.y);
   c=mix(c,mix(zen,sun,.65),distant*.74);
   c=mix(c,mix(zen,vec3(.095,.187,.216),.63),bank*.79);
   float cloud=sin(v.y*24.+sin(v.x*6.+time*.027)*1.2)+.43*sin(v.y*61.+v.x*12.+time*.08);
   c=mix(c,mix(zen,sun,.58),smoothstep(.26,1.43,cloud)*.32*(1.-h));
 }
 c=cloudbank(c,v,d);
 float cloudCover=frontWeight*smoothstep(.02,.23,v.y);
 c=mix(c,vec3(.065,.118,.218)+min(c,vec3(.65))*.26,cloudCover*.86);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    uniforms,
  );
  const water = shader(
    new T.PlaneGeometry(145, 145, 76, 76),
    `
 varying vec3 pt; uniform float time, frontWeight; uniform vec4 voyage;
 void main(){vec3 p=position;p.z=.055*sin(p.x*1.9+time*2.)+.065*cos(p.y*1.3-time*1.6);
 if(voyage.w>0.){
   float offshore=smoothstep(2.,11.,length(p.xy-vec2(voyage.x,0.)));
   p.z+=offshore*(.12+.32*frontWeight)*sin(dot(p.xy,vec2(.37,.73))+time*1.73);
 }
 vec4 w=modelMatrix*vec4(p,1.);pt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `
 varying vec3 pt;uniform float time;uniform vec3 sea,sun,dock;uniform vec4 voyage;uniform float frontWeight; uniform vec2 danger;
 ${shoreline}
 void main(){
 vec3 v=normalize(cameraPosition-pt);
 float f=sin(pt.x*2.+cos(pt.z*3.+time)+time)*.08;
 vec3 n=normalize(vec3(f,1.,cos(pt.z*7.+time*3.+sin(pt.x*2.))*.1));
 float fade=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.36,.22,-1.)))),64.);
 float caustic=sin(pt.z*11.+time*2.+sin(pt.x*3.))+cos(pt.x*4.+sin(pt.z*6.+time));
 vec3 c=mix(sea*(.88+pt.y*.1),sun,fade*.68)+glint*sun*1.4+smoothstep(1.83,2.,caustic)*vec3(.08,.19,.18);
 if(voyage.w>0.||dock.x>0.){
   vec2 q=pt.xz;
   float flow=time*.63;q.y*=1.45;
   vec2 warped=q+vec2(.68*sin(q.y*.34+flow*.57)+.25*cos(q.x*.58),.85*cos(q.x*.27-flow*.42)+.24*sin(q.y*.74));
   float swell=sin(dot(warped,vec2(.74,1.35))+flow)+.58*cos(dot(warped,vec2(1.65,-.76))-flow*1.7);
   float patchiness=.5+.5*sin(warped.x*.29+sin(warped.y*.52)+flow*.58);
   float micro=sin(dot(q,vec2(3.17,5.13))+flow*2.2+swell)+.63*cos(dot(q,vec2(-5.1,3.7))-flow*2.5);
   vec3 normalSea=normalize(vec3(.085*swell+.032*micro,1.,.1*cos(q.y*2.35+swell-flow)+.042*micro));
   float horizon=pow(1.-max(0.,dot(v,normalSea)),3.);
   float glimmer=pow(max(0.,dot(reflect(-v,normalSea),normalize(vec3(-.36,.25,-1.)))),49.);
   c=mix(sea*vec3(.61,.78,.88)*(.92+.13*swell),mix(vec3(.18,.38,.45),sun,.22),horizon*.58)+glimmer*sun*(.12+.39*patchiness);
   c+=vec3(.009,.042,.062)*smoothstep(.72,1.87,micro);
   if(dock.x>0.){
     float edge=abs(pt.x)+micro*.23;
     float bank=smoothstep(6.,13.,edge);
     float pane=sin(pt.z*3.2+micro*.69+pt.x*.24);
     c*=1.-bank*.38;
     c+=bank*vec3(.34,.171,.055)*smoothstep(.76,.98,pane)*smoothstep(.12,1.42,swell);
     c=mix(c,vec3(.42,.67,.59),bank*.38*smoothstep(1.21,1.57,micro));
   }
   if(dock.x>0.&&dock.y>0.&&dock.z>=0.){
     // Intersect a perturbed reflected ray with the vertical plane of the dials.
     vec3 ray=reflect(-v,normalSea);
     float span=(pt.z+15.8)/max(.01,-ray.z);
     vec2 mirror=pt.xy+ray.xy*span;
     float dist=length(vec2(abs(mirror.x)-4.,mirror.y-3.38));
     float broken=1.-smoothstep(.05,.65,abs(dist-2.41));
     c+=mix(vec3(1.,.22,.04),vec3(.03,.69,1.),step(0.,mirror.x))*broken*.46*step(.0,span)*smoothstep(.04,.4,-ray.z);
   }
   if(voyage.w>0.){q.y/=1.45;float dx=abs(q.x-voyage.x+voyage.y*max(0.,q.y)*6.);
   float shore=abs(q.x)+.23*micro;
   c=mix(c,sea*.45,smoothstep(8.,15.,shore)*.68);
   float scud=smoothstep(1.03,1.67,micro+.3*swell)*smoothstep(6.,13.,shore);
   c=mix(c,vec3(.51,.78,.73),scud*(.23+.41*patchiness));
   float wake=dx-1.72-.32*max(q.y,0.)+.14*micro;
   float wash=(1.-smoothstep(.01,.63,abs(wake)))*smoothstep(-2.,.15,q.y)*(1.-smoothstep(1.,8.,q.y));
   float froth=sin(q.y*9.-time*6.+micro*2.)*.19+.56;
   float bow=length(vec2((q.x-voyage.x)*.68,q.y*.5));
   c*=.42+.58*smoothstep(.62,1.74,bow+.06*micro);
   c=mix(c,vec3(.58,.94,.92),wash*froth*(.38+.57*voyage.z));
   // A split bow wave and the aerated core trail move with the tiller.
   float waveRadius=bow+.046*micro;
   float prow=(1.-smoothstep(.01,.24,abs(waveRadius-1.28)))*(1.-smoothstep(-1.,.44,q.y));
   float prowBubbles=smoothstep(.32,1.61,micro+.38*sin(14.*q.y-8.*time));
   float core=(1.-smoothstep(.2,1.49,dx))*smoothstep(1.85,3.,q.y)*(1.-smoothstep(3.,12.,q.y));
   float foam=voyage.z*(prow*(.4+.54*prowBubbles)+core*(.13+.55*prowBubbles));
   float cap=smoothstep(1.05,1.58,swell+.25*micro)*frontWeight;
   c=mix(c,vec3(.62,.91,.88),clamp(foam+cap*(.11+.32*patchiness),0.,.96));
   c+=vec3(.02,.095,.095)*(1.-smoothstep(2.,7.,bow))*voyage.z;
   ${whitewater}
   if(abs(danger.x)>.1){
     float lane=3.4-danger.x*q.x;
     float mask=smoothstep(-.1,.1,lane)*(1.-smoothstep(3.4,4.,abs(q.y+1.9)));
     float pulse=smoothstep(.28,.93,danger.y);
     float stripes=smoothstep(.8,.99,sin(q.y*4.+danger.x*q.x*2.+time*3.));
     c=mix(c,c*.22+vec3(.18,.012,.01)*(.5+pulse+stripes),mask*.86);
   }
   }float channel=exp(-.22*abs(q.x+4.+.7*micro));
   c+=sun*channel*(.04+.36*smoothstep(1.21,1.97,swell+.56*micro));
 }
 if(dock.x>0.)c=harborWater(c,pt,time,dock);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    uniforms,
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.5;
  scene.add(sky, water);
  return uniforms;
}
export function coast(scene, s, local, rigs, low) {
  const foliage = banks(scene,low);
  const village = inlet(scene, low);
  const reeds = quayside(scene, low);
  const birds = gulls(scene, low);
  const dress = rigging(scene, low);
  const u = atmosphere(scene);
  const ambient = new T.HemisphereLight(0xfff3ec, 0x70648b, 1.6),
    sun = new T.DirectionalLight(0xffdeb0, 2.15);
  sun.position.set(-12, 24, 14);
  sun.castShadow = !low;
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 28,
    bottom: -28,
    far: 75,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 2.25;
  sun.shadow.intensity = 0.88;
  scene.add(ambient, sun);
  scene.fog = new T.FogExp2(0xffdeb0, 0.025);
  const turn = (profile) =>
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      low ? 18 : 36,
    );
  const geo = {
    cedar: cedar(low),
    shelf: stack(low),
    lamp: new T.SphereGeometry(0.5, 10, 7),
    housing: turn([
      [0, -3.7],
      [2.44, -3.7],
      [2.52, -3.6],
      [2.44, -3.47],
      [2.2, -3.22],
      [1.86, -2.78],
      [1.67, -2.18],
      [1.91, -1],
      [2.1, -0.42],
      [2, 0.86],
      [1.7, 1.15],
      [0, 1.15],
    ]),
    hood: turn([
      [0, 0],
      [2.08, 0],
      [2.15, 0.24],
      [2.06, 0.46],
      [1.91, 0.79],
      [1.62, 1.13],
      [1.25, 1.42],
      [0.88, 1.6],
      [0.59, 1.74],
      [0, 1.75],
    ]),
    buoyBand: new T.TorusGeometry(0.71, 0.12, 9, 5, Math.PI / 10 + 0.005),
    glass: new T.BoxGeometry(),
    bell: new T.LatheGeometry(
      [
        [0, 0.44],
        [0.12, 0.41],
        [0.19, 0.33],
        [0.22, 0.11],
        [0.27, -0.04],
        [0.39, -0.15],
        [0.4, -0.2],
        [0.34, -0.2],
        [0.2, -0.06],
        [0.14, 0.27],
        [0, 0.35],
      ].map(([r, y]) => new T.Vector2(r, y)),
      24,
    ),
    hawser: new T.CylinderGeometry(.5,.5,1,7,1,true).rotateX(Math.PI/2),
    box: new T.BoxGeometry(),
    board: new T.BoxGeometry(),
    brassRing: new T.TorusGeometry(1, 0.075, 5, low ? 18 : 26),
    brassCog: casting(low),
    brassPole: new T.CylinderGeometry(0.47, 0.53, 1, low ? 10 : 14),
    stone: shale(low),
    cone: new T.ConeGeometry(0.64, 1, 7),
    gem: new T.OctahedronGeometry(0.66),
    pole: new T.CylinderGeometry(0.47, 0.53, 1, low ? 8 : 10),
    ring: new T.TorusGeometry(1, 0.062, 5, low ? 16 : 22),
    ball: new T.SphereGeometry(0.5, 8, 5),
  };
  // View-space focus is shared by scenery batches, never by the actors or shadow pass.
  const focusPoint = { value: new T.Vector4() };
  const batches = {},
    tmp = new T.Object3D(),
    color = new T.Color();
  for (const [id, g] of Object.entries(geo)) {
    const m = new T.InstancedMesh(
      g,
      id === "lamp"
        ? new T.MeshBasicMaterial()
        : ["hood", "housing"].includes(id)
          ? new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.26 })
          : id === "glass"
            ? new T.MeshPhysicalMaterial({
                transparent: true,
                opacity: 0.31,
                color: 0xffffff,
                roughness: 0.18,
                depthWrite: false,
                side: T.DoubleSide,
              })
            : id === "board"
              ? timber(u)
              : id.startsWith("brass")
                ? new T.MeshStandardMaterial({
                    roughness: 0.31,
                    metalness: 0.48,
                  })
                : new T.MeshStandardMaterial({
                    roughness: 0.84,
                    flatShading: true,
                  }),
      id === "brassCog" ? 8 : id === "box" ? 1600 : 1024,
    );
    if (["hood","housing","brassPole","brassRing"].includes(id)) weathered(m.material,true);
    if (id === "hawser") {
      m.material.onBeforeCompile = shader => {
        const decl="varying vec2 strand;\n";
        shader.vertexShader=decl+shader.vertexShader.replace("#include <begin_vertex>",`
          #include <begin_vertex>
          strand=vec2(uv.x,uv.y*length(instanceMatrix[2].xyz)/max(.01,length(instanceMatrix[0].xyz)));`);
        shader.fragmentShader=decl+shader.fragmentShader.replace("#include <color_fragment>",`
          #include <color_fragment>
          float twist=18.84956*strand.x+5.6*strand.y;
          float braid=sin(twist);
          diffuseColor.rgb*=.77+(.23*braid+.052*sin(twist*6.)-.17*smoothstep(.55,.99,-braid))/(1.+fwidth(twist));`);
      };
    }
    if (id === "brassCog") patina(m.material);
    if (id === "shelf") m.material.vertexColors=true;
    if (id === "stone" || id === "shelf") {
      m.material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 cliff;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
        #include <begin_vertex>
        float ridge=sin(position.x*10.+position.y*4.)*cos(position.z*8.-position.y*3.);
        transformed*=1.+.105*ridge;
        cliff=(instanceMatrix*vec4(transformed,1.)).xyz;`,
          );
        shader.fragmentShader =
          "varying vec3 cliff;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
        #include <color_fragment>
        float strata=cliff.y+.18*cliff.x+.22*sin(cliff.z*1.8)+.11*sin(cliff.x*3.7);
        float fleck=sin(cliff.x*11.+cliff.y*7.)*cos(cliff.z*13.);
        float bedding=strata*5.+fleck*.19;
        float crack=smoothstep(.74,.99,sin(bedding))/(1.+fwidth(bedding));
        float wet=1.-smoothstep(-.42,.61,cliff.y+.095*fleck);
        float layer=.5+.5*sin(strata*1.5+.7*fleck);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.158,.101),.39*layer);
        diffuseColor.rgb*=1.-.45*wet;
        diffuseColor.rgb+=vec3(.067,.091,.083)*smoothstep(.72,.96,wet)*smoothstep(-.53,-.39,cliff.y);
        diffuseColor.rgb*=.91+.1*sin(2.6*strata)+.08*fleck-.22*crack;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.032,.098,.085),.45*smoothstep(.52,.94,dot(normalize(cross(dFdx(cliff),dFdy(cliff))),vec3(0.,1.,0.))));
        `,
          );
      };
    }
    if (id === "cedar") {
      m.material.vertexColors = true;
      m.material.side = T.DoubleSide;
      const clock = u.time;
      m.material.onBeforeCompile = (shader) => {
        shader.uniforms.windTime = clock;
        shader.vertexShader =
          "uniform float windTime;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
        #include <begin_vertex>
        transformed.x+=.019*position.y*position.y*sin(windTime*1.75+instanceMatrix[3].x*.31+position.y*3.);
        `,
          );
      };
    }
    const mat = m.material,
      before = mat.onBeforeCompile,
      cache = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => cache + "-sightline";
    mat.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      shader.uniforms.focusPoint = focusPoint;
      shader.vertexShader =
        "varying vec3 sight;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n sight=mvPosition.xyz;",
        );
      shader.fragmentShader =
        "varying vec3 sight; uniform vec4 focusPoint;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `
      #include <clipping_planes_fragment>
      // The view matrix's second column is world up in camera space.
      float aboveFeet=dot(sight-focusPoint.xyz,viewMatrix[1].xyz)+.96;
      if(focusPoint.w>0. && aboveFeet>.38 && sight.z>focusPoint.z+.42){
        vec2 delta=sight.xy*focusPoint.z/min(-.01,sight.z)-focusPoint.xy;
        float cut=smoothstep(.38,.72,aboveFeet)*(1.-smoothstep(.63,1.14,length(delta*vec2(1.,.72))))*smoothstep(.42,1.04,sight.z-focusPoint.z);
        if(cut>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;
      }`,
        );
    };
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.castShadow = !low && !["ring","glass","lamp","hawser","ball","brassRing"].includes(id);
    m.count = 0;
    scene.add(m);
    batches[id] = m;
  }
  function put(id, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (
      s.tale.chapter === 12 &&
      (c === 0xf6b850 ||
        c === 0xae582d ||
        c === 0xffb54a ||
        c === 0xe5ad58 ||
        c === 0x273044)
    ) {
      if (id === "pole") id = "brassPole";
      if (id === "ring") id = "brassRing";
    }
    const m = batches[id];
    tmp.position.set(x, y, z);
    tmp.rotation.set(rx, ry, rz, "YXZ");
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    m.setMatrixAt(m.count, tmp.matrix);
    m.setColorAt(m.count++, color.setHex(c));
  }
  const box = (...a) => put("box", ...a),
    rock = (...a) => put("stone", ...a);
  const paintRing = (x, y, z, r, c) =>
    put("ring", c, x, y, z, r, r, r, Math.PI / 2);
  const rodStart = new T.Vector3(),
    rodEnd = new T.Vector3();
  function rod(from, to, r, c) {
    const a = rodStart.fromArray(from),
      b = rodEnd.fromArray(to);
    tmp.position.copy(a).lerp(b, 0.5);
    tmp.scale.set(r, r, a.distanceTo(b));
    tmp.lookAt(b);
    tmp.updateMatrix();
    const twine = c===0xdfa564 || c===0xffda94 || c===0xd39c67 || c===0xffbe57;
    const m = twine && r<.19 ? batches.hawser : batches.box;
    m.setMatrixAt(m.count, tmp.matrix);
    m.setColorAt(m.count++, color.setHex(c));
  }
  function pine(x, y, z, h, i) {
    put("pole", 0x563b32, x, y + h * 0.32, z, 0.1 * h, h * 0.7, 0.1 * h);
    put(
      "cedar",
      [0x1b483d, 0x2a583b, 0x365648][i % 3],
      x,
      y,
      z,
      h,
      h,
      h,
      0,
      i * 0.78,
    );
  }
  function light(x, y, z) {
    put("pole", 0x452a28, x, y + 1, z, 0.16, 2, 0.16);
    put("lamp", 0xffda86, x, y + 2, z, 0.46, 0.72, 0.46);
    for (const h of [1.69, 2.28]) paintRing(x, y + h, z, 0.24, 0xf6b850);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.785;
      put(
        "pole",
        0x493344,
        x + 0.22 * Math.cos(a),
        y + 1.99,
        z + 0.22 * Math.sin(a),
        0.035,
        0.63,
        0.035,
      );
    }
    put("gem", 0xffcf77, x, y + 2.71, z, 0.12, 0.22, 0.12);
    put("cone", 0x3e2a41, x, y + 2.48, z, 0.75, 0.38, 0.75);
  }
  const spray = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xffe6a9,
      size: 0.07,
      transparent: true,
      opacity: 0.82,
    }),
  );
  spray.material.depthWrite = false;
  spray.material.onBeforeCompile = (shader) => {
    shader.uniforms.rain=u.frontWeight;
    shader.uniforms.clock=u.time;
    shader.vertexShader="uniform float rain, clock;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float fall=mod(position.y-clock*10.,12.);
      transformed.y=mix(position.y,fall,rain);
      transformed.x+=rain*(fall-6.)*.32;
    `);
    shader.fragmentShader="uniform float rain;\n"+shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    vec2 drop=gl_PointCoord-.5;
    drop.x+=rain*drop.y*.31;
    drop.x*=1.+rain*6.;
    float r=length(drop);
    diffuseColor.a*=1.-smoothstep(.08,.49,r);
    #include <opaque_fragment>
    `,
    );
  };
  const coords = [];
  for (let j = 0; j < (low ? 100 : 360); j++)
    coords.push(
      Math.sin(j * 91) * 16,
      (j * 1.971) % 12,
      ((j * 13.35) % 48) - 24,
    );
  spray.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(coords, 3),
  );
  scene.add(spray);
  const hints = [...document.querySelectorAll(".hint")],
    line = document.createElement("div");
  line.className = "voice tideLine";
  document.body.append(line);
  let current = -1,
    staticCounts = {},
    lastHit = 0;
  const flight = flightArt({ put, rod, paintRing, low });
  const voyage = sailing(scene, { put, rod, rock, paintRing, box, low });
  const wishes = wishArt({ put, rod, paintRing, low });
  const sunset = dusk(scene, { put, rod, low, focusPoint });
  const port = harborScene(scene, { put, rod, box, paintRing, low });
  const pier = pierArt({ put, box, rod, rock, paintRing, low });
  function build(a) {
    const n = a.chapter,
      [sky, gold, water, tint] = palettes[n - 12];
    u.zen.value.setHex(sky);
    u.sun.value.setHex(gold);
    u.sea.value.setHex(water);
    scene.fog.color.setHex(gold);
    sun.color.setHex(tint);
    scene.fog.density = n === 13 ? 0.038 : 0.022;
    for (const m of Object.values(batches)) m.count = 0;
    if (a.skiff) {
      for (const key of Object.keys(batches)) staticCounts[key] = 0;
      return;
    }
    if(n===12) signalHouse({put,rod,box,low});
    for (let j = 0; j < 44; j++) {
      const angle = j * 2.39996,
        r = 28 + (j % 7) * 2.5,
        h = 4 + ((j * 17) % 13);
      const x = Math.sin(angle) * r,
        z = Math.cos(angle) * r;
      rock(
        j % 2 ? 0x53626a : 0x394f5b,
        x,
        -3,
        z,
        11,
        h * 1.68,
        10,
        0.14,
        angle,
        0.17,
      );
      if (n !== 13 && n < 16) pine(x, h * 0.56 - 1, z, 5 + (j % 6), j);
    }
    for (let i = 0; i < 26; i++) {
      const x = (i % 2 ? -1 : 1) * (n === 13 ? 14 : n === 14 ? 10 : 17),
        z = -26 + Math.floor(i / 2) * 4;
      const h = 2 + ((i * 11) % 5);
      rock(i % 2 ? 0x355061 : 0x574956, x, -1, z, 5, h * 1.8, 6, 0, i, 0.15);
      if (n === 12) {
        const side = Math.sign(x);
        for (let j = 0; j < (low ? 2 : 5); j++) {
          const r = 0.48 + 0.35 * Math.cos(i * 2 + j);
          rock(
            j % 2 ? 0x44415b : 0x535370,
            x - side * (2 + r),
            -0.46,
            z + j * 0.84,
            r * 3,
            r * 2.3,
            2.2,
            0.26,
            i + j,
            0.17,
          );
          if (j === 1 || j === 3)
            pine(x - side * 1.9, r - 0.31, z + j * 0.84, 2.7 + 2 * r, j + i);
        }
      }
      if (n === 13) {
        rock(0x202c49, x, 5, z, 6, 16, 7, 0.1, i, 0.12);
        put(
          "gem",
          i % 2 ? 0x66fff3 : 0xb788ff,
          x * 0.85,
          2,
          z,
          1,
          5,
          1,
          0,
          0,
          i % 2 ? 0.36 : -0.36,
        );
        if (i % 4 === 0) rock(0x293251, 0, 11, z, 34, 7, 8);
      } else if (n <= 15)
        pine(x, h * 0.6, z, n === 14 ? 10 + (i % 5) : 4 + (i % 3), i);
    }
    for (const b of s.solids) {
      if (
        b.id.startsWith("tower") ||
        b.id.startsWith("sluice") ||
        ["pool", "seal", "planks"].includes(b.id)
      )
        continue;
      const { x, y, z, w, d } = b;
      const wood = n === 12 || b.id === "inlet" || b.id === "launch";
      box(wood ? 0x59352a : 0x343544, x, y - 0.49, z, w, 0.9, d);
      box(
        wood ? 0xaa6340 : n === 14 ? 0x63915e : n === 13 ? 0x49888b : 0x685970,
        x,
        y - 0.08,
        z,
        w,
        0.16,
        d,
      );
      if (wood) {
        const rows = Math.floor(d * 1.8);
        if (n === 12) {
          for (let k = 0; k < rows; k++) {
            const cut = w * (0.22 + 0.38 * ((k * 0.618 + 0.32) % 1)),
              start = x - w / 2;
            let left = 0;
            for (const right of [
              cut,
              ...(cut + 4 < w - 1 ? [cut + 4] : []),
              w,
            ]) {
              put(
                "board",
                [0x876348, 0xa67e56, 0x74523e, 0x946949][
                  (k + Math.floor(left)) % 4
                ],
                start + (left + right) * 0.5,
                y,
                z - d * 0.5 + ((k + 0.5) * d) / rows,
                right - left - 0.018,
                0.053,
                d / rows - 0.023,
              );
              left = right;
            }
          }
        } else
          for (let k = 0; k < rows; k++)
            box(
              [0xb67547, 0xc88e55, 0xad6842, 0xc27f52][k % 4],
              x,
              y,
              z - d / 2 + ((k + 0.5) * d) / rows,
              w,
              0.05,
              d / rows - 0.028,
            );
      } else if (n >= 15) {
        for (let k = -3; k <= 3; k++)
          box(0x998372, x + k * 3, y + 0.01, z, 0.045, 0.02, d);
        for (let k = -5; k <= 5; k++)
          box(0x998372, x, y + 0.01, z + k * 3, w, 0.02, 0.045);
      } else {
        for (let k = 0; k < 26; k++)
          rock(
            0x699479,
            x + Math.sin(k) * 0.47 * w,
            y,
            z + Math.cos(k * 41) * d * 0.47,
            0.52,
            0.06,
            0.46,
          );
      }
      if (b.id.startsWith("bark")) continue;
      for (const sign of [-1, 1]) {
        const edge = x + sign * (w / 2 - 0.25);
        box(0xe5ad58, edge, y + 0.04, z, 0.1, 0.06, d);
        for (let k = 0; k < d; k += 4)
          if (!(n === 12 && sign === -1 && z === 11)) {
            put(
              "pole",
              0x4c3331,
              edge,
              y - 0.8,
              z - d / 2 + k + 0.4,
              0.35,
              3,
              0.35,
            );
            if (k % 8 === 0) light(edge, y, z - d / 2 + k + 0.4);
          }
      }
    }
    if (n === 12) {
      gear({ put, rod }, low);
      pier.scenery();
      boatyard({put,rod,box,low});
      port.quay();
    }
    if (n === 12 || n === 17) {
      const x = -6,
        z = -21;
      put("pole", 0xe1c398, x, 5, z, 4, 13, 4);
      for (const h of [3, 7, 11])
        put("pole", 0x994036, x, h, z, 4.17, 1.45, 4.17);
      put("pole", n === 12 ? 0x493540 : 0xffdd76, x, 13, z, 3, 2, 3);
      put("cone", 0x383550, x, 15, z, 5, 2, 5);
      if (n === 12) {
        // Copper flashing, a spiral of storm shutters and a weather vane.
        for (const y of [2.28, 3.73, 6.28, 7.73, 10.27]) {
          put("pole", 0x503541, x, y, z, 4.38, 0.12, 4.38);
          put("pole", 0xf6b850, x, y + 0.08, z, 4.36, 0.047, 4.36);
        }
        rod([x, 15.6, z], [x, 17.1, z], 0.075, 0x273044);
        rod([x - 0.91, 16.65, z], [x + 0.88, 16.65, z], 0.055, 0xf6b850);
        put("gem", 0xf6b850, x + 0.87, 16.65, z, 0.54, 0.27, 0.1);
        for (const k of [-1, 1])
          rod(
            [x - 0.63, 16.65, z],
            [x - 1, 16.65 + k * 0.24, z],
            0.085,
            0xf6b850,
          );
        // Service gallery, radial corbels and staggered portholes.
        for (const h of [11.5, 12.48, 14.04])
          paintRing(x, h, z, 2.36, 0xf6b850);
        for (let j = 0; j < 16; j++) {
          const angle = (j * Math.PI) / 8,
            dx = Math.sin(angle),
            dz = Math.cos(angle);
          const edge = [x + dx * 2.36, 11.53, z + dz * 2.36];
          rod(edge, [edge[0], 12.48, edge[2]], 0.05, 0x273044);
          if (j % 2 === 0)
            rod(edge, [x + dx * 1.85, 10.52, z + dz * 1.85], 0.14, 0x493540);
        }
        for (let j = 0; j < 6; j++) {
          const h = 1.45 + j * 1.6,
            theta = j * 0.88 - 0.55;
          const dx = Math.sin(theta),
            dz = Math.cos(theta);
          put(
            "ring",
            0xf6b850,
            x + dx * 2,
            h,
            z + dz * 2,
            0.34,
            0.43,
            0.34,
            0,
            theta,
          );
          put(
            "ball",
            0x27243b,
            x + dx * 1.96,
            h,
            z + dz * 1.96,
            0.68,
            0.86,
            0.68,
          );
          put(
            "lamp",
            0xffcc80,
            x + dx * 2.09,
            h,
            z + dz * 2.09,
            0.49,
            0.67,
            0.49,
          );
        }
        put("pole", 0xf6b850, x, 16.25, z, 0.09, 1.34, 0.09);
        put("gem", 0xffda84, x, 16.96, z, 0.28, 0.5, 0.28);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 11; j++)
          box(
            j % 2 ? 0xe39854 : 0xf7d690,
            side * 5.5,
            0.15,
            1 + j * 0.14,
            0.42,
            0.26,
            0.1,
          );
        put("pole", 0x694133, side * 5.5, 2, 4.55, 0.26, 4, 0.26);
      }
    }
    if (n === 13) {
      for (let j = 0; j < 7; j++)
        rock(
          0x392d54,
          5.4 * Math.cos((j * Math.PI) / 6),
          2 + 5 * Math.sin((j * Math.PI) / 6),
          -15,
          3,
          3,
          3,
        );
      for (let j = 0; j < 25; j++)
        put(
          "gem",
          j % 2 ? 0x96ebfb : 0x775bc1,
          -10 + Math.sin(j * 4) * 1.1,
          0.18,
          1 + Math.cos(j) * 1.6,
          0.32,
          1.1,
          0.28,
          j * 0.1,
        );
    }
    if (n === 14) {
      box(0x674434, 0, 7, 3.5, 19, 0.56, 0.54);
      for (const x of [-7.5, 7.5])
        put("pole", 0x654234, x, 3.1, 3.5, 0.66, 8, 0.66);
    }
    if (n >= 15) {
      for (const x of [-9, 9])
        for (let j = 0; j < 5; j++) {
          const z = 10 - j * 6;
          box(0x35304b, x, 3, z, 1.15, 6, 1.15);
          for (const y of [0.3, 5.7]) box(0xca925d, x, y, z, 1.7, 0.5, 1.7);
          put("gem", 0xffbb64, x, 6.6, z, 0.8, 1.5, 0.8);
        }
      for (const r of [3, 3.25, 7, 7.15]) paintRing(0, 0.066, 0, r, 0xedb579);
    }
    for (const [key, m] of Object.entries(batches)) staticCounts[key] = m.count;
  }
  function crab(x, z, t, size, boss, hp) {
    const shell = boss
      ? [0x9d4057, 0xc06836, 0x77479a][Math.min(2, Math.floor((6 - hp) / 2))]
      : 0xa94e40;
    const y = size * (0.82 + 0.055 * Math.sin(t * 4));
    rock(shell, x, y, z, size * 2, size * 1.2, size * 1.55, 0, t * 0.1);
    for (const k of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const knee = [
          x + k * size * (1.12 + j * 0.13),
          y * 0.82,
          z + size * (j - 1) * 0.66,
        ];
        rod([x, y, z], knee, 0.18 * size, 0x402435);
        rod(
          knee,
          [
            knee[0] + k * size * 0.41,
            0.08,
            knee[2] + Math.sin(t * 7 + j) * 0.24,
          ],
          size * 0.12,
          0xef9256,
        );
      }
      put(
        "ball",
        0xffe28c,
        x + k * size * 0.43,
        y + size * 0.27,
        z + size * 0.73,
        0.3 * size,
        0.33 * size,
        0.32 * size,
      );
      const h = y + Math.sin(t * 3 + k) * size * 0.25;
      rock(
        shell,
        x + k * size * 1.2,
        h,
        z + size,
        0.74 * size,
        0.63 * size,
        0.77 * size,
      );
      for (const q of [-1, 1])
        put(
          "cone",
          0xffbc64,
          x + k * size * 1.18,
          h + q * size * 0.24,
          z + size * 1.42,
          0.31 * size,
          0.74 * size,
          0.31 * size,
          Math.PI / 2 + q * 0.45,
        );
    }
    if (boss) {
      for (let j = -2; j <= 2; j++)
        put(
          "gem",
          0xe5a251,
          x + j * 0.68,
          y + size * 0.69,
          z,
          0.7,
          1.8 - Math.abs(j) * 0.26,
          0.65,
          0,
          0,
          -j * 0.14,
        );
      put("gem", 0x78fefa, x, y, z + size * 0.83, 0.9, 1.5, 0.9, 0, t);
    }
  }
  const lowQuality = low;
  const stormSky = new T.Color(0x142547),
    stormMist = new T.Color(0x81a6c4),
    stormSea = new T.Color(0x113951),
    caveLight = palettes[1].map((c) => new T.Color(c));
  function crossing(b, t) {
    const storm = front(b);
    u.zen.value.setHex(palettes[0][0]).lerp(stormSky, storm);
    u.sun.value.setHex(palettes[0][1]).lerp(stormMist, storm);
    u.sea.value.setHex(palettes[0][2]).lerp(stormSea, storm);
    scene.fog.color.copy(u.sun.value);
    sun.color.setHex(palettes[0][3]).lerp(stormMist, storm);
    if (b.prism) {
      const mix = T.MathUtils.smoothstep(b.prism.open, 0, 85);
      u.zen.value.lerp(caveLight[0], mix);
      u.sun.value.lerp(caveLight[1], mix);
      u.sea.value.lerp(caveLight[2], mix);
      sun.color.lerp(caveLight[3], mix);
      scene.fog.color.copy(u.sun.value);
    }
    if (b.index===11) {
      const approach=1-T.MathUtils.smoothstep(b.d,0,24);
      const release=T.MathUtils.smoothstep(b.prism?.open||0,0,62);
      const shade=approach*(1-release);
      scene.fog.color.lerp(stormSky,.84*shade);
      u.sun.value.lerp(stormMist,.82*shade);
      u.sea.value.lerp(stormSea,.77*shade);
      sun.color.lerp(stormMist,.65*shade);
    }
    const slant = 0.18 - 0.64 * crosswind(b);
    if (storm > 0)
      for (let j = 0; j < (lowQuality ? 55 : 135); j++) {
        const h = 12 - ((j * 7.33 + t * 13) % 12);
        box(
          0xabcfe0,
          Math.sin(j * 14.25) * 12 + h * slant,
          h,
          -12 + Math.cos(j * 2.73) * 15,
          0.019,
          0.55 * storm,
          0.019,
          0,
          0,
          -Math.atan(slant),
        );
        if (h < 1.6)
          paintRing(
            Math.sin(j * 14.25) * 12,
            -0.36,
            -12 + Math.cos(j * 2.73) * 15,
            0.14 + (1.6 - h) * 0.16,
            0x90cae8,
          );
      }
    const hull = b.x,
      y = heave(b, s.tale.age);

    landmarks({put,rod,box,rock,low},b,t);
    headlands({put,rod,pine,rock,low},b);
    wreck({put,rod,low},b,t);
    port.hull(hull, y, 0, b.sail, s.tale.dock?.pennant, t, true);
    stern({put,rod,low},b,y,t);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        const age = (t * 1.33 + j * 0.618) % 1;
        put(
          "ball",
          j % 3 ? 0x9fdddd : 0xdeffff,
          hull - b.v * age * 9 + side * (1.7 + age * 0.94),
          -0.37 + age * (1 - age) * 0.74,
          -0.84 + age * 4,
          0.12,
          0.11,
          0.33 * (1 - age),
        );
      }
    }
  }
  function paint() {
    const a = s.tale,
      n = a.chapter,
      t = s.t / 60,
      P = s.players;
    if (current !== (a.skiff ? 0 : n)) {
      build(a);
      current = a.skiff ? 0 : n;
    }
    for (const [k, m] of Object.entries(batches)) m.count = staticCounts[k];
    sunset(a, t, u, sun, ambient);
    if(n===12) {
      living({put,rod,box,low},a,t);
      watchlights({put,rod,low},a,t);
      if (!document.body.classList.contains("noFX")) signals({put,rod,low},a,t);
      for (const p of P) {
        const on=p.floor && !p.ride && !a.skiff;
        u.feet.value.setComponent(2*p.seat,on?p.x:100);
        u.feet.value.setComponent(2*p.seat+1,on?p.z:100);
      }
    }
    foliage(a,t);
    birds(n === 12 && !a.skiff, t);
    reeds(n === 12 && !a.skiff, t);
    village(n === 12 && !a.skiff, t, a.dock?.winch);
    // The gantry is drawn last, after both actors' hand-contact props.
    // Record its instance range once. Each camera can then exclude just this range.
    cranePending = true;
    u.time.value = t;
    const sk = a.skiff;
    u.frontWeight.value = sk ? front(sk) : 0;
    spray.visible=!document.body.classList.contains("noFX");
    spray.material.size=.07+u.frontWeight.value*.32;
    spray.material.opacity=.82-.42*u.frontWeight.value;
    spray.material.color.setHex(sk?0xb7efff:0xffe6a9);
    const w = n === 12 && !sk && !a.gate && a.dock?.winch;
    if (w && !w.open)
      u.brake.value.set(w.water / 48, w.heat / 48, w.turn / 30, w.jammed ? 1 : 0);
    else u.brake.value.set(0,0,0,0);
    const attack = sk?.prism?.keeper;
    u.danger.value.set(
      attack?.phase === "hook" ? attack.side : 0,
      attack?.phase === "hook" ? attack.time / deadline(attack) : 0,
    );
    u.voyage.value.set(
      sk?.x || 0,
      sk?.v || 0,
      Math.min(1, (sk?.lastSpeed || 0) * 6),
      sk ? 1 : 0,
    );
    u.dock.value.set(
      n === 12 && !a.skiff ? 1 : 0,
      a.gate ? 1 : 0,
      a.dock?.lit ? boatZ(a.dock) : 0,
    );
    spray.position.y = Math.sin(t) * 0.72;
    spray.rotation.y = t * 0.014;
    const star = !a.skiff && relic(n);
    if (star && !(a.found & (1 << (n - 12))))
      put(
        "gem",
        0xffef75,
        star[0],
        1.3 + 0.22 * Math.sin(3 * t),
        star[1],
        0.78,
        1.45,
        0.78,
        0,
        t * 2,
      );
    if (n === 12) wishes(a, t);
    port.draw(a, P, t);
    voyage(a, t);
    if (a.skiff) crossing(a.skiff, t);
    else if (n === 12) {
      const splash = a.dock.splash;
      if (splash && a.age - splash.at < 42) {
        const v = (a.age - splash.at) / 42;
        for (let j = 0; j < (low ? 16 : 36); j++) {
          const r = 0.4 + v * (1 + (j % 3) * 0.34);
          put(
            "ball",
            j % 3 ? 0x8ae8ff : 0xfffbee,
            splash.x + r * Math.sin(j * 2.4),
            -0.42 + v * (1 - v) * (3 + (j % 6)),
            splash.z + r * Math.cos(j * 2.4),
            0.16 * (1 - v),
            0.36 * (1 - v),
            0.16 * (1 - v),
          );
        }
      }
      pier.animate(a, P, t);
      flight.draw(a, P, t);
      if (a.dock.lit) {
        put("pole", 0xffdd76, -6, 13, -21, 3.1, 2, 3.1);
      }
    }
    if (n === 13) {
      // A keepsake on the landing carries the waterfall beacon into the cave.
      put("pole", 0x683d32, -3.25, 0.69, 11, 0.24, 1.38, 0.24);
      put("pole", 0xffce63, -3.25, 1.66, 11, 0.53, 0.63, 0.53);
      put("gem", 0xb64d35, -3.25, 2.06, 11, 1, 0.54, 1, 0, t * 0.2);
      put("ring", 0xe6a44b, -3.25, 1.71, 11, 0.54, 0.54, 0.54, 0, t);
      for (let j = 0; j < 48; j++) {
        const y = 8 - ((j * 0.77 + t * 6) % 8);
        box(
          j % 2 ? 0x80efff : 0xb9feff,
          11.6 + Math.sin(j * 47) * 0.5,
          y,
          Math.sin(j * 5) * 3,
          0.16,
          1.9,
          0.3,
        );
        rock(
          0xdfffff,
          11 + Math.sin(j + t) * 1.2,
          -0.36,
          Math.cos(j * 5) * 3,
          0.74,
          0.36,
          0.75,
        );
      }
      for (const x of [-5, 5])
        for (let i = 0; i < 5; i++)
          box(0xffcd74, x, 0.13 + i * 0.42, -9.89, 2, 0.13, 0.28);
    }
    if (n === 14) {
      for (let i = 0; i < 2; i++) {
        const p = P[i],
          x = anchor(i);
        rod(
          [x, 7, 3.5],
          p.ride?.kind === "rope" ? [p.x, p.y + 1.5, p.z] : [x, 1.33, 9],
          0.1,
          0xf6c873,
        );
        paintRing(x, 0.08, 9, 1.3, 0xffdfa4);
      }
      if (a.clock)
        for (let j = 0; j < 25; j++)
          rock(
            0x6fe3ea,
            j * 0.7 - 8,
            1.4 + Math.sin(j + t * 8) * 0.55,
            a.wave,
            1.8,
            5,
            1.9,
          );
    }
    if (n === 15) {
      for (const e of a.enemies) if (e.hp) crab(e.x, e.z, t, 0.84, false, e.hp);
      if (!a.gate) {
        for (let i = 0; i < 14; i++)
          box(
            i % 2 ? 0x583854 : 0x743748,
            i * 1.56 - 10.15,
            2.5,
            -8,
            1.52,
            5,
            1,
          );
        put("pole", 0xefa84b, 0, 1.32, a.stone, 3, 4.4, 3, 0, 0, Math.PI / 2);
        for (const k of [-1, 1])
          paintRing(k * 1.2, 0.12, a.stone + 1.6, 0.92, 0x96fff9);
      } else
        for (let i = 0; i < 15; i++)
          rock(
            0x914d43,
            (i % 2 ? -1 : 1) * (4 + (i % 7)),
            0,
            -8 + Math.cos(i) * 2,
            1.5,
            2,
            1.6,
          );
    }
    if (n === 16) {
      crab(0, -5, t, 2.25, true, a.boss);
      const w = a.warning;
      if (w) {
        if (w.type === 0) paintRing(w.x, 0.16, w.z, 3.3, 0xff3227);
        else if (w.type === 1)
          for (const k of [-1, 1])
            box(0xff3021, w.x + k * 2.4, 0.14, 0, 0.2, 0.1, 26);
        else {
          paintRing(0, 0.18, -5, 7, 0xfdd591);
          for (const p of P)
            paintRing(
              p.x,
              0.19,
              p.z,
              0.45 + w.time * 0.055,
              w.time < 26 ? 0xffda31 : 0xff5434,
            );
        }
      }
      if (a.opening) paintRing(0, 0.19, -5, 6.5, 0x47ffe2);
      if (a.beam)
        for (let i = 0; i < 20; i++)
          rock(
            0xbdfaff,
            Math.sin(i + t) * 2,
            (i * 0.8 + t * 4) % 7,
            -3 + Math.cos(i) * 1.3,
            0.55,
            0.61,
            0.55,
          );
    }
    for (const i of [0, 1]) {
      const point = pad(a, i);
      if (!point) continue;
      const [x, z] = point,
        c = i === a.fire ? 0xff8022 : 0x55ffff,
        y = n === 13 && x !== -9 ? -0.24 : 0.24;
      paintRing(x, y, z, 1.76, c);
      put(
        "gem",
        c,
        x,
        y + 1.35 + 0.2 * Math.sin(t * 4),
        z,
        0.55,
        1,
        0.55,
        0,
        t,
      );
      if (a.contact[i])
        paintRing(x, y + 0.12, z, 1.7 * (1 - a.fill / 42), 0xfffddd);
      if (a.shield) rod([x, 1, z], [0, 2, -5], 0.08, c);
    }
    for (const p of P) {
      const hot = a.fire === p.seat,
        c = hot ? 0xff8427 : 0x4cfaff;
      if (p.strike || (a.beam && n === 16)) {
        const e =
          n === 15
            ? a.enemies
                .filter((e) => e.hp)
                .sort(
                  (l, r) => distance(p, l.x, l.z) - distance(p, r.x, r.z),
                )[0]
            : null;
        if (n === 16 || (e && distance(p, e.x, e.z) < 4))
          rod(
            [p.x, p.y + 1, p.z],
            e ? [e.x, 0.68, e.z] : [0, 2, -3],
            0.055 + 0.04 * Math.sin(t * 16),
            c,
          );
      }
      if (n === 12 && p.ride?.kind === "float") {
        const b = p.ride.buoy;
        if (b) {
          const q = P[1 - p.seat],
            v = Math.min(1, (p.ride.age - b.start) / castTime);
          const start = [
            q.x + 0.38 * Math.sin(q.heading),
            q.y + 1.16,
            q.z + 0.38 * Math.cos(q.heading),
          ];
          const end = [
            b.held ? p.x : b.x,
            b.held ? 0.28 : -0.14 + 0.06 * Math.sin(t * 7),
            b.held ? p.z : b.z,
          ];
          const pos = start.map(
            (c, k) => c + (end[k] - c) * v + (k === 1 ? 6 * v * (1 - v) : 0),
          );
          let prev = start;
          for (let j = 1; j <= 16; j++) {
            const u = j / 16,
              next = start.map(
                (c, k) =>
                  c +
                  (pos[k] - c) * u -
                  (k === 1
                    ? (b.held ? 0.06 : 0.28) * Math.sin(Math.PI * u)
                    : 0),
              );
            rod(prev, next, 0.057, j % 4 ? 0xe59042 : 0xfffce4);
            prev = next;
          }
          for (let j = 0; j < 20; j++) {
            const theta = (Math.PI * j) / 10;
            put(
              "buoyBand",
              j % 5 < 2 ? 0xfff8ea : 0xff5118,
              ...pos,
              1,
              1,
              1,
              Math.PI / 2 + 0.16 * (1 - v),
              0,
              theta,
            );
          }
          if (v === 1 && !b.held)
            paintRing(b.x, -0.24, b.z, 1.35, canGrab(p) ? 0x63ffda : 0xffbb55);
        } else paintRing(p.x, -0.32, p.z, 0.64, 0xffa346);
        for (let j = 0; j < 3; j++) {
          const u = (t * 1.15 + j / 3) % 1;
          paintRing(p.x, -0.39, p.z, 0.69 + 0.68 * u, 0xb8fbff);
        }
      }
      if (n === 12 && p.ride?.kind === "save") {
        if (p.ride.long) {
          const progress = p.ride.age / p.ride.len;
          for (let k = 0; k < (low ? 8 : 16); k++) {
            const u = (progress * 2 + k * 0.61) % 1;
            put(
              "ball",
              0xa8efff,
              p.x + 1.2 * Math.sin(k * 5) * u,
              p.y + 0.62 - u * u * 1.4,
              p.z + Math.cos(k * 5) * u,
              0.11,
              0.24,
              0.11,
            );
          }
        }
        const q = P[1 - p.seat],
          u = p.ride.age / p.ride.len;
        let last = [q.x, q.y + 0.92, q.z];
        for (let j = 1; j <= 16; j++) {
          const v = j / 16,
            next = [
              q.x + (p.x - q.x) * v,
              q.y +
                0.92 +
                (p.y - q.y) * v -
                0.45 * Math.sin(Math.PI * v) * (1 - u),
              q.z + (p.z - q.z) * v,
            ];
          rod(last, next, 0.075, j % 4 ? 0xffbe57 : 0xfff3d1);
          last = next;
        }
      } else if (p.ride?.kind === "save")
        rod(
          [p.x, p.y + 1, p.z],
          [P[1 - p.seat].x, P[1 - p.seat].y + 1, P[1 - p.seat].z],
          0.08,
          c,
        );
      if (p.swim)
        paintRing(p.x, -0.39, p.z, 0.6 + 0.13 * Math.sin(7 * t), 0xe0ffff);
    }
    hud(s, local, rigs, hints, line);
  }
  let cranePending = true;
  const craneRanges = Object.values(batches).map((mesh) => ({
    mesh,
    start: 0,
    end: 0,
  }));
  function showCrane(a, p, eye) {
    const onPier = a.chapter === 12 && !a.skiff;
    const rescue =
      onPier &&
      s.players.some(
        (q) => q.ride?.kind === "float" || q.ride?.kind === "save",
      );
    if (cranePending) {
      cranePending = false;
      for (const r of craneRanges) r.start = r.mesh.count;
      if (onPier && !rescue) pier.crane(a.dock, s.t / 60, a.age);
      for (const r of craneRanges) r.end = r.mesh.count;
      for (const m of Object.values(batches)) {
        if (!m.count) continue;
        for (const attr of [m.instanceMatrix,m.instanceColor]) {
          if (!attr) continue;
          attr.clearUpdateRanges();
          attr.addUpdateRange(0,m.count*attr.itemSize);
          attr.needsUpdate=true;
        }
      }

    }
    const conceal =
      rescue ||
      (onPier && working(a.dock)) ||
      (onPier &&
        eye.z > 5.9 &&
        (p.z < 7.4 || (p.z < 8.9 && Math.abs(p.x) > 2)));
    for (const r of craneRanges) r.mesh.count = conceal ? r.start : r.end;
    dress(a, s.t / 60, conceal);
  }
  paint.restore = port.restore;
  paint.pose = (actor, i) => port.pose(actor, i, s);
  const lead = [new T.Vector3(), new T.Vector3()],
    lastTick = [-1, -1],
    aim = new T.Vector3();
  paint.direct = (lens, i) => {
    frameCamera(lens, i);
    const actor = s.players[i],
      elapsed = s.t - lastTick[i];
    const tracking =
      s.tale.chapter === 12 &&
      !s.tale.skiff &&
      actor.floor === "jetty" &&
      !actor.ride &&
      s.tale.age > 53 &&
      !document.querySelector("#still")?.checked;
    if (!tracking || elapsed > 10 || elapsed < 0) lead[i].set(0, 0, 0);
    else {
      aim
        .set(actor.vx || 0, 0, actor.vz || 0)
        .multiplyScalar(0.065)
        .clampLength(0, 0.35);
      lead[i].lerp(aim, 1 - Math.exp(-elapsed * 0.12));
      lens
        .getWorldDirection(aim)
        .multiplyScalar(5)
        .add(lens.position)
        .add(lead[i]);
      lens.lookAt(aim);
    }
    lastTick[i] = s.t;
    lens.updateMatrixWorld();
    const p = s.players[i];
    focusPoint.value
      .set(p.x, p.y + 0.96, p.z, 1)
      .applyMatrix4(lens.matrixWorldInverse);
    focusPoint.value.w = +(
      s.tale.chapter === 12 &&
      !s.tale.skiff &&
      s.tale.age >= 53
    );
  };
  const frameCamera = (lens, i) => {
    showCrane(s.tale, s.players[i], lens.position);
    const g = s.tale.dock?.gallery,
      player = s.players[i];
    if (
      activeGallery(s.tale.dock) &&
      !s.tale.skiff &&
      !document.querySelector("#still")?.checked
    ) {
      if (escaping(g)) {
        const x = player.x,
          y = player.y,
          zoom = Math.max(0, 1 - lens.aspect) * 10;
        const fire = i === g.fire;
        const spread =
          g.phase === "swing"
            ? T.MathUtils.smoothstep(g.age, 0, 22)
            : g.phase === "net"
              ? 1 - T.MathUtils.smoothstep(g.age, 0, 55)
              : g.phase === "air"
                ? 1
                : 0;
        const focus = T.MathUtils.lerp(
          x * 0.69,
          fire ? x * 0.56 + 0.32 : -0.6,
          spread,
        );
        lens.position.set(
          focus + (fire ? 1.2 : -1.2),
          6.35 + Math.min(1, y * 0.28),
          -3.6 + zoom + (fire ? 0.48 : 4.5) * spread,
        );
        lens.lookAt(
          focus,
          T.MathUtils.lerp(
            Math.max(1.55, y * 0.88),
            fire ? 1.37 + y * 0.59 : 2.55,
            spread,
          ),
          -13,
        );
        return;
      }
      if (!s.players.some((q) => q.ride)) {
        const weight = T.MathUtils.smoothstep(-player.z, 2.4, 6.5);
        const cross =
          g.phase === "cross" ? T.MathUtils.smoothstep(g.age, 0, 24) : 0;
        const x = player.x,
          y = player.y;
        const focus = new T.Vector3(
          x * 0.95,
          1.05 + y,
          player.z - 0.9 + 0.75 * cross,
        );
        lens.position.lerp(
          new T.Vector3(
            x * 0.86,
            y + 3.95 + 1.55 * cross,
            player.z + 5.6 + 1.3 * cross + Math.max(0, 1 - lens.aspect) * 5,
          ),
          weight,
        );
        lens.lookAt(new T.Vector3(...rigs[i].target).lerp(focus, weight));
        return;
      }
    }
    const a = s.tale,
      p = s.players[i];
    if (
      a.chapter === 12 &&
      !a.skiff &&
      !document.querySelector("#still")?.checked
    ) {
      // Move to the outside shoulder while working. The view tracks
      // the handhold, then eases back as the shared net comes up.
      const brake = a.dock.winch;
      if (brake && !brake.open && p.floor==="jetty" && !p.ride && (a.age>=90 || a.dock.freeLook)) {
        const side=i===a.fire?1:-1;
        const level=(side>0?brake.heat:brake.water)/48;
        const range=Math.hypot(p.x-side*3,p.z-10);
        const mix=T.MathUtils.smoothstep(level,0,.68)*
          (1-T.MathUtils.smoothstep(1-Math.cos(rigs[i].yaw),.015,.36))*
          (1-T.MathUtils.smoothstep(brake.turn,0,30))*
          (1-T.MathUtils.smoothstep(range,.45,1.6));
        if(mix>0){
          const focus=lens.getWorldDirection(new T.Vector3()).multiplyScalar(5).add(lens.position);
          const pad=Math.max(0,.88-lens.aspect)*4;
          lens.position.lerp(new T.Vector3(side*4.94,2.26,12.39+pad),mix);
          lens.lookAt(focus.lerp(new T.Vector3(side*2.9,1.41,9.51),mix));
          return;
        }
      }
      if (
        working(a.dock) &&
        !s.players.some((q) => q.ride) &&
        shore(p) !== shore(s.players[1 - i])
      ) {
        const bank = shore(p),
          [x, z] = liftStations[bank],
          side = bank ? 1 : -1;
        const weight =
          1 - T.MathUtils.smoothstep(Math.hypot(p.x - x, p.z - z), 1.4, 4.7);
        const target = new T.Vector3(x - side * 0.45, 1.08 + p.y, z - 0.34);
        lens.position.lerp(
          new T.Vector3(x + (bank ? 2.55 : -1.65), 3.14 + p.y, z + 3.42),
          weight,
        );
        lens.lookAt(new T.Vector3(...rigs[i].target).lerp(target, weight));
        return;
      }
      // Keep the near boiler visible past the left gantry upright.
      if (
        p.floor === "jetty" &&
        a.dock.winch?.open &&
        a.carry < 0 &&
        s.players[1 - i].floor === "far" &&
        !a.gate
      ) {
        const weight =
          1 - T.MathUtils.smoothstep(Math.hypot(p.x + 4.6, p.z - 7), 1.6, 4);
        lens.position.lerp(new T.Vector3(-5.65, 4.15, 8.53), weight);
        lens.lookAt(
          new T.Vector3(...rigs[i].target).lerp(
            new T.Vector3(p.x, 1, 6.35),
            weight,
          ),
        );
        return;
      }
      const swimmer = s.players.find((v) => v.ride?.buoy || v.ride?.long);
      if (swimmer) {
        const r = swimmer.ride,
          q = s.players[1 - swimmer.seat];
        const weight = r.long
          ? 1 - T.MathUtils.smoothstep(r.age, 32, r.len)
          : T.MathUtils.smoothstep(r.age - r.buoy.start, 0, 18);
        const center = new T.Vector3(
          (swimmer.x + q.x) / 2,
          0.95,
          (swimmer.z + q.z) / 2,
        );
        const offset = new T.Vector3(
          i ? 2 : -2,
          7.5,
          8.3 + Math.max(0, 1 - lens.aspect) * 10,
        );
        lens.position.lerp(center.clone().add(offset), weight);
        lens.lookAt(new T.Vector3(...rigs[i].target).lerp(center, weight));
        return;
      }
    }
    if (!document.querySelector("#still")?.checked && portrait(lens, a, p, i))
      return;
    if (a.skiff) {
      const b = a.skiff;
      const still = document.querySelector("#still")?.checked;
      const rise = still ? 0 : heave(b, a.age) * 0.35;
      const side = i ? 1 : -1;
      lens.position.set(b.x * 0.87 + side * 2.55, 6.8 + rise, 8.7);
      const nearFalls =
        b.index === 11 ? 1 - T.MathUtils.smoothstep(b.d, 0, 15) : 0;
      const exit = still
        ? 0
        : T.MathUtils.smoothstep(b.prism?.open || 0, 0, 100);
      const keeper = b.prism?.keeper;
      let track = 0.7;
      if (keeper && !still) {
        const opening = keeper.phase === "hook" && !keeper.miss;
        const zoom = opening ? T.MathUtils.smoothstep(keeper.time, 0, 58) : 1;
        const wide =
          keeper.phase === "hook" || keeper.phase === "recoil"
            ? 1
            : keeper.phase === "brake"
              ? 1 - T.MathUtils.smoothstep(keeper.time, 0, 40)
              : 0;
        const focus = zoom * (1 - exit);
        const spread = wide * focus;
        track -= 0.16 * spread;
        lens.position.y -= focus * 0.78;
        lens.position.z += spread * 1.88 - focus * 0.46;
        lens.position.x += side * focus * 0.44;
      }
      if(!still){
        // Keep both steering lanes visible. Pull back ahead of the wave,
        // settle low at the impact and follow the prow into the opening.
        const wave=keeper?.phase==="wave"?keeper.time/deadline(keeper):0;
        const widen=T.MathUtils.smoothstep(wave,0,.23)*(1-T.MathUtils.smoothstep(wave,.43,.94));
        const contact=Math.max(0,wave-.21);
        const impact=document.body.classList.contains("noShake")?0:Math.sin(contact*31)*Math.exp(-contact*11)*(1-T.MathUtils.smoothstep(contact,.28,.63));
        const travel=(1-nearFalls)*Math.min(1,(b.lastSpeed||0)*5);
        lens.position.z+=1.22*widen-.28*travel;
        lens.position.y+=.54*widen-.19*impact-.5*travel;
        lens.position.x+=side*.35*widen-.46*(b.wheel||0)*travel;
      }
      // Keep the outer crew member inside narrow split views at full rudder.
      const margin = 1-T.MathUtils.smoothstep(lens.aspect,.66,1.15);
      track += (1-track)*margin*.68;
      lens.position.z += margin*(.74+Math.abs(b.x)*.12);
      lens.position.y -= exit * 2.35;
      lens.position.x += side * exit * 0.93;
      lens.lookAt(
        b.x * track + side * 0.45,
        1 + rise + nearFalls * 2.15 - exit * 1.65,
        -6.3 - exit * 5,
      );
      return;
    }
    const wish = a.dock?.wish;
    if (
      a.chapter === 12 &&
      wish?.fill &&
      p.floor === "pierWest" &&
      !document.querySelector("#still")?.checked
    ) {
      const age = wish.lit ? a.age - wish.lit : 0;
      const mix =
        T.MathUtils.smoothstep(wish.fill, 0, fillTime * 0.55) *
        (1 - T.MathUtils.smoothstep(age, 62, 114));
      if (mix > 0) {
        const side = p.x < -10 ? -1 : 1;
        const aim = new T.Vector3(...rigs[i].target).lerp(
          new T.Vector3(-10.1, 1.38 + age * 0.015, 10.45),
          mix,
        );
        lens.position.lerp(
          new T.Vector3(
            -10.1 + side * 2.25,
            3.0,
            16.75 + Math.max(0, 0.9 - lens.aspect) * 10,
          ),
          mix,
        );
        lens.lookAt(aim);
        return;
      }
    }
    if (
      a.chapter === 12 &&
      !a.gate &&
      !document.querySelector("#still")?.checked
    )
      flight.direct(a, s.players, lens, i, rigs[i]);
    if (
      a.chapter === 12 &&
      a.gate &&
      !document.querySelector("#still")?.checked
    ) {
      const weight = T.MathUtils.smoothstep(-p.z, 4, 9);
      if (weight > 0) {
        const view = new T.Vector3(
          p.x * 0.2,
          8.4,
          2.7 + Math.max(0, 0.9 - lens.aspect) * 20,
        );
        lens.position.lerp(view, weight);
        const focus = new T.Vector3(...rigs[i].target).lerp(
          new T.Vector3(0, 1.6, -12),
          weight,
        );
        if (a.dock.relay) {
          const release = a.dock.lit
            ? 1 - T.MathUtils.smoothstep(a.age - a.dock.litAt, 0, 40)
            : 1;
          const v =
            T.MathUtils.smoothstep(a.age - a.dock.alignedAt, 0, 40) *
            weight *
            release;
          const side = a.dock.relay.left === i ? -1 : 1;
          const portrait = Math.max(0, 0.9 - lens.aspect) * 17;
          lens.position.lerp(
            new T.Vector3(side * 6.8, 6.4, -5.3 + portrait),
            v,
          );
          focus.lerp(new T.Vector3(side * 2.1, 1.45, -13.4), v);
          const relay = a.dock.relay;
          if (
            (relay.round === 2 && relay.clock) ||
            a.age - relay.closedAt < 30
          ) {
            const close =
              (relay.clock
                ? T.MathUtils.smoothstep(relay.clock, 18, 78)
                : 1 - T.MathUtils.smoothstep(a.age - relay.closedAt, 0, 30)) *
              v;
            lens.position.lerp(
              new T.Vector3(side * 3.65, 4.1, -7.3 + portrait),
              close,
            );
            focus.lerp(new T.Vector3(side * 0.48, 1.55, -13.6), close);
          }
        }
        if (a.dock.lit) {
          const age = a.age - a.dock.litAt;
          const reveal = Math.sin(Math.PI * Math.min(1, age / 85)) * weight;
          const launch = T.MathUtils.smoothstep(a.dock.boarding, 0, 48);
          lens.position.y += reveal * 2;
          focus.y += reveal * 3.7;
          const approach = T.MathUtils.smoothstep(age, 42, 98) * weight;
          lens.position.z -= approach * 6;
          focus.z -= approach * 3;
          focus.z -= reveal * 6;
          const pull = T.MathUtils.smoothstep(age, 50, 104) * weight;
          const side = i ? 1 : -1;
          lens.position.lerp(new T.Vector3(side * 4.9, 4.25, -9.5), pull);
          focus.lerp(
            new T.Vector3(side * 1.2 + (a.dock.sway || 0) * 0.35, 0.86, -16.3),
            pull,
          );
          if (age < 82) {
            const glimpse =
              T.MathUtils.smoothstep(age, 0, 29) *
              (1 - T.MathUtils.smoothstep(age, 46, 82));
            lens.position.lerp(new T.Vector3(i ? 4 : -4, 9, -1), glimpse);
            focus.lerp(new T.Vector3(-4, 8, -21), glimpse);
          }
          lens.position.lerp(new T.Vector3(i ? 1 : -1, 8, -9), launch);
          focus.lerp(new T.Vector3(0, 0, -24), launch);
        }
        lens.lookAt(focus);
      }
    }
    if (
      a.chapter === 12 &&
      a.dock.bridge &&
      !document.querySelector("#still")?.checked
    ) {
      const elapsed = a.gate ? a.age - a.dock.openedAt : 0;
      const mix =
        T.MathUtils.smoothstep(a.dock.bridge, 0, 34) *
        (1 - T.MathUtils.smoothstep(elapsed, 0, 34));
      if (mix > 0) {
        const side = p.z > 0 ? -1 : 1;
        const focus = lens
          .getWorldDirection(new T.Vector3())
          .multiplyScalar(8)
          .add(lens.position);
        lens.position.lerp(
          new T.Vector3(
            side * 2.6,
            10.8,
            8 + Math.max(0, 0.9 - lens.aspect) * 12,
          ),
          mix,
        );
        lens.lookAt(focus.lerp(new T.Vector3(0, 0, 1), mix));
      }
    }
    if (
      document.querySelector("#still")?.checked ||
      (a.age >= 90 && a.chapter !== 17)
    )
      return;
    if (a.chapter === 12 && a.dock.freeLook) return;
    if (a.chapter === 12) return opening(lens, rigs[i], i, a.age);
    const v = Math.min(1, a.age / 90),
      k = 1 - v * v * (3 - 2 * v);
    const eye = new T.Vector3(
      p.x + (i ? 1 : -1) * (5 + 3 * v),
      p.y + 5.5,
      p.z + 8,
    );
    if (a.chapter === 17) {
      eye.set(6 * Math.sin(tideTime(a)), 3, 14);
      lens.position.copy(eye);
      lens.lookAt(0, 1, 8);
      return;
    }
    lens.position.lerp(eye, k);
    const aim = new T.Vector3(...rigs[i].target).lerp(
      new T.Vector3(0, 1, 0),
      k,
    );
    lens.lookAt(aim);
  };
  return paint;
}
function tideTime(a) {
  return a.age / 220;
}
function hud(s, local, rigs, hints, line) {
  const a = s.tale,
    n = a.chapter,
    P = n === 12 && s.confirmed?.length === 2 ? s.confirmed : s.players;
  const dialogue = lines[n - 12];
  line.classList.toggle("aboard", !!a.skiff);
  line.classList.toggle("prologue", n === 12 && !a.dock.freeLook && a.age < 90);
  line.hidden = a.age > 480 && n !== 17;
  const master = a.skiff?.prism?.keeper;
  const exchange =
    {
      hook: "Gölge · Şamandıra Ustası halata dolanmış!",
      brake: "Gece · Benimle kal sevgilim. Onu birlikte kurtaralım.",
      wave: "Gölge · Kolunu kurtardı, dalga geliyor!",
      pull: "Gece · İki kısa çekiş. İlk günkü gibi.",
      free: master?.time<52 ? "Gölge · Bak, ışığı bize çevirdi!" : "Gece · Eve giden yolu artık ikimiz de biliyoruz.",
    }[master?.phase] ||
    (a.skiff &&
      !a.skiff.prism &&
      {
        0: "Gece · Dümen bende. Yelkeni sana bırakıyorum.",
        3: "Gölge · Önce Su, hemen ardından Ateş. Buharı saklayalım.",
        7: a.skiff.reserve ? "Gece · Kazan dolu. Seni tutarım." : "",
        5: "Gece · Yan rüzgâr! Geçidi aşınca dümen sende.",
        2: "Sağdaki altın geçit · Yelkeni indirip fener alabiliriz.",
        6: "Gölge · Dümen bende. Soldaki fener için yelkeni aç!",
        11: "Gece · Mağara göründü, az kaldı.",
      }[a.skiff.index]);
  if (exchange) line.hidden = false;
  const cue =
    n === 12 &&
    !a.skiff &&
    a.age - a.dock.stamp < 126 &&
    {
      relief: "Yan tahliye açık · Daha geniş aralıkta çalışabilirsiniz.",
      fuse: "Sigorta attı · Pim üst çentiğe gelmeden ısıyı kes.",
      coldValve: "Su erken geldi · Önce bakır pimi alt çentiğe yükselt.",
      condense: "Gölge · Camdaki damlalar çarkı gösteriyor!",
      spill: "Kanal taştı · Suyu aralıklarla ver.",
      topLatch: "Üst ray açık · Ateş ağırlığı merkeze itsin.",
      stepUp: "Su · Önce bırak, sonra basamağı kilitle.",
      stepLock: "Gece · Elimi bırakabilirsin. Seni tuttum.",
      lostLift: "Yük boşaldı · İki çarka geri dönün.",
      sluiceReady: "İki çark bağlı · Şimdi kazanı dengeleyin.",
      stairLock: "Gece · Dış merdiven yerine oturdu. Yukarı gel!",
      cleanLens: "Gölge · Camın arkasında bir işaret var. Sen ne görüyorsun?",
      wrongLens: "İşaretler farklı · Ateş merceği çevirsin.",
      focused: "İki ışık birleşti · Islak çerçeveyi kurut.",
      walkOpen: "Gece · İlk buluşmamızdaki gibi, köprünün ortasında buluşalım.",
      swapWalk: "Gölge · Bu defa senin tarafından bakacağım.",
      woodCrack: "Gölge · Tahtalar çatlıyor! Brandayı aç!",
      canvas: "Gece · Atla sevgilim, seni tutacağım.",
      brokenFloor: "Emniyet ağı tuttu · Çatlaklar büyümeden brandayı aç.",
      braceRope: "Gölge · Sıra bende. Halatı gereceğim.",
      safetyNet: "Salınımı tekrarla · En alt noktayı geçince bırak.",
      safeQuay:
        "Gece · İki kez çektim. Duydun mu?   Gölge · Bir de cevap geldi.",
      netLift:
        a.carry >= 0
          ? null
          : "Ağ kalktı · Birbirinize yaklaşın, sonra birlikte tutun.",
      echoSwap: "Gölge · Şimdi sıra bende. Dinle!",
      echoRetry: "Vuruş aralarını dinle · Üç vuruşu tekrar et",
      portrait: "Gece · İlk fotoğrafımız! Gölge · Hâlâ aynı ritimdeyiz.",
      wish: "Gölge · Dileğini söyleme. Teknede bize yol göstersin.",
      wishRetry: "Tuşları bırakın · Sonra yeniden doldurun",
      aligned: "Yıldızlar hizalandı · Işıklı taşlara geçin.",
      send: a.dock.relay?.caught.some(Boolean)
        ? null
        : a.dock.relay?.round === 2
          ? "Yıldızlara koşun · Taş parlayınca yakalayın"
          : "Taş beyaz parlayınca yakala.",
      catch:
        a.dock.relay?.round === 2
          ? "Üçgenlerden birlikte gönderin, yıldızlarda yakalayın"
          : "Işık ulaştı · Yeni taşlara geçin",
      retry: "Işık söndü · Aynı turu tekrar deneyin",
      linked: "Ateş bağı hazır · Su inişi dengeleyebilir",
      combo: a.dock.caught
        ? "Bağla yakaladınız · İlk kilitte 1,5 saniye destek"
        : "Ortak iniş · İlk kilitte basınç 1,5 saniye sabit",
      pennant: "Flama senin · Teknenin direğine takılacak",
      depart: "Gece · Seninle aynı teknedeyim.",
      freeze: "Kazan dondu · İbre yeşile gelince suyu azaltın",
      outside: "İbre yeşile gelsin, sonra Ateş sabitlesin",
      settle: "Gösterge dolunca Ateş tekrar bassın",
      early: "Çok erken · İbre işaretli aralığa gelsin",
      late: "Geç kaldınız · Ateş biraz soğutsun",
      over: "Kazan taştı · Ateş tuşunu aralıklı tut",
      absent: "İki çarkın da başında olun",
      pin:
        a.dock.pins === 1
          ? "Su kazanı soğutsun · Gösterge dolunca Ateş sabitlesin"
          : "İki kilit de açık · Köprü yükseliyor",
      bridge: "Gölge · İki kol da iki ışığı birden çeviriyor.",
      light:
        a.dock.duet === "save"
          ? "Son anda yakaladınız · Fener yandı"
          : a.dock.duet === "sync"
            ? "Aynı anda yakaladınız · Fener yandı"
            : "Gece · İlk buluşmamızdaki gibi. Bu kez biz yaktık.",
    }[a.dock.event];
  if (n === 12 && !a.skiff) {
    line.hidden = a.age > 350;
    if (
      a.dock.rescueAt &&
      a.age - a.dock.rescueAt >= 65 &&
      a.age - a.dock.rescueAt < 172
    )
      line.hidden = false;
  }
  if (cue) line.hidden = false;
  const finish =
    a.skiff?.prism?.step === 3
      ? "Gece · Bak, geçtiğimiz dalgalar yolu aydınlatıyor."
      : null;
  if (finish && a.skiff.medals === 7) line.hidden = false;
  const text =
    (!master && a.skiff?.medals === 7 && finish) ||
    cue ||
    exchange ||
    (n === 12 &&
    !a.skiff &&
    a.dock.rescueAt &&
    a.age - a.dock.rescueAt >= 65 &&
    a.age - a.dock.rescueAt < 172
      ? "Gece · Bırakmadın.     Gölge · Söz vermiştim."
      : dialogue[a.age < (n === 12 ? 134 : 218) ? 0 : 1]);
  if (n === 12 && P.some((p) => ["float", "save"].includes(p.ride?.kind)))
    line.hidden = true;
  if (line.textContent !== text) line.textContent = text;
  hints.forEach((el, i) => {
    const p = P[i],
      other = P[1 - i],
      second = local == null && i === 1,
      key = second ? "L" : "F",
      hot = i === a.fire;
    let target = [0, -14],
      task = "Birlikte kapıya gidin";
    if (n === 12 && !a.skiff) [target, task] = dockHint(a, p, other, key);
    if (n === 13) {
      if (p.floor === "bank") {
        target = [0, -16];
        task = "Kemere ilerle";
      } else if (p.swim && distance(p, -9, 1) < 3.1) {
        task = key + " · Kristal adasına çık";
        target = [-9, 1];
      } else if (p.ride) {
        task = "Kenara tırmanıyorsun";
        target = null;
      } else {
        target = [i ? 5 : -5, -9.5];
        task = p.swim
          ? p.z < -8.4 && Math.abs(p.x) < 7
            ? key + " tut · Kenara tırman"
            : "Altın basamaklara yüz"
          : "Suya gir · Kayayı dolaş";
      }
    }
    if (n === 14) {
      if (p.floor === "launch") {
        task = key + " tut · Halata asıl";
        target = [anchor(i), 9];
      } else if (p.ride) {
        target = null;
        task = "Halatı bırakmaya hazırlan";
      } else {
        target = [p.z > -7 ? 4 : p.z > -13 ? -4 : 4, -23];
        task = "Dalgadan kaç · " + (second ? "K" : "C") + " ile kay";
      }
    }
    if (n === 15) {
      const enemy = a.enemies.find((e) => e.hp);
      if (enemy) {
        target = [enemy.x, enemy.z];
        task = key + " tut · Yakındaki yengece saldır";
      } else if (!a.gate) {
        target = [i ? 1 : -1, a.stone + 1.6];
        task = key + " tut · Silindiri birlikte it";
      }
    }
    if (n === 16) {
      target = [i ? 2 : -2, -2];
      task =
        a.warning && threat(a, p)
          ? [
              "Halkadan çık",
              "Kırmızı çizgilerden kaç",
              "Dalgayı zıplayarak aş",
            ][a.warning.type]
          : a.boss <= 4 && p.x * other.x >= 0
            ? "İki ayrı yandan yaklaşın"
            : distance(p, 0, -5) >= 6.5
              ? "Bekçiye yaklaş"
              : key + " tut · " + (hot ? "Kabuğu ısıt" : "Buhar oluştur");
    }
    if (n === 16 && a.boss <= 2) {
      if (a.opening)
        task =
          p.x * other.x >= 0
            ? "Karşı tarafa geç"
            : key + " tut · Şimdi birlikte vurun";
      else if (distance(p, 0, -5) > 7) task = "Altın halkanın içine gir";
      else if (a.warning)
        task =
          a.warning.time <= 26
            ? "ŞİMDİ · İkiniz de zıplayın"
            : "Sarıda birlikte zıplayın";
    }
    if (n === 17) {
      target = null;
      task =
        "Fener yeniden yanıyor · " +
        [1, 2, 4].filter((k) => a.found & k).length +
        "/3 hatıra";
    }
    if (a.skiff) {
      target = null;
      task = sailingHint(
        a.skiff,
        i,
        document.body.classList.contains("touch")
          ? master?.phase === "pull"
            ? "Çek"
            : master?.phase === "brake"
              ? "Isıt"
              : "Yelken"
          : key,
        document.querySelector("#touch")?.checked
          ? "Tutun"
          : second
            ? "Sağ Shift"
            : "Boşluk",
        a.fire,
      );
    } else if (pad(a, i)) {
      target = pad(a, i);
      task =
        (a.shield ? "Kalkan" : "Kilit " + (a.lock + 1) + "/3") +
        " · " +
        (a.contact[i]
          ? a.fill
            ? "%" + Math.round((a.fill * 100) / 42)
            : "Basılı tut, eşini bekle"
          : distance(p, ...target) < 1.8
            ? key + " tut"
            : (hot ? "Turuncu" : "Mavi") + " halkaya git");
    }
    if (n === 12 && !a.skiff) {
      const hint = lineHint(p, other, key);
      if (hint) [target, task] = hint;
    }
    if (rescued(s, i)) {
      task = key + " tut · Eşini kurtar";
      target = null;
    }
    const dir =
      target && distance(p, ...target) > (n === 12 ? 0.95 : 1.6)
        ? ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
            ((Math.round(
              ((Math.atan2(target[0] - p.x, p.z - target[1]) -
                (rigs[i].screenYaw ?? rigs[i].yaw)) *
                4) /
                Math.PI,
            ) %
              8) +
              8) %
              8
          ] + "  "
        : "";
    const label =
      n === 12 && !a.dock.freeLook && a.age < 90
        ? "I   ·   Kopuk Halat"
        : (a.skiff
            ? a.skiff.prism
              ? "Kristal " + Math.min(3, a.skiff.prism.step + 1) + "/3"
              : "Geçit " + (a.skiff.index + 1) + "/12"
            : n === 16
              ? "Bekçi " +
                (1 + Math.floor((6 - a.boss) / 2)) +
                "/3 · " +
                a.boss +
                "/6"
              : chapters[n - 12]) +
          "   /   " +
          dir +
          task;
    if (n === 12 && (a.age >= 90 || a.dock.freeLook)) {
      const model = guide(a, P, i);
      if (a.dock.relay && !a.dock.lit) task = task.replace(/^\d\/3 · /, "");
      if (a.skiff && document.body.classList.contains("touch"))
        task = task
          .replace("Tutun · Tutun", "Tutun’a bas")
          .replace("Tutun ile tutun", "Tutun’a bas")
          .replace("Yelken tut", "Yelkeni tut")
          .replace("Yelken bırak", "Yelkeni bırak");
      const message =
        a.skiff?.prism?.step === 3
          ? (a.dock.wish?.lit ? "Dilek feneri · " : "") +
            (a.dock.pennant ? "Flama · " : "") +
            "Cam Mağara"
          : dir + task;
      guidance(el, model, message, hot);
    } else {
      el.classList.remove("voyage", "urgent");
      if (el.textContent !== label) el.textContent = label;
    }
    el.style.borderColor = hot ? "#ffaf68" : "#50e2e2";
    el.dataset.now = String(!!(p.safe || threat(a, p)));
    const footer = el.nextElementSibling,
      caption =
        (hot ? "Ateş" : "Su") +
        "   ·   " +
        ("◆".repeat(p.hp) + "◇".repeat(4 - p.hp)) +
        "   ·   " +
        (n === 12
          ? a.skiff
            ? second
              ? "← → · L · Sağ Shift"
              : "A D · F · Boşluk"
            : second
              ? "Oklar · L · Sağ Shift · K"
              : "WASD · F · Boşluk · C"
          : second
            ? "Oklar / L / P"
            : "WASD / F / T");
    if (footer.textContent !== caption) footer.textContent = caption;
    if (n === 12) el.dataset.role = hot ? "Ateş" : "Su";
    else delete el.dataset.role;
    if (document.body.classList.contains("touch"))
      el.dataset.health = "◆".repeat(p.hp) + "◇".repeat(4 - p.hp);
  });
}
