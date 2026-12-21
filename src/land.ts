import {rng, type Stage} from './arena.ts'
export type Ctx=CanvasRenderingContext2D
export type Ink=string|CanvasGradient
export const tau=2*Math.PI
export function oval(c:Ctx,x:number,y:number,rx:number,ry:number,ink:Ink,angle=0){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=ink;c.fill()
}
export function poly(c:Ctx,p:number[],ink:Ink){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=ink;c.fill()
}
export function stroke(c:Ctx,p:number[],ink:Ink,w=1){
 c.beginPath();c.moveTo(p[0],p[1]);c.lineCap='round';c.lineJoin='round'
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.strokeStyle=ink;c.lineWidth=w;c.stroke()
}
export function linear(c:Ctx,y1:number,y2:number,stops:string[],x1=0,x2=0){
 const g=c.createLinearGradient(x1,y1,x2,y2)
 for(const [i,s] of stops.entries())g.addColorStop(i/(stops.length-1),s)
 return g
}
export function radial(c:Ctx,x:number,y:number,r:number,stops:string[]){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [i,s] of stops.entries())g.addColorStop(i/(stops.length-1),s)
 return g
}
export const GROUND=566, HEIGHT=780
const ww=1640,hh=HEIGHT+38
function layer(){
 const a=document.createElement('canvas');a.width=ww;a.height=hh
 const c=a.getContext('2d')!;c.translate(100,19);return c
}
export class Panorama{
 planes:HTMLCanvasElement[]=[]
 stage:Stage
 constructor(s:Stage){
  this.stage=s
  const r=rng(s==='jungle'?901:314),j=s==='jungle',pick=(a:string[])=>a[Math.floor(r()*a.length)]
  const frame=()=>{const c=layer();this.planes.push(c.canvas);return c}
  let c=frame()
  const fill=(y:number,h:number,ink:Ink)=>{c.fillStyle=ink;c.fillRect(-100,y,ww,h)}
  const sky=j?['#10333f','#246268','#95be9d','#fff5bc','#ffde9e']:['#432b43','#a04943','#ec7844','#ffbb61','#ffe098']
  fill(-20,hh+2,linear(c,-10,500,sky))
  const sunY=j?321:352
  const halo=radial(c,720,sunY,487,j?['#fffbdc','#faffb190','#ffe38800']:['#ffed97','#ffac4260','#ffa14600'])
  fill(-19,552,halo)
  oval(c,720,sunY,106,106,j?'#fffdea':'#fff6c0')
  oval(c,720,sunY,128,128,j?'#fffcc11f':'#ffffc81e')
  for(let i=0;i<25;i++){
   const x=r()*1700-100,y=42+r()*288,k=.2+r()*.85
   c.save();c.translate(x,y);c.scale(k,k)
   c.globalAlpha=.055+r()*.130
   const base=j?'#fffbd1':r()<.4?'#fdcf89':'#912d39'
   c.beginPath();c.moveTo(-167,10)
   c.bezierCurveTo(-90,5,-68,-7,-22,-3);c.bezierCurveTo(10,-27,51,-20,63,-5)
   c.bezierCurveTo(90,-9,94,2,206,7);c.lineTo(-167,10);c.fillStyle=base;c.fill()
   stroke(c,[-190,15,105,14],base,1.7);c.restore()
  }
  c=frame()
  for(let i=0;i<4;i++){
   const y0=(j?340:375)+i*(j?51:45),base=j?['#6e997e','#477b68','#295b55','#1b4141']:['#e2844c','#bb5740','#8b3e39','#552b32']
   const heights:number[]=[]
   for(let x=-140;x<1620;x+=8){
    const edge=Math.min(1,Math.abs(x-720)/680)
    let y=y0-(j?1.42:1)*(.65*Math.sin(x/88+i)+.4*Math.sin(x/53+i*7)-.2*Math.cos(x/24+i)+.3)*43-r()*7
    y-=(j?115:52)*edge
    if(j&&i<2)y-=62*Math.pow(Math.max(0,Math.sin(x*.031+i)),.6)*edge
    if(i===3)y=483+Math.sin(x/92)*13+Math.sin(x/26)*3+r()*3
    heights.push(x,y)
   }
   poly(c,heights.concat([1630,580,-153,580]),linear(c,y0-100,y0+32,[base[i],j?['#c1d3a1','#94b589','#4b7b65','#31584a'][i]:['#ffbb68','#ef8954','#a95240','#74412e'][i]]))
   if(i>0){
    for(let ix=0;ix<heights.length;ix+=2){
     const x=heights[ix],y=heights[ix+1]
     if(j||i>1){
      for(let a=0;a<(j?10:3);a++)oval(c,x+r()*30,y+r()*9-4,r()*8+1,r()*(j?16:6)+3,base[i])
     }
    }
   }
  }
  // A shelf of sandstone, or a distant waterfall in the rainforest.
  if(j) {
   for(let i=0;i<44;i++){
    const x=881+r()*53
    c.globalAlpha=r()*.29
    stroke(c,[x,317+r()*44,x+1,449+r()*36],'#fffbd9',2+r()*8)
   }c.globalAlpha=1
   for(let i=0;i<80;i++)oval(c,899+r()*116-58,458+r()*28,r()*58,r()*14,'#dcffcf16')
  }else{
   poly(c,[958,407,1010,354,1027,299,1080,298,1130,287,1190,291,1202,302,1210,359,1285,410],'#ae4c3c')
   poly(c,[1033,303,1085,300,1070,338,1039,364,973,389,1016,349],'#d26344')
   poly(c,[1106,298,1163,291,1160,313,1136,310,1138,336,1118,339],'#c15942')
  }
  c=frame()
  const tree=(x:number,y:number,k:number,ink:string,lite:string,flip=1)=>{
   c.save();c.translate(x,y);c.scale(k*flip,k)
   if(!j){
    poly(c,[-18,2,0,-53,-2,-97,-24,-129,-19,-132,9,-111,7,-159,15,-160,25,-99,35,-108,65,-142,71,-137,29,-87,13,-45,14,-10,32,2],ink)
    for(const [bx,by,tx,ty] of [[5,-82,-98,-126],[-27,-102,-58,-166],[0,-107,-131,-161],[12,-108,129,-147],[42,-112,86,-179],[6,-114,35,-191],[-26,-129,-37,-183]]){
     const ax=(tx+bx)/2,ay=by+.38*(ty-by)
     poly(c,[bx-4,by+6,ax-1,ay+5,tx,ty,ax,ay-2,bx+3,by-4],ink)
     for(let a=0;a<14;a++){
      const u=tx+r()*113-54,v=ty+r()*13-6
      const w=14+r()*37,h=5+r()*13
      oval(c,u,v-2,w,h,lite);oval(c,u,v,w,h,ink)
      for(let b=0;b<10;b++)oval(c,u+r()*w*2-w,v+r()*15-7,2+r()*10,1+r()*4,ink)
     }
    }
   }else{
    poly(c,[-16,2,12,-59,37,-132,39,-188,45,-189,51,-135,33,-71,14,2],ink)
    for(let i=0;i<13;i++){
     const a=i/13*6.28;const dx=Math.cos(a)*145,dy=Math.sin(a)*60+12
     const f=(v:number)=>[44+v*dx,-177+v*dy-Math.sin(v*3.14)*61]
     for(let t=0;t<1;t+=.033){
      const b=f(t),w=Math.sin(Math.PI*t)*25,tip=f(t+.14)
      poly(c,[...b,...f(t+.054),tip[0],tip[1]+w],i%4===1?lite:ink)
     }
     stroke(c,[44,-177,...f(.25),...f(.5),...f(.75),...f(1)],ink,3)
    }
   }
   c.restore()
  }
  for(let i=0;i<15;i++)tree(-25+Math.round(r()*1510),477+r()*34,.075+r()*.246,j?'#214b43':'#703331',j?'#396657':'#eb884b')
  tree(125,511,j?1.62:1.41,j?'#15383b':'#492535',j?'#326051':'#aa5639')
  tree(1380,521,j?1.91:1.08,j?'#123639':'#492236',j?'#2a584d':'#a45747',-1)
  tree(1187,508,.57,j?'#1a4143':'#653236',j?'#35574c':'#c07142')
  if(j){
   for(let i=0;i<31;i++){
    const x=-70+i*52,y=-5+r()*66+(Math.abs(720-x)>420?61:0)
    oval(c,x,y-80,88,94,'#15363a')
    if(r()<.75){
     c.strokeStyle='#22433b';c.lineWidth=3;c.beginPath();c.moveTo(x,-20);c.quadraticCurveTo(x+40,y+132,x-8,y+61+r()*72);c.stroke()
    }
   }
  }
  c=frame()
  fill(504,321,linear(c,500,759,j?['#285444','#537052','#92764e','#674937','#173239']:['#a34f31','#d6793f','#b45731','#742e2a','#391f29']))
  fill(506,142,radial(c,724,511,572,j?['#eae99699','#f9bb6f34','#b7d37300']:['#ffda79bf','#ffc06052','#f9bb7a00']))
  for(let i=0;i<2400;i++){
   const x=r()*1720-140,y=510+r()*300,k=1+(y-510)/112
   const ink=pick(['#200f200e','#2710201c','#fbdd9020','#ffdc961f','#34151314'])
   oval(c,x,y,k*(2+r()*31),k*(.28+r()*.7),ink,.02*Math.sin(y*.1))
  }
  const grass=(x:number,y:number,k:number,ink:string)=>{
   for(let a=0;a<7;a++){
    const dx=k*(r()*28-14),dy=k*(r()*26+8)
    poly(c,[x-2*k,y,x+dx*.33,y-dy*.58,x+dx,y-dy,x+2*k,y],ink)
   }
  }
  const stone=(x:number,y:number,w:number,ink:string)=>{
   oval(c,x,y+1,w*1.25,w*.2,'#190d2248')
   poly(c,[x-w,y,x-w*.34,y-w*.4,x+w*.32,y-w*.54,x+w,y,x+w*.56,y+w*.14],ink)
   poly(c,[x-w,y,x-w*.34,y-w*.4,x+w*.32,y-w*.54,x+w*.07,y-w*.2],j?'#afc68768':'#ffbd6b6e')
  }
  for(let i=0;i<1370;i++){
   const x=r()*1700-140
   grass(x,500+r()*25,.22+r()*.68,pick(j?['#213b37','#3d5539','#54663a','#616f3f']:['#7c3629','#a44c33','#db7235','#a55532']))
  }
  for(let i=0;i<105;i++){
   const x=r()*1700-140,y=512+r()*192
   stone(x,y,2+r()*(y-450)*.042,j?'#454537':'#9b462e')
  }
  for(let i=0;i<275;i++){
   const x=r()*1690-115,y=r()<.31?527:625+r()*110
   grass(x,y,.15+r()*.45,j?'#4c5737':'#83352b')
  }
  for(let i=0;i<52000;i++) {
   c.fillStyle=i%2?'#1b16341a':'#fff4b51b'
   c.fillRect(r()*ww-100,r()*hh-19,1+r()*1.4,1+r()*1.1)
  }
  c=frame()
  for(let i=0;i<340;i++){
   const x=r()*1640-100,y=723-Math.pow(Math.abs(720-x)/710,2)*107+r()*75
   stone(x,y,4+r()*44,j?'#132e30':'#44212a')
   grass(x,y,.6+r()*1.97,j?'#10262b':'#382027')
   if(j){
    for(let b=0;b<5;b++)oval(c,x+(r()-.5)*68,y-45,9+r()*19,r()*61,j?'#112e2f':'#312125',r()*1.9-1)
   }
  }
  fill(609,211,linear(c,609,767,['#10141b00','#101418c4','#101418']))
 }
 draw(c:Ctx,t:number,shift:number){
  for(let i=0;i<4;i++){
   c.drawImage(this.planes[i],Math.round(-100+shift*[.09,.26,.51,1][i]),-19)
   if(i===1){
    for(let q=0;q<8;q++){
     const x=(t*13+868+q*34)%1950-243+shift*.3,y=201+Math.sin(q*.6)*26+Math.sin(t*.68+q)*10
     const k=6-2*Math.sin(q),a=Math.sin(t*4+q)*.53
     stroke(c,[x-k,y-a*k,x-2,y-1,x,y+1,x+3,y-2,x+k,y-a*k+1],this.stage==='jungle'?'#103130a9':'#612532af',1.8)
    }
   }
  }
 }
 foreground(c:Ctx,t:number,shift:number){
  c.drawImage(this.planes[4],Math.round(-100+shift*1.1),-19)
  for(let i=0;i<47;i++){
   const x=(71*i+t*(12+i%6))%1576-74+shift
   const y=566+Math.sin(t*.5+i*.75)*37-(i*73%211)
   oval(c,x,y,1.24+i%3*.45,1.24+i%3*.34,this.stage==='jungle'?'#f7f97b95':'#ffdc9182')
  }
 }
}
