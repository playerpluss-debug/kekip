import * as T from "three";

// One reusable linear-light buffer per view. No sampling across the divider.
export function frameSize(w, h, ratio) {
  const scale = Math.min(
    ratio,
    Math.sqrt(1450000 / (w * h)),
    2048 / Math.max(w, h),
  );
  return [
    Math.max(1, Math.round(w * scale)),
    Math.max(1, Math.round(h * scale)),
  ];
}
// Sample once per presented frame, never once per camera. Ignore tab stalls.
// Only change the offscreen buffers, leaving HUD and canvas at native size.
export function renderBudget() {
  let level = 0, frames = 0, elapsed = 0, fast = 0;
  const scales = [1, .9, .8, .72];
  return dt => {
    if (dt > 0 && dt < .15) {
      elapsed += dt;
      frames++;
      if (elapsed >= 1.5) {
        const ms = elapsed * 1000 / frames;
        fast = ms < 17.7 ? fast + 1 : 0;
        if (ms > 21) level = Math.min(level + 1, scales.length - 1);
        else if (fast >= 4) {
          level = Math.max(0, level - 1);
          fast = 0;
        }
        elapsed = frames = 0;
      }
    }
    return scales[level];
  };
}
export function cinema(renderer) {
  const gl = renderer.getContext();
  const budget = renderBudget();
  let scale = 1;
  if (
    !gl.getExtension("EXT_color_buffer_float") ||
    !gl.getExtension("EXT_float_blend")
  )
    return null;
  const type = T.HalfFloatType;
  const film = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const bloom = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    solar: { value: new T.Vector3() },
    portrait: { value: 0 },
    source: { value: film.texture },
    glowMap: { value: bloom.texture },
    depthMap: { value: film.depthTexture },
    pixel: { value: new T.Vector2() },
    range: { value: new T.Vector2() },
  };
  const vertexShader =
    "varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}";
  const material = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
  const extract = material(`
 varying vec2 st; uniform sampler2D source,depthMap; uniform vec2 pixel,range;uniform vec3 solar;
 void main(){
 vec3 light=vec3(0.);
 for(int i=0;i<4;i++){
 vec2 d=vec2(float(i%2),float(i/2))*2.-1.;
 vec3 c=texture2D(source,st+d*pixel).rgb;
 light+=min(c,vec3(4.))*smoothstep(.65,1.7,max(max(c.r,c.g),c.b));
 }
 // Store low-resolution light scattering in the unused bloom alpha.
 float shaft=0.;
 if(solar.z>0.){
   vec2 path=solar.xy-st;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   for(int i=0;i<12;i++){
     float u=(float(i)+jitter)/12.;
     vec2 q=st+path*u*.83;
     float depth=texture2D(depthMap,q).r;
     float metres=range.x*range.y/(range.y-depth*(range.y-range.x));
     float gate=smoothstep(18.,55.,metres);
     shaft+=gate*(1.-u*.72);
   }
   shaft*=solar.z*exp(-dot(path,path)*2.3)/8.;
 }
 gl_FragColor=vec4(light*.25,shaft);
 }`);
  const finish = material(`
 varying vec2 st; uniform sampler2D source,glowMap,depthMap;uniform vec2 pixel,range;uniform float portrait;
 float depthAt(vec2 p){
 float d=texture2D(depthMap,p).r;
 return range.x*range.y/(range.y-d*(range.y-range.x));
 }
 vec3 sampleRGB(vec2 p){return texture2D(source,p).rgb;}
 float luma(vec3 c){return dot(c,vec3(.213,.715,.072));}
 void main(){
 vec3 c=sampleRGB(st);
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 a=sampleRGB(st-dx),b=sampleRGB(st+dx),d=sampleRGB(st-dy),e=sampleRGB(st+dy);
 vec2 edge=abs(vec2(luma(a-b),luma(d-e)));
 // Smooth along high-contrast edges without softening the whole image.
 vec2 dir=normalize(vec2(luma(d-e),luma(b-a))+vec2(.00001))*pixel*.65;
 c=mix(c,(sampleRGB(st+dir)+sampleRGB(st-dir))*.5,.64*smoothstep(.05,.3,length(edge)));
 float z=depthAt(st);
 float ao=0.;
 vec4 haze=vec4(0.); vec3 blur=c*2.;
 for(int i=0;i<4;i++){
 float theta=float(i)*1.57079633+.392699;
 vec2 axis=vec2(cos(theta),sin(theta));
 if(portrait>0.)blur+=sampleRGB(st+axis*pixel*(2.+mod(float(i),3.)));
 vec2 offset=axis*pixel*clamp(.105/(pixel.y*z),2.,18.);
 float delta=z-depthAt(st+offset);
 ao+=smoothstep(.015,.16,delta)*(1.-smoothstep(.18,.66,delta));
 haze+=texture2D(glowMap,st+axis*pixel*5.)+
 .58*texture2D(glowMap,st+axis*pixel*13.);
 }
 c=mix(c,blur/6.,portrait*smoothstep(2.2,6.,z)*.84);
 c*=1.-ao*.155*(1.-smoothstep(8.,21.,z));
 float y=luma(c);
 c*=mix(vec3(.72,.91,1.14),vec3(1.025,1.02,1.015),smoothstep(.012,.36,y));
 c+=.017*haze.rgb;
 float rays=(.58*texture2D(glowMap,st).a+.42*haze.a/6.32);
 c+=vec3(.42,.225,.088)*rays*smoothstep(1.6,10.,z);
 // Separate cool distant silhouettes from nearby warm machinery.
 float farMist=smoothstep(9.,44.,z)*(1.-smoothstep(55.,80.,z));
 c=mix(c,vec3(.165,.265,.315),farMist*.14);

 c=max(c,vec3(0.));
 // Soft highlight rolloff, cool toe and subtle per-lens falloff.
 c=c*(1.52*c+.51)/(c*(1.42*c+.65)+.395);
 c+=vec3(.002,.004,.008);
 c*=1.-.36*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), extract);
  quad.frustumCulled = false;
  scene.add(quad);
  return {
    beginFrame(dt) { scale = budget(dt); },
    draw(world, lens, w, h, focus) {
      const [x, y] = frameSize(w, h, renderer.getPixelRatio() * scale);
      uniforms.portrait.value = focus;
      film.setSize(x, y);
      bloom.setSize(Math.ceil(x / 4), Math.ceil(y / 4));
      uniforms.pixel.value.set(1 / x, 1 / y);
      uniforms.range.value.set(lens.near, lens.far);
      renderer.setRenderTarget(film);
      renderer.render(world, lens);
      // Project the sky shader's sun at infinity independently for each lens.
      const solar = uniforms.solar.value;
      solar.set(-.36,.22,-1).transformDirection(lens.matrixWorldInverse);
      if (solar.z < -.05) {
        solar.applyMatrix4(lens.projectionMatrix).multiplyScalar(.5).addScalar(.5);
        const margin = Math.max(Math.abs(solar.x-.5), Math.abs(solar.y-.5));
        const warmth = world.fog ? world.fog.color.r / Math.max(.01,world.fog.color.b) : 1;
        solar.z = (1-T.MathUtils.smoothstep(margin,.47,.84)) *
          T.MathUtils.smoothstep(warmth,.55,1.04) * (1-focus);
      } else solar.z = 0;
      quad.material = extract;
      renderer.setRenderTarget(bloom);
      renderer.render(scene, camera);
      quad.material = finish;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {
      quad.geometry.dispose();
      extract.dispose();
      finish.dispose();
      film.dispose();
      bloom.dispose();
    },
  };
}
