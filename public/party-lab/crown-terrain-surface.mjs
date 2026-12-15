// Six original terrain finishes. No textures, additional meshes or lights.
const styles=Object.freeze([
 Object.freeze([2.8,.055,.15,.86]), // harbor: wind-rippled sand
 Object.freeze([1.35,.17,.025,.94]), // grove: mottled forest floor
 Object.freeze([3.8,.045,.12,.57]), // glacier: fine frost striations
 Object.freeze([2.1,.10,.025,.83]), // royal: garden turf
 Object.freeze([1.7,.12,.19,.96]), // crater: layered basalt
 Object.freeze([1.15,.18,.07,.89]) // temple: weathered mossy stone
]);
export function biomeSurfaceStyle(zone,next=zone,blend=0){
 const a=styles[zone]??styles[0],b=styles[next]??a;
 const u=Number.isFinite(blend)?Math.max(0,Math.min(1,blend)):0;
 return a.map((value,i)=>value+(b[i]-value)*u);
}
// Use interpolated per-vertex style parameters, not six extra material passes.
export function applyCrownTerrainSurface(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 crownTerrainStyle; varying vec4 vCrownTerrainStyle; varying vec2 vCrownTerrainXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCrownTerrainStyle=crownTerrainStyle; vCrownTerrainXZ=position.xz;');
  shader.fragmentShader='varying vec4 vCrownTerrainStyle; varying vec2 vCrownTerrainXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec4 style=vCrownTerrainStyle;
    vec2 p=vCrownTerrainXZ*style.x;
    float broad=sin(p.x*.55+sin(p.y*.37)*1.5)*cos(p.y*.62-p.x*.16);
    float bands=sin(p.y*4.6+p.x*1.4+sin(p.x*.75)*1.9);
    float grain=sin(p.x*8.1+p.y*5.3)*cos(p.y*8.7-p.x*3.1);
    float detail=1.-smoothstep(.12,.65,max(length(dFdx(p)),length(dFdy(p))));
    float ripple=(.62*broad+.38*grain*detail)*style.y;
    float stratum=(.7*bands+.3*sin(p.y*2.1-p.x*.8))*style.z*detail;
    diffuseColor.rgb*=clamp(1.+ripple+stratum,.72,1.25);
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(vCrownTerrainStyle.w,.45,1.);
  `);
 };
 material.customProgramCacheKey=()=> 'crown-terrain-surface-v1';
 return material;
}
