'use strict';
const {randomInt}=require('node:crypto');
const Modes=require('./hayatta-kalma-konseyi-modes');
const Health=require('./hayatta-kalma-konseyi-health');
const Camp=require('./hayatta-kalma-konseyi-camp');
const Catalog=require('./hayatta-kalma-konseyi-catalog');
const tasks=[
{id:'gather',name:'Yiyecek topla',skill:'food',gain:16},
{id:'water',name:'Su temin et',skill:'water',gain:18},
{id:'medicine',name:'İlaç ara',skill:'medicine',gain:10},
{id:'salvage',name:'Malzeme topla',skill:'materials',gain:14},
{id:'energy',name:'Enerji üret',skill:'energy',gain:15},
{id:'guard',name:'Barınağı güçlendir',skill:'security',gain:12},
{id:'support',name:'Grup moralini yükselt',skill:'morale',gain:12},
{id:'treat',name:'Yaralıları tedavi et',skill:null,gain:0},
{id:'rest',name:'Dinlen',skill:null,gain:0}
];
const byId=id=>tasks.find(t=>t.id===id);
function resolve(r,rng=randomInt){const before={...r.camp.resources};const results=r.assignments.map(a=>{const task=Health.get(r,a.id)?.alive===false?byId('rest'):byId(r.orders.find(o=>o.id===a.id)?.task)||byId('rest');const role=Catalog.roleById(a.role);const bonus=task.skill&&role.skill===task.skill?role.bonus:0;const gain=task.skill?Math.round((task.gain+rng(7)-3)*(1+bonus/100)*Health.efficiency(r,a.id)*Modes.config(r.settings?.mode).production):0;return {id:a.id,task:task.id,skill:task.skill,gain,bonus}});const total={};for(const a of results)if(a.skill)total[a.skill]=(total[a.skill]||0)+a.gain;Camp.apply(r.camp,total);return {day:r.day,results,changes:Object.fromEntries(Camp.KEYS.map(k=>[k,r.camp.resources[k]-before[k]]))}}
function validOrders(orders,assignments){return Array.isArray(orders)&&orders.length<=assignments.length&&new Set(orders.map(o=>o?.id)).size===orders.length&&orders.every(o=>o&&assignments.some(a=>a.id===o.id)&&byId(o.task))}
module.exports={tasks,byId,resolve,validOrders};