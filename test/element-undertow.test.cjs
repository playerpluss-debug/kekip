const {test}=require("node:test");
const assert=require("node:assert/strict");
const {world,tick}=require("../public/element/v5/world.mjs");
const {story}=require("../public/element/v5/story.mjs");
const {pilot}=require("./tide-pilot.mjs");
const {prime}=require("../public/element/v5/undertow.mjs");
const {rescue,keeper,deadline}=require("../public/element/v5/keeper.mjs");
const {waveAhead}=require("../public/element/v5/passage.mjs");

for(const fire of [0,1]) {
  test("ordered brace buys recovery at the waterfall, fire "+fire,()=>{
    const s=story(world(),4+fire);
    s.singleChapter=true;
    const a=s.tale;
    let charged=false, recovered=false;
    for(let n=0;n<8000&&!a.finished;n++) {
      const keys=[pilot(s,0),pilot(s,1)],b=a.skiff;
      if(b?.index===3 && waveAhead(b)) {
        keys[fire].jump=b.primeTicks===34;
        if(b.reserve) charged=true;
      }
      const k=b?.prism?.keeper;
      if(k?.phase==="wave") {
        keys[fire].jump=!!k.grace;
        if(k.grace) {
          assert.equal(b.reserve,false);
          assert.equal(deadline(k),183);
          recovered=true;
        }
      }
      tick(s,keys);
    }
    assert.ok(charged && recovered && a.finished);
  });
}
test("timing boundaries, same-frame safety and no repeated charge on retry",()=>{
  for(const gap of [0,1,5,6,53,54,80]) {
    const b={index:7,braced:[false,false]};
    for(let i=0;i<=gap;i++){
      const keys=[{jump:i===gap},{jump:i===0}];
      prime(b,0,keys);
      b.braced[1]=true;
    }
    assert.equal(!!b.reserve,gap>=6 && gap<=53);
  }
  const b={index:7,chargedAt:7,primeTicks:30,braced:[false,true]};
  prime(b,0,[{jump:true},{}]);
  assert.ok(!b.reserve);
});
test("grace still needs two players, persists in snapshot, expires once",()=>{
  const k={...keeper(0,0),phase:"wave",time:127};
  const b={reserve:true,braced:[true,false],prism:{keeper:k}};
  const a={falls:0};
  rescue(a,b,[{},{}]);
  const next=JSON.parse(JSON.stringify(b));
  for(let n=0;n<55;n++) rescue(a,next,[{},{}]);
  assert.equal(next.prism.keeper.phase,"wash");
  assert.equal(a.falls,1);
  assert.equal(next.reserve,false);
  assert.equal(next.prism.keeper.grace,undefined);
});
