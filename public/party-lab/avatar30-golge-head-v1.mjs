// Golge V1: head-only, opt-in. A continuous 3D eye patch follows the
// sampled male skull; the aperture closes against the same lit skin.
// No dark backing mesh, floating iris/glint spheres, or shrinking skull.
export function createGolgeHeadEye({T,head,side,surfaceZ,faceSkin,brow}){
 const eye=new T.Group();eye.name='Golge_eye_'+(side<0?'L':'R');eye.userData.facialDynamic=true;head.add(eye);
 const aperture=new T.Group(),gaze=new T.Group();eye.add(aperture);aperture.add(gaze);
 const cx=side*.105,cy=.004,rx=.079,ry=.058;
 const vertices=[],normals=[],colors=[],uv=[],indices=[],N=48,M=32;
 const sample={color:new T.Color(),normal:new T.Vector3(),valid:false};
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  const u=i/N*2.12-1.06,v=j/M*2.22-1.11,x=cx+u*rx,y=cy+v*ry+side*u*rx*.065;
  sample.valid=false;const z=surfaceZ(x,y,sample);
  if(!sample.valid||!Number.isFinite(z))throw Error('Golge eye outside skull');
  vertices.push(x,y,z+.0017);normals.push(...sample.normal.toArray());colors.push(...sample.color.toArray());uv.push(u,v);
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;indices.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('golgeEyeCoord',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();
 const material=faceSkin.clone();material.name='Golge V1 matched skin and optical aperture';material.side=T.FrontSide;
 const closure={value:0};
 const rgb=hex=>'vec3('+new T.Color(hex).toArray().map(n=>n.toFixed(7)).join(',')+')';
 material.onBeforeCompile=shader=>{
  shader.uniforms.golgeClosure=closure;
  shader.vertexShader='attribute vec2 golgeEyeCoord; varying vec2 vGolgeEyeCoord;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGolgeEyeCoord=golgeEyeCoord;');
  shader.fragmentShader='uniform float golgeClosure; varying vec2 vGolgeEyeCoord;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=vGolgeEyeCoord;
    float shape=pow(max(0.0,1.0-p.x*p.x),0.64);
    float aa=max(0.007,fwidth(p.y)*0.75);
    // The coverage boundary is the open eye outline, never an opaque pink rectangle.
    float baseTop=0.96*shape,baseBottom=-0.83*shape;
    float outer=min(baseTop-p.y,p.y-baseBottom);
    if(abs(p.x)>1.0 || outer < -aa)discard;
    float close=clamp(golgeClosure,0.0,1.0),meet=-0.12*shape;
    float top=mix(baseTop,meet,close),bottom=mix(baseBottom,meet,close);
    float opening=min(top-p.y,p.y-bottom);
    float visibleEye=smoothstep(-aa,aa,opening)*(1.0-smoothstep(0.94,1.0,close));
    vec3 sclera=mix(${rgb(0xcbbab1)},${rgb(0xf3e7dd)},smoothstep(0.0,0.45,opening));
    sclera*=mix(0.82,1.0,smoothstep(0.0,0.35,top-p.y));
    vec2 irisP=vec2(p.x*0.079,p.y*0.058-0.002)/0.050;
    float r=length(irisP),angle=atan(irisP.y,irisP.x);
    vec3 iris=mix(${rgb(0xc49359)},${rgb(0x80532e)},smoothstep(0.36,0.85,r));
    iris=mix(iris,${rgb(0x433027)},smoothstep(0.82,1.0,r));
    iris*=0.96+0.075*sin(angle*23.0+r*9.0)*cos(angle*17.0-r*5.0);
    iris=mix(${rgb(0x251b20)},iris,smoothstep(0.40,0.47,r));
    vec3 optical=mix(sclera,iris,1.0-smoothstep(0.94,1.03,r));
    float glint=(1.0-smoothstep(0.11,0.18,length(irisP-vec2(-0.30,0.34))))+0.65*(1.0-smoothstep(0.055,0.10,length(irisP-vec2(0.29,-0.23))));
    optical=mix(optical,${rgb(0xfff8eb)},clamp(glint,0.0,0.9));
    vec3 result=mix(diffuseColor.rgb,optical,visibleEye);
    // Taper the moving upper line at both corners; it becomes the closed crease.
    float edgeTaper=1.0-smoothstep(0.80,1.0,abs(p.x));
    float creaseWidth=mix(0.150,0.045,close);
    float lineY=top-mix(0.065,0.0,close)*shape;
    float crease=(1.0-smoothstep(0.022,creaseWidth+aa,abs(p.y-lineY)))*edgeTaper;
    result=mix(result,mix(${rgb(0x47312b)},${rgb(0x73504a)},close),crease*mix(0.95,0.70,close));
    float lowerLine=(1.0-smoothstep(0.018,0.08+aa,abs(p.y-bottom)))*edgeTaper*(1.0-close);
    result=mix(result,${rgb(0xb08978)},lowerLine*0.30);
    diffuseColor.rgb=result;
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(diffuseColor.rgb,outgoingLight*0.80,0.78);\n#include <opaque_fragment>');
 };
 material.customProgramCacheKey=()=> 'golge-head-v4-eye';
 const patch=new T.Mesh(g,material);patch.name='Golge_projected_aperture';patch.castShadow=false;patch.receiveShadow=true;aperture.add(patch);
 // Independent male eyebrow. Same skull projection, no detached tube.
 const bv=[],bi=[],BN=32,BR=5;
 for(let i=0;i<=BN;i++){
  const u=i/BN*2-1,x=cx+u*.060,y=cy+.071+.008*(1-u*u)+side*(x-cx)*.025;
  const width=(.0055+.002*(1-side*u)*.5)*Math.pow(Math.max(0,1-u*u),.65);
  for(let j=0;j<=BR;j++){const v=j/BR*2-1,yy=y+width*v;bv.push(x,yy,surfaceZ(x,yy)+.002+.001*(1-v*v));}
 }
 for(let i=0;i<BN;i++)for(let j=0;j<BR;j++){const a=i*(BR+1)+j,b=a+BR+1;bi.push(a,b,a+1,b,b+1,a+1);}
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(bv,3));bg.setIndex(bi);bg.computeVertexNormals();
 const eyebrowMaterial=brow.clone();eyebrowMaterial.color.set(0x715044);eyebrowMaterial.roughness=.96;
 const eyebrow=new T.Mesh(bg,eyebrowMaterial);eyebrow.name='Golge_projected_brow';eyebrow.castShadow=false;eye.add(eyebrow);
 return {aperture,gaze,projected:true,setBlink(amount){closure.value=T.MathUtils.clamp(amount,0,1);},audit(){return {side,closure:closure.value,vertices:g.getAttribute('position').count,finite:vertices.every(Number.isFinite)&&normals.every(Number.isFinite),separateBacking:false};}};
}
