import test from 'node:test'
import assert from 'node:assert/strict'
import {Arena,animals,kinds,HZ,LIMIT,EDGE,W,KEY,specs} from '../src/arena.ts'
const init={left:'lion',right:'buffalo',stage:'savanna',mode:'watch',rule:'arcade',seed:203}
test('direct control, fixed clock, ring boundaries, enforces separation',()=>{
 const a=new Arena({...init,mode:'duel'})
 for(let t=0;t<LIMIT;t++){
  a.tick(t<200?KEY.left:KEY.right,t<200?KEY.right:KEY.left)
  assert.ok(a.gap>=-1e-7)
  assert.ok(a.f[0].x>=EDGE&&a.f[1].x<=W-EDGE)
 }
 assert.equal(a.seconds,0);assert.equal(a.winner,-1)
 a.tick(0,0);assert.equal(a.time,LIMIT)
})
test('special consumes stamina, airborne cat, no repeat while cooling',()=>{
 const a=new Arena({...init,mode:'duel'})
 a.tick(KEY.special)
 const f=a.f[0]
 assert.equal(f.stamina,70);assert.equal(f.cool,300)
 let y=0
 for(let i=1;i<300;i++){a.tick(KEY.special);y=Math.max(f.jump,y)}
 assert.equal(f.attempted,1);assert.ok(y>35)
 a.tick(KEY.special);assert.equal(f.attempted,2)
})
test('guard, close hit and simultaneous damage',()=>{
 const amounts=[]
 for(const right of [0,KEY.guard,KEY.light]){
  const a=new Arena({...init,right:'lion',mode:'duel'})
  const [l,r]=a.f;r.x=l.x+2*l.def.radius+12
  for(let i=0;i<16;i++)a.tick(KEY.light,right)
  assert.equal(l.landed,1);amounts.push(l.damage)
  if(right===KEY.light)assert.equal(l.hp,r.hp)
  if(right===KEY.guard)assert.equal(r.stopped,1)
 }
 assert.ok(amounts[1]>0&&amounts[1]<amounts[0])
})
test('terrain, mass and loadouts are distinct',()=>{
 const a=new Arena({...init,rule:'realistic',right:'rhino'})
 assert.ok(a.f[1].hp>a.f[0].hp)
 const b=new Arena({...init,stage:'jungle',rule:'realistic',right:'tiger'})
 assert.ok(b.f[1].grip>b.f[0].grip)
 assert.equal(new Set(kinds.map(k=>animals[k].skill)).size,kinds.length)
 for(const f of a.f)assert.ok(specs(f,'heavy').power>specs(f,'light').power)
})
test('solo and local duel replay the same input stream',()=>{
 for(const mode of ['duel','solo']){
  const a=new Arena({...init,mode}),b=new Arena(a.cfg)
  while(a.winner===null)a.tick(a.gap>45?KEY.right:KEY.light,a.gap>75?KEY.left:KEY.heavy)
  for(const pair of a.tape)b.tick(0,0,pair)
  assert.deepEqual(a.f,b.f);assert.deepEqual(a.log,b.log)
 }
})
test('full cross product with 25 seeds, both rulesets, both habitats and exact input replay',()=>{
 let rounds=0,time=0,contacts=0,draws=0,fastest=LIMIT,slowest=0
 for(const left of kinds)for(const right of kinds)for(const stage of ['savanna','jungle'])for(const rule of ['arcade','realistic'])for(let seed=1;seed<=25;seed++){
  const game=new Arena({...init,left,right,stage,rule,seed}),copy=new Arena(game.cfg)
  game.finish();rounds++
  for(const pair of game.tape)copy.tick(0,0,pair)
  assert.deepEqual(copy.log,game.log)
  assert.deepEqual(copy.f,game.f)
  assert.equal(game.winner,copy.winner)
  const [l,r]=game.f
  for(const f of game.f){
   assert.ok(f.stamina>=0&&f.stamina<=100)
   assert.ok(f.hp>=0&&f.hp<=f.max)
   assert.ok(f.x>=EDGE&&f.x<=W-EDGE)
  }
  assert.equal(l.max-l.hp,r.damage)
  assert.equal(r.max-r.hp,l.damage)
  assert.ok(game.time<=LIMIT&&game.time>0)
  assert.ok(game.log.length>0)
  fastest=Math.min(game.time,fastest);slowest=Math.max(game.time,slowest)
  time+=game.time;contacts+=game.log.length;draws+=Number(game.winner===-1)
 }
 console.log({rounds,meanDuration:time/rounds/HZ,contacts,draws,fastest:fastest/HZ,slowest:slowest/HZ})
 assert.equal(rounds,1600)
})
