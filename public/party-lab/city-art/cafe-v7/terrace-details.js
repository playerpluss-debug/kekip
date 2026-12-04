(function(root){
function nightAmount(n){return Math.max(0,Math.min(1,Number(n)||0));}
function drawLantern(ctx,day,night,x,y,width,n){if(!day||!night||width<=0)return false;const h=width*day.height/day.width,a=nightAmount(n);ctx.save();ctx.drawImage(day,x-width/2,y-h,width,h);ctx.globalAlpha*=a;ctx.drawImage(night,x-width/2,y-h,width,h);ctx.restore();return true;}
function railVariant(axis,n){if(axis!=='east'&&axis!=='south')return null;return 'railing'+(nightAmount(n)>.5?'-lit':'')+'-'+axis;}
const api={nightAmount,drawLantern,railVariant};if(typeof module!=='undefined')module.exports=api;else root.KekipCafeDetails=api;
})(typeof globalThis!=='undefined'?globalThis:this);
