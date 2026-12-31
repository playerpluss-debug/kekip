import { stamp } from "./drydock.mjs";
import * as T from "three";

// Local coordinates keep the grain attached to rising bridge boards.
export function timber(u) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.64 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.feet=u.feet;
    shader.uniforms.brake = u.brake;
    shader.uniforms.harborTime = u.time;
    const vary =
      "varying vec3 dockPoint; varying vec3 grainPoint; varying vec3 plankSize; varying float seed;\n";
    shader.vertexShader =
      "uniform vec4 feet;\n" + vary +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 plankSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 dockPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 vec2 deltaA=dockPoint.xz-feet.xy, deltaB=dockPoint.xz-feet.zw;
 float weight=exp(-1.4*dot(deltaA,deltaA))+exp(-1.4*dot(deltaB,deltaB));
 if(plankSize.y<.42) transformed.y-=.026*weight/max(.04,plankSize.y);
 grainPoint=position*plankSize;
 seed=fract(dot(instanceMatrix[3].xz,vec2(.137,.327)));
 `,
      );
    shader.fragmentShader =
      "uniform vec4 brake; uniform float harborTime;\n" + vary +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec2 uvBoard=grainPoint.xz;
 vec2 sizeBoard=plankSize.xz;
 if(sizeBoard.x<sizeBoard.y){uvBoard=uvBoard.yx;sizeBoard=sizeBoard.yx;}
 float row=uvBoard.x+seed*24.;
 float crossGrain=uvBoard.y+.012*sin(row*2.2)+.008*sin(row*5.+uvBoard.y*11.);
 vec2 knot=vec2(mod(row,3.)-1.5,crossGrain*2.-.24*sin(seed*53.));
 float warp=exp(-dot(knot,knot)*16.);
 float lines=110.*crossGrain+6.*warp+seed*27.;
 float fine=sin(lines)*.09+sin(lines*2.8)*.035;
 float grainAA=1./(1.+fwidth(lines));
 float shade=.84+.085*sin(lines*.29)+fine*grainAA-.24*warp;
 // Fine longitudinal scars and warm exposed fibres along worn seams.
 float scar=sin(2.1*lines+.6*sin(row*7.1)+warp*12.);
 shade-=.17*grainAA*smoothstep(.79,.99,scar)*smoothstep(.1,.85,sin(row*3.+seed*61.));
 vec2 edge=.5*sizeBoard-abs(uvBoard);
 float abrasion=sin(row*27.+crossGrain*6.)*.006+.006*sin(row*8.3);
 float bevel=smoothstep(0.,.039,min(edge.x,edge.y)+abrasion);
 float split=1.-smoothstep(.002,.007+fwidth(crossGrain),abs(crossGrain-.1*sin(seed*82.)-.012*sin(row*8.)));
 float splitMask=split*(1.-smoothstep(.04,.65,edge.x))*(.25+.75*seed);
 float salt=smoothstep(.72,1.,sin(row*4.+sin(lines*.12))*.38+sin(row*1.17+seed*21.)*.64);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.271,.16),salt*.37);
 diffuseColor.rgb*=1.-splitMask*.72;
 // Salvaged boards with old chalk paint and recessed iron rail beds.
 float oldPaint=smoothstep(.61,1.06,sin(seed*52.)+.23*sin(lines*.14)+.14*scar);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.091,.165,.155),oldPaint*.43);
 float deck=step(3.8,dockPoint.z)*step(dockPoint.z,18.)*step(.4,sizeBoard.y);
 float track=abs(abs(dockPoint.x)-2.36);
 float lip=abs(track-.074);
 float blur=min(.06,fwidth(track));
 float rail=(1.-smoothstep(.005,.013+blur,lip))*deck;
 float trench=(1.-smoothstep(.067,.097+blur,track))*deck;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.028,.033),trench*.86);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.295,.092),rail);
 float patina=sin(dockPoint.z*3.8+sin(lines*.13))*.26+.72;
 float flake=smoothstep(.44,.76,patina+.12*scar);
 float chalk=abs(track-.23);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.58,.33),deck*flake*(1.-smoothstep(.017,.029+blur,chalk))*.71);
 ${stamp}
 float pin=length(edge-vec2(.115,.096));
 float aa=max(.003,fwidth(pin));
 diffuseColor.rgb*=shade*(.48+.52*bevel);
 diffuseColor.rgb+=vec3(.092,.048,.019)*bevel*(1.-smoothstep(.02,.058,min(edge.x,edge.y)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.061,.052),1.-smoothstep(.019,.02+aa,pin));
 diffuseColor.rgb+=vec3(.27,.18,.08)*(1.-smoothstep(.006,.007+aa,pin));
 `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      // Damp seams and wind streaks catch the low sun.
      float wet=.5*smoothstep(-.4,.8,sin(row*1.6+seed*9.)+.48*sin(lines*.11));
      vec2 q=dockPoint.xz;float pool=smoothstep(1.24,1.44,sin(q.x*1.45+sin(q.y*2.))+.56*cos(q.y*3.6)+.21*sin(q.x*3.6+q.y*5.)+.05*sin(lines*.25))*bevel;
      float cooling=(1.-smoothstep(.35,2.15,length(q-vec2(-3.,10.))))*brake.x;
      wet=max(cooling,max(pool,wet));roughnessFactor=mix(.79,.26,wet*bevel);
      roughnessFactor=mix(roughnessFactor,.39,brassMark);
      diffuseColor.rgb*=1.-.23*wet;
    `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
      #include <normal_fragment_maps>
      float height=.003*brassMark-.001*bedMark+.002*rail-.007*trench+.0025*bevel-.002*splitMask+.00065*sin(lines)/(1.+fwidth(lines));
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 rx=cross(sy,normal),ry=cross(normal,sx);
      float det=dot(sx,rx);
      normal=normalize(normal-sign(det)*(dFdx(height)*rx+dFdy(height)*ry)/max(abs(det),.00001));
    `,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `
      #include <emissivemap_fragment>
      vec3 ray=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
      float skyBand=smoothstep(.04,.34,ray.y);
      totalEmissiveRadiance+=.52*pool*skyBand*mix(vec3(.041,.082,.149),vec3(.56,.25,.087),pow(max(0.,dot(ray,normalize(vec3(-.42,.32,-1.)))),12.));
      // Warm reflected windows break up on wet boards beneath the crane.
      float quay=deck*(1.-smoothstep(.2,.55,abs(dockPoint.y)));
      vec3 refl=ray;
      refl.x+=.013*sin(lines*.46+harborTime*1.3);
      float plane=(dockPoint.z+10.)/max(.06,-refl.z);
      vec2 view=dockPoint.xy+refl.xy*plane;
      vec2 lattice=abs(fract(view*vec2(.68,.51))-.5);
      float windowPane=(1.-smoothstep(.12,.36,max(lattice.x,lattice.y)))/(1.+length(fwidth(view)));
      float silhouette=smoothstep(3.,7.,abs(view.x))*(1.-smoothstep(6.,13.,view.y));
      float puddle=.58*quay*pool*smoothstep(.2,.62,-refl.z)*skyBand;
      totalEmissiveRadiance+=puddle*mix(vec3(.052,.131,.19),vec3(.69,.317,.049)*windowPane,silhouette);
      // The two recessed rails carry power from the real winch stations.
      float fireSide=step(0.,dockPoint.x);
      float charge=mix(brake.x,brake.y,fireSide);
      float run=10.2-dockPoint.z;
      float feed=smoothstep(-.6,0.,run)*(1.-smoothstep(4.2,4.6,run));
      float pulse=.64+.36*cos(run*6.-harborTime*8.);
      float pressure=charge*(1.-smoothstep(4.4*charge,4.4*charge+.45,run));
      vec3 element=mix(vec3(.02,.54,1.),vec3(1.,.215,.012),fireSide);
      element=mix(element,vec3(1.,.018,.002),fireSide*brake.w);
      float response=feed*pressure*pulse*(trench*1.65+exp(-track*5.)*.34);
      response+=brake.z*exp(-abs(run-4.)*4.)*(1.-smoothstep(2.2,2.55,abs(dockPoint.x)));
      totalEmissiveRadiance+=quay*element*response;
      float dx=abs(dockPoint.x)-6.48;
      float dz=mod(dockPoint.z-5.3+1.6,3.2)-1.6;
      float lightPool=exp(-.48*dx*dx-.93*dz*dz)*smoothstep(4.,5.,dockPoint.z)*(1.-smoothstep(16.8,18.,dockPoint.z));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.65,.84,.28)*lightPool;
    `,
      );
  };
  return mat;
}
export const shoreline = `
float dockDistance(vec2 p,vec2 halfSize){
 vec2 d=abs(p)-halfSize;
 return length(max(d,0.))+min(max(d.x,d.y),0.);
}
vec3 harborWater(vec3 base,vec3 pt,float t,vec3 dock){
 vec2 p=pt.xz;
 float edge= min(dockDistance(p-vec2(0.,11.),vec2(7.,7.)),dockDistance(p-vec2(0.,-9.),vec2(7.5,7.)));
 edge=min(edge,dockDistance(p-vec2(-10.,11.),vec2(3.,2.5)));
 if(dock.y>0.)edge=min(edge,dockDistance(p-vec2(0.,1.),vec2(2.,3.)));
 if(dock.z<0.){vec2 q=p-vec2(0.,dock.z);edge=min(edge,dockDistance(q,vec2(1.81-.19*max(0.,q.y*q.y-1.),2.22)));}
 float chop=sin(p.x*3.+t*1.7)*.5+cos(p.y*4.-t)*.4+.22*sin(12.*p.x+8.*p.y+t*3.);
 float pulse=edge+.13*chop;
 float foam=(1.-smoothstep(-.07,.19,pulse))*(.41+.18*chop);
 foam+=.5*(1.-smoothstep(0.,.09,abs(pulse-.42-.13*sin(t*2.))))*smoothstep(-.4,.3,chop);
 float lane=abs(p.x)-6.5+.32*chop;
 float lights=exp(-lane*lane*1.9)*smoothstep(1.,5.,p.y)*(1.-smoothstep(17.,23.,p.y));
 float broken=sin(p.y*24.+p.x*2.+chop*3.+t*2.);
 base+=vec3(1.,.33,.06)*lights*(.14+.84*smoothstep(.32,.97,broken));
 base*=.6+.4*smoothstep(.05,1.85,edge);
 float shimmer=pow(max(0.,sin(p.y*9.+t*1.3+chop)),5.);
 float path=exp(-.15*pow(abs(p.x+6.+chop),2.));
 base+=vec3(1.,.52,.16)*shimmer*path*.62;
 return mix(base,vec3(.81,1.,.94),clamp(foam,0.,.86));
}
`;
