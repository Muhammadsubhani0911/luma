import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import data from './chair.glb'
let chair
export const ready=new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'').then(a=>{chair=a.scene;chair.updateMatrixWorld()})
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
function art(c,w,h,title){
 c.fillStyle='#1d1e22';c.fillRect(0,0,w,h)
 const glow=c.createLinearGradient(0,0,w,h)
 glow.addColorStop(0,'#e33e18');glow.addColorStop(.55,'#ff773d');glow.addColorStop(1,'#ef4d26');c.fillStyle=glow;c.fillRect(10,10,w-20,h-20)
 c.textAlign='center';c.fillStyle='#211d1a';c.font='800 64px M';c.fillText('LUMA',w/2,150)
 c.font='800 165px M';c.fillText(title,w/2,400,w*.92)
}
let render
export function theatre(stage,items,t,choose,tip){
 if(!chair)throw Error('Model loading')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.06,240)
 if(!render){render=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});render.setPixelRatio(Math.min(devicePixelRatio,1.7))}
 let canvas=render.domElement;stage.append(canvas)
 const orbit=new OrbitControls(cam,canvas);orbit.minPolarAngle=.15;orbit.maxPolarAngle=1.54;orbit.minDistance=1;orbit.maxDistance=115;orbit.enablePan=true;orbit.zoomSpeed=.75
 let frame=0
 function draw(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;render.render(scene,cam)})
 }
 orbit.addEventListener('change',draw)
 scene.background=new T.Color(0x030806);scene.fog=new T.FogExp2(0x02130b,.005)
 const vec=(x,y,z)=>new T.Vector3(x,y,z),col=x=>new T.Color(x)
 function add(obj,x=0,y=0,z=0){obj.position.set(x,y,z);scene.add(obj);return obj}
 const basic=(color)=>new T.MeshBasicMaterial({color}),mat=(color)=>new T.MeshStandardMaterial({color,roughness:.74})
 function box(w,h,d,x,y,z,m){return add(new T.Mesh(new T.BoxGeometry(w,h,d),typeof m=='object'?m:mat(m)),x,y,z)}
 const count=t.rows.length,width=Math.max(...t.rows.map(r=>r[1].length)),wide=width*1.095,scale=Math.max(.86,Math.min(1.7,wide/17)),sw=Math.max(14,wide*.98),sh=Math.min(sw*.34,8.4),z0=-3.4*scale,wall=Math.max(wide/2+2.5,sw/2+1.6),rowGap=1.56
 const led=basic(0xff663b),lit=basic(0xeaffbf),dark=mat(0x0c1817)
 const light=add(new T.HemisphereLight(0xfffaf5,0x362221,1.33))
 add(new T.DirectionalLight(0xf4f8ee,2.05),-6,11,-5)
 add(new T.DirectionalLight(0xc2dce3,1.28),5,6,6)
 add(new T.DirectionalLight(0xff7346,1.1),0,2,-8)
 const smat=new T.MeshBasicMaterial({map:texture(2048,660,(c,w,h)=>art(c,w,h,t.title)),side:T.DoubleSide})
 let sg=new T.PlaneGeometry(sw,sh,64,1),pos=sg.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.pow(pos.getX(i)/(sw*.5),2)*.68)
 const screen=add(new T.Mesh(sg,smat),0,sh/2+.82,z0);screen.rotation.x=-.14
 box(wall*2,20,1,0,6,z0-1.45,0x020605)
 box(wall*2,.3,count*rowGap+15,0,-.25,count*rowGap/2-1,0x020605)
 box(sw*.96,.045,.07,0,.22,z0+.88,led)
 const glow=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ff994a');g.addColorStop(.23,'#ff592488');g.addColorStop(1,'#f5420000');c.fillStyle=g;c.fillRect(0,0,128,128)})
 function haze(x,y,z,w,h,op){let sprite=add(new T.Sprite(new T.SpriteMaterial({map:glow,opacity:op,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);sprite.scale.set(w,h,1)}
 haze(0,.35,z0+1,sw*1.4,2,.47)
 for(let sign of [-1,1]){
 for(let k=0;k<Math.ceil((count*rowGap-z0+6)/2.6);k++){
 let z=z0+k*2.6,y=Math.max(0,(z-1)*.22)
 box(.5,19,2.55,sign*(wall+.36),7,z,0x231d1c);box(.26,17,.095,sign*wall,6,z-1.08,dark)
 box(.09,4.2,.05,sign*(wall-.13),y+2.7,z-1.08,led)
 haze(sign*(wall-.15),y+2.7,z-1.08,1.9,7,.5)
 }
 add(new T.PointLight(0xff5726,19,8),sign*(wall-1),1.3,z0+1.2)
 }
 const contact=texture(128,128,c=>{let g=c.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#000');g.addColorStop(.5,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const shadows=add(new T.InstancedMesh(new T.PlaneGeometry(1.82,1.65),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}),items.length))
 box(wall*2,(count-1)*.34+.1,5,0,(count-1)*.17-.065,(count-1)*rowGap+3.25,0x020705)
 let rows=t.rows.map(([name,r],j)=>{
 let y=j*.34,z=j*rowGap
 box(wall*2,.44,rowGap,0,y-.22,z,0x040a09)
 for(let sign of [-1,1]){
 let edge=sign*(wide/2+1.07)
 box(1.45,.04,.055,edge,y+.021,z-.72,led)
 box(.14,.042,.058,edge+sign*.65,y+.025,z-.72,lit)
 haze(edge,y+.03,z-.7,1.8,.42,.54)
 let label=texture(96,96,c=>{c.fillStyle='#ffeabc';c.font='700 62px Arial';c.textAlign='center';c.fillText(name,48,70)})
 let tag=add(new T.Sprite(new T.SpriteMaterial({map:label,transparent:true,depthWrite:false})),sign*(wide/2+.93),y+.4,z+.32);tag.scale.set(.69,.69,.69)
 }
 return {y,z}
 })
 const matrix=new T.Matrix4(),sc=new T.Vector3(1,1,1),q=new T.Quaternion(),up=vec(0,1,0)
 items.forEach((s,i)=>{
 let arr=t.rows[s.j][1],x=(s.i-(arr.length-1)/2)*1.095
 s.loc=vec(x,rows[s.j].y,rows[s.j].z+.18-.32*(x/wide*2)**2);s.index=i;shadows.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,s.loc.y+.011,s.loc.z))})
 const parts=[]
 chair.traverse(o=>{
 if(!o.isMesh)return
 let m=new T.InstancedMesh(o.geometry,mat(0xffffff),items.length)
 let fabric=['back','pillow','cushion'].includes(o.name)
 items.forEach((s,i)=>{q.setFromAxisAngle(up,Math.PI+s.loc.x/wide*.135);matrix.compose(s.loc,q,sc).multiply(o.matrixWorld);m.setMatrixAt(i,matrix)})
 parts.push({m,fabric,pad:o.name.startsWith('pad')});add(m)
 })
 let selected=[],hover=-1
 function paint(picks){
 selected=picks
 for(let {m,fabric,pad} of parts){
 items.forEach((s,i)=>{
 let sel=selected.includes(s),v=sel?0xffc947:s.ok?0xff5124:0x394345
 let color=col(fabric?v:pad?(sel?0xbb7219:s.ok?0x882d12:0x222c2b):0x0a1310)
 if(i==hover&&s.ok)color.lerp(col(0xffffff),.31)
 m.setColorAt(i,color)})
 m.instanceColor.needsUpdate=true
 }
 draw()
 }
 let pov=false,flight=0
 function fly(pos,aim,duration=0){
  cancelAnimationFrame(flight)
  const origin=cam.position.clone(),from=orbit.target.clone(),begin=performance.now()
  function tick(now){
   const f=!duration||document.documentElement.classList.contains('still')?1:Math.min(1,(now-begin)/duration)
   const k=f*f*f*(10+f*(-15+6*f))
   cam.position.lerpVectors(origin,pos,k)
   orbit.target.lerpVectors(from,aim,k)
   cam.lookAt(orbit.target)
   if(f<1)flight=requestAnimationFrame(tick)
   else if(!pov)orbit.update()
   draw()
  }
  tick(begin)
 }
 orbit.addEventListener('start',()=>cancelAnimationFrame(flight))
 function home(duration=0){
 pov=false;orbit.enabled=true;orbit.maxPolarAngle=1.54
 const centre=vec(0,(count-1)*.17+1.4,((count-1)*rowGap+z0)/2-.25)
 const angle=.71,dir=vec(0,Math.sin(angle),Math.cos(angle)),vert=vec(0,dir.z,-dir.y)
 let tan=Math.tan(cam.fov*Math.PI/360),dist=1
 for(let p of [vec(sw/2,sh+.7,z0),vec(wide/2+1.7,1.25,0),vec(wide/2+1.5,(count-1)*.34,(count-1)*rowGap+.7),vec(wide/2+1.5,(count-1)*.34+1.27,(count-1)*rowGap+.62)]){
 let delta=p.clone().sub(centre);dist=Math.max(dist,delta.dot(dir)+Math.max(Math.abs(delta.dot(vert))/.79,Math.abs(delta.x)/cam.aspect/.95)/tan)}
 fly(centre.clone().addScaledVector(dir,dist),centre,duration)
 }
 function resize(){let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();render.setSize(w,h);home()}
 let obs=new ResizeObserver(resize);obs.observe(stage);resize()
 let ray=new T.Raycaster(),pt=new T.Vector2(),start
 function hit(e){
 let b=canvas.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2)
 ray.setFromCamera(pt,cam)
 return items[ray.intersectObjects(parts.filter(p=>p.fabric).map(p=>p.m),false)[0]?.instanceId]}
 canvas.onpointerdown=e=>start=[e.clientX,e.clientY]
 canvas.onpointerup=e=>{if(!pov&&start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<5)choose(hit(e));start=null}
 canvas.onpointermove=e=>{
 if(e.buttons||pov){tip.hidden=true;return}
 let s=hit(e);canvas.style.cursor=s?.ok?'pointer':'grab'
 if(hover!=(s?.index??-1)){hover=s?.index??-1;paint(selected)}
 tip.hidden=!s
 if(s){tip.textContent=s.key+'  ·  '+(s.ok?(s.tier||'')+(s.price!=null?'  PKR '+s.price:''):'Taken');tip.style.left=Math.min(stage.clientWidth-100,Math.max(100,e.offsetX))+'px';tip.style.top=Math.max(50,e.offsetY)+'px'}
 }
 canvas.onpointerleave=()=>{tip.hidden=true;hover=-1;paint(selected)}
 return {paint,zoom(f){if(!f||pov)return home(pov?930:530);const v=cam.position.clone().sub(orbit.target);v.setLength(Math.max(1,Math.min(115,v.length()/f)));fly(v.add(orbit.target),orbit.target.clone(),310)},
 view(s){if(pov)return home(930);pov=true;orbit.enabled=false;tip.hidden=true;fly(s.loc.clone().add(vec(0,1.34,-.17)),screen.position.clone(),1050)},
 dispose(){cancelAnimationFrame(flight);cancelAnimationFrame(frame);obs.disconnect();orbit.dispose();scene.traverse(o=>{if(!o.isInstancedMesh||o===shadows)o.geometry?.dispose();else o.dispose();o.material?.map?.dispose();o.material?.dispose()});canvas.onpointermove=canvas.onpointerleave=canvas.onpointerup=canvas.onpointerdown=null}}
}
