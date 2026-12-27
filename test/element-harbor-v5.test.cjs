const test = require('node:test')
const assert = require('node:assert/strict')
const harbor = import('../public/element/v5/harbor.mjs')
const wheel = { chapter:3,step:0,fire:0,clock:180,locks:[0,0],marks:[0,0] }
test('wheel cue only sounds once for the correct seat',async()=>{
 const {snapshot,cue}=await harbor
 const before=snapshot({...wheel,clock:179}),now=snapshot(wheel)
 assert.equal(cue(before,now,0),'bell')
 assert.equal(cue(before,now,1),undefined)
 assert.equal(cue(now,now),undefined)
 assert.equal(cue(undefined,now),undefined)
 assert.equal(cue(before,snapshot({...wheel,marks:[1,0]})),undefined)
})
test('mirrors stop prompting a locked player',async()=>{
 const {release}=await harbor
 const a={...wheel,chapter:5,clock:330,locks:[1,0]}
 assert.equal(release(a,0),false)
 assert.equal(release(a,1),true)
 assert.equal(release({...a,clock:329},1),false)
})
test('boat hit, crash and photo are distinct events',async()=>{
 const {snapshot,cue}=await harbor
 const a={...wheel,chapter:4}
 for(const [patch,name] of [[{cleared:true},'hit'],[{miss:90},'miss'],[{chapter:7},'camera']])
 assert.equal(cue(snapshot(a),snapshot({...a,...patch})),name)
})
