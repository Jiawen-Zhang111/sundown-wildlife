// A match depends only on its settings, seed and two input bytes per tick.
// Coordinates are in 1440-wide stage units. Times are in 60 Hz ticks.
export const HZ=60, LIMIT=HZ*60, EDGE=182, W=1440
export const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n))
export type Kind='lion'|'buffalo'|'tiger'|'rhino'
export type Mode='watch'|'solo'|'duel'
export type Stage='savanna'|'jungle'
export type Rule='arcade'|'realistic'
export type Move='light'|'heavy'|'special'
export type Setup={left:Kind,right:Kind,stage:Stage,rule:Rule,mode:Mode,seed:number}
export type Animal={name:string,latin:string,home:Stage,kg:number,length:number,height:number,size:number,
   radius:number,speed:number,armor:number,skill:string,skillText:string,press:number,evade:number,guard:number,
   move:[number,number,number,number,number,number],// windup,active,recovery,reach,power,lunge speed
   sound:number}
export const animals:Record<Kind, Animal>={
 lion:{name:'African lion',latin:'Panthera leo',home:'savanna',kg:190,length:2.05,height:1.15,size:1.08,radius:162,
  speed:302,armor:.97,skill:'Sky pounce',skillText:'A leaping strike that closes a wide gap.',press:.84,evade:.22,guard:.3,
  move:[22,10,27,88,26,486],sound:97},
 buffalo:{name:'Cape buffalo',latin:'Syncerus caffer',home:'savanna',kg:680,length:2.72,height:1.52,size:1.23,radius:189,
  speed:241,armor:1.10,skill:'Horn drive',skillText:'A long push that pins an opponent near the edge.',press:.72,evade:.08,guard:.51,
  move:[28,11,24,52,28,518],sound:73},
 tiger:{name:'Bengal tiger',latin:'Panthera tigris',home:'jungle',kg:220,length:2.14,height:1.09,size:1.13,radius:173,
  speed:313,armor:.94,skill:'Shadow rake',skillText:'A fast spring with a long claw reach.',press:.94,evade:.31,guard:.23,
  move:[16,9,25,101,23,430],sound:123},
 rhino:{name:'White rhino',latin:'Ceratotherium simum',home:'savanna',kg:2050,length:3.73,height:1.8,size:1.35,radius:216,
  speed:213,armor:1.14,skill:'Siege rush',skillText:'A slow charge that can break through a guard.',press:.67,evade:.06,guard:.55,
  move:[34,12,30,50,32,527],sound:65}
}
export const kinds=Object.keys(animals) as Kind[]
export const KEY={left:1,right:2,light:4,heavy:8,special:16,guard:32}
export function rng(seed:number){
 let v=seed>>>0
 return ()=>{v=(v+0x6D2B79F5)>>>0;let x=Math.imul(v^(v>>>15),1|v);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}
}
export type Fighter=ReturnType<typeof spawn>
export function spawn(kind:Kind,i:number,s:Setup){
 const def=animals[kind],bias=s.rule==='realistic'?Math.log(def.kg/270):0
 const hp=Math.round((115+4*(def.armor-1))*(1+.26*bias))
 const native=s.rule==='realistic'&&def.home===s.stage
 return {kind,def,x:i?1100:340,vx:0,dir:i?-1:1,hp,max:hp,stamina:100,strength:1+.20*bias,armor:def.armor,
  grip:native?1.13:1,wait:0,decision:0,action:null as Move|null,age:0,hit:false,blocked:false,
  stun:0,flash:0,guard:false,cool:0,fatigue:0,gait:0,step:0,recoil:0,jump:0,
  attempted:0,landed:0,damage:0,stopped:0,wind:0}
}
export function specs(f:Fighter,move:Move){
 const cat=f.kind==='lion'||f.kind==='tiger'
 const [windup,active,recovery,reach,power,lunge]=move==='special'?f.def.move:move==='light'?
  [cat?7:10,6,cat?15:16,cat?67:58,cat?9:11,112]:[cat?20:21,9,24,cat?86:70,cat?18:20,221]
 return {windup,active,recovery,reach,power,lunge,cost:move==='light'?12:move==='heavy'?23:30,total:windup+active+recovery}
}
export type Impact={at:number,side:number,move:Move,guarded:boolean,amount:number,x:number}
export class Arena {
 f:[Fighter,Fighter]; random:()=>number; time=0; tape:number[]=[]; log:Impact[]=[]; winner:number|null=null
 constructor(publicSetup:Setup){
  this.cfg={...publicSetup}
  this.random=rng(publicSetup.seed)
  this.f=[spawn(publicSetup.left,0,publicSetup),spawn(publicSetup.right,1,publicSetup)]
 }
 cfg:Setup
 get gap(){return this.f[1].x-this.f[0].x-this.f[0].def.radius-this.f[1].def.radius}
 get seconds(){return Math.max(0,Math.ceil((LIMIT-this.time)/HZ))}
 think(i:number){
  const f=this.f[i],o=this.f[1-i],d=this.gap,r=this.random
  const forward=i?KEY.left:KEY.right,away=i?KEY.right:KEY.left
  if(f.stun||f.action){f.wait=0;return 0}
  if(f.wait>0){f.wait--;return f.decision}
  f.wait=Math.floor(5+r()*10)
  const willing=f.def.press,close=d<96
  if(o.action&&d<158&&r()<f.def.guard+.15&&f.stamina>12)f.decision=KEY.guard
  else if(f.stamina<16)f.decision=d<126?away:0
  else if(!f.cool&&d<202&&f.stamina>=30&&r()<.55*(close?.6:1))f.decision=KEY.special
  else if(d>105)f.decision=forward
  else if(close&&r()<willing)f.decision=(d<57&&r()<.68)||f.stamina<23?KEY.light:KEY.heavy
  else if(close&&r()<f.def.evade)f.decision=away
  else if(d<38&&r()<.54)f.decision=KEY.guard
  else f.decision=forward
  return f.decision
 }
 advance(f:Fighter,bits:number){
  f.guard=false;f.jump=0;f.wind=0;f.flash=Math.max(0,f.flash-1);f.cool=Math.max(0,f.cool-1)
  f.fatigue=Math.max(0,f.fatigue-1)
  let speed=0
  if(f.stun>0){f.stun--;f.action=null}
  else{
   if(!f.action){
    f.guard=!!(bits&KEY.guard)&&f.stamina>0&&!f.fatigue
    if(f.guard){f.stamina=Math.max(0,f.stamina-.18);if(!f.stamina)f.fatigue=42}
    else{
     const wanted=bits&KEY.special&&!f.cool?'special':bits&KEY.heavy?'heavy':bits&KEY.light?'light':null
     if(wanted&&f.stamina>=specs(f,wanted).cost){
      f.action=wanted;f.age=0;f.hit=false;f.attempted++;f.stamina-=specs(f,wanted).cost
      if(wanted==='special')f.cool=300
     }
    }
    if(!f.action){
     speed=((bits&KEY.right?1:0)-(bits&KEY.left?1:0))*f.def.speed*f.grip*(f.guard?.28:1)
     if(speed*f.dir<0)speed*=.76
    }
   }
   if(f.action){
    const m=specs(f,f.action);f.age++
    const dart=f.action==='special',cat=f.kind==='lion'||f.kind==='tiger'
    f.wind=f.age<m.windup?-Math.sin(Math.PI*f.age/m.windup):Math.sin(Math.PI*clamp((f.age-m.windup+1)/(m.active+m.recovery)))
    const begin=dart?Math.round(.52*m.windup):m.windup-3
    if(f.age>=begin&&f.age<m.windup+m.active)speed=f.dir*m.lunge
    if(dart&&cat)f.jump=54*Math.sin(Math.PI*clamp((f.age-begin)/(m.windup+m.active+7-begin)))
    if(f.age>=m.total){f.age=0;f.action=null}
   }
  }
  if(!f.guard&&!f.action&&!f.stun)f.stamina=clamp(f.stamina+.59*f.grip,0,100)
  if(f.action&&f.age>specs(f,f.action).windup+5)f.stamina=Math.min(100,f.stamina+.135)
  f.vx+=.39*(speed-f.vx)
  f.step=clamp(Math.abs(f.vx)/230)
  f.gait+=Math.abs(f.vx)/HZ*.048
  f.x=clamp(f.x+(f.vx+f.recoil)/HZ,EDGE,W-EDGE)
  f.recoil*=.885
 }
 contact(i:number):Impact|null{
  const a=this.f[i],b=this.f[1-i]
  if(!a.action||a.hit)return null
  const m=specs(a,a.action)
  if(a.age<m.windup||a.age>=m.windup+m.active||this.gap>m.reach)return null
  const guarded=b.guard&&b.stamina>0&&!(a.action==='special'&&a.kind==='rhino')
  const amount=Math.max(1,Math.round(m.power*a.strength/b.armor*(guarded?.21:1)))
  return {at:this.time,side:i,move:a.action,guarded,amount:Math.min(amount,b.hp),x:(a.x+a.dir*a.def.radius+b.x+b.dir*b.def.radius)/2}
 }
 resolve(t:Impact){
  const a=this.f[t.side],b=this.f[1-t.side]
  a.hit=true;a.landed++;a.damage+=t.amount;b.hp-=t.amount;b.flash=t.guarded?4:8
  if(t.guarded){
   b.stopped++;b.stamina=Math.max(0,b.stamina-12)
   if(!b.stamina){b.fatigue=42;b.stun=16}
  }else if(!(b.action==='special'&&b.age>8)){
   b.stun=t.move==='light'?10:t.move==='heavy'?17:22
   b.action=null;b.age=0;b.guard=false;b.jump=0
  }
  const push=t.move==='light'?188:t.move==='heavy'?362:a.kind==='buffalo'?802:550
  b.recoil=a.dir*push*(t.guarded?.48:1)/b.armor
  a.recoil=-a.dir*(t.guarded?196:113)
  this.log.push(t)
 }
 tick(left=0,right=0,replay?:number){
  if(this.winner!==null)return
  let l=left,r=right
  // Advance planner state for reproducible diagnostics even when the input tape takes precedence.
  if(this.cfg.mode==='watch')l=this.think(0)
  if(this.cfg.mode!=='duel')r=this.think(1)
  if(replay!=null){l=replay&63;r=(replay>>>6)&63}
  this.tape.push((l&63)|((r&63)<<6));this.time++
  this.advance(this.f[0],l);this.advance(this.f[1],r)
  const over=-this.gap
  if(over>0){
   const [a,b]=this.f
   a.x=Math.max(EDGE,a.x-over*.5)
   b.x=Math.min(W-EDGE,b.x+over*.5)
   if(this.gap<0){if(a.x===EDGE)b.x-=this.gap;else a.x+=this.gap}
  }
  // Compute both collisions before applying either so same-tick strikes trade.
  const hits=[this.contact(0),this.contact(1)]
  for(const impact of hits)if(impact)this.resolve(impact)
  const [a,b]=this.f
  if(!a.hp||!b.hp||this.time>=LIMIT){
   const margin=a.hp*b.max-b.hp*a.max
   this.winner=margin===0?-1:margin>0?0:1
  }
 }
 finish(){while(this.winner===null)this.tick()}
}
