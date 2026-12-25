// Places each DOM card where the WebGL lens draws it (reelgl.js). With WebGL
// the cards are invisible input targets; without it they are the picture.
// Each card is one projective transform whose vertical edges land where the
// lens puts them, so sampling stays subpixel-accurate.
import {screenX,stretchY} from './reelgl.js'
export function lens(card,center,width,scale,viewport){
 const radius=viewport*.5
 const warp=s=>{const x=screenX(s,radius);return [x,scale*stretchY(Math.abs(x)/radius)]}
 const half=width*scale/2
 const [xl,sl]=warp(center-half),[xr,sr]=warp(center+half)
 const s=2/(1/sl+1/sr),g=(s/sr-s/sl)/width
 const a=(xr*s/sr-xl*s/sl)/width,b=(xr*s/sr+xl*s/sl)/2
 card.style.transform='matrix3d('+a.toFixed(5)+',0,0,'+g.toFixed(7)+',0,'+s.toFixed(5)+',0,0,0,0,1,0,'+b.toFixed(3)+',0,0,1)'
}
export function atmosphere(){
 const zone=document.getElementById('atmosphere')
 const stars=document.createElement('canvas')
 stars.width=1600;stars.height=940
 const pen=stars.getContext('2d')
 for(let i=0;i<145;i++){
  const radius=.35+Math.random()**3*1.65
  pen.fillStyle='rgba(230,246,255,'+(.07+Math.random()*.32)+')'
  pen.beginPath();pen.arc(Math.random()*1600,Math.random()*940,radius,0,Math.PI*2);pen.fill()
 }
 zone.append(stars)
 // The backdrop is the poster itself, painted once into a tiny blurred canvas
 // that the GPU stretches across the page, as system media players do. A
 // switch then costs one small draw instead of re-blurring a full-screen image.
 const cache=new Map()
 function paint(img){
  // Average down to a few dozen pixels first, so no poster detail survives as
  // streaks, then blur the smooth result.
  const tiny=document.createElement('canvas');tiny.width=24;tiny.height=15
  const t=tiny.getContext('2d');t.imageSmoothingQuality='high'
  const r=Math.max(24/img.naturalWidth,15/img.naturalHeight)*1.15,w=img.naturalWidth*r,h=img.naturalHeight*r
  t.drawImage(img,(24-w)/2,(15-h)*.32,w,h)
  const art=document.createElement('canvas');art.width=240;art.height=152
  const ctx=art.getContext('2d');ctx.imageSmoothingQuality='high'
  ctx.filter='blur(14px) saturate(1.75) brightness(.72)'
  ctx.drawImage(tiny,-28,-18,296,188)
  ctx.filter='none'
  let hue=null
  try{
   const pixels=ctx.getImageData(0,0,240,152).data,hues=Array(24).fill(0)
   for(let j=0;j<pixels.length;j+=32){
    const r=pixels[j],g=pixels[j+1],b=pixels[j+2]
    const high=Math.max(r,g,b),low=Math.min(r,g,b),chroma=high-low
    if(chroma<14||high<30)continue
    const angle=high===r?(g-b)/chroma:high===g?(b-r)/chroma+2:(r-g)/chroma+4
    hues[(Math.round(angle*4)+24)%24]+=chroma*Math.sqrt(chroma/high)
   }
   const sum=hues.map((x,i)=>2*x+hues[(i+1)%24]+hues[(i+23)%24])
   if(Math.max(...sum)>0)hue=sum.indexOf(Math.max(...sum))*15
  }catch{return null}
  return {art,hue}
 }
 function load(src){
  if(cache.has(src))return cache.get(src)
  const job=new Promise(resolve=>{
   const img=new Image()
   if(!src.startsWith('blob:'))img.crossOrigin='anonymous'
   img.referrerPolicy='no-referrer'
   img.onload=()=>resolve(paint(img))
   img.onerror=()=>resolve(null)
   img.src=src
  })
  cache.set(src,job)
  return job
 }
 let last=''
 return (movie,card)=>{
  const image=card.querySelector('img')
  const src=image?.src||''
  const tag=movie.key+src
  if(last===tag)return
  last=tag
  const backdrop=document.createElement('div')
  let hue=0
  for(const letter of movie.key)hue=(hue*37+letter.charCodeAt(0))%360
  backdrop.style.setProperty('--h',hue)
  if(src)load(src).then(done=>{
   if(!backdrop.isConnected)return
   if(done){
    const art=document.createElement('canvas');art.width=240;art.height=152
    art.getContext('2d').drawImage(done.art,0,0)
    if(done.hue!=null)backdrop.style.setProperty('--h',done.hue)
    backdrop.append(art)
   }else{
    // The image host refused CORS: fall back to a CSS-blurred copy.
    const poster=image.cloneNode();poster.loading='eager';poster.alt='';poster.className='slow'
    backdrop.append(poster)
   }
  })
  zone.append(backdrop)
  for(const old of [...zone.querySelectorAll('div')].slice(0,-1)){
   if(old.classList.contains('fading'))continue
   old.classList.add('fading')
   setTimeout(()=>old.remove(),900)
  }
 }
}
export function transport(root,select,getState,reduced){
 const dots=document.getElementById('dots'),auto=document.getElementById('auto')
 const gallery=root.closest('section')
 let playing=false,timer,paused=false
 const stop=()=>clearTimeout(timer)
 function arm(){
  stop()
  if(!playing||paused||document.hidden||document.querySelector('dialog[open]'))return
  timer=setTimeout(()=>{
   const {index,cards}=getState()
   if(gallery.getBoundingClientRect().bottom>innerHeight*.45&&!document.querySelector('dialog[open]')&&!document.querySelector('[aria-expanded="true"].chooser'))select((index+1)%cards.length)
   arm()
  },6500)
 }
 function toggle(on){
  playing=on
  auto.setAttribute('aria-pressed',on)
  auto.title=on?'Pause carousel':'Play carousel'
  auto.setAttribute('aria-label',auto.title)
  arm()
 }
 auto.onclick=()=>toggle(!playing)
 root.onpointerenter=e=>{if(e.pointerType==='mouse'){paused=true;stop()}}
 root.onpointerleave=()=>{paused=false;arm()}
 root.addEventListener('pointerdown',()=>toggle(false))
 document.addEventListener('visibilitychange',arm)
 document.addEventListener('close',arm,true)
 document.getElementById('lineup').addEventListener('pointerdown',()=>toggle(false))
 reduced.addEventListener('change',()=>toggle(false))
 let wheel=0,stamp=0,cooldown=0
 root.addEventListener('wheel',e=>{
  if(e.ctrlKey||(!e.shiftKey&&Math.abs(e.deltaX)<=Math.abs(e.deltaY)))return
  e.preventDefault()
  if(e.timeStamp-stamp>180)wheel=0
  stamp=e.timeStamp
  if(stamp<cooldown)return
  wheel+=(e.deltaX||e.deltaY)*(e.deltaMode?22:1)
  if(Math.abs(wheel)<38)return
  const {index,cards}=getState()
  select((index+cards.length+Math.sign(wheel))%cards.length)
  cooldown=stamp+340;wheel=0
 },{passive:false})
 return (films,index)=>{
  const n=films.length,start=Math.max(0,Math.min(n-7,index-3))
  dots.replaceChildren(...films.slice(start,start+7).map((f,i)=>{
   const dot=document.createElement('button')
   dot.setAttribute('aria-label','Show '+f.title)
   dot.setAttribute('aria-current',start+i===index)
   dot.title=f.title;dot.onclick=()=>{toggle(false);select(start+i)}
   return dot
  }))
  document.getElementById('edition').textContent=(films[index].advance?'Advance booking':'Now showing')+'  ·  '+String(index+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')
  arm()
 }
}
