import {useLayoutEffect,useRef,useState} from 'react'
import {stages} from './main.js'

export const still=matchMedia('(prefers-reduced-motion:reduce)')
export const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n))
export const ease=n=>{n=clamp(n);return n*n*(3-2*n)}
const N=stages.length
const size=()=>({w:document.getElementById('stage').clientWidth,h:document.getElementById('stage').clientHeight,small:matchMedia('(max-aspect-ratio:4/5)').matches})

export function useTimeline(locked){
 const [viewport,setViewport]=useState(size)
 const [p,setProgress]=useState(0)
 const actions=useRef({})
 const paused=useRef(false)
 useLayoutEffect(()=>{
   paused.current=locked
   document.documentElement.style.overflow=locked?'hidden':''
   return ()=>{document.documentElement.style.overflow=''}
 },[locked])
 useLayoutEffect(()=>{
   let progress=0,target=0,frame=0,lastTime=0,snapTimer,planned=null,h
   function measure(){
     const viewport=size()
     h=viewport.h
     document.body.style.height=h*(N+1)+'px'
     scrollTo(0,Math.round(target*h))
     setViewport(viewport)
   }
   function animate(now){
     frame=0
     const delta=Math.min(64,now-lastTime||16)
     lastTime=now
     if(planned){
       const u=clamp((now-planned.time)/planned.duration)
       progress=planned.from+(target-planned.from)*ease(u)
       if(u===1){progress=target;planned=null}
     }else{
       progress+=(target-progress)*(1-Math.exp(-delta/92))
       if(Math.abs(target-progress)<.001||still.matches)progress=target
     }
     setProgress(progress)
     if(progress!==target||planned)wake()
   }
   function wake(){if(!frame)frame=requestAnimationFrame(animate)}
   function go(n,ms=960){
     clearTimeout(snapTimer)
     target=clamp(n,0,N)
     planned=still.matches?null:{from:progress,time:performance.now(),duration:ms}
     scrollTo(0,Math.round(target*h));wake()
   }
   function advance(dir){
     const base=planned?target:dir>0?Math.floor(target+.0001):Math.ceil(target-.0001)
     go(base+dir)
   }
   function scroll(){
     if(paused.current)return
     const pos=clamp(scrollY/h,0,N)
     if(Math.abs(pos-target)*h<.8)return
     const direction=Math.sign(pos-target)
     planned=null;target=pos;wake()
     clearTimeout(snapTimer)
     snapTimer=setTimeout(()=>{
       const n=Math.round(target)
       if(!paused.current&&(n-target)*direction>0&&Math.abs(n-target)<.08)go(n,290)
     },210)
   }
   function key(e){
     if(paused.current||e.altKey||e.ctrlKey||e.metaKey)return
     if(e.key===' '&&e.target.tagName==='BUTTON')return
     const dir={ArrowDown:1,ArrowUp:-1,ArrowLeft:-1,ArrowRight:1,PageDown:1,PageUp:-1,' ':e.shiftKey?-1:1}[e.key]
     if(dir||['Home','End'].includes(e.key)){
       e.preventDefault()
       if(!e.repeat)dir?advance(dir):go(e.key==='Home'?0:N,1600)
     }
   }
   actions.current={go,advance,select(i){
     if(Math.abs(i-progress)>1.5)progress=i?i-1:1
     go(i)
   }}
   history.scrollRestoration='manual'
   measure()
   addEventListener('resize',measure)
   addEventListener('scroll',scroll,{passive:true})
   addEventListener('keydown',key)
   return ()=>{
     cancelAnimationFrame(frame);clearTimeout(snapTimer)
     removeEventListener('resize',measure);removeEventListener('scroll',scroll);removeEventListener('keydown',key)
   }
 },[])
 return {p,viewport,actions}
}
