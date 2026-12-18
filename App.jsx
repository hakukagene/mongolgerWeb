import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {topics} from './reference/content.js'
import {createScene} from './scene.js'
import {drawTitle,stages,setSound,modelData} from './main.js'
import {useTimeline,clamp,ease,still} from './navigation.js'
import {BeltFacts,BeltDiagram} from './Belts.jsx'
import {Interior,Study} from './Explore.jsx'
import Geometry from './Geometry.jsx'
import {PageLinks} from './MuseumNav.jsx'

const number=n=>String(n).padStart(2,'0')
const N=stages.length
const titles=['Бүрэн гэр',...stages.map(([name])=>name)]
const documents=topics.map(([title,,text])=>[title,text.split(/(?<=\.) /).filter(s=>!/(горим|ажиглаарай|нууж|Үзүүлэнгийн)/i.test(s)).join(' ')])
function Header({open,inside,leave}){
 const [sound,toggle]=useState(false)
 return <header>
   {inside?<button className="glass exit" id="exit" onClick={leave}><svg viewBox="0 0 24 24"><path d="M21 12H3m7-7-7 7 7 7"/></svg>Гарах</button>:
   <button id="museum" title="Мэдлэгийн сан" aria-label="Нүүдлийн музей · Мэдлэгийн сан" onClick={()=>open('library')}>
    <svg viewBox="0 0 52 44" className="brand"><g strokeWidth="2.1" strokeLinejoin="round">
     <path d="M3 21 20 11h12l17 10v16q-23 6-46 0zM3 21q23 6 46 0M20 11l-8 11m20-11 8 11M23 12l-2 12m8-12 2 12M3 27l17 2m12 0 17-2M3 32l17 2m12 0 17-2M20 39V24h12v15M19 11q7-7 14 0"/>
     <path d="M26 2v2M17 5l2 2m16-2-2 2"/></g></svg>
    <span>Нүүдлийн музей</span>
   </button>}
   {!inside&&<PageLinks active="home"/>}
   <nav>
    {!inside&&<button className="glass" id="learn" aria-label="Мэдлэгийн сан" onClick={()=>open('library')}>
     <svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg><span>Мэдлэгийн сан</span>
    </button>}
    <button id="sound" className="glass round" aria-label="Байгалийн чимээ" title="Байгалийн чимээ" aria-pressed={sound} onClick={()=>{toggle(!sound);setSound(!sound)}}>
      <svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path className="off" d="m16 10 5 5m0-5-5 5"/><path className="on" d="M16 8q3 4 0 8m3-11q6 7 0 14"/></svg>
    </button>
    {!inside&&<button id="parts" className="glass" onClick={()=>open('menu')}><svg viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg>Эд ангиуд</button>}
   </nav>
 </header>
}
function Heading({t,small}){
 const [src,setSrc]=useState()
 useEffect(()=>{
   const img=document.getElementById('source')
   img.decode().then(()=>setSrc(drawTitle(img)))
 },[])
 return <h1 id="heading" style={{transform:`translate(-50%,${(small?-1:1.2)*t}vh) scale(${1-(small?.47:.49)*t})`}}>
   <img id="title" alt="Монгол гэр" src={src}/>
   <span className="kicker" style={{opacity:1-t}}><i/>Гэр хураах дараалал<i/></span>
 </h1>
}
function Footer({p,actions,open}){
 return <footer className="home-bar">
   <button id="count" onClick={()=>open('menu')} title="Алхам сонгох" aria-label="Алхам сонгох">
     <strong id="now">{number(Math.round(p))}</strong><span>/</span><span id="total">{N}</span>
     <span id="track" style={{'--progress':p*100/N+'%'}}><b/></span>
   </button>
   <button id="start" onClick={()=>p===N?actions.current.go(0,1800):actions.current.advance(1)}>
     {p!==N&&<svg id="mouse" viewBox="0 0 24 34"><rect x="3" y="1" width="18" height="30" rx="9"/><path d="M12 8v5"/></svg>}
     <span>{p===N?'Дахин эхлэх':p>.05?'Үргэлжлүүлэх':'Доош гүйлгэж эхлэх'}</span>
     <svg className="chev" style={{visibility:p===N?'hidden':''}} viewBox="0 0 24 24"><path d="m5 7 7 7 7-7m-14 6 7 7 7-7"/></svg>
   </button>
   <div id="arrows">
    <button className="round" id="prev" disabled={p<.0001} aria-label="Өмнөх алхам" onClick={()=>actions.current.advance(-1)}><svg viewBox="0 0 24 24"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></button>
    <button className="round" id="next" disabled={p===N} aria-label="Дараагийн алхам" onClick={()=>actions.current.advance(1)}><svg viewBox="0 0 24 24"><path d="M12 4v16m-7-7 7 7 7-7"/></svg></button>
   </div>
 </footer>
}
function Dialog({id,close,choose,current,visit,ready}){
 const ref=useRef()
 useLayoutEffect(()=>{
   const dialog=ref.current
   dialog.showModal()
   dialog.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
   return ()=>dialog.close()
 },[])
 const title={menu:'Эд ангиуд',library:'Мэдлэгийн сан',belt:'Бүслүүрийн хэмжээ'}[id]
 return <dialog id={id} ref={ref} aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current&&!e.target.matches(':hover'))close()}}>
   <div className="bar"><h2>{title}</h2><button aria-label="Хаах" className="round" onClick={close}><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
   {id==='menu'?<div id="list">{titles.map((name,i)=><button key={name} aria-current={i===current} onClick={()=>{close();choose(i)}}><span>{number(i)}</span>{name}</button>)}</div>:
    id==='belt'?<BeltDiagram/>:
    <div id="articles">{documents.map(([title,text],i)=>{
      const code=i+1
      const label=<><b>{number(code)}</b><span>{title}</span></>
      return [5,6,7,8,10].includes(code)?
       <button key={title} disabled={!ready&&code!==8} onClick={()=>visit(code)}>{label}<em>{code===8?'Хуудас':'3D'}</em>↗</button>:
       <details name="topic" key={title}><summary>{label}</summary><p>{text}</p></details>
    })}</div>}
 </dialog>
}
function Detail({p,open,slot}){
 const index=Math.max(1,Math.ceil(p)),f=p-index+1
 const display=index>1&&f<.24?index-1:index
 const [title,,body]=stages[display-1]
 const opacity=display===index?ease((f-.24)/.29):1-ease((f-.06)/.18)
 const hidden=p<.45||opacity<.1
 return <aside id="panel" aria-live="polite" aria-atomic="true" aria-hidden={hidden} inert={hidden}
   className={display===1?'belt':''} style={{opacity:ease((p-.13)/.52)}}>
   <div id="slot" ref={slot}/>
   <section id="details" style={{opacity}}>
     <span id="step">Алхам {number(display)} / {N}</span>
     <h2 id="name">{title}</h2>
     <p id="explain">{body}</p>
   </section>
   {display===N&&<div className="build-invite">
     {p===N&&<a href="assembly.html" id="build-after-walls">
       Гэрээ бариарай
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
     </a>}
   </div>}
   {display===1&&<div className="belt-extra" style={{opacity}}><BeltFacts open={()=>open('belt')}/></div>}
 </aside>
}
function App(){
 const [dialog,open]=useState(location.hash==='#library'?'library':null)
 const [chapter,setChapter]=useState(null)
 const [geometry,setGeometry]=useState(location.hash==='#geometry')
 const [fromLibrary,setOrigin]=useState(false)
 const [inside,setInside]=useState(false)
 const [model,setModel]=useState(null)
 const [failed,fail]=useState(false)
 const [door,setDoor]=useState(null)
 const {p,viewport,actions}=useTimeline(inside||!!dialog||!!chapter||geometry)
 const {small,w,h}=viewport
 const canvas=useRef(),slot=useRef()
 const t=ease(p)
 useEffect(()=>{
   createScene(canvas.current,modelData(),stages).then(setModel).catch(err=>{console.error(err);fail(true)})
 },[])
 useEffect(()=>{
   function route(){
     setGeometry(location.hash==='#geometry')
     setChapter(null);setInside(false)
     open(location.hash==='#library'?'library':null)
   }
   addEventListener('hashchange',route)
   return ()=>removeEventListener('hashchange',route)
 },[])
 useLayoutEffect(()=>{if(!inside&&!chapter)model?.resize(w,h)},[model,w,h,inside,chapter])
 useLayoutEffect(()=>{
   document.querySelector('.landscape').style.transform='scale('+(1+(small?.355:.013)*t)+')'
   document.querySelector('.flock').style.top=small?(36-15*t)+'%':''
   if(!model||inside||chapter||geometry)return
   function paint(){
     const r=slot.current.getBoundingClientRect()
     const bounds=model.draw(p,{x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height},small)
     if(bounds)setDoor(bounds)
   }
   paint()
   if(p%1===0){
     const observer=new ResizeObserver(paint)
     observer.observe(slot.current.parentElement)
     return ()=>observer.disconnect()
   }
 },[model,p,viewport,inside,chapter,geometry])
 function enter(library=false){
   if(!library&&(p!==0||scrollY!==0))return
   setOrigin(library)
   setInside(true)
   if(!still.matches)canvas.current.animate([{opacity:.28},{opacity:1}],{duration:380})
   requestAnimationFrame(()=>document.getElementById('exit')?.focus({preventScroll:true}))
 }
 function leave(){
   setInside(false)
   if(fromLibrary){open('library');return}
   requestAnimationFrame(()=>document.getElementById('enter')?.focus({preventScroll:true}))
 }
 function visit(code){
   open(null)
   if(code===10)enter(true)
   else if(code===8)location.hash='geometry'
   else setChapter(code)
 }
 function endChapter(library){
   if(geometry)history.replaceState(null,'',location.href.split('#')[0])
   setGeometry(false);setChapter(null)
   if(library)open('library')
   else actions.current.select(0)
 }
 return <>
   {!chapter&&!geometry&&<Header open={open} inside={inside} leave={leave}/>}
   <div hidden={inside||!!chapter||geometry}>
     <Heading t={t} small={small}/>
     <Detail p={p} open={open} slot={slot}/>
     <Footer p={p} actions={actions} open={open}/>
   </div>
   <canvas id="view" ref={canvas} aria-label={inside?'Монгол гэрийн дотор тал':'Таван ханатай монгол гэрийн 3D загвар'}/>
   <div id="loading" role="status" hidden={!!model}>{failed?'3D загварыг ачаалж чадсангүй. WebGL 2 дэмждэг хөтчөөр нээнэ үү.':'Гэрээ барьж байна…'}</div>
   {door&&!inside&&!chapter&&!geometry&&p===0&&<button id="enter" style={door} onClick={()=>enter()} aria-label="Орох">
     <span><svg viewBox="0 0 24 24"><path d="M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5"/></svg>Орох</span>
   </button>}
   {inside&&<Interior model={model} leave={leave} viewport={viewport}/>}
   {chapter&&<Study model={model} viewport={viewport} chapter={chapter} back={()=>endChapter(true)} home={()=>endChapter(false)}/>}
   {geometry&&<Geometry back={()=>endChapter(true)} home={()=>endChapter(false)}/>}
   {dialog&&<Dialog id={dialog} close={()=>open(null)} visit={visit} ready={!!model} choose={actions.current.select} current={Math.round(p)}/>}
 </>
}
createRoot(document.getElementById('app')).render(<App/>)
