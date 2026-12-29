import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,Simulation,fold,layout,recipes,options} from '../src/world.js'

function solo(){
 const w=createWorld(5312),sim=new Simulation(w),p=sim.connect('Ada')
 return {w,sim,p,act:(a,id)=>sim.act('Ada',a,id)}
}
test('deterministic layout and every world reachable through gates',()=>{
 const {w,p,sim,act}=solo()
 assert.deepEqual(layout(w.seed,0),layout(w.seed,0))
 assert.notDeepEqual(layout(w.seed,0),layout(73,0))
 for(const b of [1,2,0]){
  p.x=6;p.z=0;act('use',0);assert.equal(p.b,b)
  assert.equal(fold(w.realms[b],b),b===1)
  assert.equal(p.x,0);sim.tick(.4)
 }
})
test('crafting cannot grant free items or ignore workbench/fire distance',()=>{
 const {p,w,sim,act}=solo()
 act('make','blade');assert.equal(p.gear.blade,undefined)
 act('use',3);sim.tick(.4);act('use',4);sim.tick(.4);p.z=1;act('use',5)
 act('make','blade');assert.equal(p.gear.blade,true);assert.equal(p.bag.wood,0)
 Object.assign(p.bag,{wood:30,fiber:8,ore:8,stone:18})
 act('make','vest');assert.equal(p.gear.vest,undefined)
 act('make','table');assert.equal(w.realms[0].built.length,1)
 act('make','vest');assert.ok(p.gear.vest)
 p.x=-8;act('make','soup');assert.equal(p.bag.soup,undefined)
 act('make','fire');assert.equal(w.realms[0].built.length,1)
 p.x=-10;act('make','fire');act('make','soup');assert.equal(p.bag.soup,1)
 p.life=30;act('eat');assert.equal(p.life,55)
 assert.equal(recipes.length,13)
})
test('Yutakök removes objects, grows and switches projections; growth cannot regress',()=>{
 const {p,w,sim,act}=solo()
 p.x=13;act('use',2)
 const r=w.realms[0]
 for(let i=0;i<65;i++)sim.tick(.1)
 assert.equal(r.phase,2);assert.ok(fold(r,0));assert.equal(r.absorbed,3)
 assert.equal(Object.keys(r.gone).length,3)
 assert.equal(sim.events.filter(e=>e.fx==='pull').length,3)
 act('attack');assert.equal(r.phase,2)
 for(let i=0;i<70;i++)sim.tick(.1)
 assert.equal(r.phase,3);assert.ok(!fold(r,0))
})
test('all bosses can be defeated, persist and grant one shared trophy each',()=>{
 const {p,w,sim,act}=solo()
 const guest=sim.connect('Bora');p.gear.storm=true
 for(let b=0;b<3;b++){
  p.b=b;guest.b=b;p.x=13;p.z=0;p.cool=0;act('use',2)
  const r=w.realms[b],seen=new Set()
  for(let i=0;!r.won&&i<160;i++){
   seen.add(fold(r,b));p.x=13;p.z=0;p.inv=1;p.st=100
   act('attack');sim.tick(.12)
  }
  assert.ok(r.won);assert.equal(seen.size,2)
  assert.ok(!options(w,p).some(o=>o.k==='boss'))
 }
 assert.equal(p.bag.heart,3);assert.equal(guest.bag.heart,3)
 const saved=JSON.parse(JSON.stringify(w))
 assert.deepEqual(saved.people.Ada.trophies,[0,1,2]);assert.ok(saved.realms.every(r=>r.won))
})
test('hunger, respawn and death retain quest items',()=>{
 const {p,sim}=solo()
 p.bag.heart=3;p.bag.wood=8;p.food=0;p.life=1;p.x=8
 sim.tick(.1)
 assert.equal(p.life,100);assert.equal(p.x,0);assert.equal(p.bag.heart,3);assert.equal(p.bag.wood,6)
})
