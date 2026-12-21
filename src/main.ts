import Phaser from 'phaser'
import {Arena, animals, clamp, HZ, KEY, kinds, rng, type Kind, type Mode, type Rule, type Setup, type Stage} from './arena.ts'
import {Panorama, GROUND, HEIGHT, oval, stroke, type Ctx} from './land.ts'
import {paintAnimal} from './animals.ts'
import './ui.css'

const by=<T extends HTMLElement=HTMLElement>(s:string)=>document.getElementById(s) as T
const button=(s:string,fun:()=>void)=>by<HTMLButtonElement>(s).addEventListener('click',fun)
const say=(s:string,value:string|number)=>{const el=by(s);if(el.textContent!==String(value))el.textContent=String(value)}
const guide=by<HTMLDialogElement>('guide'),results=by<HTMLDialogElement>('result')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const preset:Setup={left:'lion',right:'buffalo',stage:'savanna',rule:'arcade',mode:'solo',seed:901}
let match=new Arena(preset)
let play=false,paused=false,speed=1,source:number[]|null=null,displayMode=false,endDelay=-1
let buffer=0,time=0,hitTime=0,sceneTime=0,msgUntil=0
const pressed=new Set<string>(),taps=new Map<number,{i:number,k:number,node:HTMLElement}>()
const queue=[0,0]
const controls:Record<string,[number,number]>={
 KeyA:[0,KEY.left],KeyD:[0,KEY.right],KeyF:[0,KEY.light],KeyG:[0,KEY.heavy],KeyH:[0,KEY.special],KeyS:[0,KEY.guard],
 ArrowLeft:[1,KEY.left],ArrowRight:[1,KEY.right],KeyK:[1,KEY.light],KeyL:[1,KEY.heavy],KeyO:[1,KEY.special],ArrowDown:[1,KEY.guard]}
function release(){
 pressed.clear();queue.fill(0)
 taps.forEach(({node})=>node.classList.remove('lit'));taps.clear()
}
function bits(i:number){
 let n=queue[i];queue[i]=0
 for(const key of pressed){const [j,bit]=controls[key];if(i===j)n|=bit}
 taps.forEach(({i:j,k})=>{if(j===i)n|=k})
 return n
}
function pads(){
 const box=by('pads');box.innerHTML=''
 for(let i=0;i<(preset.mode==='duel'?2:1);i++){
  const row=document.createElement('div');row.className='pad';row.setAttribute('aria-label','Player '+(i+1))
  const actions:[string,number][]=[['←',KEY.left],['→',KEY.right],['',0],['Guard',KEY.guard],['Hit',KEY.light],['Heavy',KEY.heavy],['Skill',KEY.special]]
  for(const [text,k]of actions){
   if(!k){row.append(document.createElement('span'));continue}
   const node=document.createElement('button');node.textContent=text
   node.setAttribute('aria-label','Player '+(i+1)+' '+(k===1?'move left':k===2?'move right':text))
   if(k!==KEY.guard&&k>2)node.classList.add('action')
   node.onpointerdown=e=>{e.preventDefault();node.setPointerCapture(e.pointerId);if(paused||!play)return;node.classList.add('lit')
    taps.set(e.pointerId,{i,k,node});queue[i]|=k
   }
   node.onlostpointercapture=node.onpointerup=node.onpointercancel=e=>{taps.delete(e.pointerId);node.classList.remove('lit')}
   node.oncontextmenu=e=>e.preventDefault()
   row.append(node)
  }
  box.append(row)
 }
}
let audio:AudioContext|null=null,sound=false
function rumble(freq:number,duration:number,vol:number){
 if(!sound||!audio||audio.state!=='running')return
 const a=audio,t=a.currentTime,osc=a.createOscillator(),amp=a.createGain()
 osc.type='sine';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*.26,t+duration)
 amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(vol,t+.009);amp.gain.exponentialRampToValueAtTime(.0004,t+duration)
 osc.connect(amp);amp.connect(a.destination);osc.start();osc.stop(t+duration+.03)
 const noise=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate),samples=noise.getChannelData(0)
 const rnd=rng(Math.floor(freq)*9)
 for(let k=0;k<samples.length;k++)samples[k]=(rnd()*2-1)*.42
 const filter=a.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq*15
 const h=a.createBufferSource();h.buffer=noise;h.connect(filter);filter.connect(amp);h.start()
}
button('sound',()=>{
 try{
  audio??=new AudioContext()
  sound=!sound
  if(sound)void audio.resume().then(()=>rumble(405,.22,.22))
  const t=by('sound')
  t.setAttribute('aria-pressed',String(sound));t.title='Turn sound '+(sound?'off':'on');t.setAttribute('aria-label',t.title)
 }catch{by('sound').hidden=true}
})
if(!document.fullscreenEnabled)by('fullscreen').hidden=true
button('fullscreen',()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void document.documentElement.requestFullscreen().catch(()=>{})})

