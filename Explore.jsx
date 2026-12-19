import {WalkPad} from './WalkPad.jsx'
import {Sources} from './Sources.jsx'
import {useState,useLayoutEffect,useEffect,useRef} from 'react'
import {clamp,ease,still} from './navigation.js'
import {topics} from './reference/content.js'
import {furniture,lessons} from './tours.js'

const front={yaw:0,pitch:-.135,zoom:1}
function animate(duration,paint){
 const start=performance.now()
 let frame
 function tick(){
   const t=still.matches||!duration?1:clamp((performance.now()-start)/duration)
   paint(ease(t))
   if(t<1)frame=requestAnimationFrame(tick)
 }
 tick()
 return ()=>cancelAnimationFrame(frame)
}
function StepButtons({index,items,choose}){
 return <div className="steps">
  <button aria-label="Өмнөх" onClick={()=>choose((index+items.length-1)%items.length)}>←</button>
  <span>{index+1} / {items.length}</span>
  <button aria-label="Дараах" onClick={()=>choose((index+1)%items.length)}>→</button>
 </div>
}
export function Interior({model,leave,viewport,walk}){
 const drag=useRef(null),previous=useRef(null)
 const [view,update]=useState(front)
 const [selected,choose]=useState(-1)
 const [pins,setPins]=useState([])
 const [menu,list]=useState(false)
 const current=furniture[selected]
 const shift=(x=0,y=0,z=0)=>update(v=>({...v,yaw:v.yaw+x,pitch:clamp(v.pitch+y,-1.48,1.48),zoom:clamp(v.zoom+z,.89,1.85)}))
 const select=i=>{choose(i);list(false)}
 useLayoutEffect(()=>{model.resize(viewport.w,viewport.h)},[model,viewport])
 useLayoutEffect(()=>{
   const from=previous.current===null?model.frameRoom(view,0):model.capture()
   const to=model.frameRoom(view,1,selected)
   const duration=previous.current!==selected?780:0
   previous.current=selected
   return animate(duration,t=>{
     const showPins=!walk&&!current&&t===1
     const coords=model.look(to,from,t,showPins)
     if(!showPins)return
     const shown=[]
     const {w,h}=viewport
     for(const [i,pt] of coords.entries()){
       if(!pt.visible||pt.left<21||pt.left>w-21||pt.top<78||pt.top>h-91)continue
       if(shown.some(q=>Math.hypot(pt.left-q.left,pt.top-q.top)<39))continue
       shown.push({...pt,i})
     }
     setPins(shown)
   })
 },[model,viewport,view,selected])
 useEffect(()=>{
   const key=e=>{
     if(document.querySelector('dialog[open]'))return
     if(e.key==='Escape'){menu?list(false):current?select(-1):leave();return}
     if(menu||(walk&&!current))return
     const d={ArrowLeft:[-.13],ArrowRight:[.13],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key]
     if(d){
       e.preventDefault()
       if(current)select((selected+Math.sign(d[0]||d[1])+furniture.length)%furniture.length)
       else shift(...d)
     }
   }
   addEventListener('keydown',key)
   return ()=>removeEventListener('keydown',key)
 },[leave,menu,selected])
 return <div className="inside">
   <div className="pan" aria-label="Гэрийн доторх 360° харагдац"
     onPointerDown={e=>{
       if(menu){list(false);return}
       if(current)return
       e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY}
     }}
     onLostPointerCapture={()=>drag.current=null}
     onPointerMove={e=>{
       const p=drag.current
       if(!p||current)return
       const gain=1.7/Math.min(viewport.w,viewport.h)/view.zoom
       shift((p.x-e.clientX)*gain,(e.clientY-p.y)*gain)
       drag.current={x:e.clientX,y:e.clientY}
     }}
     onWheel={e=>{if(!current)shift(0,0,-e.deltaY*.001)}}/>
   {!walk&&<>
   {!menu&&!current&&pins.map(({i,left,top})=>
     <button key={i} className="hotspot" aria-label={furniture[i].title} style={{left,top}} onClick={()=>{setPins([]);select(i)}}>
       <span>+</span><em>{furniture[i].title}</em>
     </button>)}
   <button id="furnish" className="glass" aria-expanded={menu} onClick={()=>list(!menu)}>
     <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>Тавилга
   </button>
   {menu&&<div className="room-list">
     <h2>Уламжлалт тавилга</h2>
     <p>{topics[9][1]}</p>
     {furniture.map(({title,id},i)=><button key={id} aria-current={i===selected} onClick={()=>select(i)}>{title}<span>→</span></button>)}
   </div>}
   {current&&!menu&&<section className="focus-info" key={selected} aria-live="polite">
     <div className="meta-row"><small>{current.place}</small><Sources topic={10} model/></div><h2>{current.title}</h2>
     <p>{current.body}</p>
     <div className="row"><button className="return-room" onClick={()=>select(-1)}>↩ Буцах</button>
      <StepButtons index={selected} items={furniture} choose={select}/>
     </div>
   </section>}
   </>}
   {walk&&<WalkPad model={model} update={update}/>}
   {!current&&!menu&&<div className="compass">
    <button aria-label="Зүүн тийш эргэх" onClick={()=>shift(-Math.PI/6)}>‹</button>
    <button title="Анхны байрлалд очих" onClick={()=>update(front)}>
      <svg viewBox="0 0 24 24"><path d="M3 12a9 4 0 1 1 10 4m2-3-3 3 3 3M4 14l-1-2-2 2"/></svg>{walk?'Эхний байрлал':'Чирж тойруулан үзэх'}
    </button>
    <button aria-label="Баруун тийш эргэх" onClick={()=>shift(Math.PI/6)}>›</button>
   </div>}
 </div>
}
export function Study({model,chapter,viewport,back,home}){
 const [index,choose]=useState(0)
 const frame=useRef(),last=useRef()
 const [pin,place]=useState(null)
 const list=lessons[chapter],topic=list[index]
 useLayoutEffect(()=>{
   model.resize(viewport.w,viewport.h)
   const box=frame.current.getBoundingClientRect()
   const rect={width:box.width,height:box.height,x:box.left+box.width/2,y:box.top+box.height/2}
   const from=last.current??{...topic,scale:topic.scale*.64,yaw:topic.yaw-.48}
   last.current=topic
   place(null)
   return animate(800,t=>{
     const coords=model.study(chapter,index,rect,from,t)
     if(t===1)place(coords)
   })
 },[chapter,viewport,index])
 useEffect(()=>{
   function key(e){
     if(document.querySelector('dialog[open]'))return
     if(e.key==='Escape')back()
     if(e.key==='ArrowRight')choose((index+1)%list.length)
     if(e.key==='ArrowLeft')choose((index+list.length-1)%list.length)
   }
   addEventListener('keydown',key)
   return ()=>removeEventListener('keydown',key)
 },[back,index])
 return <div className="study">
   <div className="study-nav"><button className="glass" onClick={back}>← Мэдлэгийн сан</button><button className="glass" onClick={home}>Нүүр хуудас</button></div>
   <div className="study-frame" ref={frame}/>
   {pin&&<div className="callout" style={{left:pin.left,top:pin.top}}><span>{topic.label}</span></div>}
   <section className="lesson">
     <div className="meta-row"><small>0{chapter}  /  {topics[chapter-1][0]}</small><Sources topic={chapter}/></div>
     <div key={index} aria-live="polite"><h2>{topic.title}</h2><p>{topic.body}</p></div>
     <div className="topic-tabs">{list.map(({label},i)=><button key={label} aria-pressed={index===i} onClick={()=>choose(i)}>{label}</button>)}</div>
     <StepButtons index={index} items={list} choose={choose}/>
   </section>
 </div>
}
