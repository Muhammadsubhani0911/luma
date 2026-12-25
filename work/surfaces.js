const $=id=>document.getElementById(id)
import {open,close} from './liquid.js'
const anchors=new WeakMap()
export function reveal(panel,source,position){
 if(panel.open)return
 anchors.set(panel,source)
 panel.classList.remove('folding')
 open(panel,source,()=>{panel.showModal();position?.()})
}
// Opens a panel as a popover next to the control that asked for it, so the
// morph grows straight out of that control instead of crossing the screen.
export function beside(panel,anchor){
 const a=anchor?.getBoundingClientRect()
 if(!a?.width||a.bottom<0||a.top>innerHeight){panel.classList.remove('anchored');return}
 panel.classList.add('anchored')
 const w=panel.offsetWidth,h=panel.offsetHeight,gap=10
 let top=a.bottom+gap
 if(top+h>innerHeight-8&&a.top-gap-h>=8)top=a.top-gap-h
 const left=a.left+a.width/2>innerWidth/2?a.right-w:a.left
 panel.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px'
 panel.style.left=Math.max(8,Math.min(innerWidth-w-8,left))+'px'
}
function dismiss(panel){
 if(!panel.open||panel.classList.contains('folding'))return
 panel.classList.add('folding')
 close(panel,anchors.get(panel))
}
const menu=document.createElement('dialog')
menu.id='menu';menu.setAttribute('aria-label','Choose a filter')
document.body.append(menu)
for(const panel of [menu,$('about'),$('tickets')]){
 panel.oncancel=e=>{e.preventDefault();dismiss(panel)}
 const close=panel.querySelector('.close')
 if(close)close.onclick=()=>dismiss(panel)
 panel.onclick=e=>{
  if(e.target!==panel)return
  const b=panel.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss(panel)
 }
}
const selects=[...document.querySelectorAll('select')]
let current,source,search='',typedAt=0,chosen=false
const arrow='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>'
for(const sel of selects){
 const trigger=document.createElement('button')
 trigger.className='chooser row';trigger.id=sel.id+'Choice'
 trigger.setAttribute('aria-haspopup','listbox')
 trigger.setAttribute('aria-expanded','false')
 trigger.setAttribute('aria-controls','choices')
 trigger.innerHTML='<span></span>'+arrow
 sel.after(trigger);sel.hidden=true
 trigger.onclick=()=>openChoices(sel,trigger)
 trigger.onkeydown=e=>{
  if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   e.preventDefault();e.stopPropagation();openChoices(sel,trigger)
  }
 }
}
export function syncMenus(){
 for(const sel of selects){
  const b=$(sel.id+'Choice'),label=sel.selectedOptions[0]?.text||sel.getAttribute('aria-label')
  b.firstChild.textContent=label
  b.setAttribute('aria-label',sel.getAttribute('aria-label')+', '+label)
  b.disabled=!sel.options.length
 }
}
function highlight(i){
 const list=$('choices')
 if(!list?.children.length)return
 current=(i+list.children.length)%list.children.length
 list.querySelector('.hot')?.classList.remove('hot')
 const active=list.children[current]
 active.classList.add('hot')
 list.setAttribute('aria-activedescendant',active.id)
 const y=active.offsetTop
 if(y<list.scrollTop)list.scrollTop=y
 else if(y+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=y+active.offsetHeight-list.clientHeight
}
function choose(i){
 const entry=$('choices').children[i]
 if(!entry||menu.classList.contains('folding'))return
 const select=$(source.id.slice(0,-6))
 if([...select.options].some(o=>o.value===entry.dataset.value)){
  select.value=entry.dataset.value
  select.dispatchEvent(new Event('change',{bubbles:true}))
  chosen=true
 }
 dismiss(menu)
}
function openChoices(sel,trigger){
 if(menu.open)return
 source=trigger;search='';chosen=false
 const shape=trigger.closest('.control')||trigger
 const label=sel.getAttribute('aria-label')
 trigger.setAttribute('aria-expanded','true')
 menu.setAttribute('aria-label',label)
 menu.innerHTML='<div class="menuTitle"></div><div id="choices" role="listbox" tabindex="0"></div>'
 menu.firstChild.textContent=label
 const list=$('choices');list.setAttribute('aria-label',label)
 for(const [i,opt] of Array.from(sel.options).entries()){
  const row=document.createElement('div')
  row.textContent=opt.label;row.dataset.value=opt.value
  row.id='option-'+i;row.setAttribute('role','option')
  row.setAttribute('aria-selected',opt.selected)
  row.onclick=()=>choose(i)
  row.onpointermove=e=>{if(e.pointerType==='mouse'&&current!==i)highlight(i)}
  list.append(row)
 }
 reveal(menu,shape,()=>{
  const anchor=shape.getBoundingClientRect()
  const down=innerHeight-anchor.top-10,up=anchor.bottom-10
  menu.style.minWidth=Math.max(200,anchor.width)+'px'
  list.style.maxHeight=Math.min(340,Math.max(80,Math.max(down,up)-40))+'px'
  const h=menu.offsetHeight,w=menu.offsetWidth
  const y=h<=down||down>=up?anchor.top:anchor.bottom-h
  const x=anchor.left+w<=innerWidth-8?anchor.left:anchor.right-w
  menu.style.top=Math.max(6,Math.min(innerHeight-h-6,y))+'px'
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px'
  list.focus({preventScroll:true});highlight(Math.max(0,sel.selectedIndex))
 })
}
menu.onclose=()=>{
 source?.setAttribute('aria-expanded','false')
 if(chosen&&!$('box').hidden){
  $('box').tabIndex=-1
  $('box').focus({preventScroll:true})
 }
}
menu.onkeydown=e=>{
 const k=e.key
 if(k==='Escape')return
 if(k==='Tab'){e.preventDefault();dismiss(menu);return}
 if(k==='Enter'||k===' '){e.preventDefault();choose(current);return}
 const pos={ArrowDown:current+1,ArrowUp:current-1,Home:0,End:-1}
 if(Object.hasOwn(pos,k)){e.preventDefault();highlight(pos[k]);return}
 if(k.length===1&&!e.ctrlKey&&!e.metaKey){
  search=(e.timeStamp-typedAt<680?search:'')+k.toLowerCase();typedAt=e.timeStamp
  const i=[...$('choices').children].findIndex(el=>el.textContent.toLowerCase().startsWith(search))
  if(i>=0)highlight(i)
 }
}
addEventListener('resize',()=>{if(menu.open)dismiss(menu)})

