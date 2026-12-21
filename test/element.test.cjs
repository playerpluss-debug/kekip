const test=require('node:test'),assert=require('node:assert/strict')
const {levels,start,tick,terrain,type}=require('../public/element/engine')
function pilot(s,i){
 const k=type(s),v=s.p[i],x=v.x,move=(target)=>x<target-.16?2:x>target+.16?1:0
 if(v.down)return 0
 if(!s.latched){
 if(k==='plate'&&!i)return move(1.8)
 if((k==='river'&&!i)||(k==='lava'&&i))return 0
 if(['plate','river','lava','sail'].includes(k)&&x>11)return move(12)|8
 if(!s.active){
 if(['torch','wheel','steam','mist','thorn','shock','forge','obsidian','melt','ice','prism','mirror','frost','clock','stream','sail','portal'].includes(k)){
 const target=k==='portal'||k==='prism'?i?(k==='portal'?5:2):0:1.9
 if(k==='portal'&&i&&x>2.5&&v.on===0)return 6
 return move(target)|(k==='mirror'&&s.age%6!==0?0:8)
 }
 if(k==='cart')return 10
 }
 }
 if(v.on===0&&x>=(['frost','tide'].includes(k)?1.7:2.6)){
 if(['wind','vine','pendulum','tide','frost','forge','sail','stream'].includes(k)){
 const t=terrain(s)[2]
 if(['sail','stream'].includes(k)&&(t[0]<4||t[0]>6||Math.cos(s.age*1.55/60)<0))return 0
 if(k==='forge'&&t[2]>1.3)return 0
 return 6
 }
 }
 if(v.on>=2&&['wind','steam','vine','pendulum','tide','frost','forge','sail','stream'].includes(k)){
 const tile=terrain(s)[v.on]
 if(['stream','sail'].includes(k)&&tile[0]<6)return 0
 if(k==='forge'&&tile[2]<1.8)return 0
 if(['tide','frost'].includes(k))return 6; if(x>tile[1]-.6||['sail','stream'].includes(k))return 6
 }
 return 2
}
for(const [id,l] of levels.entries())test(l.name,()=>{
 const s=start(id)
 for(let i=0;i<12000&&!s.won;i++)tick(s,[pilot(s,0),pilot(s,1)])
 assert.ok(s.won,type(s)+' '+s.p.map(v=>[v.x.toFixed(2),v.y.toFixed(2),v.on])+' '+s.deaths)
})
