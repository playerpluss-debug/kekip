'use strict';
function arcadeRoofOffset(model,x,y){
 const [a,b]=model.parts,R=model.roofSmoothing?.radius??64,cutoff=model.roofSmoothing?.cutoff??330,fade=model.roofSmoothing?.fade??110,d=Math.abs(x-a.to);
 if(d>=R||y>=cutoff)return 0;
 const u=Math.max(0,Math.min(1,(cutoff-y)/fade));
 return (b.shear-a.shear)*(R-d)*(R-d)/(4*R)*u*u*(3-2*u);
}

function rasterizeFacadePixels(model,pixels,sourceWidth,sourceHeight,l,t,S,outWidth,outHeight,data){
  const [a,b]=model.parts,join=a.sx*a.to+a.tx,SW=sourceWidth,SH=sourceHeight;
  for(let X=0;X<outWidth;X++){
   const dx=l+(X+.5)/S,p=dx<join?a:b,x=(dx-p.tx)/p.sx;
   if(x<0||x>=SW)continue;
   const xx=Math.max(0,Math.min(SW-1,x-.5)),x0=Math.floor(xx),x1=Math.min(SW-1,x0+1),fx=xx-x0;
   const baseline=p.shear*x+p.ty;
   for(let Y=0;Y<outHeight;Y++){
    const dy=t+(Y+.5)/S,initial=(dy-baseline)/p.sy;let y=initial;
    if(initial>=-20&&initial<350){for(let j=0;j<3;j++)y=(dy-baseline-arcadeRoofOffset(model,x,y))/p.sy;}
    if(y<0||y>=SH)continue;
    const yy=Math.max(0,Math.min(SH-1,y-.5)),y0=Math.floor(yy),y1=Math.min(SH-1,y0+1),fy=yy-y0;
    const i00=(y0*SW+x0)*4,i10=(y0*SW+x1)*4,i01=(y1*SW+x0)*4,i11=(y1*SW+x1)*4;
    const q00=(1-fx)*(1-fy)*pixels[i00+3],q10=fx*(1-fy)*pixels[i10+3],q01=(1-fx)*fy*pixels[i01+3],q11=fx*fy*pixels[i11+3],alpha=q00+q10+q01+q11;
    if(alpha<.5)continue;
    const i=(Y*outWidth+X)*4;data[i+3]=alpha;
    for(let k=0;k<3;k++)data[i+k]=(pixels[i00+k]*q00+pixels[i10+k]*q10+pixels[i01+k]*q01+pixels[i11+k]*q11)/alpha;
   }
  }

}
self.onmessage=({data:job})=>{const {id,model,image}=job;try{
 const src=new OffscreenCanvas(image.width,image.height),input=src.getContext('2d',{willReadFrequently:true});
 input.drawImage(image,0,0);image.close();const pixels=input.getImageData(0,0,src.width,src.height).data;
 const B=model.bounds,l=Math.floor(B.l)-8,t=Math.floor(B.t)-12,w=Math.ceil(B.r)-l+8,h=Math.ceil(B.b)-t+12,S=1.5;
 const cv=new OffscreenCanvas(Math.ceil(w*S),Math.ceil(h*S)),ctx=cv.getContext('2d'),out=ctx.createImageData(cv.width,cv.height);
 rasterizeFacadePixels(model,pixels,src.width,src.height,l,t,S,cv.width,cv.height,out.data);
 ctx.putImageData(out,0,0);const bitmap=cv.transferToImageBitmap();self.postMessage({id,bitmap,l,t,w,h},[bitmap]);
 }catch(e){try{image.close();}catch{}self.postMessage({id,error:String(e?.message||e)});}
};