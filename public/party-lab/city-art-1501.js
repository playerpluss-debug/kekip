/* KEKIP City: independent raster asset registry. World units remain unchanged. */
(function(root){'use strict';
const records=new Map();
function register(id,spec){if(!id||!spec.src||!Number.isFinite(spec.width)||spec.width<=0)throw Error('Invalid city asset');const a={...spec,anchorX:spec.anchorX??.5,anchorY:spec.anchorY??1,state:'idle',image:null};records.set(id,a);return a}
function load(id){const a=records.get(id);if(!a)return Promise.resolve(false);if(a.promise)return a.promise;a.state='loading';a.promise=new Promise(resolve=>{const im=new Image();im.onload=()=>{a.image=im;a.state='ready';resolve(true)};im.onerror=()=>{a.state='failed';resolve(false)};im.src=a.src});return a.promise}
function draw(ctx,id,x,y,zoom){const a=records.get(id);if(!a||a.state!=='ready')return false;const w=a.width*zoom,h=w*a.image.naturalHeight/a.image.naturalWidth;ctx.drawImage(a.image,x-w*a.anchorX,y-h*a.anchorY,w,h);return true}
function status(){return Array.from(records,([id,a])=>({id,state:a.state}))}
const api={register,load,draw,status};if(typeof module!=='undefined')module.exports=api;else root.CityArt1501=api;
})(typeof globalThis!=='undefined'?globalThis:this);