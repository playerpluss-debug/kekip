// Independent sculpt surface: landmark-driven cross sections with cubic Bezier contours.
// Coordinates remain in the existing head-bone local space. No renderer dependency.
export function createGeceSculpt(T){
 // y, half width, front centre, front cheek depth, side depth, rear centre.
 const rings=[
 [-.250,0,.095,.095,.095,.095],
 [-.235,.090,.155,.132,.075,-.005],
 [-.211,.151,.198,.173,.055,-.085],
 [-.178,.203,.220,.201,.030,-.133],
 [-.138,.241,.238,.220,.013,-.174],
 [-.095,.260,.248,.232,.000,-.195],
 [-.045,.270,.255,.238,-.009,-.214],
 [.010,.274,.258,.239,-.014,-.227],
 [.065,.272,.263,.238,-.015,-.232],
 [.120,.257,.251,.218,-.015,-.216],
 [.175,.226,.218,.186,-.012,-.184],
 [.220,.185,.178,.153,-.008,-.151],
 [.255,.131,.129,.105,-.006,-.106],
 [.278,.068,.066,.055,-.004,-.059],
 [.285,0,-.004,-.004,-.004,-.004]
 ];
 // Shape-preserving cubic interpolation avoids overshoot at chin and crown.
 function sample(y,k){
  let i=0;while(i<rings.length-2&&y>rings[i+1][0])i++;
  const a=rings[i],b=rings[i+1],h=b[0]-a[0],t=T.MathUtils.clamp((y-a[0])/h,0,1),d=(b[k]-a[k])/h;
  function slope(j){if(j===0||j===rings.length-1)return d;const p=rings[j-1],q=rings[j],r=rings[j+1],l=(q[k]-p[k])/(q[0]-p[0]),n=(r[k]-q[k])/(r[0]-q[0]);return l*n<=0?0:2*l*n/(l+n);}
  return (2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*h*slope(i)+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*h*slope(i+1);
 }
 // Elliptical angular parameter with a smooth front/back blend.
 // Unlike the piecewise Bezier quadrants, this has continuous normals at the temples.
 const N=128,M=128,v=[0,rings[0][0],rings[0][2]],idx=[];
 const smooth=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
 for(let i=1;i<M;i++){
  const y=-.250+.535*(1-Math.cos(Math.PI*i/M))/2;
  const w=sample(y,1),f=sample(y,2),c=sample(y,3),s=sample(y,4),r=sample(y,5);
  for(let j=0;j<N;j++){
   const theta=j*2*Math.PI/N,cs=Math.cos(theta),sn=Math.sin(theta);
   // Match the front depth and cheek landmark, but fade correction to zero at both ends.
   const cheekCorrection=(c-(s+(f-s)*Math.SQRT1_2))*4*cs*cs*(1-cs*cs);
   const z=s+(cs>=0?(f-s)*cs+cheekCorrection:(s-r)*cs);
   // Front and rear depth are blended near the side to remove the normal discontinuity.
   const blend=T.MathUtils.smoothstep(cs,-.18,.18);
   const nearSide=s+cs*((r<s?s-r:0)*(1-blend)+(f-s)*blend);
   const sideWeight=1-T.MathUtils.smoothstep(Math.abs(cs),.07,.20);
   v.push(w*sn,y,T.MathUtils.lerp(z,nearSide,sideWeight));
  }
 }
 const top=v.length/3;v.push(0,.285,-.004);
 for(let j=0;j<N;j++){const k=(j+1)%N;idx.push(0,1+k,1+j);}
 for(let i=0;i<M-2;i++)for(let j=0;j<N;j++){const a=1+i*N+j,b=1+i*N+(j+1)%N,d=a+N,c=b+N;idx.push(a,b,d,b,c,d);}
 const last=1+(M-2)*N;for(let j=0;j<N;j++)idx.push(last+j,last+(j+1)%N,top);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
