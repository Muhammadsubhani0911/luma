let theatre
async function prepareHall(){
 if(theatre)return
 const hall=await import('./hall.js')
 await hall.ready
 theatre=hall.theatre
}
import seed from './seed.json'
import covers from './covers.json'
import {openLuma} from './opening.js'
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const motion=()=>document.documentElement.classList.toggle('still',reduced.matches)
motion();reduced.onchange=motion
function enter(node,offset=9){
 if(reduced.matches)return
 node.animate([{opacity:.1,transform:'translateY('+offset+'px)'},{opacity:1,transform:'none'}],{duration:310,easing:'cubic-bezier(.2,.81,.24,1)'})
}
const paths={search:'M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0Zm-2 5 6 6',refresh:'M20 11a8 8 0 1 0-1 5M20 4v7h-7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 16v-5m0-4v.3',prev:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',filter:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',x:'M6 6l12 12M18 6 6 18',plus:'M4 12h16M12 4v16',minus:'M4 12h16',external:'M5 19 19 5H7m12 0v12',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',sort:'M8 4v16m-4-4 4 4 4-4M16 20V4l4 4'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
all('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
import {reveal,syncMenus,beside} from './surfaces.js'
$('sources').onclick=$('issues').onclick=$('info').onclick=e=>{const b=e.currentTarget;reveal($('about'),b,()=>beside($('about'),b))}
const local=location.protocol==='file:',host='http://127.0.0.1:48736/'
async function get(route,id='',fresh=false,params={}){
 // The film lets a service with no memory of this list rebuild its showings.
 if(route==='price'||route==='map')params={film:movie.key,...params}
 const resp=await fetch('/'+route+'?'+new URLSearchParams({id,...params})+(fresh?'&fresh=1':''),{headers:{'X-Luma':'1'},signal:AbortSignal.timeout(100000)})
 if(!resp.ok)throw Error('Unavailable')
 return resp.json()
}
const read=k=>{try{return localStorage.getItem('luma-'+k)}catch{}}
const save=(k,v)=>{try{localStorage.setItem('luma-'+k,v)}catch{}}
const pkTime=epoch=>new Date(epoch*1000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Karachi'})
const num=n=>numeric.format(n), day=r=>r.start.slice(0,10)
const dates=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'})
const weekdays=new Intl.DateTimeFormat('en-GB',{weekday:'short'})
const hours=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit'})
const cal=d=>dates.format(new Date(d+'T12:00:00'))
const weekday=d=>weekdays.format(new Date(d+'T12:00:00'))
const hour=r=>hours.format(new Date(r.start))
const when=r=>weekday(day(r))+' '+cal(day(r))
const now=()=>Date.now()/1000
// Fan the most widely listed films out on both sides of the opening title.
function fan(items){
 return [items[0],...items.filter((_,i)=>i%2===1),...items.filter((_,i)=>i&&i%2===0).reverse()]
}
let films=fan(seed.items), movie=films.find(f=>f.key===read('film'))||films[0]
let catalogAt=0,checked=0,issues=[],screenings=[],visible=[],current='',date='',rev=0,busy=false,failed=false
let preferred=read('city')??'Lahore'
const thumbnails=new Map()
function coverUrl(source){
 if(!covers[source])return source
 if(!thumbnails.has(source)){
  const base64=covers[source]
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(base64)
  else{
   const raw=atob(base64)
   bytes=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  thumbnails.set(source,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})))
 }
 return thumbnails.get(source)
}
const poster=(f,lazy=true)=>{
 const source=f.poster||seed.items.find(s=>s.key===f.key)?.poster
 const url=coverUrl(source)
 return /^https:\/\//i.test(source)?'<img draggable="false" decoding="async" alt="" referrerpolicy="no-referrer" loading="'+(lazy?'lazy':'eager')+'" fetchpriority="'+(f===movie?'high':'auto')+'" src="'+esc(url)+'">':''
}
document.addEventListener('load',e=>{if(e.target.tagName==='IMG')e.target.classList.add('ready')},true)
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true)
const reel=$('reel')
import {slider} from './slider.js'
const setReel=slider(reel,reduced,i=>chooseFilm(films[i]),(el,i)=>{
 el.insertAdjacentHTML('beforeend',poster(films[i]))
})
function buildReel(){setReel(films,films.indexOf(movie),true)}
function place(){setReel(films,films.indexOf(movie),false)}
let delay
function chooseFilm(f){
 if(!f||f===movie)return
 clearTimeout(delay);rev++;busy=false;movie=f;save('film',f.key)
 place()
 date='';screenings=[];checked=0;current='';failed=false;issues=catalogIssues;report()
 listingFilters();draw();loading(true)
 if(!local)delay=setTimeout(()=>load(),225)
 else loading(false)
}
function step(d){chooseFilm(films[(films.indexOf(movie)+d+films.length)%films.length])}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
$('logo').onclick=()=>{chooseFilm(films[0]);window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})}
import {filmSearch} from './find.js'
let matchIndex=0,results=[],searchList
const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
function search(){
 const typed=$('query').value.trim(),query=norm(typed),lower=typed.toLowerCase()
 matchIndex=0;results=[]
 if(searchList!==films){
  searchList=films
  $('query').placeholder='Search '+films.length+' films'
  $('matches').innerHTML=films.map((f,i)=>{
   const meta=[f.genre,f.duration,f.rating].filter(Boolean).join(' · ')||(f.advance?'Advance booking':'Now showing')
   const where=f.venues?f.venues+(f.venues===1?' cinema':' cinemas'):''
   return '<button data-i="'+i+'"><span class="art">'+(poster(f)||'<span>'+esc(f.title.slice(0,1))+'</span>')+'</span><span class="info"><b></b><small>'+esc(meta)+'</small></span>'
    +(f.advance?'<span class="tag">Advance</span>':'')+(where?'<span class="where">'+where+'</span>':'')+icon('next')+'</button>'
  }).join('')+'<p class="none"></p>'
 }
 const children=$('matches').children
 films.forEach((f,i)=>{
  const b=children[i]
  b.hidden=!norm(f.title).includes(query)
  b.className=!b.hidden&&!results.length?'on':''
  if(b.hidden)return
  b.dataset.i=results.length;results.push(f)
  // Mark the typed text in the title when it appears there literally.
  const at=lower?f.title.toLowerCase().indexOf(lower):-1
  b.querySelector('b').innerHTML=at<0?esc(f.title):esc(f.title.slice(0,at))+'<mark>'+esc(f.title.slice(at,at+lower.length))+'</mark>'+esc(f.title.slice(at+lower.length))
 })
 const none=$('matches').lastElementChild
 none.hidden=!!results.length
 none.textContent='No films match “'+typed+'”'
 $('found').textContent=!results.length?'':typed?results.length+(results.length===1?' film':' films'):'All films · '+results.length
 $('matches').scrollTop=0
}
const closePicker=filmSearch(reduced,search)
$('query').oninput=search
function pick(i){if(results[i]){closePicker();chooseFilm(results[i])}}
$('matches').onclick=e=>pick(e.target.closest('button')?.dataset.i)
$('query').onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();closePicker();return}
 if(e.key==='Enter')return pick(matchIndex)
 if(!['ArrowUp','ArrowDown'].includes(e.key)||!results.length)return
 e.preventDefault()
 const bs=all('#matches button:not([hidden])')
 bs[matchIndex].className='';matchIndex=(matchIndex+results.length+(e.key==='ArrowUp'?-1:1))%results.length
 bs[matchIndex].className='on';bs[matchIndex].scrollIntoView({block:'nearest'})
}

