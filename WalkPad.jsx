import {useEffect,useRef} from 'react'

const steps={
 ArrowUp:[0,1,'Урагш алхах'],ArrowLeft:[-1,0,'Зүүн тийш алхах'],
 ArrowDown:[0,-1,'Хойш алхах'],ArrowRight:[1,0,'Баруун тийш алхах']
}
const codes={KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight'}
export function WalkPad({model,update}){
 const pad=useRef(null)
 useEffect(()=>{
   const el=pad.current,held=new Map()
   let frame=0,last=0
   function move(amount){
     let right=0,forward=0
     for(const dir of held.values()){
       right+=steps[dir][0]
       forward+=steps[dir][1]
     }
     const scale=amount/Math.max(1,Math.hypot(right,forward))
     update(view=>model.walk(view,right*scale,forward*scale))
   }
   function tick(now){
     move(Math.min(60,Math.max(0,now-last))*.0012)
     last=now
     frame=requestAnimationFrame(tick)
   }
   function mark(){
     const dirs=new Set(held.values())
     for(const btn of el.querySelectorAll('button'))btn.classList.toggle('held',dirs.has(btn.dataset.key))
   }
   function start(id,dir){
     if(held.has(id))return
     held.set(id,dir)
     mark()
     if(!frame){
       move(.065)
       last=performance.now()
       frame=requestAnimationFrame(tick)
     }
   }
   function stop(id){
     if(!held.delete(id))return
     mark()
     if(!held.size){cancelAnimationFrame(frame);frame=0}
   }
   const release=()=>{for(const key of held.keys())stop(key)}
   const down=e=>{
     const dir=codes[e.code]||e.key
     if(!Object.hasOwn(steps,dir)||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
     e.preventDefault()
     if(!e.repeat)start(e.code||e.key,dir)
   }
   const up=e=>stop(e.code||e.key)
   const press=e=>{
     const btn=e.target.closest('button')
     if(!btn||e.button!==0)return
     btn.setPointerCapture(e.pointerId)
     start(e.pointerId,btn.dataset.key)
   }
   const lift=e=>stop(e.pointerId)
   const listeners=[[window,'keydown',down],[window,'keyup',up],[window,'blur',release],
    [document,'visibilitychange',release],[el,'pointerdown',press],[el,'pointerup',lift],
    [el,'pointercancel',lift],[el,'lostpointercapture',lift]]
   for(const [node,event,fn] of listeners)node.addEventListener(event,fn)
   return ()=>{
     release()
     for(const [node,event,fn] of listeners)node.removeEventListener(event,fn)
   }
 },[model,update])
 return <>
   <div ref={pad} className="walk-pad" role="group" aria-label="Гэр дотор алхах" onContextMenu={e=>e.preventDefault()}>
     {Object.entries(steps).map(([key,[x,z,label]])=>
       <button key={key} aria-label={label} title={label} data-key={key}
        onClick={e=>{if(e.detail===0)update(v=>model.walk(v,.11*x,.11*z))}}>
        <svg viewBox="0 0 24 24" style={{transform:'rotate('+Math.atan2(x,z)+'rad)'}}><path d="M12 20V4M5 11l7-7 7 7"/></svg>
       </button>
     )}
   </div>
   <div className="walk-hint"><span>W A S D эсвэл сумтай товчоор алхана · </span>Чирж тойруулан харна</div>
 </>
}
