import {type Fighter,clamp,specs} from './arena.ts'
import {linear,oval,poly,stroke,radial,type Ink,type Ctx} from './land.ts'

// Paths are drawn in the animal's local space, facing the positive x axis.
const paths=new Map<string,Path2D>()
function path(c:Ctx,d:string,ink:Ink,line?:Ink,w=1.4){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 c.fillStyle=ink;c.fill(p)
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
}
type Palette={warm:string,skin:string,side:string,dark:string,bright:string,ink:string,bone:string}
const fur:Record<string,Palette>={
 lion:{warm:'#f1ad58',skin:'#d78432',side:'#a45125',dark:'#703322',bright:'#fff0a7',ink:'#341c22',bone:'#fce3a1'},
 tiger:{warm:'#ffa443',skin:'#e57520',side:'#ae4320',dark:'#692723',bright:'#fff4d4',ink:'#251c26',bone:'#fff0c9'},
 buffalo:{warm:'#866352',skin:'#493839',side:'#332731',dark:'#211a26',bright:'#e4aa61',ink:'#170f1b',bone:'#dcc498'},
 rhino:{warm:'#a99383',skin:'#78686a',side:'#554852',dark:'#392e3c',bright:'#ffd795',ink:'#251c28',bone:'#f8e3b7'}
}
function limb(c:Ctx, palette:Palette, f:Fighter,front:boolean,far:boolean,phase:number,breath:number,thrust:number){
 const p=palette,cat=f.kind==='lion'||f.kind==='tiger',rh=f.kind==='rhino'
 const t=phase+(far?Math.PI:0)+(front?Math.PI*.79:0)
 const ax=(front?64:-76)+(far?12:0),ay=(front?-106:-91)+breath
 const reach=front&&!far&&cat?thrust:0
 const tx=ax+(front?9:-21)+(far?12:0)+f.step*25*Math.cos(t)+reach*112
 const ty=-7-Math.max(0,Math.sin(t))*f.step*24-reach*92
 const kx=ax+(front?-13:20)+f.step*12*Math.cos(t-.7)+reach*34
 const ky=ay+(ty-ay)*.49+(front?2:-5)
 const hx=tx+(front?-3:-10)-reach*23,hy=ty-(cat?21:18)+reach*32
 const w=cat?1:rh?1.47:1.23
 const skin=far?p.dark:linear(c,ay,ty,[p.skin,p.side,p.dark,p.side])
 const hand=far?p.dark:cat?p.warm:rh?p.side:p.dark
 c.save()
 stroke(c,[ax,ay,kx,ky,hx,hy,tx,ty],p.ink,w*18)
 stroke(c,[ax,ay,kx,ky,hx,hy,tx,ty],skin,w*15.5)
 oval(c,ax,ay+11,(front?17.5:23)*w,31*w,skin,front?.22:-.42)
 poly(c,[ax-19*w,ay,ax+17*w,ay-5,kx+11*w,ky,kx-9*w,ky+8],skin)
 oval(c,kx,ky,10.7*w,11.7*w,skin)
 poly(c,[kx+10*w,ky,kx-9*w,ky,hx-8*w,hy+1,hx+8*w,hy],skin)
 if(!far){
  stroke(c,[ax+14*w,ay+8,kx+8*w,ky-2],p.warm,2.7)
  stroke(c,[kx+7*w,ky+5,hx+6*w,hy],p.warm,2.3)
  if(f.kind==='tiger'){
   for(let i=0;i<3;i++){
    const x=kx+(hx-kx)*(.19+i*.25),y=ky+(hy-ky)*(.19+i*.25)
    poly(c,[x-8,y-4,x+8,y-2,x-7,y+2],p.ink)
   }
  }
 }
 c.translate(tx,ty)
 if(reach>.1)c.rotate(.18-reach*.22)
 if(cat){
  oval(c,4,0,16,7.7,p.ink)
  oval(c,4,-1,15.5,6.7,hand)
  oval(c,12,-.8,7,5.9,far?p.side:p.bone)
  for(let i=0;i<3;i++)stroke(c,[7+4*i,.4,8+i*4,5],p.dark,.85)
  if(reach>.19)for(let i=0;i<3;i++)poly(c,[13,-4+i*3,25+i*1.6,2+i*4,15,1+i*3],p.bone)
 }else{
  poly(c,[-10*w,-3,7*w,-5,14*w,7,-12*w,7],p.ink)
  if(!far)for(let j=0;j<(rh?3:2);j++)oval(c,(rh?-4:-1)+j*7,2,3.6,4.3,rh?'#a38e78':'#675344',-.22)
 }
 c.restore()
}
function tail(c:Ctx,p:Palette,f:Fighter,t:number,cat:boolean){
 c.save();c.translate(-100,cat?-114:-115)
 const k=Math.sin(t*2+f.dir)*9+f.step*28
 c.rotate(-.045*Math.cos(t*2)-f.step*.4)
 const a=new Path2D()
 if(cat){
  a.moveTo(0,-2);a.bezierCurveTo(-45,-10,-27,68-k,-72,62-k)
  a.bezierCurveTo(-106,60-k,-89,16-k,-113,23-k)
 }else{
  a.moveTo(1,-2);a.bezierCurveTo(-25,2,-12,44,-18-k*.35,69)
 }
 c.lineCap='round';c.strokeStyle=p.ink;c.lineWidth=cat?11:6;c.stroke(a)
 c.strokeStyle=p.skin;c.lineWidth=cat?8.5:4;c.stroke(a)
 if(cat){
  if(f.kind==='tiger'){
   c.setLineDash([6,8]);c.strokeStyle=p.ink;c.lineWidth=10;c.stroke(a);c.setLineDash([])
  }
  oval(c,-113,23-k,12,6.4,p.ink,-.31)
  poly(c,[-109,18-k,-131,31-k,-114,28-k],p.ink)
 }else{
  c.translate(-19-k*.35,68)
  path(c,'M0 -5 Q-13 2 -9 20 L-5 16 L-6 24 Q10 11 0 -5',p.dark)
 }
 c.restore()
}
function eye(c:Ctx,x:number,y:number,p:Palette,blink:number){
 c.save();c.translate(x,y);c.scale(1,blink)
 path(c,'M-9 -4 Q0 -2 7 -5 C5 7 -4 6 -9 -4',p.ink)
 oval(c,0,.2,3.8,2.75,'#ffe16a',.25);oval(c,1.7,.3,1.35,2.46,'#19131a')
 oval(c,1,-1.4,1.08,.91,'#fffced')
 c.restore();stroke(c,[x-9,y-5,x+2,y-2.9,x+7,y-5],p.ink,2.3)
}
function felineHead(c:Ctx,p:Palette,lion:boolean,open:number,blink:number){
 if(lion){
  const g=linear(c,-71,63,['#af5623','#612422','#3d1821','#241622'])
  path(c,'M-11 -60 L-27 -71 L-23 -60 Q-62 -56 -78 -32 L-66 -36 L-89 -11 L-77 -13 Q-79 19 -65 35 L-64 21 L-33 76 L-35 56 L-12 68 L-17 53 L7 59 L20 31 L27 -16 Q18 -56 -11 -60',g,p.ink,2)
  path(c,'M-71 -26 Q-51 -61 -21 -60 L-30 -68 Q10 -60 16 -33 L-4 -48 L2 -39 L-29 -46 L-52 -29 L-46 -41', '#d68330')
  path(c,'M-17 -51 Q-51 -51 -59 -13 L-47 -21 L-60 7 L-52 2 L-37 35 L-36 20 L-23 45 L-8 35 L-19 16 L-10 -14 L2 -28', '#813121')
  path(c,'M-26 -27 L-49 -10 L-43 -1 L-48 7 L-19 56 L-17 32 L-1 45 L-12 5', '#4b1b20')
  path(c,'M-60 -42 L-79 -31 L-70 -34 L-82 -18 Q-64 -31 -47 -37',p.bright)
 }else{
  path(c,'M-28 -30 C-72 -16 -65 22 -31 48 L-19 43 L-6 49 L-10 38 L3 42 L17 14 L-6 -26',p.bone,p.ink)
  path(c,'M-45 -18 L-18 -11 L-43 -6 L-35 6 L-47 5 L-36 31 L-51 19 L-57 -5',p.ink)
 }
 oval(c,-13,-30,13,16,p.ink,-.46)
 oval(c,-13,-29,8.4,10.7,lion?'#bd6428':'#f8eedb',-.46)
 oval(c,-12,-27,5,7,p.dark,-.2)
 const g=linear(c,-44,38,[p.warm,p.skin,p.side,p.dark])
 path(c,'M-26 -12 Q-22 -36 4 -36 Q28 -36 32 -19 L31 -8 L48 6 L40 24 L12 34 L-15 27 L-11 18 L-29 21 L-25 11 L-36 9 Q-34 0 -26 -12',g,p.ink,1.5)
 path(c,'M-1 -33 Q24 -38 30 -18 L22 -22 L11 -11 L8 -26',p.warm)
 path(c,'M12 -11 Q14 8 28 9 L33 -3 L26 -11',p.side)
 path(c,'M-18 -4 L8 1 L16 13 L18 23 L-6 31 L-6 24 L-23 22 L-18 18 L-28 12',lion?'#e78e36':p.bone)
 if(!lion){
  for(const d of ['M-11 -28 Q-2 -23 8 -16 Q2 -18 -15 -21','M-22 -15 L-6 -15 L9 -5 L-4 -9 L-22 -8','M-27 0 L-15 6 L6 6 L-13 11','M-16 15 L7 11 L-8 21','M4 -35 L16 -23 L12 -35','M19 -33 L21 -21 L27 -29'])path(c,d,p.ink)
 }
 path(c,'M8 -13 Q21 -23 28 -15 L24 -12 L20 -4 L12 -2',lion?p.warm:p.bone)
 eye(c,20,-8,p,blink)
 stroke(c,[13,-5,16,1,18,9],p.ink,2)
 c.save();c.translate(12,20);c.rotate(open*.46)
 path(c,'M-5 -5 L32 -3 L29 10 L13 15 Q-3 12 -5 -5',p.ink)
 if(open>.18){path(c,'M5 5 L27 1 L25 7 L15 10','#c26564');poly(c,[21,5,25,4,24,-5],p.bone)}
 path(c,'M-1 4 Q12 10 30 5 Q26 17 13 17 L4 13',p.bone)
 c.restore()
 path(c,'M6 8 Q14 2 26 4 L38 3 Q59 7 50 17 Q48 26 32 24 L19 22 L11 25',p.bone,p.ink)
 path(c,'M32 7 L43 1 Q54 1 51 10 L44 14 L37 12',p.ink)
 stroke(c,[43,13,44,17,40,20,29,21],p.dark,1.65)
 if(open>.28)poly(c,[34,22,40,22,37,32],p.bright)
 for(let i=0;i<3;i++){
  oval(c,21+i*4,13+i%2*3,1.15,1,p.dark)
  stroke(c,[24+i*3,14+i*2,9-i*4,14+i*5,-3-i*3,13+i*8],'#fff5c69a',.86)
 }
}
function cattleHead(c:Ctx,p:Palette,open:number,blink:number){
 const horn=linear(c,-71,-5,['#261925','#967755','#ecd597','#947455'])
 path(c,'M15 -22 C47 -1 63 -48 47 -62 Q47 -28 21 -47 L2 -43',horn,p.ink,2)
 path(c,'M-18 -52 Q21 -58 29 -26 L31 -8 L48 26 L26 43 L1 37 L-30 15 L-34 -26',linear(c,-47,32,[p.warm,p.skin,p.dark]),p.ink,2)
 path(c,'M-7 -37 Q20 -30 25 -14 L29 16 L8 16 L4 -7 L-23 -25',p.side)
 path(c,'M17 -27 L28 -28 L39 14 L29 11 L22 -15',p.warm)
 path(c,'M-23 -22 Q-50 -45 -65 -24 Q-54 -4 -28 -6',p.ink)
 path(c,'M-24 -18 Q-49 -33 -59 -24 Q-50 -18 -42 -12 L-30 -15','#98644a')
 path(c,'M-9 3 Q0 24 18 28 L32 29 L20 48 L11 44 L6 55 L0 44 L-12 45 L-28 18',p.dark)
 eye(c,15,-10,p,blink)
 oval(c,31,36+open*6,20,10,p.ink,-.2)
 oval(c,32,24,23,17,p.side,-.12)
 oval(c,37,24,19,13,'#806458',-.16)
 oval(c,32,22,7,4,p.ink,.45);oval(c,51,19,3.2,4.3,p.ink)
 stroke(c,[25,34,38,35,52,31],p.ink,2)
 path(c,'M23 -39 Q8 -63 -11 -46 C-38 -26 -52 -19 -66 -46 Q-65 -20 -44 -18 Q-27 -13 -14 -22 Q-1 -31 7 -29 L16 -30',horn,p.ink,2.1)
 path(c,'M24 -35 C3 -54 -11 -37 -32 -31 Q-74 -13 -69 -71 C-63 -49 -57 -40 -42 -49 Q-12 -76 11 -57 Q21 -50 24 -35',horn,p.ink,2)
 stroke(c,[-64,-42,-52,-36,-38,-43,-19,-55,2,-55],'#ffdea3',2)
 for(let i=0;i<6;i++)stroke(c,[-16+4*i,-55+Math.abs(i-4),-13+4*i,-43],p.dark,1.3)
}
function rhinoHead(c:Ctx,p:Palette,open:number,blink:number){
 const bone=linear(c,-63,18,[p.bone,'#cbb182','#84674c'])
 path(c,'M-21 -30 C-46 -41 -46 -57 -39 -68 Q-9 -52 -12 -34',p.dark,p.ink)
 path(c,'M-17 -35 Q-31 -52 -36 -57 Q-37 -45 -24 -37',p.warm)
 path(c,'M-43 -22 L-22 -39 Q-6 -46 13 -22 L36 -13 L69 11 L64 34 L25 40 L-10 34 L-35 11',linear(c,-35,42,[p.warm,p.skin,p.side,p.dark]),p.ink,2)
 path(c,'M-18 -35 Q-39 -9 -19 13 L-15 -8 L-1 -31',p.side)
 path(c,'M-7 -26 Q10 -27 18 -13 L36 -4 L53 4 L28 17 L12 4 L3 -10',p.warm)
 path(c,'M12 -21 Q23 -26 26 -47 Q35 -34 31 -13 Z',bone,p.dark)
 path(c,'M35 -6 Q64 -18 76 -65 C79 -33 73 -7 58 8 L50 12 Z',bone,p.dark)
 stroke(c,[52,-10,68,-32,75,-56],p.bone,2)
 eye(c,6,-6,p,blink)
 path(c,'M42 16 C53 10 68 11 71 22 L69 37 L44 37 L33 31',p.side)
 oval(c,52,18,7,4.5,p.ink,.41)
 path(c,'M-29 -17 Q-32 4 -14 17 L-27 11 L-36 -6',p.dark)
 stroke(c,[28,31,45,34,68,31+open*3],p.ink,2.6)
 stroke(c,[47,37+open*3,64,36+open*4],p.warm,1.7)
}
export function paintAnimal(c:Ctx,f:Fighter,px:number,py:number,t:number,zoom=1,down=0){
 const p=fur[f.kind],cat=f.kind==='lion'||f.kind==='tiger',lion=f.kind==='lion',rh=f.kind==='rhino'
 const m=f.action?specs(f,f.action):null
 const thrust=m?clamp(1-Math.abs(f.age-m.windup-2)/(m.active+4)):0
 const brace=f.guard?1:0,hit=f.stun>0?clamp(f.stun/14):0
 const breath=Math.sin(t*2.9+f.dir)*1.9-Math.sin(f.gait*2)*4*f.step+brace*10+hit*7-f.wind*1.3
 const size=f.def.size*zoom
 c.save();c.translate(px,py);c.scale(size*f.dir,size)
 c.save();c.scale(1,.148)
 oval(c,4,0,168,120,radial(c,0,0,158,['#120e1bd2','#1d0e16a0','#310f2300']));c.restore()
 c.globalAlpha=1-.16*down
 c.translate(0,-f.jump/size);c.scale(1,1-down*.51)
 c.rotate(-.015*f.step+.035*f.wind)
 limb(c,p,f,false,true,f.gait,breath,thrust);limb(c,p,f,true,true,f.gait,breath,thrust)
 tail(c,p,f,t,cat)
 c.save();c.translate(f.wind*3+thrust*6,breath)
 const base=linear(c,-164,-43,[p.bright,p.warm,p.skin,p.side,p.dark])
 const body=cat?
 'M-116 -96 Q-117 -130 -87 -133 Q-52 -132 -14 -124 Q8 -124 36 -134 Q58 -142 81 -133 Q97 -132 100 -98 Q99 -54 48 -54 L21 -52 Q-27 -51 -56 -66 Q-87 -55 -108 -70 Z':
 rh?'M-119 -91 Q-124 -127 -95 -142 Q-58 -162 17 -145 L42 -150 L63 -163 L89 -154 L109 -134 L127 -91 L102 -70 Q82 -54 60 -54 Q-7 -29 -75 -55 Q-122 -60 -119 -91 Z':
 'M-114 -96 Q-117 -126 -100 -134 Q-60 -145 -23 -138 Q5 -140 28 -155 Q49 -174 80 -158 L112 -134 L114 -96 L90 -52 L76 -55 L70 -48 L51 -55 C0 -45 -27 -49 -61 -60 Q-112 -55 -114 -96 Z'
 path(c,body,base,p.ink,2.2)
 path(c,cat?'M-81 -126 Q-35 -122 -6 -118 Q36 -136 56 -133 Q28 -122 8 -110 Q-32 -115 -81 -126':
  'M-97 -131 Q-62 -145 -25 -136 Q16 -139 39 -155 L65 -155 Q29 -131 5 -129 L-46 -134',p.warm)
 path(c,'M-78 -68 Q-43 -98 2 -76 L34 -86 L40 -62 Q12 -54 -19 -60 L-59 -72',cat?p.warm:p.side)
 if(f.kind==='tiger'){
  path(c,'M-51 -76 Q-1 -55 62 -65 L55 -56 Q0 -45 -51 -67',p.bone)
  for(const d of [
   'M-105 -124 L-86 -111 L-101 -120','M-82 -132 Q-59 -109 -92 -85 Q-77 -105 -93 -132',
   'M-74 -131 Q-41 -111 -75 -81 Q-52 -108 -85 -132','M-54 -128 Q-30 -112 -45 -88 Q-33 -101 -38 -116 L-41 -126',
   'M-28 -125 L-14 -86 L-15 -109 L-5 -123 L-13 -120','M-1 -124 Q-4 -99 11 -80 Q4 -108 13 -127',
   'M19 -128 Q5 -94 29 -79 Q15 -103 36 -132','M41 -134 Q23 -104 47 -88 L43 -112 L54 -135',
   'M57 -133 Q53 -104 67 -92 L65 -121 L77 -133','M-22 -62 L-35 -88 L-30 -66','M3 -57 L-7 -87 L-6 -58'])path(c,d,p.ink)
 }
 if(!cat){
  path(c,'M-41 -119 Q-55 -91 -32 -65 Q-51 -75 -55 -100 L-58 -92 L-54 -120',p.side)
  path(c,'M39 -145 Q8 -115 29 -78 L22 -75 Q9 -109 21 -132',p.side)
  stroke(c,[81,-142,63,-119,66,-99],p.dark,4)
  for(let i=0;i<3;i++)stroke(c,[27+i*5,-124+i*3,22+i*4,-103+i*4,30+i*4,-87+i*3],p.side,1.7)
  if(!rh){
   path(c,'M-4 -144 L6 -151 L10 -150 L25 -162 L24 -158 L46 -170 L44 -165 L63 -169 L61 -165 L84 -157 L61 -155 L41 -159 L27 -153',p.dark)
  }
 }
 c.restore()
 limb(c,p,f,false,false,f.gait,breath,thrust);limb(c,p,f,true,false,f.gait,breath,thrust)
 c.save();c.translate(0,breath)
 path(c,cat?'M-108 -76 C-122 -127 -62 -142 -49 -103 Q-48 -75 -70 -55 L-77 -71 L-94 -55':
  'M-111 -83 Q-121 -131 -81 -134 C-35 -125 -41 -80 -68 -51 L-87 -73 L-99 -53',linear(c,-137,-55,[p.warm,p.skin,p.side]))
 path(c,'M-92 -124 Q-55 -122 -60 -88 L-65 -86 Q-68 -111 -92 -124',p.warm)
 if(f.kind==='tiger'){
  for(let i=0;i<4;i++)poly(c,[-108+i*4,-108+i*12,-78+i*3,-96+i*8,-102+i*4,-101+i*12],p.ink)
 }
 const hx=cat?103:rh?96:106,hy=cat?-124:rh?-105:-124
 c.translate(hx+f.wind*5+thrust*(cat?8:17)-hit*14+brace*-6,hy+(cat?6:21)*brace+(cat?-9:9)*thrust+Math.sin(t*2.65)*1.45)
 c.rotate((cat?-.04:.07)+f.wind*(cat?-.08:-.13)+hit*-.24+Math.sin(t*1.9+f.dir)*.029+down*.22+brace*.16)
 const open=clamp(.1+thrust+.21*hit+.07*Math.sin(t*3.72))
 const blink=(t+f.dir*.23+8)%4.85<.14||hit>.35||down>.5?.08:1
 if(cat)felineHead(c,p,lion,open,blink)
 else if(rh)rhinoHead(c,p,open,blink)
 else cattleHead(c,p,open,blink)
 c.restore()
 if(f.guard&&f.stamina>0){
  c.lineWidth=4;c.strokeStyle='#bfffea';c.beginPath();c.arc(85,-87,87,-.98,1.0);c.stroke()
  c.lineWidth=12;c.strokeStyle='#bffffc42';c.stroke()
 }
 if(f.flash>0){
  c.globalAlpha=f.flash/12
  oval(c,80,-85,89,89,radial(c,80,-85,89,['#ffffd2','#ffe39a70','#ffcd6600']))
 }
 c.restore()
}
