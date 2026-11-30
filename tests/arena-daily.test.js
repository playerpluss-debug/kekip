'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {definitions,progress}=require('../arena-daily');
test('three daily challenges rotate across all nine modes',()=>{
 const days=['2026-11-29','2026-11-30','2026-12-01'];
 assert.equal(new Set(days.flatMap(d=>definitions(d).map(x=>x.game))).size,9);
 assert.deepEqual(definitions(days[0]),definitions(days[0]));
 assert.deepEqual(definitions(days[0]).map(x=>x.coins),[5,8,12]);
});
test('only successful settled rounds in finished non-forfeit matches count',()=>{
 const day='2026-11-30',m=definitions(day)[0],hit={game:m.game,kind:'hit'};
 const rows=[{result:{complete:true,forfeit:true,modeRounds:[hit]}},{result:{complete:false,modeRounds:[hit]}},{result:{finished:true,modeRounds:[{...hit,kind:'wrong'}]}}];
 assert.equal(progress(day,rows,[])[0].current,0);
 rows.push({result:{finished:true,modeRounds:[hit,hit]}});
 assert.equal(progress(day,rows,[m.id])[0].current,1);
 assert.equal(progress(day,rows,[m.id])[0].claimed,true);
});
