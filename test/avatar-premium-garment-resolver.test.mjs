import test from 'node:test';
import assert from 'node:assert/strict';
import {resolvePremiumGarment} from '../public/party-lab/avatar-premium-garment-resolver.mjs';
const node=(name,children=[],mat=null)=>({name,children,isSkinnedMesh:!!mat,material:mat?{name:mat}:null,geometry:mat?{getAttribute:k=>['skinIndex','skinWeight'].includes(k)?{}:null}:null,traverse(fn){fn(this);for(const c of children)c.traverse(fn);}});
test('split shoe resolves upper, not rubber sole',()=>{
 const upper=node('L_shoe_1',[],'dark base shoes'),sole=node('L_shoe_2',[],'rubber sole'),root=node('scene',[node('L_shoe',[sole,upper])]);
 assert.equal(resolvePremiumGarment(root,'L_shoe'),upper);
});
test('single garment and suffixed mesh resolve',()=>{
 const top=node('Base_tee',[],'cloth'),shoe=node('R_shoe_1',[],'dark base shoes'),root=node('scene',[top,shoe]);
 assert.equal(resolvePremiumGarment(root,'Base_tee'),top);
 assert.equal(resolvePremiumGarment(root,'R_shoe'),shoe);
 assert.throws(()=>resolvePremiumGarment(root,'missing'),/available: Base_tee, R_shoe_1/);
});
