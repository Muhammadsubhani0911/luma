// One timeline. The home button itself moves, so there is no handoff to a copy.
const ease='cubic-bezier(.18,.82,.22,1)'
const spring='cubic-bezier(.2,.91,.28,1.055)'
const px=(x,y,s=1)=>'translate3d('+x+'px,'+y+'px,0) scale('+s+')'
const nodes=q=>Array.from(document.querySelectorAll(q))

// All three silhouettes have the same six contours, including the curved outer rims.
function aperture(open){
 const radius=open?18.8:18
 return Array.from({length:6},(_,i)=>{
  function point(angle,r){
   const a=(angle+60*i)*Math.PI/180
   return (18+r*Math.cos(a)).toFixed(2)+' '+(18+r*Math.sin(a)).toFixed(2)
  }
  const gap=open?3:0
  return 'M'+point(-90-gap,radius)+' Q'+point(-105,radius*1.04)+' '+point(-120,radius)+' L'+point(-150+gap,radius)+' L'+point(-174,open?10:0)+' L'+point(-123,open?10:0)+' Z'
 }).join(' ')
}
export function openLuma(reduced){
 const body=document.body,logo=document.getElementById('logo')
 if(reduced.matches||!logo.animate||document.hidden||scrollY>0){
  body.classList.remove('opening')
  return Promise.resolve()
 }
 return new Promise(resolve=>{
  const tracks=[],listener=new AbortController(),opts={passive:true,capture:true,signal:listener.signal}
  let done=false,timer
  function finish(){
   if(done)return
   done=true
   clearTimeout(timer)
   listener.abort()
   for(const a of tracks)a.cancel()
   body.classList.remove('opening','arriving','priming')
   resolve()
  }
  for(const event of ['keydown','pointerdown','wheel','touchstart','resize','pagehide','scroll'])window.addEventListener(event,finish,opts)
  document.addEventListener('visibilitychange',finish,opts)
  reduced.addEventListener('change',finish,opts)
  timer=setTimeout(finish,3400)
  function play(el,frames,delay,duration,easing=ease){
   const a=el.animate(frames,{duration,delay,easing,fill:'backwards'})
   tracks.push(a)
   return a
  }
  function group(query,delay,step=40,y=16){
   nodes(query).forEach((el,i)=>play(el,[{opacity:0,transform:px(0,y,.97)},{opacity:1,transform:'none'}],delay+step*i,430,spring))
  }
  function start(){
   if(done)return
   body.classList.add('arriving')
   const mark=logo.querySelector('svg'),path=mark.querySelector('path')
   const b=logo.getBoundingClientRect(),w=document.documentElement.clientWidth
   const scale=Math.min(w*.71/b.width,3.1)
   const y=(innerHeight-b.height)/2-b.top
   const center=(w-b.width*scale)/2-b.left
   const markWidth=mark.getBoundingClientRect().width*scale
   const dot=(w-markWidth)/2-b.left
   const finalPath=path.getAttribute('d')
   const frames=nodes('.film:not([inert])').map(el=>[el,getComputedStyle(el).transform,+el.dataset.x])
   play(logo,[
    {offset:0,transform:px(dot,y,scale)},
    {offset:.19,transform:px(dot,y,scale),easing:'cubic-bezier(.45,0,.17,1.05)'},
    {offset:.49,transform:px(center,y,scale)},
    {offset:.56,transform:px(center,y,scale),easing:'cubic-bezier(.63,.015,.17,1)'},
    {offset:.91,transform:px(-1.6,-1.2,.98),easing:ease},
    {offset:1,transform:px(0,0)}
   ],0,1640,'linear')
   play(mark,[
    {offset:0,opacity:1,transform:'rotate(-150deg) scale('+(16/markWidth)+')',easing:spring},
    {offset:.44,opacity:1,transform:'rotate(-38deg) scale(1.12)',easing:ease},
    {offset:.82,opacity:1,transform:'rotate(4deg) scale(.97)',easing:ease},
    {offset:1,opacity:1,transform:'rotate(0deg) scale(1)'}
   ],0,820,'linear')
   if(CSS.supports('d','path("M0 0L1 1")')){
    const shape=d=>'path("'+d+'")'
    play(path,[{d:shape(aperture(false)),offset:0,easing:ease},{d:shape(aperture(true)),offset:.47,easing:'cubic-bezier(.48,0,.22,1)'},{d:shape(finalPath),offset:1}],60,645,'linear')
   }
   nodes('.word span').forEach((el,i)=>play(el,[
    {opacity:0,transform:'translate3d(-9px,9px,0) rotate(9deg) scale(.78)'},
    {opacity:1,transform:'none'}
   ],361+48*i,378,spring))
   group('#find,#sync,#info',1200,64,-14)
   for(const [el,end,x] of frames){
    const k=Math.abs(x)
    play(el,[{opacity:0,transform:'translate3d(0,25px,-120px) rotateZ('+(-4*Math.sign(x))+'deg) scale(.78)'},
     {opacity:1,transform:end}],1160+k*66,635,spring)
   }
   group('#edition,#title,#meta',1130,60,15)
   group('.transport',1470,0,15)
   play(document.querySelector('.rule'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],1430,510)
   group('.bar>:not(.rule)',1500,42)
   group('#days,.strip,#loading,#box,#empty',1600,15,10)
   group('footer>*',1660,45,8)
   body.classList.remove('opening','priming')
   // Resolve on the last composited frame. No animation loop runs after launch.
   const last=tracks.at(-1)
   last.onfinish=finish
  }
  // Let the browser submit its first painted frame before the shutter starts.
  // Ignore cold compositor stalls rather than advancing through the animation.
  let previous=0,stable=0
  const created=performance.now()
  function prime(){
   if(done)return
   const t=performance.now()
   const painted=performance.getEntriesByName('first-contentful-paint').length||t-created>440||!window.PerformancePaintTiming
   if(painted&&!body.classList.contains('priming')){
    body.classList.add('priming')
    previous=t
    requestAnimationFrame(prime)
    return
   }
   stable=painted&&previous&&t-previous<35?stable+1:0
   previous=t
   if(stable>=4||t-created>770){
    try{start()}catch{finish()}
   }else requestAnimationFrame(prime)
  }
  Promise.race([document.fonts.load('850 31px M'),new Promise(r=>setTimeout(r,100))])
   .then(()=>requestAnimationFrame(prime)).catch(finish)
 })
}
