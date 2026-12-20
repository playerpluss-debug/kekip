// City sunlight is sampled once per actor raster, in the same screen basis
// as the paving. Quantisation preserves idle reuse through long sunsets.
const unit=x=>Math.max(0,Math.min(1,x||0));
export function portraitKey(env){
 if(env?.scene!=='city'||!env.sun)return 0;
 const s=env.sun,w=env.weather||{};
 const clear=(1-.66*unit(w.cloud))*(1-unit(w.rain))*(1-unit(w.snow));
 const side=Math.round(8*unit(.5-.56*s.shadowX));
 const gold=Math.round(6*unit((s.warm-.02)*5)*clear);
 const sky=Math.round(clear*4);
 return 1+side+9*(gold+7*sky);
}

export function portraitLighting(T,main,fill,rim,hemi,renderer){
 const gold=new T.Color(0xffbf84),blue=new T.Color(0xa6d8ff);
 const saved=[main,fill,rim].map(l=>({light:l,position:l.position.clone(),color:l.color.clone()}));
 function reset(){
  for(const s of saved){
   s.light.position.copy(s.position);s.light.color.copy(s.color);
   s.light.intensity=s.power;
  }
 }
 return function apply(key,night,render){
  if(!key)return render();
  for(const s of saved){
   s.position.copy(s.light.position);s.color.copy(s.light.color);s.power=s.light.intensity;
  }
  const skyPower=hemi.intensity,exposure=renderer.toneMappingExposure;
  const bits=key-1,side=(bits%9-4)/4;
  const warm=(Math.floor(bits/9)%7)/6,clear=Math.floor(bits/63)/4;
  const moon=unit(night*1.9);
  const horizontal=side*5.6-1.4;
  main.position.set(horizontal,5-2*warm,3.5);
  main.color.setHex(0xffedde).lerp(gold,warm*.83).lerp(blue,moon*.56);
  main.intensity=2.36+.58*clear-.68*moon;
  fill.position.set(-horizontal,1.6,4);
  fill.color.setHex(0xe4d3ff).lerp(gold,.34*moon);
  fill.intensity=.84+.38*moon;
  rim.position.set(-horizontal,3,-3.4);
  rim.color.setHex(0xd7baff).lerp(gold,warm).lerp(blue,moon*.86);
  rim.intensity=2.6+1.28*warm+1.45*moon;
  hemi.intensity=.93-.20*clear+.14*moon;
  renderer.toneMappingExposure=1.06+.17*moon;
  try{return render();}finally{reset();hemi.intensity=skyPower;renderer.toneMappingExposure=exposure;}
 };
}

// Embroidery is evaluated in the original bind pose before skinning. This
// anchors the neckline, hem and crest to the T-shirt across every animation.
export function threadMaterial(base,gece){
 const mat=base.clone();
 mat.customProgramCacheKey=()=>gece?'living-moon-1':'living-eclipse-1';
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 clothPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n clothPoint = position;');
  const motif=gece?
   'float emblem=max(disc(d,0.104)*(1.-disc(d-vec2(.045,.032),.088)),star(d-vec2(.073,.049),.044));':
   'float emblem=max(star(d,.089),disc(d,.119)-disc(d,.102));';
  const origin=gece?'vec3(.0,.566,.0)':'vec3(.0,.658545,.0)';
  const height=gece?'.399':'.49191';
  shader.fragmentShader=`
   varying vec3 clothPoint;
   float disc(vec2 v,float radius){
    float dist=length(v), fuzz=max(.002,fwidth(dist)*.63);
    return 1.-smoothstep(radius-fuzz,radius+fuzz,dist);
   }
   float star(vec2 v,float r){
    vec2 q=abs(v);
    float dist=max(q.x,q.y)+2.25*min(q.x,q.y);
    float fuzz=max(.002,fwidth(dist)*.5);
    return 1.-smoothstep(r-fuzz,r+fuzz,dist);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=(clothPoint-${origin})/${height};
    vec2 d=p.xy-vec2(0.,.575);
    ${motif}
    float front=smoothstep(.026,.09,p.z);
    vec3 thread=vec3(1.,.59,.195);
    vec3 silk=${gece?'vec3(.20,.104,.345)':'vec3(.098,.060,.177)'};
    vec2 neck=vec2(p.x,(p.y-1.01)*1.66);
    float collar=disc(neck,.219);
    float piping=disc(neck,.239)-collar;
    float cuff=smoothstep(.31,.38,abs(p.x))*(1.-smoothstep(.011,.035,abs(p.y-.676)));
    float band=1.-smoothstep(.042,.060,p.y);
    float stitch=(1.-smoothstep(.005,.016,abs(p.y-.077)))*.65;
    float badge=disc(d,.15)*front;
    diffuseColor.rgb=mix(diffuseColor.rgb,silk,max(max(collar,band),max(cuff,badge))*.90);
    diffuseColor.rgb=mix(diffuseColor.rgb,thread,max(piping,max(stitch,front*emblem)));
   `);
 };
 return mat;
}

export function withThreads(rig,env,enabled,render){
 if(!enabled||rig.cityClothing||!(rig.geceGLB||rig.golgeGLB))return render();
 if(env.tee===undefined)env.tee=rig.model?.getObjectByName(rig.geceGLB?'Top_continuous_sleeves':'Base_tee')||null;
 const shirt=env.tee,base=shirt?.material;
 if(!shirt?.visible||!base?.isMeshStandardMaterial||base.userData.kekipClothingColor)return render();
 if(!env.stitches)env.stitches=new Map();
 if(!env.stitches.has(base))env.stitches.set(base,threadMaterial(base,rig.geceGLB));
 shirt.material=env.stitches.get(base);
 try{return render();}finally{shirt.material=base;}
}
