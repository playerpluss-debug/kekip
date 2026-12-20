const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require.resolve('../public/party-lab/city-art-1501.js'),'utf8');

// Drive the same canvas pass used in the browser with one visible tile.
function fixture(){
 const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 const canvas={width:400,height:600};
 let paints=0,blits=0,lost;
 const state={
  root:{CityLivingWorld:{}},W:{sceneId:'city',objects:[],spatialRevision:1},
  width:400,height:600,cam:{x:0,y:0},zoom:1,dpr:1,quality:0,fxNight:0,fxReduced:false,
  framePuddleStyle:null,weatherFrame:{wet:0,cover:0,wind:.3},
  groundFrameStyles:new Map(),grassWindBudget:q=>q*8,violetNeonPower:n=>Math.round(n*4),
  g:{canvas,save(){},setTransform(){},drawImage(){blits++},restore(){}},
  document:{createElement:()=>({addEventListener:(name,cb)=>{lost=cb},getContext:()=>({drawImage(){}})})},
  P:()=>[0,0],terrainTileVisible:()=>true,paintMapEdge(){},terrain(){paints++}
 };
 vm.runInNewContext(slice('const cityFloor=', 'function setPremiumTerrainArt')+
  slice('function floorKey(', 'function warmTerrainMargin('),state);
 const draw=()=>state.paintCityFloor({minX:0,minY:0,maxX:1,maxY:1});
 return {state,draw,lost:()=>lost(),counts:()=>[paints,blits]};
}

test('reuse starts after two stable frames and stops on geometry, weather or lighting changes',()=>{
 const {draw,state:s,counts,lost}=fixture();
 draw();draw();draw();
 assert.deepEqual(counts(),[2,1]);
 for(const change of [()=>s.cam.x++,()=>s.zoom+=.1,()=>s.W.spatialRevision++,
   ()=>s.W.objects=[],()=>s.weatherFrame.wet=.3,()=>s.weatherFrame.cover=.1,
   ()=>s.fxNight=.8,()=>s.dpr=1.2,lost]){
  change();
  const [before,hits]=counts();
  draw();draw();draw();
  assert.deepEqual(counts(),[before+2,hits+1]);
 }
});

test('wind animation, large surfaces and non-city scenes stay live',()=>{
 const {draw,state:s,counts}=fixture();
 s.quality=2;
 for(let i=0;i<4;i++)draw();
 s.quality=0;s.g.canvas.width=3000;
 for(let i=0;i<4;i++)draw();
 s.g.canvas.width=400;s.W.sceneId='forest';
 for(let i=0;i<4;i++)draw();
 assert.deepEqual(counts(),[12,0]);
});
