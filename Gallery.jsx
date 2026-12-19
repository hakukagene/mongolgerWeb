import {cordModels} from './CordModels.js'
import {Link} from 'react-router-dom'
import {mountView} from './runtime.js'
import {Sources} from './Sources.jsx'
import {useEffect,useState,useRef} from 'react'
import * as T from 'three'
import {studio,v,clamp,smooth,reduced} from './workspace.js'
import {categories} from './catalog.js'
import {MuseumHeader,Help} from './MuseumNav.jsx'

// Offsets in the display plane. The frame separates vertically while the two
// banks of coverings move sideways, leaving the individual roof poles visible.
const wings={
 outer_roof:[-5.05,3.04],rain_sheet:[-5.05,1.33],roof_felt:[-5.05,-.4],inner_liner:[-5.05,-2.12],
 outer_wall:[5.05,3.04],wall_felt:[5.05,1.18],skirt:[5.05,-.49],
 orh:[-3.26,4.05]
}
const covers=['orh','outer_roof','outer_wall','rain_sheet','roof_felt','wall_felt','inner_liner','skirt']
const ropeKinds=['belt','hoslon','roof_tie','chagtaga','jamb_tie','wall_lace']
const structural=['khana','door','bagana','toono','uni']
const names={belt:'Бүслүүр',hoslon:'Хошлон',roof_tie:'Өрхний оосор',chagtaga:'Чагтага',jamb_tie:'Хатавчны уяа',wall_lace:'Ханын боолт',khana:'Хана',uni:'Унь',bagana:'Багана'}
// Use one detail page per named kind. Different boxes share a model
// family but have distinct names, materials and descriptions.
const detailName=p=>names[p.k]||p.title.replace(/ (?:\d+|· (?:зүүн|баруун))$/u,'')
function detailPages(items){
 const byName=new Map()
 for(const item of items){
   const title=detailName(item)
   if(!byName.has(title))byName.set(title,item)
 }
 return [...byName.values()]
}
const overview={belt:[5,-3.21,2.08],hoslon:[5,-1.58,1.52],roof_tie:[-5,-3.56,2.31],chagtaga:[2.88,4.06,1.82],jamb_tie:[-1.59,4.08,1.22],wall_lace:[1.26,4.08,1.20]}
const furnishings=['altar','shrine','case','chest','table','tea_table','bed','shelf','entry_rack','stool','saddle','churn','hearth','box','container','pail','kettle','jar','flask','floor','quilted_mat','entry_mat','hanging','mattress','quilt','seat','pillow','pot','pot_lid','bowl']
const stacked=matchMedia('(max-width:760px), (max-aspect-ratio:4/5)')
function shelf(parts,category){
 if(!category||!parts.length)return []
 const order=[null,structural,covers,ropeKinds][category]
 return order?order.map(k=>parts.find(p=>p.k===k)):parts.filter(p=>p.type===4).sort((a,b)=>furnishings.indexOf(a.k)-furnishings.indexOf(b.k))
}
function cellAt(i,total,w,h){
 const cols=w<500?2:w/h>2.25&&total>6?4:w/h>1.02?3:2
 const rows=Math.ceil(total/cols),row=Math.floor(i/cols)
 const count=Math.min(cols,total-row*cols)
 const width=w/cols,height=h/rows
 return {width,height,x:w/2+((i%cols)-(count-1)/2)*width,y:(row+.5)*height}
}
// Sample a bounded set of rest vertices once to fit long, off-axis pieces.
function measure(item){
 const samples=[],pt=v()
 item.node.updateWorldMatrix(true,true)
 item.node.traverse(m=>{
   if(!m.isMesh)return
   const pos=m.geometry.attributes.position,step=Math.ceil(pos.count/700)
   for(let i=0;i<pos.count;i+=step){
     pt.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).sub(item.home)
     samples.push(pt.x,pt.y,pt.z)
   }
 })
 item.samples=new Float32Array(samples)
}
const rotationMatrix=new T.Matrix4()
function bounds(item,rot){
 if(item.lastRotation?.equals(rot))return item.bounds
 const m=rotationMatrix.makeRotationFromQuaternion(rot).elements,s=item.samples
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 for(let i=0;i<s.length;i+=3){
   const x=m[0]*s[i]+m[4]*s[i+1]+m[8]*s[i+2],y=m[1]*s[i]+m[5]*s[i+1]+m[9]*s[i+2]
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 }
 item.lastRotation=rot.clone()
 return item.bounds={w:x1-x0,h:y1-y0,cx:(x1+x0)/2,cy:(y1+y0)/2}
}
function angle(p){
 const yaw=Math.atan2(p.home.x,p.home.z)
 if(p.preview)return [0,0]
 if(p.k==='khana')return [.15,-yaw]
 if(p.k==='uni')return [.16,Math.PI/2-yaw]
 if(['orh','toono','floor','quilted_mat','entry_mat','seat','pillow','quilt','mattress'].includes(p.k))return [.87,-.28]
 if(['case','bed','shelf','chest','altar'].includes(p.k))return [.26,-p.nodeBaseYaw-.32]
 return [.30,-.32]
}
function spread({id}){
 return wings[id]?[...wings[id],id==='orh'?.88:.58]:null
}
function prepare(api,events,landing){
 const {parts,root,frame}=api
 if(!parts[0].samples){
   cordModels(parts,root)
   for(const p of parts){
     p.nodeBaseYaw=new T.Euler().setFromQuaternion(p.q,'YXZ').y
     measure(p)
     if(p.preview&&!p.preview.samples)measure(p.preview)
   }
 }
 const cords=shelf(parts,3)
 const place=parts.map(spread)
 const initial=landing?0:1
 const state={level:initial,goal:initial,page:0,category:0,yaw:-.32,tilt:.25,zoom:1,focus:null,spin:0,pitch:0,focusZoom:1}
 let hover=null,flight=null,raf=0,prev=0,dirty=true,dead=false
 const q=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3(),flap=new T.Quaternion()
 function updateHover(p){
   if(hover===p)return
   hover?.mats.forEach(m=>m.emissive.setHex(0))
   hover=p
   hover?.mats.forEach(m=>m.emissive.setHex(0xb5681a))
   events.hover(p);dirty=true
 }
 function fitPart(p){
   const wide=!stacked.matches
   const available=wide?Math.min(frame.w*.515,frame.h*.75):Math.min(frame.w*.86,frame.h*.48)
   return available/Math.max(...p.extent.toArray(),.01)
 }
 function layout(time){
   const u=state.level,grid=state.category!==0
   // Reserve space for the centred title until the ger opens.
   const hero=landing&&!grid?1-smooth(u/.55):0
   const size=grid?Math.min(frame.w/6.5,frame.h/4.15):Math.min(frame.w/(6.5+7.75*u),frame.h/(4.15+5.45*u+1.34*hero))
   // On tall phones, use the spare height to separate the exploded layers.
   // Shift whole layers so repeated rafters and the furniture stay together.
   const extra=landing&&!grid?clamp((frame.h/frame.w-.72)*1.15,0,.69):0
   const unit=size*state.zoom
   api.fit(unit,frame.w/2,frame.h*(.5+.088*hero))
   q.setFromEuler(new T.Euler(state.tilt,state.yaw,0))
   for(const p of cords)p.preview.node.visible=false
   const cells=grid?shelf(parts,state.category).slice(state.page*8,state.page*8+8):[]
   parts.forEach((p,i)=>{
     const o=p.node,k=p.k
     o.visible=!grid||p.type===state.category
     if(!o.visible)return
     const side=place[i],j=grid?cells.indexOf(p):-1
     const float=reduced.matches?0:Math.sin(time*.00125+(k==='uni'?0:i*.92))
     a.copy(p.home);a.y-=1.24
     a.applyQuaternion(q)
     if(p.preview){
       const t=smooth((u-.48)/.52)
       o.visible=t<1
       if(o.visible){
         o.position.copy(a)
         o.quaternion.copy(q).multiply(p.q)
         o.scale.setScalar(1-t)
       }
       if(!t||!cords.includes(p))return
       const item=p.preview,model=item.node
       model.visible=true
       let px
       if(grid){
         const cell=cellAt(j,cells.length,frame.w,frame.h)
         flap.setFromEuler(new T.Euler(state.tilt-.30,state.yaw+.32,0))
         const box=bounds(item,flap)
         px=Math.min(cell.width*.86/box.w,cell.height*.63/box.h,cell.height*1.82/item.extent.x)
         b.set((cell.x-frame.w*.5-box.cx*px)/size,(frame.h*.5-cell.y+cell.height*.08-box.cy*px)/size,0)
       }else{
         const [x,y,width]=overview[k]
         b.set(x,y*(1+extra),0)
         flap.identity()
         px=size*width/item.extent.x
       }
       model.quaternion.copy(flap)
       model.position.lerpVectors(a,b,t)
       model.position.y+=2*t*float/unit
       model.scale.setScalar(px*t/size)
       return
     }
     if(grid){
       if(j===-1){
         o.visible=u<.95
         o.scale.setScalar(1-smooth(u/.95))
         o.position.copy(a)
         o.quaternion.copy(q).multiply(p.q)
         return
       }
       const cell=cellAt(j,cells.length,frame.w,frame.h)
       const [pitch,yaw]=angle(p)
       flap.setFromEuler(new T.Euler(pitch+state.tilt-.30,yaw+state.yaw+.32,0))
       const box=bounds(p,flap)
       const px=Math.min(cell.width*.88/box.w,cell.height*(cell.height<115?.57:.65)/box.h)
       b.set((cell.x-frame.w*.5-box.cx*px)/size,(frame.h*.5-cell.y+cell.height*.075-box.cy*px)/size,0)
       o.quaternion.copy(q).slerp(flap,u).multiply(p.q)
       o.scale.setScalar(1+(px/size-1)*u)
       o.position.lerpVectors(a,b,u)
       o.position.y+=u*1.6*float/unit
       return
     }
     a.copy(p.home);a.y-=1.24
     b.copy(a)
     let scale=1
     if(side){
       a.applyQuaternion(q)
       b.set(side[0],side[1]*(1+extra),0)
       scale=1+(side[2]-1)*u
     }else{
       if(k==='uni'){b.x*=1.24;b.z*=1.24;b.y+=1.44}
       else if(k==='toono')b.y+=2.33
       else if(k==='khana'){b.x*=1.33;b.z*=1.33;b.y-=.1}
       else if(k==='door'){b.z+=1.08;b.y-=.12}
       else if(k==='bagana'){b.x*=1.27;b.y+=.04}
       else if(p.type===4){
         b.x*=1.39;b.z*=1.34;b.y-=1.84
         if(k==='floor')b.y-=.79
         else if(k==='quilted_mat')b.y-=.42
         else if(k==='pillow'||k==='quilt'||k==='mattress')b.y+=k==='pillow'?.56:k==='quilt'?.36:.17
         else if(['box','saddle','shrine','kettle','bowl','flask','jar','pail','container','pot','pot_lid'].includes(k))b.y+=k==='pot_lid'?.6:.27
         else if(k==='seat')b.y-=.13
       }
       a.applyQuaternion(q);b.applyQuaternion(q)
       if(extra){
         if(k==='toono')b.y+=3.25*extra
         else if(k==='uni')b.y+=1.75*extra
         else if(p.type===4)b.y-=2.65*extra
         else if(k==='door')b.y-=.5*extra
       }
     }
     o.position.copy(a.lerp(b,u))
     if(!reduced.matches)o.position.y+=u*.035*Math.sin(time*.00125+(k==='uni'?0:i*.92))
     o.quaternion.copy(q).multiply(p.q)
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
     const p=state.focus.preview||state.focus,o=p.node
     const t=flight?smooth((time-flight.start)/500):1
     const wide=!stacked.matches
     const x=wide?frame.w*.315:frame.w*.5,y=wide?frame.h*.50:frame.h*.265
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
   if(p)api.fit(frame.unit)
   if(p){
     const item=p.preview||p,o=item.node
     flight=!reduced.matches&&o.visible?{pos:o.position.clone(),rot:o.quaternion.clone(),scale:o.scale.x,start:performance.now()}:null
     for(const other of parts)other.node.visible=false
     for(const cord of cords)cord.preview.node.visible=false
     o.visible=true
     const [pitch,spin]=angle(p)
     change({focus:p,spin,pitch,focusZoom:1})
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
 return {parts,focus,state,change,rotate,zoom,pointer,hover:updateHover,resize,dispose(){dead=true;cancelAnimationFrame(raf);updateHover(null)}}
}
export function Ranges(){
 return <svg className="ranges" viewBox="0 0 1400 240" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#a2cad6" opacity=".15" d="M0 30 70 75 94 69 148 97 239 56 273 77 299 70 412 132 478 117 539 140 603 133 697 165 806 139 844 146 916 117 952 119 1020 86 1061 95 1107 66 1172 86 1237 45 1261 56 1317 19 1400 66V240H0Z"/>
      <path fill="#103654" opacity=".54" d="M0 76 75 115 130 105 242 151 319 136 459 174 586 162 755 193 904 152 963 160 1012 131 1103 138 1222 98 1250 105 1360 51 1400 59V240H0Z"/>
      <path fill="#0c2e48" opacity=".76" d="M0 125Q147 145 246 176T601 201Q710 176 873 193T1176 169Q1295 126 1400 121V240H0Z"/>
    </svg>
}
export function Gallery({homeTitle}){
 const canvas=useRef(),api=useRef(),drag=useRef(),tip=useRef()
 const [catalog,setCatalog]=useState([]),[category,filter]=useState(0),[focus,setFocus]=useState(null)
 const [level,setLevel]=useState(homeTitle?0:1),[hover,setHover]=useState(null),[query,search]=useState(''),[menu,setMenu]=useState(false),[error,fail]=useState(false)
 const [page,setPage]=useState(0)
 const rows=shelf(catalog,category),pages=Math.ceil(rows.length/8)
 const shown=rows.slice(page*8,page*8+8)
 const select=p=>{
   if(p&&category===4&&p.type===4){
     const current=Math.floor(rows.indexOf(p)/8)
     setPage(current);api.current.change({page:current})
   }
   api.current?.focus(p);setMenu(false)
 }
 const spreadTo=value=>{const goal=clamp(value);api.current?.change({goal});setLevel(goal)}
 const [grid,setGrid]=useState(null),[zoom,setZoom]=useState(1)
 const changeType=(i,next=0)=>{filter(i);setPage(next);setZoom(1);api.current?.change({category:i,page:next,zoom:1,yaw:-.32,tilt:i?.30:.25});spreadTo(homeTitle&&!i?0:1)}
 function returnHome(){
   select(null)
   changeType(0)
 }
 function reset(){
   if(focus)api.current.focus(focus)
   else changeType(category,page)
 }
 useEffect(()=>{
   let obs
   mountView(canvas.current,'exhibition',studio).then(data=>{
     if(!data||!canvas.current)return
     const viewer=api.current=prepare(data,{hover:setHover,focus:setFocus,zoom:setZoom},!!homeTitle)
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
 // Keep interior objects in their own carousel even when opened from search.
 const selection=focus?detailPages(category===focus.type?rows:
   catalog.filter(item=>(item.type===4)===(focus.type===4))):[]
 const detailCount=focus?catalog.filter(item=>detailName(item)===detailName(focus)).length:0
 const currentIndex=selection.findIndex(item=>detailName(item)===detailName(focus))
 const switchFocus=dir=>select(selection[(currentIndex+dir+selection.length)%selection.length])
 return <div className="work gallery">
   <MuseumHeader active={homeTitle?'home':'exhibition'} onHome={homeTitle?returnHome:undefined}><button className="tool" onClick={()=>{search('');setMenu(true)}} id="catalog-toggle" disabled={!catalog.length}>
    <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><span>Эд анги хайх</span></button>
    <Help><p>Дээш гүйлгэвэл гэр угсарч, доош гүйлгэвэл задарна. Утсан дээр дээш, доош шудрах эсвэл доорх гулсуурыг ашиглаарай.</p><p>Хажуу тийш чирж эргүүлнэ. Эд анги дээр дарж томруулна. Далд, жижиг эд ангийг хайлтаас сонгож болно.</p></Help>
   </MuseumHeader>
   <main className={'exhibit '+(focus?'isolated':category?'covers rack-'+category:homeTitle&&level<.13&&zoom<1.35?'assembled':'')}>
    <Ranges/>
    <div className="work-title">{homeTitle?
      <h1>{homeTitle}<span>Гэрийн бүтэц</span></h1>:
      <><small>Нүүдлийн музей  /  01</small><h1>Эд ангийн 3D үзэсгэлэн</h1></>}</div>
    {!focus&&<div className="filters">{categories.map((name,i)=><button key={name} aria-pressed={category===i} onClick={()=>changeType(i)}>{name}<b>{catalog.filter(p=>!i||p.type===i).length}</b></button>)}</div>}
    <div role="img" ref={canvas} id="exhibit-canvas" aria-label={homeTitle&&level===0&&!category?'Бүрэн угсарсан монгол гэр':'Задардаг 3D гэр'} style={{cursor:hover?'pointer':'grab'}}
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
    {category>0&&!focus&&grid&&level===1&&Math.abs(zoom-1)<.001&&<div className="cover-labels">{shown.map((p,i)=>{
      const cell=cellAt(i,shown.length,grid.w,grid.h)
      return <button key={p.id} style={{left:cell.x,top:cell.y+cell.height*.36,maxWidth:cell.width*.98}}
        onClick={()=>select(p)}>
        {names[p.k]||p.title.split(' · хойш')[0]}{category!==4&&p.count>1&&<small>{p.count} ш</small>}</button>
    })}</div>}
    {!focus&&pages>1&&level===1&&<div className="rack-pages">
      <button aria-label="Өмнөх хуудас" disabled={page===0} onClick={()=>changeType(category,page-1)}>←</button>
      <span aria-live="polite">{page+1} / {pages}</span>
      <button aria-label="Дараах хуудас" disabled={page===pages-1} onClick={()=>changeType(category,page+1)}>→</button>
    </div>}
    <div ref={tip} className="tip" hidden={!hover}>{hover?.title}</div>
    {!catalog.length&&<div className="work-load">{error?'3D загварыг нээж чадсангүй. WebGL 2 дэмждэг хөтөч ашиглана уу.':'Эд ангиудыг бэлдэж байна…'}</div>}
    <div className="view-tools">
      <button aria-label="Томруулах" onClick={()=>api.current?.zoom(1.18)}>+</button>
      <button aria-label="Жижигрүүлэх" onClick={()=>api.current?.zoom(1/1.18)}>−</button>
      <button aria-label="Харагдац сэргээх" onClick={reset}>↺</button>
    </div>
    {focus&&<article className="part-info" key={focus.id}>
      <div className="part-body">
      <div className="meta-row"><small>{categories[focus.type]}</small><Sources topic={focus.type===4?10:3} model ropes={focus.type===3}/></div><h2>{detailName(focus)}</h2><p>{focus.text}</p>
      <details className="part-measures" open={!matchMedia('(max-height:710px) and (max-aspect-ratio:4/5)').matches}>
      <summary>Хэмжээс, материал, тоо ширхэг</summary>
      <dl>{[['Хэмжээс',focus.size],['Материал',focus.material],['Тоо ширхэг',detailCount+' ш']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="measure-note">{focus.type===3?'Сүлжээ, ороолтыг жишээ болгон томруулж үзүүлэв. Хэмжээсийг гэрт бэхэлсэн загвараас авсан.':'Загварын ойролцоо хэмжээ.'}{focus.size.includes('×')&&' Өргөн × гүн × өндөр.'}</div>
      </details>
      </div>
      <button className="primary" id="unfocus" onClick={()=>select(null)}>← {homeTitle?'Эд анги руу буцах':'Үзэсгэлэнд буцах'}</button>
    </article>}
    {menu&&<dialog className="catalog" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>setMenu(false)}>
     <div className="bar"><h2>Эд ангиуд</h2><button aria-label="Хаах" onClick={()=>setMenu(false)}>×</button></div>
     <input autoFocus value={query} onChange={e=>search(e.target.value)} placeholder="Нэр эсвэл дугаараар хайх" aria-label="Эд анги хайх"/>
     <div className="results">{catalog.map((p,i)=>(p.title+' '+String(i+1).padStart(3,'0')).toLowerCase().includes(query.toLowerCase().trim())&&
     <button key={p.id} onClick={()=>select(p)}><small>{String(i+1).padStart(3,'0')}</small>{p.title}<span>↗</span></button>)}</div>
    </dialog>}
   </main>
   <footer className="work-bar">{homeTitle?<Link to="/library" className="library-link"><svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1 5-3 10-1v14"/></svg>Мэдлэгийн сан</Link>:<Link to="/">← Нүүр</Link>}
    {focus?<><span className="spin-note">Чирж 360° эргүүлээрэй</span><div className="part-steps"><button onClick={()=>switchFocus(-1)} aria-label="Өмнөх эд анги">←</button>{currentIndex+1} / {selection.length}<button onClick={()=>switchFocus(1)} aria-label="Дараах эд анги">→</button></div></>:
    <><div className="spread"><button onClick={()=>spreadTo(0)}>Угсрах</button>
     <input type="range" min="0" max="100" value={Math.round(level*100)} onChange={e=>spreadTo(e.target.value/100)} aria-label="Задралын хэмжээ"/>
     <button onClick={()=>spreadTo(1)}>Задлах</button></div>
     <span className="spin-note">Чирж эргүүлнэ  ·  Дарж үзнэ</span></>}
   </footer>
 </div>
}
