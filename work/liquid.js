// Liquid morph between a control and the panel it opens. Two shapes are drawn
// as one fluid in WebGL: the control's own capsule and a body that springs out
// of it into the panel. Their distance fields are smoothly unioned, so a neck
// of liquid joins them, thins and lets go. Every edge is a real spring, so a
// close in the middle of an open simply changes the springs' targets. The
// real panel is visible throughout, clipped to the body, and its content
// resolves from blur at its natural scale as the body fills the panel.
const states=new Map()
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!HTMLElement.prototype.showPopover
const frag=`precision highp float;
uniform vec2 res;uniform float dpr,ar,br,k,alpha,energy;uniform vec4 a,b;
float box(vec2 p,vec4 r,float rad){vec2 q=abs(p-r.xy)-r.zw+rad;return length(max(q,0.))+min(max(q.x,q.y),0.)-rad;}
float field(vec2 p){
 float db=box(p,b,br);
 if(a.z<=.01)return db;
 float da=box(p,a,ar);
 float h=max(k-abs(da-db),0.)/k;
 return min(da,db)-h*h*k*.25;
}
void main(){
 vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;
 float d=field(p);
 vec2 n=normalize(vec2(field(p+vec2(.5,0.))-d,field(p+vec2(0.,.5))-d)+1e-6);
 float cov=clamp(.5-d*dpr,0.,1.);
 float rim=(1.-smoothstep(0.,1.8,-d))*(.07+.24*max(0.,-n.y)*max(.3,1.-n.x)+.1*max(0.,n.y)*max(0.,n.x))*(1.+1.4*energy);
 vec3 col=vec3(.094,.114,.133)+rim;
 float body=cov;
 float ds=field(p-vec2(0.,13.));
 float shade=(1.-smoothstep(-6.,44.,ds))*.36*(1.-cov);
 gl_FragColor=vec4(col*body,body+shade)*alpha;
}`
let engine
function renderer(){
 if(engine!==undefined)return engine
 engine=null
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl)return null
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return gl.getShaderParameter(x,gl.COMPILE_STATUS)?x:null}
 const vs=sh(gl.VERTEX_SHADER,'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'),fs=sh(gl.FRAGMENT_SHADER,frag)
 if(!vs||!fs)return null
 const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null
 gl.useProgram(pr)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'v');gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 const U={};for(const n of ['res','dpr','ar','br','k','alpha','energy','a','b'])U[n]=gl.getUniformLocation(pr,n)
 gl.enable(gl.SCISSOR_TEST)
 let lost=false
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;engine=null})
 engine={canvas,get lost(){return lost},draw(f){
  const dpr=Math.min(2,devicePixelRatio||1),w=innerWidth,h=innerHeight
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST)
  if(!f||f.alpha<=0)return
  const pad=64,x0=Math.max(0,Math.min(f.a[0]-f.a[2],f.b[0]-f.b[2])-pad),x1=Math.min(w,Math.max(f.a[0]+f.a[2],f.b[0]+f.b[2])+pad)
  const y0=Math.max(0,Math.min(f.a[1]-f.a[3],f.b[1]-f.b[3])-pad),y1=Math.min(h,Math.max(f.a[1]+f.a[3],f.b[1]+f.b[3])+pad)
  gl.scissor(Math.floor(x0*dpr),Math.floor((h-y1)*dpr),Math.ceil((x1-x0)*dpr),Math.ceil((y1-y0)*dpr))
  gl.uniform2f(U.res,w,h);gl.uniform1f(U.dpr,dpr)
  gl.uniform4fv(U.a,f.a);gl.uniform4fv(U.b,f.b);gl.uniform1f(U.ar,f.ar);gl.uniform1f(U.br,f.br)
  gl.uniform1f(U.k,f.k);gl.uniform1f(U.alpha,f.alpha);gl.uniform1f(U.energy,f.energy)
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 }}
 return engine
}
function corner(el,r){
 // Bare icon buttons have no drawn shape; treat them as round glyph buttons.
 const v=parseFloat(getComputedStyle(el).borderTopLeftRadius)||(Math.max(r.width,r.height)<=48?99:12)
 return Math.min(v,r.width/2,r.height/2)
}
const shown=r=>r&&r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth
const spring=x=>({x,v:0})
// Exact-enough semi-implicit step for a damped spring towards target.
function step(s,target,omega,zeta,dt){
 s.v+=(-omega*omega*(s.x-target)-2*zeta*omega*s.v)*dt
 s.x+=s.v*dt
}
function unclip(panel){
 panel.classList.remove('morphing')
 for(const p of ['clip-path','--reveal','opacity','box-shadow'])panel.style.removeProperty(p)
}
function cleanup(panel){
 const s=states.get(panel)
 if(!s)return
 states.delete(panel)
 cancelAnimationFrame(s.frame)
 s.hide?.cancel()
 s.shell.remove()
 unclip(panel)
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// The real panel is shown through the liquid body: clipped to it, with its
// content resolving from blur as the body covers it. The overlay keeps
// drawing the neck, the rim and any overshoot beyond the panel's box.
function clip(panel,state,body,radius){
 const P=state.box,e=1.5
 // Insets may be negative: the clip is exactly the body's shape, and the
 // panel can only paint inside its own box anyway.
 const top=body.t-P.top+e,right=P.right-body.r+e,bottom=P.bottom-body.b+e,left=body.l-P.left+e
 // Its own shadow and ring would show inside the body now that the clip can be larger than the box.
 panel.style.boxShadow='none'
 panel.style.clipPath='inset('+top.toFixed(1)+'px '+right.toFixed(1)+'px '+bottom.toFixed(1)+'px '+left.toFixed(1)+'px round '+Math.max(0,radius-e).toFixed(1)+'px)'
 const w=Math.max(0,Math.min(body.r,P.right)-Math.max(body.l,P.left)),h=Math.max(0,Math.min(body.b,P.bottom)-Math.max(body.t,P.top))
 const cover=w*h/(P.width*P.height)
 const reveal=state.closing?ease((cover-.62)/.34):ease((cover-.42)/.5)
 panel.style.setProperty('--reveal',reveal.toFixed(3))
 return reveal
}
function loop(panel,state){
 const engine=renderer()
 let last=performance.now()
 const tick=now=>{
  if(states.get(panel)!==state)return
  let dt=Math.min(.034,(now-last)/1000);last=now
  state.time+=dt
  const g=state.goal
  for(;dt>0;dt-=.004){
   const h=Math.min(.004,dt)
   for(const key of ['l','t','r','b'])step(state[key],g.rect[key],g.omega*g.speed[key],g.zeta,h)
   step(state.round,g.round,g.roundOmega,1,h)
   if(state.time>g.anchorDelay)step(state.blob,g.blob,g.blobOmega,1,h)
  }
  state.blob.x=Math.max(0,Math.min(1.08,state.blob.x))
  const reveal=draw(panel,state,engine)
  const err=Math.max(...['l','t','r','b'].map(k=>Math.abs(state[k].x-g.rect[k])))
  const calm=err<.4&&Math.max(...['l','t','r','b'].map(k=>Math.abs(state[k].v)))<8&&state.round.x<.01
  if(!state.closing){
   if(calm&&reveal>=1){
    // The panel now covers the body exactly. Park until it closes.
    state.parked=true;unclip(panel);engine?.draw(null)
    return
   }
  }else{
   if(state.end==null&&err<9&&state.time>g.anchorDelay+.05){state.end=state.time;state.hide?.cancel();state.hide=state.anchor?.animate([{opacity:0},{opacity:1}],{duration:120,fill:'forwards'})}
   if(state.end!=null&&state.time-state.end>=.12){cleanup(panel);panel.close();return}
  }
  state.frame=requestAnimationFrame(tick)
 }
 state.frame=requestAnimationFrame(tick)
}
function draw(panel,state,engine){
 const {l,t,r,b}=state,anchor=state.from,g=state.goal
 const w=Math.max(1,(r.x-l.x)/2),hgt=Math.max(1,(b.x-t.x)/2)
 const s=state.blob.x
 const pull=(1-s)*.3,bx=(l.x+r.x)/2,by=(t.x+b.x)/2
 const ax=anchor.left+anchor.width/2,ay=anchor.top+anchor.height/2
 const energy=Math.min(1,(Math.abs(l.v)+Math.abs(r.v)+Math.abs(t.v)+Math.abs(b.v))/6000)
 const br=Math.min(w,hgt,g.radius+(Math.min(w,hgt)-g.radius)*Math.max(0,Math.min(1,state.round.x)))
 const fade=state.end==null?1:Math.max(0,1-(state.time-state.end)/.12)
 const reveal=clip(panel,state,{l:l.x,t:t.x,r:r.x,b:b.x},br)
 if(state.end!=null)panel.style.opacity=fade.toFixed(3)
 if(engine&&!engine.lost)engine.draw({a:[ax+(bx-ax)*pull,ay+(by-ay)*pull,anchor.width/2*s,anchor.height/2*s],ar:state.fromRadius*s,b:[bx,by,w,hgt],br,k:state.k,alpha:fade*Math.min(1,state.time/.06+.35),energy})
 return reveal
}
function rectOf(r){return {l:r.left,t:r.top,r:r.right,b:r.bottom}}
function speeds(from,to){
 const dx=(to.l+to.r-from.l-from.r)/2,dy=(to.t+to.b-from.t-from.b)/2
 const pick=(d,forward)=>Math.abs(d)<3?1:(d>0)===forward?1.16:.88
 return {l:pick(dx,false),r:pick(dx,true),t:pick(dy,false),b:pick(dy,true)}
}
// show() must open the panel (showModal) and position it. The overlay enters
// the top layer first, so the panel always paints above it.
export function open(panel,anchor,show){
 cleanup(panel)
 // One overlay at a time: settle any other morph that is still running.
 for(const [other,s] of states){
  if(s.closing){cleanup(other);other.close()}
  else if(!s.parked){cancelAnimationFrame(s.frame);s.parked=true;unclip(other)}
 }
 const engine=still()?null:renderer()
 if(!engine){
  show()
  if(!still())panel.animate([{opacity:0},{opacity:1}],{duration:160,easing:'ease-out'})
  return
 }
 const shell=document.createElement('div')
 shell.className='liquidShell';shell.setAttribute('popover','manual');shell.setAttribute('aria-hidden','true')
 shell.append(engine.canvas)
 document.body.append(shell);shell.showPopover()
 show()
 const to=panel.getBoundingClientRect()
 let from=anchor?.getBoundingClientRect()
 const home=shown(from)
 if(!home)from=new DOMRect(to.left+to.width/2-28,to.top+to.height/2-16,56,32)
 // A small glyph still gives off a droplet of reasonable size.
 if(from.width<40||from.height<40){const w=Math.max(40,from.width),h=Math.max(40,from.height);from=new DOMRect(from.left+from.width/2-w/2,from.top+from.height/2-h/2,w,h)}
 const fromRadius=home?corner(anchor,from):16
 const start=rectOf(from),goal=rectOf(to)
 const state={shell,anchor,from,fromRadius,box:to,time:0,closing:false,parked:false,end:null,
  k:Math.min(64,Math.max(26,Math.hypot(to.left+to.width/2-from.left-from.width/2,to.top+to.height/2-from.top-from.height/2)*.12)),
  l:spring(start.l),t:spring(start.t),r:spring(start.r),b:spring(start.b),round:spring(1),blob:spring(1),
  goal:{rect:goal,radius:corner(panel,to),round:0,roundOmega:10,omega:20,zeta:.68,speed:speeds(start,goal),blob:0,blobOmega:15,anchorDelay:.03}}
 states.set(panel,state)
 if(!panel._liquid){panel._liquid=true;panel.addEventListener('close',()=>cleanup(panel))}
 panel.classList.add('morphing')
 draw(panel,state,engine)
 if(anchor)state.hide=anchor.animate([{opacity:1},{opacity:0}],{duration:90,fill:'forwards'})
 loop(panel,state)
}
// Pulls the body back into the control, from wherever it is, then closes.
export function close(panel,anchor){
 const state=states.get(panel)
 if(!state){
  if(!still()&&panel.animate){const a=panel.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards'});a.onfinish=()=>{a.cancel();panel.close()}}
  else panel.close()
  return
 }
 state.closing=true
 cancelAnimationFrame(state.frame)
 state.shell.append(renderer()?.canvas||document.createElement('canvas'))
 if(state.parked){
  const box=panel.getBoundingClientRect(),r=rectOf(box)
  for(const k of ['l','t','r','b']){state[k].x=r[k];state[k].v=0}
  state.box=box;state.parked=false
 }
 panel.classList.add('morphing')
 let to=anchor?.getBoundingClientRect()
 state.home=shown(to)
 if(!state.home){
  const cx=(state.l.x+state.r.x)/2,cy=(state.t.x+state.b.x)/2
  to=new DOMRect(cx-24,cy-14,48,28);state.anchor=null;state.hide?.cancel()
 }else{
  if(to.width<40||to.height<40){const w=Math.max(40,to.width),h=Math.max(40,to.height);to=new DOMRect(to.left+to.width/2-w/2,to.top+to.height/2-h/2,w,h)}
  state.from=to
 }
 const goal=rectOf(to),now={l:state.l.x,t:state.t.x,r:state.r.x,b:state.b.x}
 state.goal={rect:goal,radius:state.goal.radius,round:1,roundOmega:15,omega:24,zeta:.78,speed:speeds(now,goal),blob:state.home?1:0,blobOmega:17,anchorDelay:state.time+.06}
 loop(panel,state)
}
// Compile the morph shader while the page is idle, after the intro, so the
// first menu or dialog does not pay for it.
setTimeout(()=>(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>{if(!still())renderer()?.draw(null)},{timeout:2000}),4200)
