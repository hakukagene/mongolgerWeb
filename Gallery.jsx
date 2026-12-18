import {useEffect,useState,useRef} from 'react'
import * as T from 'three'
import {studio,v,clamp,smooth,reduced} from './workspace.js'
import {categories} from './catalog.js'
import {MuseumHeader,Help} from './MuseumNav.jsx'

// Offsets in the display plane. The frame separates vertically while the two
// banks of coverings move sideways, leaving the individual roof poles visible.
const wings={
 outer_roof:[-5.05,3.04],rain_sheet:[-5.05,1.33],roof_felt:[-5.05,-.4],inner_liner:[-5.05,-2.12],
 outer_wall:[5.05,3.04],wall_felt:[5.05,1.18],skirt:[5.05,-.49],hoslon:[5.05,-1.39],
 orh:[-3.26,4.05],chagtaga:[2.48,3.94]
}
const covers=['orh','outer_roof','outer_wall','rain_sheet','roof_felt','wall_felt','inner_liner','skirt']
// Share the same screen-space grid between the 3D meshes and their labels.
function coverCell(id,w,h){
 const i=covers.indexOf(id),cols=w<500?2:w/h>2.25?4:w/h>1.08?3:2
 const rows=Math.ceil(covers.length/cols),row=Math.floor(i/cols)
 const count=Math.min(cols,covers.length-row*cols)
 const width=w/cols,height=h/rows
 return {width,height,x:w/2+((i%cols)-(count-1)/2)*width,y:(row+.5)*height}
}
function spread(p,i){
 const {k,id,home}=p
 const n=parseInt(id.split('_').pop())
 if(wings[id])return [...wings[id],k==='orh'||k==='chagtaga'?.88:.58]
 if(k==='belt')return [5.05,-3.49+.51*n,.57]
 if(k==='roof_tie')return [-6.64+n*.72,-3.61,.54]
 if(k==='jamb_tie')return [id.endsWith('west')?-1.28:1.28,-1.16,1.3]
 if(k==='wall_lace')return [-2.7+n*.9,-1.51,1.3]
 return null
}
function prepare(api,events){
 const {parts,root,frame,canvas}=api
 const place=parts.map(spread)
 const state={level:1,goal:1,category:0,yaw:-.32,tilt:.25,zoom:1,focus:null,spin:0,pitch:0,focusZoom:1}
 let hover=null,flight=null,raf=0,prev=0,dirty=true,dead=false
 const q=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3(),flap=new T.Quaternion(),offset=v()
 function updateHover(p){
   if(hover===p)return
   hover?.mats.forEach(m=>m.emissive.setHex(0))
   hover=p
   hover?.mats.forEach(m=>m.emissive.setHex(0xb5681a))
   events.hover(p);dirty=true
 }
 function fitPart(p){
   const wide=frame.w/frame.h>1.13
   const available=wide?Math.min(frame.w*.54,frame.h*.75):Math.min(frame.w*.86,frame.h*.48)
   return available/Math.max(...p.extent.toArray(),.01)
 }
 function layout(time){
   const u=state.level
   const coverView=state.category===2
   const size=state.category===4?Math.min(frame.w/8,frame.h/5.5):coverView?Math.min(frame.w/6.5,frame.h/4.15):Math.min(frame.w/(6.5+7.75*u),frame.h/(4.15+5.45*u))
   const unit=size*state.zoom
   api.fit(unit)
   q.setFromEuler(new T.Euler(state.tilt,state.yaw,0))
   flap.setFromEuler(new T.Euler(state.tilt+.67*u,state.yaw,0))
   parts.forEach((p,i)=>{
     const o=p.node,k=p.k
     o.visible=!state.category||p.type===state.category
     if(!o.visible)return
     const side=place[i]
     const rotation=coverView&&k==='orh'?flap:q
     a.copy(p.home);a.y-=1.24
     b.copy(a)
     let scale=1
     if(coverView){
       const cell=coverCell(p.id,frame.w,frame.h)
       const span=Math.max(p.extent.x,p.extent.z)
       const tilt=state.tilt+(k==='orh'?.67:0)
       const projectedHeight=p.extent.y*Math.cos(tilt)+span*Math.abs(Math.sin(tilt))
       const px=Math.min(cell.width*.91/span,cell.height*(cell.height<115?.59:.68)/Math.max(projectedHeight,span*.34))
       scale=1+(px/size-1)*u
       a.applyQuaternion(rotation)
       b.set((cell.x-frame.w*.5)/size,(frame.h*.5-cell.y+cell.height*.075)/size,0)
       b.sub(offset.copy(p.center).sub(p.home).applyQuaternion(rotation).multiplyScalar(px/size))
     }else if(side){
       a.applyQuaternion(q)
       b.set(side[0],side[1],0)
       scale=1+(side[2]-1)*u
     }else{
       if(k==='uni'){b.x*=1.24;b.z*=1.24;b.y+=1.44}
       else if(k==='toono')b.y+=2.33
       else if(k==='khana'){b.x*=1.33;b.z*=1.33;b.y-=.1}
       else if(k==='door'){b.z+=1.08;b.y-=.12}
       else if(k==='bagana'){b.x*=1.27;b.y+=.04}
       else if(p.type===4){
         b.x*=1.39;b.z*=1.34;b.y+=state.category===4?.69:-1.84
         if(k==='floor')b.y-=.79
         else if(k==='quilted_mat')b.y-=.42
         else if(k==='pillow'||k==='quilt'||k==='mattress')b.y+=k==='pillow'?.56:k==='quilt'?.36:.17
         else if(['box','saddle','shrine','kettle','bowl','flask','jar','pail','container','pot','pot_lid'].includes(k))b.y+=k==='pot_lid'?.6:.27
         else if(k==='seat')b.y-=.13
       }
       a.applyQuaternion(q);b.applyQuaternion(q)
     }
     o.position.copy(a.lerp(b,u))
     if(!reduced.matches)o.position.y+=u*(coverView?2/unit:.035)*Math.sin(time*.00125+(k==='uni'?0:i*.92))
     o.quaternion.copy(rotation).multiply(p.q)
     o.scale.setScalar(scale)
   })
 }
 function draw(time){
   if(dead)return
   raf=requestAnimationFrame(draw)
   if(!dirty&&!flight&&(reduced.matches||!state.level||state.focus||time-prev<48))return
   const delta=Math.min(80,time-prev);prev=time
   if(Math.abs(state.goal-state.level)<.0006||reduced.matches)state.level=state.goal
   else state.level+=(state.goal-state.level)*(1-Math.exp(-delta/90))
   dirty=state.level!==state.goal
   if(state.focus){
     const p=state.focus,o=p.node
     const t=flight?smooth((time-flight.start)/500):1
     const wide=frame.w/frame.h>1.13
     const x=wide?frame.w*.36:frame.w*.5,y=wide?frame.h*.50:frame.h*.265
     const factor=fitPart(p)*state.focusZoom/frame.unit
     const dest=v((x-frame.w/2)/frame.unit,(frame.h/2-y)/frame.unit,4)
     const targetQ=q.setFromEuler(new T.Euler(state.pitch,state.spin,0)).multiply(p.q)
     dest.sub(a.copy(p.center).sub(p.home).applyQuaternion(targetQ.clone().multiply(p.q.clone().invert())).multiplyScalar(factor))
     if(flight){
       o.position.lerpVectors(flight.pos,dest,t);o.quaternion.slerpQuaternions(flight.rot,targetQ,t)
       o.scale.setScalar(flight.scale+(factor-flight.scale)*t)
       if(t===1)flight=null
     }else{
       o.position.copy(dest);o.quaternion.copy(targetQ);o.scale.setScalar(factor)
     }
   }else layout(time)
   api.render()
 }
 function change(patch){
   Object.assign(state,patch)
   updateHover(null);dirty=true
 }
 function focus(p){
   updateHover(null)
   if(p){
     const o=p.node
     flight=!reduced.matches?{pos:o.position.clone(),rot:o.quaternion.clone(),scale:o.scale.x,start:performance.now()}:null
     for(const item of parts)item.node.visible=item===p
     const flat=['toono','orh','floor','quilted_mat','entry_mat','seat','belt','hoslon'].includes(p.k)
     const spin=p.k==='uni'?Math.PI/2-Math.atan2(p.home.x,p.home.z):p.k==='khana'?-.05-Math.atan2(p.home.x,p.home.z):-.32
     change({focus:p,spin,pitch:flat?.89:p.k==='uni'?.04:.28,focusZoom:1})
   }else{flight=null;change({focus:null})}
   events.focus(p)
 }
 function pointer(x,y){return api.hit(x,y)}
 function rotate(dx,dy){
   if(state.focus)change({spin:state.spin+dx*.011,pitch:state.pitch+dy*.011})
   else change({yaw:state.yaw+dx*.008,tilt:clamp(state.tilt+dy*.007,-.9,1.3)})
 }
 function zoom(k){
   if(state.focus)change({focusZoom:clamp(state.focusZoom*k,.4,3)})
   else {
     change({zoom:clamp(state.zoom*k,.65,3.6)})
     events.zoom(state.zoom)
   }
 }
 function resize(){
   api.resize()
   if(!state.focus)layout(performance.now())
   else api.fit(frame.unit)
   dirty=true
 }
 resize();draw(performance.now())
 return {parts,focus,state,change,rotate,zoom,pointer,hover:updateHover,resize,dispose(){dead=true;cancelAnimationFrame(raf);api.renderer.dispose()}}
}
export function Gallery(){
 const canvas=useRef(),api=useRef(),drag=useRef(),tip=useRef()
 const [catalog,setCatalog]=useState([]),[category,filter]=useState(0),[focus,setFocus]=useState(null)
 const [level,setLevel]=useState(1),[hover,setHover]=useState(null),[query,search]=useState(''),[menu,setMenu]=useState(false),[error,fail]=useState(false)
 const select=p=>{api.current?.focus(p);setMenu(false)}
 const spreadTo=value=>{const goal=clamp(value);api.current?.change({goal});setLevel(goal)}
 const [grid,setGrid]=useState(null),[zoom,setZoom]=useState(1)
 const changeType=i=>{filter(i);setZoom(1);api.current?.change({category:i,zoom:1,yaw:-.32,tilt:i===2?.32:.25});spreadTo(1)}
 function reset(){
   if(focus)api.current.focus(focus)
   else {api.current?.change({yaw:-.32,tilt:.25,zoom:1});changeType(0)}
 }
 useEffect(()=>{
   let obs
   studio(canvas.current).then(data=>{
     const viewer=api.current=prepare(data,{hover:setHover,focus:setFocus,zoom:setZoom})
     setCatalog(viewer.parts)
     obs=new ResizeObserver(()=>{
       viewer.resize()
       const {clientWidth:w,clientHeight:h}=canvas.current
       setGrid({w,h})
     });obs.observe(canvas.current)
   }).catch(e=>{console.error(e);fail(true)})
   return ()=>{obs?.disconnect();api.current?.dispose()}
 },[])
 useEffect(()=>{
   function keys(e){
     if(document.querySelector('dialog[open]'))return
     if(e.key==='Escape'){if(menu)setMenu(false);else select(null);return}
     if(menu||!api.current||e.target.tagName==='INPUT')return
     if(e.key==='ArrowLeft'||e.key==='ArrowRight')api.current.rotate(e.key==='ArrowLeft'?-26:26,0)
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
       const dir=e.key==='ArrowUp'?-1:1
       if(focus)api.current.rotate(0,dir*24)
       else spreadTo(level+.12*dir)
     }
   }
   addEventListener('keydown',keys);return ()=>removeEventListener('keydown',keys)
 },[focus,menu,level])
 const find=e=>{
   const r=canvas.current.getBoundingClientRect()
   return api.current?.pointer(e.clientX-r.left,e.clientY-r.top)
 }
 const switchFocus=dir=>select(catalog[(catalog.indexOf(focus)+dir+catalog.length)%catalog.length])
 return <div className="work gallery">
   <MuseumHeader active="exhibition"><button className="tool" onClick={()=>{search('');setMenu(true)}} id="catalog-toggle" disabled={!catalog.length}>
    <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><span>Эд анги хайх</span></button>
    <Help><p>Дээш гүйлгэвэл гэр угсарч, доош гүйлгэвэл задарна. Утсан дээр дээш, доош шудрах эсвэл доорх гулсуурыг ашиглаарай.</p><p>Хажуу тийш чирж эргүүлнэ. Эд анги дээр дарж томруулна. Далд, жижиг эд ангийг хайлтаас сонгож болно.</p></Help>
   </MuseumHeader>
   <main className={'exhibit '+(focus?'isolated':category===2?'covers':'')}>
    <svg className="ranges" viewBox="0 0 1400 240" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#a2cad6" opacity=".15" d="M0 30 70 75 94 69 148 97 239 56 273 77 299 70 412 132 478 117 539 140 603 133 697 165 806 139 844 146 916 117 952 119 1020 86 1061 95 1107 66 1172 86 1237 45 1261 56 1317 19 1400 66V240H0Z"/>
      <path fill="#103654" opacity=".54" d="M0 76 75 115 130 105 242 151 319 136 459 174 586 162 755 193 904 152 963 160 1012 131 1103 138 1222 98 1250 105 1360 51 1400 59V240H0Z"/>
      <path fill="#0c2e48" opacity=".76" d="M0 125Q147 145 246 176T601 201Q710 176 873 193T1176 169Q1295 126 1400 121V240H0Z"/>
    </svg>
    <div className="work-title"><small>Нүүдлийн музей  /  01</small><h1>Эд ангийн 3D үзэсгэлэн</h1></div>
    {!focus&&<div className="filters">{categories.map((name,i)=><button key={name} aria-pressed={category===i} onClick={()=>changeType(i)}>{name}<b>{catalog.filter(p=>!i||p.type===i).length}</b></button>)}</div>}
    <canvas ref={canvas} id="exhibit-canvas" aria-label="Задардаг 3D гэр" style={{cursor:hover?'pointer':'grab'}}
     onWheel={e=>{const a=api.current;if(!a)return;const dy=e.deltaY*(e.deltaMode?24:1);if(focus)a.zoom(Math.exp(-dy*.001));else spreadTo(a.state.goal+dy/910)}}
     onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,len:0}}}
     onPointerMove={e=>{
       if(!api.current)return
       const d=drag.current
       if(d){
         const x=e.clientX-d.x,y=e.clientY-d.y
         d.len+=Math.hypot(x,y);d.x=e.clientX;d.y=e.clientY
         if(d.len>4){
           if(!focus&&e.pointerType==='touch'){
             d.axis??=Math.abs(y)>Math.abs(x)?'y':'x'
             if(d.axis==='y')spreadTo(api.current.state.goal-y/(canvas.current.clientHeight*.55))
             else api.current.rotate(x,0)
           }else api.current.rotate(x,y)
         }
       }else if(!focus&&e.pointerType!=='touch'){
         tip.current.style.left=clamp(e.clientX+14,8,innerWidth-200)+'px'
         tip.current.style.top=Math.max(e.clientY-48,12)+'px'
         api.current.hover(find(e))
       }
     }}
     onPointerUp={e=>{if(!focus&&drag.current?.len<6){const p=find(e);if(p)select(p)}drag.current=null}}
     onPointerCancel={()=>drag.current=null} onPointerLeave={()=>api.current?.hover(null)}/>
    {category===2&&!focus&&grid&&level===1&&Math.abs(zoom-1)<.001&&<div className="cover-labels">{catalog.filter(p=>p.type===2).map(p=>{
      const cell=coverCell(p.id,grid.w,grid.h)
      return <button key={p.id} style={{left:cell.x,top:cell.y+cell.height*.36,maxWidth:cell.width*.98}}
        onClick={()=>select(p)}>
        {p.title.split(' · хойш')[0]}</button>
    })}</div>}
    <div ref={tip} className="tip" hidden={!hover}>{hover?.title}</div>
    {!catalog.length&&<div className="work-load">{error?'3D загварыг нээж чадсангүй. WebGL 2 дэмждэг хөтөч ашиглана уу.':'Эд ангиудыг бэлдэж байна…'}</div>}
    <div className="view-tools">
      <button aria-label="Томруулах" onClick={()=>api.current?.zoom(1.18)}>+</button>
      <button aria-label="Жижигрүүлэх" onClick={()=>api.current?.zoom(1/1.18)}>−</button>
      <button aria-label="Харагдац сэргээх" onClick={reset}>↺</button>
    </div>
    {focus&&<article className="part-info" key={focus.id}>
      <small>{categories[focus.type]}</small><h2>{focus.title}</h2><p>{focus.text}</p>
      <dl>{[['Хэмжээс',focus.size],['Материал',focus.material],['Тоо ширхэг',focus.count+' ш']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="measure-note">Загварын ойролцоо хэмжээ. Гурван утга нь өргөн × гүн × өндөр.</div>
      <button className="primary" id="unfocus" onClick={()=>select(null)}>← Үзэсгэлэнд буцах</button>
    </article>}
    {menu&&<dialog className="catalog" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>setMenu(false)}>
     <div className="bar"><h2>Эд ангиуд</h2><button aria-label="Хаах" onClick={()=>setMenu(false)}>×</button></div>
     <input autoFocus value={query} onChange={e=>search(e.target.value)} placeholder="Нэр эсвэл дугаараар хайх" aria-label="Эд анги хайх"/>
     <div className="results">{catalog.map((p,i)=>(p.title+' '+String(i+1).padStart(3,'0')).toLowerCase().includes(query.toLowerCase().trim())&&
     <button key={p.id} onClick={()=>select(p)}><small>{String(i+1).padStart(3,'0')}</small>{p.title}<span>↗</span></button>)}</div>
    </dialog>}
   </main>
   <footer className="work-bar"><a href="ger.html">← Нүүр</a>
    {focus?<><span className="spin-note">Чирж 360° эргүүлээрэй</span><div className="part-steps"><button onClick={()=>switchFocus(-1)} aria-label="Өмнөх эд анги">←</button>{catalog.indexOf(focus)+1} / {catalog.length}<button onClick={()=>switchFocus(1)} aria-label="Дараах эд анги">→</button></div></>:
    <><div className="spread"><button onClick={()=>spreadTo(0)}>Угсрах</button>
     <input type="range" min="0" max="100" value={Math.round(level*100)} onChange={e=>spreadTo(e.target.value/100)} aria-label="Задралын хэмжээ"/>
     <button onClick={()=>spreadTo(1)}>Задлах</button></div>
     <span className="spin-note">Чирж эргүүлнэ  ·  Дарж үзнэ</span></>}
   </footer>
 </div>
}
