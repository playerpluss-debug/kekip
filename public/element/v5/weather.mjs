// A single weather front sweeps over the channel, then clears at the falls.
export function front(b) {
  const distance = b.index + 1 - b.d / 27;
  return Math.max(0, Math.min(1, (distance - 4) / 2, (12 - distance) / 1.6));
}

// Slow rolling cloud banks in directional space. No camera translation.
export const squall = `
float cell(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 a=vec4(0.,1.,37.,38.)+dot(i,vec2(1.,37.));
 vec4 h=fract(sin(a)*1741.53);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
vec3 cloudbank(vec3 c,vec3 v,float d){
 vec2 p=v.xz/(max(0.,v.y)+.28)*2.4+vec2(time*.036,time*.013);
 float base=cell(p);
 float noise=base*.55+.29*cell(p*2.53+base)+.16*cell(p*6.73+time*.019);
 float body=smoothstep(.39,.59,noise+frontWeight*.13);
 float rim=4.*body*(1.-body);
 vec3 underside=mix(vec3(.41,.245,.23),vec3(.041,.069,.126),frontWeight);
 vec3 cloud=mix(sun,underside,smoothstep(.32,.79,noise));
 cloud+=sun*rim*(.18+.9*exp(-d*3.));
 float veil=smoothstep(.065,.24,v.y);
 return mix(c,cloud,veil*body*.88)+sun*rim*.18*veil;
}
`;

// Two nested Kelvin wakes. The stern boils away into broken streaks.
export const whitewater = `
 float aft=max(0.,q.y);
 float train=smoothstep(-1.8,1.25,q.y)*(1.-smoothstep(3.,13.,aft));
 float travel=dot(vec2(dx,q.y),vec2(2.25,-.86))+time*2.72;
 float crest=sin(travel+.34*micro)+.4*sin(2.1*travel+swell);
 float comb=1.-smoothstep(.03,.44,abs(dx-1.49-.48*aft+.16*crest));
 float eddy=sin(13.*dx+micro*3.)*sin(8.*q.y-time*7.+swell);
 float tail=(1.-smoothstep(.5,1.78+.31*aft,dx))*smoothstep(1.,2.9,q.y);
 float foamTrail=comb*(.39+.25*crest)+tail*smoothstep(-.6,.8,eddy+.35*micro);
 vec3 bubbles=mix(vec3(.20,.62,.62),vec3(.96,1.25,1.28),smoothstep(-.2,.88,eddy));
 c=mix(c,bubbles,clamp(foamTrail*train*voyage.z,0.,.83));
 // Wind tears off whitecaps, with dark troughs just ahead of each crest.
 float ridge=swell+.33*micro+.09*eddy;
 float chop=smoothstep(1.18,1.84,ridge)*(.18+.68*frontWeight);
 c*=1.-.24*frontWeight*smoothstep(.3,1.4,-swell);
 c=mix(c,vec3(.64,.88,.96),chop*(.24+.32*patchiness+.18*eddy));
`;