const fields={city:'All cities',venue:'All cinemas',lang:'All languages',fmt:'All formats'}
const mapped=r=>r.source==='cinepax',priced=r=>mapped(r)||r.source==='vista'
function options(k,vals,selected){
 $(k).replaceChildren(new Option(fields[k],''),...vals.map(v=>new Option(v,v)))
 $(k).value=vals.includes(selected)?selected:''
}
const uniq=(arr,k)=>[...new Set(arr.map(i=>i[k]).filter(Boolean))].sort()
function listingFilters(){
 options('city',uniq(screenings,'city'),preferred)
 const group=screenings.filter(r=>!$('city').value||r.city===$('city').value)
 for(const k of ['venue','lang','fmt'])options(k,uniq(group,k),$(k).value)
 const dates=[...new Set(group.map(day))].sort()
 if(!dates.includes(date))date=''
 const x=$('days').childElementCount?$('days').scrollLeft:0
 $('days').innerHTML=dates.length?['',...dates].map(d=>'<button data-day="'+esc(d)+'" aria-pressed="'+(date===d)+'" class="'+(date===d?'active':'')+'"><small>'+(d?weekday(d):'All')+'</small>'+(d?cal(d):'Dates')+'</button>').join(''):''
 if(x)$('days').scrollLeft=x
}
$('days').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 date=b.dataset.day;listingFilters();draw()
 const strip=$('days'),btn=strip.querySelector('.active')
 strip.scrollTo({left:btn.offsetLeft-(strip.clientWidth-btn.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
}
$('city').onchange=()=>{preferred=$('city').value;save('city',preferred);$('venue').value='';listingFilters();draw()}
$('city').parentElement.onclick=e=>{if(!e.target.closest('button'))$('cityChoice').click()}
$('filter').onclick=()=>{
 const panel=$('options');panel.hidden=!panel.hidden;$('filter').setAttribute('aria-expanded',!panel.hidden)
 if(!panel.hidden)enter(panel,-6)
}
$('options').onchange=()=>draw()
$('reset').onclick=()=>{
 for(const s of all('#options select'))s.selectedIndex=0
 date='';preferred='';save('city','');listingFilters();draw()
}
const prices=new Map()
const values=r=>Object.values(prices.get(r.id)?.prices||{}).filter(Number.isFinite)
const low=r=>values(r).length?Math.min(...values(r)):null
function range(r){
 const v=values(r)
 if(!v.length)return !priced(r)||prices.has(r.id)?'—':'…'
 const a=Math.min(...v),b=Math.max(...v)
 return num(a)+(b===a?'':'–'+num(b))
}
function tiers(r){return Object.entries(prices.get(r.id)?.prices||{}).map(([k,v])=>k+' '+num(v)).join(' · ')}
const columns=all('th').slice(0,5), labels=columns.map(c=>c.textContent)
let col=0,dir=1
function sortBy(c,d){col=c;dir=d;draw()}
columns.forEach((h,i)=>{
 h.onclick=()=>sortBy(i,col===i?-dir:i===4?-1:1)
 for(let d of [1,-1])$('sort').add(new Option(labels[i]+(d===1?' ↑':' ↓'),i+','+d))
})
$('sort').onchange=()=>sortBy(...$('sort').value.split(',').map(Number))
const field=r=>col===0?r.start:col===1?r.venue:col===2?r.fmt+' '+r.lang:col===3?low(r):r.left
function order(a,b){
 let x=field(a),y=field(b)
 return (x==null||y==null?Number(x==null)-Number(y==null):dir*(x<y?-1:x>y?1:0))||a.start.localeCompare(b.start)
}
let activePrices=0,observer,manualAt=0
const queue=new Set(),pending=new Set()
function pump(){
 if(activePrices>=2||!queue.size||document.hidden)return
 const tr=queue.values().next().value;queue.delete(tr)
 const id=tr.dataset.id
 if(tr.isConnected&&!pending.has(id)){
  const cached=prices.get(id)
  if(!cached||cached.at<Math.max(now()-360,manualAt)){
   activePrices++;pending.add(id)
   get('price',id,manualAt>now()-60).catch(()=>({at:now()-325,prices:{}})).then(data=>{
    if(!prices.has(id)||prices.get(id).at<data.at)prices.set(id,data)
    const row=$('rows').querySelector('[data-id="'+id+'"]')
    if(row){row.cells[3].textContent=range({id,source:'vista'});row.cells[3].title=tiers({id})}
   }).finally(()=>{pending.delete(id);activePrices--;pump()})
  }
 }
 pump()
}
function draw(keep=false){
 const avail=$('availability').selectedIndex
 const n=all('#options select').filter(s=>s.selectedIndex>0).length
 $('nf').textContent=n||'';$('filter').classList.toggle('active',n>0)
 const filters=Object.keys(fields).map(k=>[k,$(k).value]).filter(([,v])=>v)
 visible=screenings.filter(r=>(!date||day(r)===date)&&filters.every(([k,v])=>v===r[k])&&(!avail||(avail===1?r.left>0:mapped(r)))).sort(order)
 columns.forEach((th,i)=>{
  if(i===col)th.setAttribute('aria-sort',dir===1?'ascending':'descending')
  else th.removeAttribute('aria-sort')
  th.innerHTML='<button>'+labels[i]+icon(i===col?(dir===1?'up':'down'):'sort')+'</button>'
 })
 $('sort').value=col+','+dir
 syncMenus()
 const box=$('box'),scroll=keep?box.scrollTop:0
 $('box').hidden=$('csv').disabled=!visible.length
 $('empty').hidden=!!visible.length
 const cinemas=uniq(visible,'venue').length
 $('count').textContent=checked||screenings.length?num(visible.length)+' show'+(visible.length===1?'':'s')+' · '+cinemas+' cinema'+(cinemas===1?'':'s')+(col===3?' · Loaded prices first. Sort again to update.':''):''
 if(!visible.length){
  if(!checked&&!screenings.length)$('empty').textContent=local?'Open Start Luma.cmd in this folder to load live shows.':failed?'Couldn’t reach the cinema service. Open Start Luma.cmd and refresh.':'Checking cinema schedules…'
  else $('empty').innerHTML=screenings.length?'No screenings match these filters.<button>Show all screenings</button>':'No upcoming shows found for this film.<button>Choose another film</button>'
  const b=$('empty').querySelector('button')
  if(b)b.onclick=()=>$(screenings.length?'reset':'find').click()
 }
 if(!keep||!visible.some(r=>r.id===current))current=visible[0]?.id||''
 showRows(keep,scroll)
}
const numeric=new Intl.NumberFormat('en-US')
const tableBox=$('box'),tbody=$('rows'),mobile=matchMedia('(max-width:760px)')
let first=0,last=0,unit=74,frame=0
const windowSize=()=>Math.max(26,Math.ceil(innerHeight*.67/unit)+20)
const span=(n)=>Math.min(visible.length,Math.max(0,n))
function windowRows(index,force=false){
 const limit=windowSize(),start=Math.max(0,Math.min(visible.length-limit,index-10)),end=span(start+limit)
 if(!force&&start===first&&end===last)return
 const anchor=!force&&index>=first&&index<last?tbody.children[index-first]:null
 const top=anchor?.getBoundingClientRect().top
 const kept=new Map()
 if(!force){
  for(const tr of [...tbody.children]){
   const i=+tr.dataset.i
   if(i>=start&&i<end)kept.set(i,tr)
   else{queue.delete(tr);observer.unobserve(tr);tr.remove()}
  }
 }else tbody.replaceChildren()
 function add(a,b,before){
  if(a>=b)return
  tbody.insertAdjacentHTML(before?'afterbegin':'beforeend',visible.slice(a,b).map((r,j)=>makeRow(r,a+j)).join(''))
 }
 if(!kept.size)add(start,end,false)
 else{add(start,first,true);add(last,end,false)}
 first=start;last=end
 $('beforeRows').style.height=(first*unit)+'px'
 $('afterRows').style.height=((visible.length-last)*unit)+'px'
 for(let i=start;i<end;i++)if(!kept.has(i)&&priced(visible[i]))observer.observe(tbody.children[i-start])
 if(anchor?.isConnected){
  const delta=anchor.getBoundingClientRect().top-top
  if(Math.abs(delta)>.5)tableBox.scrollTop+=delta
 }
}
function syncWindow(){
 frame=0
 if(!visible.length)return
 const scroll=tableBox.scrollTop
 const offset=scroll-first*unit
 const near=offset>=0&&offset<tbody.offsetHeight
 let index=span(Math.floor(scroll/unit))
 if(near){
  const y=tbody.getBoundingClientRect().top+offset
  index=first
  while(index+1<last&&tbody.children[index-first].getBoundingClientRect().bottom<=y)index++
 }
 if((first>0&&index-first<5)||(last<visible.length&&last-index<Math.ceil(tableBox.clientHeight/unit)+4))windowRows(index)
}
tableBox.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(syncWindow)},{passive:true})
window.addEventListener('resize',()=>{
 if(!visible.length)return
 const index=Math.floor(tableBox.scrollTop/unit)
 unit=mobile.matches?151:74
 windowRows(index);tableBox.scrollTop=index*unit
})
function makeRow(r,i){
 return '<tr data-i="'+i+'" aria-rowindex="'+(i+2)+'" data-id="'+esc(r.id)+'" '+(current===r.id?'aria-current="true"':'')+'><td>'+hour(r)+'<small>'+when(r)+'</small></td><td>'+esc(r.venue)+'<small>'+esc([r.city,r.screen,r.note].filter(Boolean).join(' · '))+'</small></td><td>'+esc(r.fmt)+'<small>'+esc(r.lang)+'</small></td><td title="'+esc(tiers(r))+'">'+range(r)+'</td><td>'+(r.left==null?'—':r.left===0?'0':'<b>'+num(r.left)+'</b>')+'</td><td><button class="action row" aria-label="Details for '+esc(r.venue)+' '+when(r)+' '+hour(r)+'">'+(mapped(r)?'View seats':'Details')+icon('next')+'</button></td></tr>'
}
function showRows(keep,scroll){
 unit=mobile.matches?151:74
 observer?.disconnect();queue.clear()
 observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting&&target.isConnected)queue.add(target);else queue.delete(target)
  pump()
 })
 tbody.parentElement.setAttribute('aria-rowcount',visible.length+1)
 windowRows(keep?Math.floor(scroll/unit):0,true)
 if(visible.length)tableBox.scrollTop=keep?scroll:0
 if(!keep&&visible.length&&!reduced.matches){
  enter(tableBox,6)
  for(const [i,tr] of Array.from(tbody.children).slice(0,7).entries()){
   tr.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:310,delay:i*28,fill:'backwards',easing:'cubic-bezier(.2,.85,.25,1)'})
  }
  for(const [i,d] of all('#days button').slice(0,17).entries()){
   d.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*17,fill:'backwards',easing:'ease-out'})
  }
 }
}
function selectRow(i,show=true){
 if(!visible[i])return
 if(i<first||i>=last)windowRows(i)
 const tr=tbody.children[i-first]
 tbody.querySelector('[aria-current]')?.removeAttribute('aria-current')
 tr.setAttribute('aria-current','true');current=tr.dataset.id
 if(show)tr.scrollIntoView({block:'nearest',behavior:'instant'})
}
tbody.onclick=e=>{
 const tr=e.target.closest('tr')
 if(tr){const i=+tr.dataset.i;selectRow(i,false);details(visible[i])}
}
tbody.onfocusin=e=>selectRow(+e.target.closest('tr').dataset.i,false)
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return
 const k=e.key
 if(k==='/'){e.preventDefault();$('find').click();return}
 if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();step(k==='ArrowLeft'?-1:1);return}
 if(!current)return
 const i=visible.findIndex(r=>r.id===current),last=visible.length-1
 if(['ArrowDown','ArrowUp','Home','End'].includes(k)){
  e.preventDefault();e.target.blur?.()
  selectRow(k==='Home'?0:k==='End'?last:Math.max(0,Math.min(last,i+(k==='ArrowDown'?1:-1))))
 }else if(k==='Enter'&&!e.target.closest('button,a')){e.preventDefault();details(visible[i])}
})
$('csv').onclick=()=>{
 const field=v=>'"'+String(v??'').replace(/^\s*[=+\-@]/,"'$&").replaceAll('"','""')+'"'
 const data=[['Film','Start PKT','City','Cinema','Screen','Format','Language','Seats left','Loaded prices PKR','Cinema URL','Notes'],...visible.map(r=>[movie.title,r.start,r.city,r.venue,r.screen,r.fmt,r.lang,r.left,tiers(r),r.link,r.note])]
 const url=URL.createObjectURL(new Blob(['\ufeff',data.map(row=>row.map(field).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='Luma-'+movie.key+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}

const tickets=$('tickets'),stage=$('stage')
let token=0,model=null,seats=[],chosen=[],layout=null,flat=false,pov=false
function clearStage(){
 model?.dispose();model=null;pov=false
 stage.replaceChildren();$('tip').hidden=$('tools').hidden=$('legend').hidden=true
}
tickets.onclose=()=>{token++;clearStage()}
function resetView(){model?.zoom(0);pov=false;paint()}
function paint(){
 model?.paint(chosen)
 for(const b of stage.querySelectorAll('[data-seat]')){
  const on=chosen.includes(seats[b.dataset.seat]);b.classList.toggle('pick',on);b.setAttribute('aria-pressed',on)
 }
 $('picks').innerHTML=chosen.map((s,i)=>'<button data-index="'+i+'" title="Remove seat">'+esc(s.key)+' ×</button>').join('')
 const cost=chosen.reduce((sum,s)=>sum+s.price,0)
 $('total').textContent=!chosen.length?'':chosen.length+' seat'+(chosen.length===1?'':'s')+(Number.isFinite(cost)?' · PKR '+num(cost):'')
 $('eye').hidden=!model||!chosen.length
 $('eye').textContent=pov?'Back to room':'View from seat'
}
function toggle(s){
 if(!s?.ok)return
 if(pov){pov=false;model.zoom(0)}
 chosen=chosen.includes(s)?chosen.filter(t=>t!==s):[...chosen,s]
 paint()
}
$('picks').onclick=e=>toggle(chosen[e.target.dataset.index])
$('eye').onclick=()=>{model.view(chosen.at(-1));pov=!pov;paint()}
$('home').onclick=resetView
$('zoomIn').onclick=()=>{if(pov)resetView();else model.zoom(1.25)}
$('zoomOut').onclick=()=>{if(pov)resetView();else model.zoom(.8)}
$('mode').onclick=()=>{flat=!flat;renderMap()}
stage.onclick=e=>{if(e.target.dataset.seat!=null)toggle(seats[e.target.dataset.seat])}
function renderMap(){
 clearStage()
 tickets.classList.add('mapped')
 if(!flat){
  try{model=theatre(stage,seats,layout,toggle,$('tip'))}
  catch{flat=true;stage.replaceChildren()}
 }
 if(flat){
  const width=Math.max(...layout.rows.map(([,r])=>r.length))
  const size=Math.min(34,Math.max(20,Math.floor((stage.clientWidth-60)/(width+1))-3))
  let i=0
  stage.innerHTML='<div class="plan" style="--s:'+size+'px"><div><div class="screen">Screen</div>'+layout.rows.map(([label,row])=>'<div class="row"><b>'+esc(label)+'</b>'+row.map(()=>{
   const s=seats[i++]
   return '<button data-seat="'+(i-1)+'" '+(s.ok?'':'disabled')+' aria-label="'+esc(s.key)+'" title="'+esc(s.key+' '+(s.ok?s.tier||'':'Taken'))+'">'+esc(s.number)+'</button>'
  }).join('')+'</div>').join('')+'</div></div>'
 }
 $('tools').hidden=$('legend').hidden=false
 for(const k of ['home','zoomIn','zoomOut'])$(k).hidden=flat
 $('mode').textContent=flat?'3D view':'Seat map';paint()
}
async function details(r,fresh=false){
 const id=++token,old=fresh?chosen.map(s=>s.key):[]
 clearStage();chosen=[];paint();tickets.classList.remove('mapped')
 $('movie').textContent=movie.title
 $('when').textContent=[r.venue,r.city,r.screen,when(r),hour(r),r.fmt,r.lang,r.note].filter(Boolean).join(' · ')
 $('summary').textContent=r.left==null?'Availability at cinema':num(r.left)+' seats left on schedule'
 $('rates').textContent=tiers(r)?'PKR '+tiers(r):''
 $('book').href=r.link
 $('recheck').onclick=()=>details(r,true)
 $('recheck').hidden=!priced(r)
 $('recheck').disabled=true;$('recheck').classList.add('checking')
 if(!tickets.open)reveal(tickets,$('rows').querySelector('[aria-current] button'))
 stage.textContent=priced(r)?mapped(r)?'Checking the seating plan…':'Checking ticket prices…':'Open the cinema site to check seats and prices.'
 if(!priced(r))return
 try{
  const [data]=await Promise.all([get(mapped(r)?'map':'price',r.id,fresh),mapped(r)?prepareHall().catch(()=>{}):null])
  if(id!==token)return
  prices.set(r.id,data)
  const tr=$('rows').querySelector('[data-id="'+r.id+'"]')
  if(tr){tr.cells[3].textContent=range(r);tr.cells[3].title=tiers(r)}
  $('rates').textContent=tiers(r)?'PKR '+tiers(r):'Check prices at the cinema.'
  if(!data.rows?.length){
   // Cinepax only returns a seat plan after it agrees to hold a ticket category.
   stage.textContent=data.refused?'Cinepax’s booking system isn’t returning seat plans right now'+(data.refused==='SeatsUnavailable'?' (it reports no seats can be held)':'')+'. Seat counts above come from its schedule. Try Recheck in a minute, or open the cinema site.':'Open the cinema site to choose seats.'
   return
  }
  layout={...r,title:movie.title,rows:data.rows}
  seats=data.rows.flatMap(([name,row],j)=>row.map(([number,ok,idx,col],i)=>({key:name+'-'+number,number,r:name,j,i,col,ok,price:Object.values(data.prices)[idx],tier:Object.keys(data.prices)[idx]})))
  chosen=seats.filter(s=>s.ok&&old.includes(s.key))
  $('summary').textContent=seats.filter(s=>s.ok).length+' of '+seats.length+' mapped seats available · '+pkTime(data.at)+' PKT'
  if(chosen.length<old.length)$('rates').textContent+=' · Unavailable selections removed'
  renderMap()
 }catch{if(id===token)stage.textContent='Couldn’t check this screening. Retry or open the cinema site.'}
 finally{if(id===token){$('recheck').disabled=false;$('recheck').classList.remove('checking')}}
}
function loading(on){
 $('sync').classList.toggle('busy',on);$('loading').hidden=!on
 $('updated').textContent=local?'Start Luma.cmd':on?'Checking…':failed?'Refresh failed':checked?'Updated '+pkTime(checked):'Refresh'
}
function report(){
 $('issues').hidden=!issues.length&&!failed
 $('issues').textContent=failed?'Check connection':'Partial listings'
 $('status').textContent=[failed?'Refresh failed. Displaying the last available data.':'',catalogAt?films.length+' films · Catalogue checked at '+pkTime(catalogAt)+' PKT.':'Saved film list only.',checked?'Screenings checked at '+pkTime(checked)+' PKT.':'',issues.length?'Couldn’t check '+issues.join(', ')+'. Earlier listings may appear for up to ten minutes with their last check time.':''].filter(Boolean).join(' ')
}
let catalogIssues=[]
async function partial(id){
 if(id!==rev||checked||!busy||document.hidden||tickets.open)return
 const key=movie.key
 try{
  const data=await get('partial',key,false,{city:preferred,count:screenings.length})
  if(id!==rev||movie.key!==key||checked||!busy||!data.items.length||tickets.open)return
  const keep=!!screenings.length
  screenings=data.items;listingFilters();draw(keep)
 }catch{}
}
async function load(manual=false){
 if(local||busy)return
 let prefetch
 const id=++rev;busy=true;loading(true)
 const poll=!checked&&setInterval(()=>partial(id),3200)
 if(!checked&&catalogAt)partial(id)
 try{
  if(!catalogAt||now()-catalogAt>=180||manual){
   const data=await get('catalog','',manual)
   if(id!==rev)return
   if(!data.items.length)throw Error()
   data.items=fan(data.items)
   const candidate=data.items.find(f=>f.key===movie.key)||data.items[0]
   const firstLoad=!catalogAt
   if(firstLoad){
    prefetch=get('shows',candidate.key,manual)
    prefetch.catch(()=>{})
    await intro
    if(id!==rev)return
   }
   const old=movie.key
   const changing=films.map(f=>f.key+f.poster).join()!==data.items.map(f=>f.key+f.poster).join()
   films=data.items;catalogAt=data.at;issues=catalogIssues=data.issues
   movie=films.find(f=>f.key===old)||films[0]
   if(movie.key!==old){screenings=[];checked=0;date='';listingFilters();draw()}
   if(changing)buildReel();else place()
   if($('picker').open)search()
   // Let the reel's crossfade start before the table is rebuilt.
   if(firstLoad)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)))
  }
  const data=await (prefetch||get('shows',movie.key,manual))
  if(id!==rev)return
  issues=[...new Set([...catalogIssues,...data.issues])]
  if(!data.items.length&&data.issues.length&&screenings.length)throw Error()
  const keep=!!checked||!!screenings.length
  if(manual){manualAt=now()-6;prices.clear()}
  screenings=data.items;checked=data.at;failed=false
  listingFilters();draw(keep)
 }catch{
  if(id===rev){failed=true;if(!checked)draw()}
 }finally{clearInterval(poll);if(id===rev){busy=false;loading(false);report()}}
}
$('sync').onclick=()=>local?connect():load(true)
function tick(){
 if(document.hidden)return
 pump()
 if(!tickets.open&&!$('picker').open&&(!checked||now()-checked>=80))load()
}
async function connect(){
 if(local){
  try{if(await (await fetch(host+'ping',{signal:AbortSignal.timeout(2500)})).text()==='Luma')return location.replace(host)}
  catch{}
  $('empty').innerHTML='Open <strong>Start Luma.cmd</strong> in this folder to connect to cinemas.<button>Reconnect</button>'
  $('empty').querySelector('button').onclick=connect;loading(false)
 }else{
  load()
  setInterval(tick,15000)
  setInterval(()=>get('keep').catch(()=>{}),60000)
  document.addEventListener('visibilitychange',tick)
 }
}
buildReel();listingFilters();draw();report()
const intro=openLuma(reduced)
connect()

