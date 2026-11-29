'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {project}=require('../public/scene-25d');
test('scene projection clamps inputs and sorts near actors in front',()=>{assert.equal(project(-50,-2).x,0);assert.equal(project(130,2).x,100);assert.ok(project(50,1).z>project(50,0).z);assert.ok(project(50,1).scale>project(50,0).scale);assert.equal(project(NaN,NaN).x,50);});