function refresh(){
 const s=preset
 match=new Arena(s)
 for(let i=0;i<2;i++){
  const d=match.f[i].def
  say('n'+i,d.name);say('info'+i,d.kg.toLocaleString('en-US')+' kg  ·  '+d.skill)
 }
 say('p0',s.mode==='watch'?'CPU 1':'Player 1')
 say('p1',s.mode==='duel'?'Player 2':s.mode==='watch'?'CPU 2':'Computer')
 say('place',s.stage==='savanna'?'African savanna':'Tropical jungle')
 for(const b of document.querySelectorAll<HTMLButtonElement>('#mode button'))b.setAttribute('aria-pressed',String(s.mode===b.dataset.value))
 by('play').innerHTML=(s.mode==='watch'?'Run simulation':'Start match')+' <span>→</span>'
 hints(false)
}
function hints(sim:boolean){
 const narrow=window.innerWidth<810||matchMedia('(pointer: coarse)').matches
 let h=''
 if(sim||preset.mode==='watch')h='Five speeds · Step through one frame at a time · Replay any match'
 else if(narrow)h=play?'Hold an arrow to move. Guard reduces damage. Rest to refill stamina.':'Choose fighters with the arrows. Use the on-screen controls to play.'
 else if(preset.mode==='duel')h='<kbd>P1</kbd> A D · F G H · S to guard <kbd>P2</kbd> ← → · K L O · ↓ to guard'
 else h='<kbd>A D</kbd> Move <kbd>F</kbd> Strike <kbd>G</kbd> Heavy <kbd>H</kbd> Special <kbd>S</kbd> Guard'
 by('hint').innerHTML=h
 say('detail',play?((source?'Replay':'Match')+' · '+match.cfg.seed):'4 species  /  2 habitats')
}
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-i]')){
 b.onclick=()=>{
  const name=b.dataset.i==='0'?'left':'right'
  preset[name]=kinds[(kinds.indexOf(preset[name])+kinds.length+Number(b.dataset.d))%kinds.length]
  refresh();rumble(190,.10,.10)
 }
}
for(const b of document.querySelectorAll<HTMLButtonElement>('#mode [data-value]')){
 b.onclick=()=>{preset.mode=b.dataset.value as Mode;refresh()}
}
by<HTMLSelectElement>('stage').onchange=()=>{preset.stage=by<HTMLSelectElement>('stage').value as Stage;refresh()}
by<HTMLSelectElement>('rule').onchange=()=>{preset.rule=by<HTMLSelectElement>('rule').value as Rule;refresh()}
by('guideAnimals').innerHTML=kinds.map(k=>{const a=animals[k];return '<h3>'+a.name+' · '+a.skill+'</h3><p><em>'+a.latin+'</em><br>'+a.kg+' kg · '+a.length+' m body · '+a.height+' m shoulder · '+a.home+'. '+a.skillText+'</p>'}).join('')
window.addEventListener('resize',()=>hints(displayMode))
function pause(value:boolean){
 if(!play||match.winner!==null)return
 paused=value;release();buffer=0
 by('paused').classList.toggle('visible',paused)
 say('pause',paused?'Resume':'Pause')
}
button('help',()=>{if(play)pause(true);guide.showModal()})
function home(){
 if(guide.open)guide.close();if(results.open)results.close()
 release();source=null;play=false;paused=false;displayMode=false;hitTime=0;endDelay=-1
 by('paused').classList.remove('visible');by('pads').innerHTML=''
 document.body.dataset.view='pick';refresh();window.scrollTo(0,0)
}
function start(replay:boolean){
 results.close()
 const saved=match
 release();speed=1;buffer=0;hitTime=0;endDelay=-1;fx=[]
 source=replay?saved.tape:null
 if(!replay)preset.seed=Math.floor(Math.random()*999999)+1
 match=new Arena(replay?saved.cfg:preset)
 displayMode=match.cfg.mode==='watch'||replay
 document.body.dataset.view='live';document.body.dataset.sim=displayMode?'yes':'no'
 play=true;pause(false);pads()
 for(let i=0;i<2;i++){
  const f=match.f[i];say('name'+i,f.def.name)
  by('ability'+i).innerHTML='<strong>'+f.def.skill+'</strong><span id="ready'+i+'"></span>'
 }
 say('speed','1×');hints(displayMode);banner(replay?'Replay':displayMode?'Simulating':'Go!',.6);updateBars()
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
 window.scrollTo(0,0);rumble(338,.28,.18)
}
function banner(value:string,duration:number){say('toast',value);msgUntil=time+duration}
button('play',()=>start(false));button('again',()=>start(false));button('replay',()=>start(true))
for(const id of ['choose','stop','home'])button(id,home)
button('pause',()=>pause(!paused));button('resume',()=>pause(false))
button('speed',()=>{const rates=[1,2,4,.25,.5];speed=rates[(rates.indexOf(speed)+1)%rates.length];say('speed',speed+'×')})
button('step',()=>{if(displayMode&&play&&match.winner===null){pause(true);frame();updateBars();if(match.winner!==null)summary()}})
button('skip',()=>{
 if(!play||!displayMode)return
 while(match.winner===null)match.tick(0,0,source?.[match.time])
 updateBars();summary()
})
function updateBars(){
 for(let i=0;i<2;i++){
  const f=match.f[i]
  by('health'+i).style.transform='scaleX('+(f.hp/f.max)+')'
  by('en'+i).style.transform='scaleX('+(f.stamina/100)+')'
  say('hp'+i,f.hp+' / '+f.max)
  say('ready'+i,f.stun?'Stunned':f.guard?'Guarding':f.action==='special'?'Attacking':f.cool?(f.cool/HZ).toFixed(1)+' s to recharge':f.stamina<30?'Low stamina':'Special ready')
 }
 say('clock',match.seconds)
}
function summary(){
 if(results.open)return
 paused=false;release();by('paused').classList.remove('visible');say('toast','')
 const w=match.winner!
 const [a,b]=match.f
 const prefix=match.cfg.left===match.cfg.right?(w===0?'Left ':'Right '):''
 say('winner',w<0?'Draw':prefix+match.f[w].def.name+' wins')
 say('tag',(source?'Replay':'Match')+' · '+(match.time/HZ).toFixed(2)+' s · '+(!a.hp||!b.hp?'Knockout':'Time limit'))
 const data=['Health','Strikes landed','Damage dealt','Guards','Hits / attacks']
 const stats=(i:number)=>{const f=match.f[i];return [f.hp+' / '+f.max,f.landed,f.damage,f.stopped,Math.round(100*f.landed/(f.attempted||1))+'%']}
 by('stats').innerHTML='<table><thead><tr><th>'+match.cfg.rule.toUpperCase()+'</th><th>'+a.def.name+'</th><th>'+b.def.name+'</th></tr></thead><tbody>'+data.map((title,n)=>'<tr><td>'+title+'</td><td>'+stats(0)[n]+'</td><td>'+stats(1)[n]+'</td></tr>').join('')+'</tbody></table>'
 results.showModal();rumble(215,.49,.21)
}
results.oncancel=e=>{e.preventDefault();home()}
button('save',()=>{
 const report={format:'sundown/1',rate:HZ,setup:match.cfg,winner:match.winner,elapsedTicks:match.time,
  sides:match.f.map(f=>({species:f.kind,remaining:f.hp,max:f.max,landed:f.landed,attacks:f.attempted,damage:f.damage,guards:f.stopped})),
  contacts:match.log,inputs:match.tape}
 const href=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}))
 const a=document.createElement('a');a.href=href;a.download='sundown-'+match.cfg.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
})
document.addEventListener('keydown',e=>{
 if(guide.open||results.open||e.ctrlKey||e.metaKey||e.altKey)return
 if(!play){if(e.code==='Enter'&&e.target===document.body)start(false);return}
 if(e.code==='Escape'){e.preventDefault();pause(!paused);return}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();pause(!paused);return}
 if(!controls[e.code])return
 e.preventDefault()
 if(!paused&&!e.repeat){
  pressed.add(e.code);const [i,key]=controls[e.code];queue[i]|=key
 }
})
document.addEventListener('keyup',e=>pressed.delete(e.code))
window.addEventListener('blur',()=>{if(play)pause(true);release()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&play)pause(true)})
type Fx={x:number,y:number,dir:number,power:number,at:number,text:string,c:string}
let fx:Fx[]=[]
function frame(){
 const before=match.log.length
 match.tick(bits(0),bits(1),source?.[match.time])
 for(let i=before;i<match.log.length;i++){
  const a=match.log[i],f=match.f[a.side],heavy=a.move!=='light'
  fx.push({x:a.x,y:GROUND-131,dir:f.dir,power:heavy?1:.7,at:match.time/HZ,text:(a.guarded?'Guard  ':'−')+a.amount,c:a.guarded?'#acffed':'#fff8d9'})
  if(heavy)hitTime=time+.098
  rumble(a.guarded?316:f.def.sound*(heavy?1.23:1.93),heavy?.32:.20,heavy?.38:.23)
 }
 if(match.winner!==null)endDelay=time+.68
}
function advance(dt:number){
 time+=dt
 if(!play||!paused)sceneTime+=dt
 if(!play){fx=[];return}
 if(msgUntil<time)say('toast','')
 if(match.winner!==null){
  if(endDelay>0&&time>=endDelay&&!results.open)summary()
  return
 }
 if(paused)return
 buffer+=dt*HZ*speed
 while(buffer>=1&&match.winner===null){frame();buffer--}
 updateBars()
}
class Range extends Phaser.Scene{
 bg:Panorama|undefined
 create(){
  this.game.events.on(Phaser.Core.Events.POST_RENDER,()=>this.draw(this.game.canvas.getContext('2d')!))
 }
 update(_ms:number,delta:number){advance(Math.min(.085,delta*.001))}
 draw(c:Ctx){
  const [a,b]=match.f
  if(!this.bg||this.bg.stage!==match.cfg.stage)this.bg=new Panorama(match.cfg.stage)
  const quiet=reduced.matches
  const t=play?match.time/HZ:quiet?0:sceneTime
  const phone=innerWidth<=580
  const ratio=by('theater').clientWidth/by('theater').clientHeight
  const shake=quiet?0:Math.max(0,hitTime-time)*37*Math.cos(238*time)
  const shift=play?(720-(a.x+b.x)*.5)*.101:Math.sin(t*.28)*7
  c.save();c.setTransform(1,0,0,1,0,0)
  c.translate(shake,-Math.abs(shake))
  this.bg.draw(c,t,shift)
  c.save()
  if(phone&&play){c.translate(720,GROUND);c.scale(.838,.838);c.translate(-720,-GROUND)}
  for(let i=0;i<2;i++){
   const f=match.f[i]
   const ko=!f.hp?clamp(1-(endDelay-time)/.68):0
   const x=play?f.x+shift:i?1067:373
   paintAnimal(c,f,x,GROUND+(play?0:3),t+(i?.66:0),play?1:phone?1.18:clamp(1.31-(ratio-2.18)*.40,1.00,1.31),ko)
  }
  const impactClock=match.time/HZ+(match.winner!==null?clamp(.68+time-endDelay,0,.68):0)
  fx=fx.filter(z=>impactClock-z.at<.55)
  for(const e of fx){
   const v=(impactClock-e.at)/.55,alpha=clamp(1-v*v)
   c.save();c.translate(shift+e.x,e.y);c.globalAlpha=alpha
   if(!quiet)for(let i=0;i<13;i++){
    const q=i*6.28/13,d=(34+(i%3)*12)*v*3*e.power
    const x=Math.sin(q)*d,y=Math.cos(q)*d+44*v*v
    stroke(c,[x*.84,y*.84,x,y],i%2?e.c:'#ffc467',(1-v)*6+.3)
    oval(c,x,124-d*.18,18*(1-v),7*(1-v),'#ffd29154')
   }
   c.font='700 39px Barlow, sans-serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#371c25';c.fillStyle=e.c
   const y=-86-v*122,offset=e.dir*(68+v*38)
   c.strokeText(e.text,offset,y);c.fillText(e.text,offset,y);c.restore()
  }
  c.restore()
  this.bg.foreground(c,t,shift);c.restore()
 }
}
refresh()
new Phaser.Game({type:Phaser.CANVAS,width:1440,height:HEIGHT,parent:'art',backgroundColor:'#47293e',banner:false,
 scene:Range,disableContextMenu:true,autoFocus:false,audio:{noAudio:true},fps:{target:60},input:{keyboard:false,mouse:false,touch:false,gamepad:false}})
