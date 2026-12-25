// The posters lie on one flat strip that is viewed through a lens. The centre
// stays flat. Towards the viewport edges the lens stretches the strip
// vertically, smears it sideways, splits colour slightly and loses focus.
// Everything is computed per pixel, so edges stay smooth at any curvature.
// lens.js uses the same curve to place the invisible DOM cards for input.
export const LENS={a:.8/7,p:6,y:.7,e0:.7,e1:1.12,split:.011,blur:1.7}
export const sampleX=t=>1-LENS.a*t**LENS.p
export function stretchY(t){
 const u=Math.min(1,Math.max(0,(t-LENS.e0)/(LENS.e1-LENS.e0)))
 return 1+LENS.y*u*u*(3-2*u)
}
// Screen x (relative to the centre) for a strip x. Monotonic up to the rim.
export function screenX(s,radius){
 const a=Math.abs(s),rim=1.02*radius,top=rim*sampleX(1.02)
 if(a>=top)return Math.sign(s)*(rim+(a-top)*4)
 let lo=a,hi=rim
 for(let i=0;i<24;i++){const m=(lo+hi)/2;if(m*sampleX(m/radius)<a)lo=m;else hi=m}
 return Math.sign(s)*(lo+hi)/2
}
// 8 cards per pass; the atlas holds 16 posters in two rows so an outgoing
// list and an incoming one can be drawn together while they crossfade.
const SLOTS=8,ATLAS=16,SW=512,SH=768
const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const fragment=`precision highp float;
uniform sampler2D atlas;
uniform vec2 res;
uniform float dpr,R,radius,tilt,A,P,Y,E0,E1,split,blur,fade;
uniform vec4 card[${SLOTS}];
uniform vec4 meta[${SLOTS}];
vec4 strip(vec2 s,float bias,float aa){
 float best=1e9;vec4 c=vec4(0.);vec4 m=vec4(0.);
 for(int i=0;i<${SLOTS};i++){
  float d=abs(s.x-card[i].x)+(card[i].w>0.?0.:1e8);
  if(d<best){best=d;c=card[i];m=meta[i];}
 }
 vec2 p=s-vec2(c.x,m.z);
 vec2 b=max(c.yz,vec2(1.));
 float r=min(radius,b.x);
 vec2 q=abs(p)-b+r;
 float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
 float cov=clamp(.5-sd/aa,0.,1.)*step(0.,c.w);
 vec2 uv=clamp(p/b*.5+.5,.003,.997);
 vec3 col=texture2D(atlas,vec2((mod(m.x,8.)+uv.x)/8.,(floor(m.x/8.)*1024.+uv.y*${SH}.)/2048.),bias).rgb*m.y;
 vec2 o=abs(p-vec2(0.,b.y*.07))-b*vec2(.94,.97)+r;
 float so=length(max(o,0.))+min(max(o.x,o.y),0.)-r;
 float shade=(1.-smoothstep(-b.y*.04,b.y*.16,so))*.42*c.w;
 float alpha=cov*c.w;
 return vec4(col*alpha,alpha+(1.-alpha)*shade);
}
void main(){
 vec2 q=vec2(gl_FragCoord.x/dpr-res.x*.5,res.y*.5-gl_FragCoord.y/dpr);
 float t=abs(q.x)/R;
 float u=clamp((t-E0)/(E1-E0),0.,1.);
 float g=u*u*(3.-2.*u);
 float my=(1.+Y*g)*(1.+tilt*q.x/R);
 vec2 s=vec2(q.x*(1.-A*pow(t,P)),q.y/my);
 float aa=1.15/(dpr*my);
 float bias=g*blur;
 float k=split*g;
 vec4 cg=strip(s,bias,aa);
 vec4 cr=strip(s*(1.+k),bias,aa);
 vec4 cb=strip(s*(1.-k),bias,aa);
 gl_FragColor=vec4(cr.r,cg.g,cb.b,max(cg.a,max(cr.a,cb.a)))*fade;
}`
export function glReel(reel){
 const canvas=document.createElement('canvas')
 canvas.className='lensgl';canvas.setAttribute('aria-hidden','true')
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'})
 if(!gl)return null
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null}
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment)
 if(!vs||!fs)return null
 const program=gl.createProgram()
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 const loc=gl.getAttribLocation(program,'a')
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
 const U={};for(const n of ['atlas','res','dpr','R','radius','tilt','A','P','Y','E0','E1','split','blur','fade','card','meta'])U[n]=gl.getUniformLocation(program,n)
 const texture=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SW*8,2048,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
 if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
 gl.uniform1i(U.atlas,0)
 gl.generateMipmap(gl.TEXTURE_2D)
 const paper=document.createElement('canvas');paper.width=SW;paper.height=SH
 const pen=paper.getContext('2d')
 // ready[slot] is when its final picture arrived; until then the card stays
 // clear and then fades in, so posters never pop in or flash a placeholder.
 const owners=Array(ATLAS).fill(null),used=Array(ATLAS).fill(0),loaded=Array(ATLAS).fill(''),ready=Array(ATLAS).fill(0)
 let state=null,previous=null,frame=0,lost=false,tick=0,dirty=false
 function art(el){
  const color=el.style.getPropertyValue('--paint')||'#334'
  const grad=pen.createLinearGradient(0,0,SW,SH)
  grad.addColorStop(0,color);grad.addColorStop(1,'#080c10')
  pen.fillStyle=grad;pen.fillRect(0,0,SW,SH)
  pen.fillStyle='#fff';pen.font='800 44px M,Arial,sans-serif';pen.textBaseline='bottom'
  const words=(el.getAttribute('aria-label')||'').split(' '),lines=[]
  for(const w of words){const l=lines.at(-1);if(l&&pen.measureText(l+' '+w).width<SW-80)lines[lines.length-1]=l+' '+w;else lines.push(w)}
  lines.slice(-4).forEach((l,i,a)=>pen.fillText(l,40,SH-48-(a.length-1-i)*50))
 }
 function put(slot,source=paper){
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texSubImage2D(gl.TEXTURE_2D,0,slot%8*SW,Math.floor(slot/8)*1024,gl.RGBA,gl.UNSIGNED_BYTE,source)
  // Mipmaps are rebuilt once per drawn frame, however many posters arrived.
  dirty=true
 }
 function cover(img){
  const r=Math.max(SW/img.naturalWidth,SH/img.naturalHeight),w=img.naturalWidth*r,h=img.naturalHeight*r
  pen.drawImage(img,(SW-w)/2,(SH-h)/2,w,h)
 }
 function fill(slot,el){
  ready[slot]=0
  const src=el.querySelector('img')?.src
  const fallback=()=>{if(owners[slot]===el&&!lost){art(el);put(slot);ready[slot]=performance.now();request()}}
  if(!src){fallback();return}
  loaded[slot]=src
  const img=new Image()
  if(!src.startsWith('blob:'))img.crossOrigin='anonymous'
  img.referrerPolicy='no-referrer';img.decoding='async'
  img.onerror=fallback
  img.onload=async()=>{
   if(owners[slot]!==el||lost)return
   try{
    // Crop and scale off the main thread where the browser can.
    const r=Math.min(img.naturalWidth/SW,img.naturalHeight/SH),w=SW*r,h=SH*r
    const bitmap=window.createImageBitmap?await createImageBitmap(img,(img.naturalWidth-w)/2,(img.naturalHeight-h)/2,w,h,{resizeWidth:SW,resizeHeight:SH,resizeQuality:'high'}).catch(()=>null):null
    if(owners[slot]!==el||lost){bitmap?.close();return}
    if(bitmap){put(slot,bitmap);bitmap.close()}else{cover(img);put(slot)}
    ready[slot]=performance.now()
    request()
   }catch{fallback()}
  }
  img.src=src
 }
 function slotFor(el){
  let i=owners.indexOf(el)
  if(i<0){
   i=used.indexOf(Math.min(...used))
   owners[i]=el;fill(i,el)
  }else if(!loaded[i]&&el.querySelector('img'))fill(i,el)
  used[i]=++tick
  return i
 }
 function size(){
  const dpr=Math.min(2,devicePixelRatio||1)
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  return [w,h,dpr]
 }
 function pass(scene,fade,now,intro){
  const cards=new Float32Array(SLOTS*4),meta=new Float32Array(SLOTS*4)
  let moving=false
  const list=scene.cards.slice().sort((a,b)=>Math.abs(a.x)-Math.abs(b.x)).slice(0,SLOTS)
  for(const [n,c] of list.entries()){
   let alpha=c.alpha,scale=c.size,lift=0
   const entry=intro&&c.el.getAnimations().find(a=>!(window.CSSTransition&&a instanceof CSSTransition)&&a.playState!=='finished')
   if(entry){
    const p=Math.min(1.1,Math.max(0,entry.effect.getComputedTiming().progress??1))
    alpha*=Math.min(1,p);scale*=.78+.22*p;lift=25*(1-p);moving=true
   }
   const slot=slotFor(c.el)
   const fresh=ready[slot]?Math.min(1,(now-ready[slot])/320):0
   if(fresh<1)moving=!!ready[slot]||moving
   alpha*=fresh*fresh*(3-2*fresh)
   cards.set([c.x*scene.pitch,scene.width*scale/2,scene.height*scale/2,alpha],n*4)
   meta.set([slot,c.dim,lift,0],n*4)
  }
  for(let n=list.length;n<SLOTS;n++)cards[n*4+3]=-1
  gl.uniform1f(U.radius,scene.radius);gl.uniform1f(U.tilt,scene.tilt);gl.uniform1f(U.fade,fade)
  gl.uniform4fv(U.card,cards);gl.uniform4fv(U.meta,meta)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  return moving
 }
 function render(){
  frame=0
  if(!state||lost)return
  const [w,h,dpr]=size()
  if(!w||!h)return
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
  // Load textures for the incoming list before the outgoing one claims slots.
  for(const c of state.cards.slice(0,SLOTS))slotFor(c.el)
  if(dirty){gl.generateMipmap(gl.TEXTURE_2D);dirty=false}
  const now=performance.now()
  // Follow the intro's card entrances frame by frame; the slider is idle then.
  const intro=document.body.matches('.opening,.priming,.arriving')
  gl.uniform2f(U.res,w,h);gl.uniform1f(U.dpr,dpr);gl.uniform1f(U.R,w/2)
  gl.uniform1f(U.A,LENS.a);gl.uniform1f(U.P,LENS.p);gl.uniform1f(U.Y,LENS.y)
  gl.uniform1f(U.E0,LENS.e0);gl.uniform1f(U.E1,LENS.e1);gl.uniform1f(U.split,LENS.split);gl.uniform1f(U.blur,LENS.blur)
  let moving=intro
  if(previous){
   // Premultiplied crossfade: old * (1 - t) + new * t, both seen through the lens.
   const t=Math.min(1,(now-previous.start)/480),e=t*t*(3-2*t)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
   pass(previous.scene,1-e,now,false)
   moving=pass(state,e,now,intro)||moving
   gl.disable(gl.BLEND)
   if(t>=1)previous=null;else moving=true
  }else moving=pass(state,1,now,intro)||moving
  if(moving)request()
 }
 function request(){if(!frame)frame=requestAnimationFrame(render)}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;reel.classList.remove('gl');reel.parentElement.classList.remove('gl')})
 reel.parentElement.prepend(canvas)
 new MutationObserver(()=>{if(document.body.matches('.opening,.priming,.arriving'))request();else if(state)request()}).observe(document.body,{attributes:true,attributeFilter:['class']})
 reel.classList.add('gl');reel.parentElement.classList.add('gl')
 return {
  // Draw synchronously inside the slider's own animation frame.
  draw(next){state=next;cancelAnimationFrame(frame);render()},
  // Keep drawing the outgoing list and crossfade it into the next one.
  snapshot(){if(state&&!lost)previous={scene:state,start:performance.now()}},
  get live(){return !lost}
 }
}
