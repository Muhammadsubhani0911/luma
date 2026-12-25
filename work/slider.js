// Offset is in poster pitches. A new target preserves the position and
// velocity of the moving reel, including a drag interrupted by a keypress.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const mod=(n,m)=>((n%m)+m)%m
const distance=(i,n)=>mod(i+Math.floor(n/2),n)-Math.floor(n/2)
import {lens,atmosphere,transport} from './lens.js'
import {glReel} from './reelgl.js'
const fast='cubic-bezier(.17,.84,.27,1.06)'
const translate=x=>'translate3d('+x+'px,0,0)'
export function slider(root,reduced,select,loadPoster){
 let cards=[],index=0,offset=0,speed=0,last=0,frame=0,pitch=190,depth=0,gesture,skip=false
 let live=new Set()
 const title=document.querySelector('#title'),meta=document.querySelector('#meta')
 const prev=document.querySelector('#prev'),next=document.querySelector('#next')
 let width=200,viewport=1000
 const tone=atmosphere(),navigate=transport(root,select,()=>({index,cards}),reduced)
 const lensgl=glReel(root)
 let height=286
 function paint(){
  const n=cards.length
  if(!n)return
  // The strip recedes a little while it travels fast and returns as it settles.
  const travel=gesture?Math.abs(gesture.v):Math.abs(speed)
  depth=frame||gesture?depth+(Math.min(.065,travel*.011)-depth)*.22:0
  const active=new Set(),center=index-offset,drawn=[]
  for(let k=Math.floor(center)-4;k<=Math.ceil(center)+4;k++){
   const i=mod(k,n),el=cards[i]
   if(active.has(el))continue
   const x=mod(i-center+n/2,n)-n/2,d=Math.abs(x)
   if(d>=4.65)continue
   const u=Math.min(1,d),focus=1-u*u*(3-2*u)
   const size=(1-depth)*(.955+.045*focus)
   active.add(el)
   if(!live.has(el)){
    el.inert=false;el.style.visibility=''
    if(!el.querySelector('img'))loadPoster(el,i)
   }
   const alpha=Math.min(1,(4.65-d)*1.6)
   // With WebGL the DOM cards are only input targets: place them once the reel rests.
   if(!lensgl?.live||!(frame||gesture)){lens(el,x*pitch,width,size,viewport);el.style.opacity=alpha}
   drawn.push({el,x,size,alpha,dim:.84+.16*focus})
   el.style.zIndex=30-Math.round(d*5)
   el.dataset.x=Math.round(x)
  }
  for(const el of live)if(!active.has(el)){el.inert=true;el.style.visibility='hidden'}
  live=active
  if(lensgl?.live)lensgl.draw({cards:drawn,pitch,width,height,radius:viewport<=760?10:13,tilt:Math.max(-.05,Math.min(.05,(gesture?gesture.v:speed)*.016))})
 }
 function measure(){
  if(!cards.length)return
  viewport=innerWidth
  width=viewport<=760?clamp(viewport*.408,150,216):clamp(Math.min(viewport*.23,innerHeight*.34),184,372)
  pitch=width*1.085
  height=cards[0].offsetHeight||width*1.43
  paint()
 }
 function stop(){
  cancelAnimationFrame(frame);last=frame=offset=speed=0
  root.classList.remove('gliding')
 }
 function tick(now){
  frame=0
  if(gesture){paint();return}
  const dt=last?Math.min(.045,(now-last)/1000):1/90
  last=now
  // Exact underdamped spring step, stable at both 60 and 120 Hz.
  const a=11.8,b=8.6,c=Math.cos(b*dt),s=Math.sin(b*dt),decay=Math.exp(-a*dt)
  const next=decay*(offset*c+(speed+a*offset)*s/b)
  speed=decay*(speed*c-(a*speed+(a*a+b*b)*offset)*s/b)
  offset=next
  if(reduced.matches||Math.abs(offset)<.0005&&Math.abs(speed)<.008)stop()
  else frame=requestAnimationFrame(tick)
  paint()
 }
 function move(){
  if(reduced.matches){stop();paint();return}
  root.classList.add('gliding')
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function set(films,idx,redraw){
  const initial=!cards.length
  if(redraw){
   if(!initial&&!reduced.matches)lensgl?.snapshot()
   gesture=null;stop()
   const old=new Map(cards.map(el=>[el.dataset.key,el]))
   cards=films.map((f,i)=>{
    let el=old.get(f.key)
    if(!el){
     el=document.createElement('button');el.className='film';el.tabIndex=-1
     el.dataset.key=f.key;el.setAttribute('aria-label',f.title)
     const b=document.createElement('b');b.textContent=f.title;el.append(b)
     el.style.setProperty('--paint','hsl('+(i*59+9)+' 35% 31%)')
    }
    el.dataset.idx=i;el.inert=true;el.style.visibility='hidden'
    return el
   })
   live.clear();root.replaceChildren(...cards)
  }
  const delta=redraw?0:distance(idx-index,cards.length)
  index=idx
  cards.forEach((el,i)=>{
   el.classList.toggle('chosen',i===idx);el.setAttribute('aria-pressed',i===idx)
  })
  if(redraw||initial)measure()
  else if(delta){
   offset+=delta
   if(Math.abs(offset)>3.2){
    offset=Math.sign(offset)*1.2;speed=0
    if(!reduced.matches)root.animate([{opacity:.35},{opacity:1}],{duration:300,easing:'ease-out'})
   }
   move()
  }
  const animated=delta&&!reduced.matches
  if(animated)for(const el of [prev,next,title,meta])el.getAnimations().forEach(a=>a.cancel())
  const before=animated?[prev,next].map(el=>el.getBoundingClientRect().left):null
  const f=films[idx]
  if(redraw||delta){navigate(films,idx);tone(f,cards[idx])}
  title.textContent=f.title
  meta.textContent=[f.genre,f.duration,f.rating].filter(Boolean).join('   ·   ')||'Cinema listings in Pakistan'
  document.title=f.title+' — Luma'
  if(animated){
   const dir=Math.sign(delta)
   for(const [i,el] of [title,meta].entries())el.animate([
    {opacity:0,filter:'blur(7px)',transform:'translate3d('+dir*(i?12:20)+'px,4px,0) scale(.985)'},
    {opacity:1,filter:'blur(0)',transform:'translate3d(0,0,0) scale(1)'}
   ],{duration:i?365:430,delay:i*48,easing:fast,fill:'backwards'})
   const after=[prev,next].map(el=>el.getBoundingClientRect().left)
   for(const [i,el] of [prev,next].entries()){
    el.animate([{transform:translate(before[i]-after[i])},{transform:'none'}],{duration:450,easing:fast})
    if(i===(dir>0?1:0))el.firstElementChild.animate([{transform:'none'},{transform:translate(dir*4),offset:.32},{transform:'none'}],{duration:330,easing:'ease-out'})
   }
  }
 }
 root.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  skip=false
  gesture={id:e.pointerId,x:e.clientX,last:e.clientX,t:e.timeStamp,v:0,base:offset}
 }
 window.addEventListener('pointermove',e=>{
  const g=gesture
  if(!g||g.id!==e.pointerId)return
  const dx=e.clientX-g.x
  if(!skip&&Math.abs(dx)<5)return
  if(!skip){skip=true;root.setPointerCapture(e.pointerId)}
  const dt=e.timeStamp-g.t
  if(dt>0)g.v=g.v*.45+.55*(e.clientX-g.last)/dt*1000/pitch
  g.last=e.clientX;g.t=e.timeStamp
  if(!reduced.matches){
   offset=clamp(g.base+dx/pitch,-2.9,2.9);move()
  }
 })
 function release(e){
  const g=gesture
  if(!g||g.id!==e.pointerId)return
  gesture=null;last=0
  if(skip&&e.type==='pointerup'){
   speed=e.timeStamp-g.t>75?0:clamp(g.v,-6,6)
   const dx=(e.clientX-g.x)/pitch
   const travel=(reduced.matches?dx:offset)+speed*.072
   const steps=Math.abs(travel)<.23?0:Math.sign(travel)*clamp(Math.round(Math.abs(travel)),1,3)
   if(steps)select(mod(index-steps,cards.length))
  }
  if(offset||speed||frame)move()
 }
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||skip&&e.detail)return
  if(b.classList.contains('chosen'))document.querySelector('#lineup').scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
  else select(+b.dataset.idx)
 }
 window.addEventListener('resize',measure)
 return set
}
