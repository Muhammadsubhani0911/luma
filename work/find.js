import {open as grow,close as shrink} from './liquid.js'
export function filmSearch(reduced,search){
 const panel=document.querySelector('#picker'),field=document.querySelector('#query')
 const origin=document.querySelector('#find'),dismiss=panel.querySelector('.close')
 function open(){
  if(panel.open)return
  field.value='';search()
  panel.classList.remove('closing')
  grow(panel,origin,()=>{panel.showModal();field.focus({preventScroll:true})})
 }
 function close(){
  if(!panel.open||panel.classList.contains('closing'))return
  panel.classList.add('closing')
  shrink(panel,origin)
 }
 panel.onclose=()=>panel.classList.remove('closing')
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onclick=e=>{
  if(e.target!==panel)return
  const b=panel.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
 }
 dismiss.onclick=close
 origin.onclick=open
 return close
}
