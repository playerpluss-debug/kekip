const {test}=require('node:test');const assert=require('node:assert/strict');
const {buildViewIndex,queryView,optimizationStatus}=require('../public/party-lab/city-art-1501');
test('reused view envelope preserves exact legacy visibility and order',()=>{
 const world={project:(x,y)=>({x,y})};
 const list=Array.from({length:1800},(_,i)=>({id:i,x:(i*179%5400)-2700,y:(i*311%4600)-2300,r:25+i%220}));
 const index=buildViewIndex(world,list,o=>o.r),result={items:[],visits:0},matches=[];
 const before=optimizationStatus().viewQuery;
 const check=(x,y,w,h,z,idx=index,items=list)=>{
  const expected=items.filter(o=>o.x>=x-w/2/z-o.r&&o.x<=x+w/2/z+o.r&&o.y>=y-h*.53/z-o.r&&o.y<=y+h*.47/z+o.r);
  assert.deepEqual(queryView(idx,{x,y},w,h,z,result,matches).items,expected);
 };
 for(let i=0;i<50;i++)check(100+i*.15,220+i*.12,800,600,1);
 for(let i=0;i<100;i++)check(i*37-1700,i*29-1500,640+i%3*240,390+i%4*90,.5+i%6*.25);
 const next=list.slice(10,80);check(100,220,800,600,1,buildViewIndex(world,next,o=>o.r),next);
 const after=optimizationStatus().viewQuery;assert.ok(after.reuses>before.reuses);assert.ok(after.builds>before.builds);
 assert.equal(queryView(index,{x:0,y:0},800,600,0,result).items.length,0);
});
