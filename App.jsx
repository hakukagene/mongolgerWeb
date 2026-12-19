import {Link} from 'react-router-dom'
import {mountView} from './runtime.js'
import {Sources} from './Sources.jsx'
import {HashRouter,Routes,Route,useLocation,useNavigate} from 'react-router-dom'
import {Gallery,Ranges} from './Gallery.jsx'
import {Builder} from './Builder.jsx'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {topics} from './reference/content.js'
import {createScene} from './scene.js'
import {drawTitle,stages as originalStages,setSound} from './main.js'
import {useTimeline,clamp,ease,still} from './navigation.js'
import {BeltFacts,BeltDiagram} from './Belts.jsx'
import {Interior,Study} from './Explore.jsx'
import Geometry from './Geometry.jsx'
import {PageLinks} from './MuseumNav.jsx'

const v2=document.body.dataset.version==='2'
// Keep V1 intact. V2 removes the rafters before the furniture, then
// releases the patterned band separately from the five wall ties.
const stages=v2?[
 ...originalStages.slice(0,9),originalStages[10],originalStages[9],
 ...originalStages.slice(11,14),
 ['Хошлон',/^hoslon$/,'Ханын дээд хэсгийг тойруулан татсан хээтэй бүсийг тайлна. Хошлонг авсны дараа ханын залгаас бүрийн боолт хэвээр үлдэнэ.'],
 ['Ханын боолт',/^wall_lace_/,'Зэргэлдээ ханын захыг нийлүүлж бэхэлсэн таван боолтыг тайлна. Одоо хана бүрийг салгаж, эвхэх боломжтой.'],
 originalStages[15]
]:originalStages
const number=n=>String(n).padStart(2,'0')
const N=stages.length
const titles=['Бүрэн гэр',...stages.map(([name])=>name)]
const documents=topics.map(([title,,text])=>[title,text.split(/(?<=\.) /).filter(s=>!/(горим|ажиглаарай|нууж|Үзүүлэнгийн)/i.test(s)).join(' ')])
function Header({open,inside,leave}){
 const navigate=useNavigate()
 const [sound,toggle]=useState(false)
 useEffect(()=>()=>{setSound(false)},[])
 return <header>
   {inside?<button className="glass exit" id="exit" onClick={leave}><svg viewBox="0 0 24 24"><path d="M21 12H3m7-7-7 7 7 7"/></svg>Гарах</button>:
   <button id="museum" title={v2?'Нүүр хуудас':'Мэдлэгийн сан'} aria-label={v2?'Нүүдлийн музей · Нүүр хуудас':'Нүүдлийн музей · Мэдлэгийн сан'} onClick={()=>v2?navigate('/'):open('library')}>
    <svg viewBox="0 0 52 44" className="brand"><g strokeWidth="2.1" strokeLinejoin="round">
     <path d="M3 21 20 11h12l17 10v16q-23 6-46 0zM3 21q23 6 46 0M20 11l-8 11m20-11 8 11M23 12l-2 12m8-12 2 12M3 27l17 2m12 0 17-2M3 32l17 2m12 0 17-2M20 39V24h12v15M19 11q7-7 14 0"/>
     <path d="M26 2v2M17 5l2 2m16-2-2 2"/></g></svg>
    <span>Нүүдлийн музей</span>
   </button>}
   {!inside&&<PageLinks active={v2?'exhibition':'home'}/>}
   <nav>
    {!inside&&<button className="glass" id="learn" title="Мэдлэгийн сан" aria-label="Мэдлэгийн сан" onClick={()=>open('library')}>
     <svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg><span>Мэдлэгийн сан</span>
    </button>}
    <button id="sound" className="glass round" aria-label="Байгалийн чимээ" title="Байгалийн чимээ" aria-pressed={sound} onClick={()=>{toggle(!sound);setSound(!sound)}}>
      <svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path className="off" d="m16 10 5 5m0-5-5 5"/><path className="on" d="M16 8q3 4 0 8m3-11q6 7 0 14"/></svg>
    </button>
    {!inside&&<button id="parts" aria-label="Эд ангиуд" title="Эд ангиуд" className="glass" onClick={()=>open('menu')}><svg viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg><span>Эд ангиуд</span></button>}
   </nav>
 </header>
}
let titleImage
function TitleArt(){
 const [src,setSrc]=useState()
 useEffect(()=>{
   const img=document.getElementById('source')
   titleImage??=img.decode().then(()=>drawTitle(img))
   titleImage.then(setSrc)
 },[])
 return <img id="title" alt="Монгол гэр" src={src}/>
}
function Heading({t,small}){
 return <h1 id="heading" style={{transform:`translate(-50%,${(small?-1:1.2)*t}vh) scale(${1-(small?.47:.49)*t})`}}>
   <TitleArt/>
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
       <details name="topic" key={title}><summary>{label}</summary><p>{text}</p><Sources topic={code} inline/></details>
    })}</div>}
 </dialog>
}
function Detail({p,open,slot}){
 const index=Math.max(1,Math.ceil(p)),f=p-index+1
 const display=index>1&&f<.24?index-1:index
 const [title,matcher,body]=stages[display-1]
 const opacity=display===index?ease((f-.24)/.29):1-ease((f-.06)/.18)
 const hidden=p<.45||opacity<.1
 return <aside id="panel" aria-live="polite" aria-atomic="true" aria-hidden={hidden} inert={hidden}
   className={display===1?'belt':''} style={{opacity:ease((p-.13)/.52)}}>
   <div id="slot" ref={slot}/>
   <section id="details" style={{opacity}}>
     <div className="meta-row"><span id="step">Алхам {number(display)} / {N}</span><Sources topic={matcher?3:10} model/></div>
     <h2 id="name">{title}</h2>
     <p id="explain">{body}</p>
   </section>
   {display===N&&<div className="build-invite">
     {p===N&&<Link to="/assembly" id="build-after-walls">
       Гэрээ бариарай
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
     </Link>}
   </div>}
   {display===1&&<div className="belt-extra" style={{opacity}}><BeltFacts open={()=>open('belt')}/></div>}
 </aside>
}
function GerTour(){
 const navigate=useNavigate()
 const {pathname,state}=useLocation()
 const [dialog,open]=useState(pathname==='/library'?'library':null)
 const [chapter,setChapter]=useState(null)
 const [fromLibrary,setOrigin]=useState(false)
 const [entered,setInside]=useState(false)
 const direct=pathname==='/interior'
 const inside=direct||entered
 const [model,setModel]=useState(null)
 const [failed,fail]=useState(false)
 const [door,setDoor]=useState(null)
 const {p,viewport,actions}=useTimeline(inside||!!dialog||!!chapter,N)
 const {small,w,h}=viewport
 const canvas=useRef(),slot=useRef()
 const t=ease(p)
 useEffect(()=>{
   mountView(canvas.current,'home',(renderer,root)=>createScene(renderer,root,stages)).then(setModel).catch(err=>{console.error(err);fail(true)})
 },[])
 useEffect(()=>{
   if(pathname==='/library')open('library')
 },[pathname])
 useLayoutEffect(()=>{if(!inside&&!chapter)model?.resize(w,h)},[model,w,h,inside,chapter])
 useLayoutEffect(()=>{
   document.querySelector('.landscape').style.transform='scale('+(1+(small?.355:.013)*t)+')'
   document.querySelector('.flock').style.top=small?(36-15*t)+'%':''
   if(!model||inside||chapter)return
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
 },[model,p,viewport,inside,chapter])
 function enter(library=false){
   if(!library&&(p!==0||scrollY!==0))return
   setOrigin(library)
   setInside(true)
   if(!still.matches)canvas.current.animate([{opacity:.28},{opacity:1}],{duration:380})
   requestAnimationFrame(()=>document.getElementById('exit')?.focus({preventScroll:true}))
 }
 function leave(){
   if(direct){state?.from?navigate(-1):navigate('/',{replace:true});return}
   setInside(false)
   if(fromLibrary){open('library');return}
   requestAnimationFrame(()=>document.getElementById('enter')?.focus({preventScroll:true}))
 }
 function visit(code){
   open(null)
   if(code===10)enter(true)
   else if(code===8)navigate('/geometry')
   else setChapter(code)
 }
 function endChapter(library){
   setChapter(null)
   if(library)open('library')
   else actions.current.select(0)
 }
 return <>
   {v2&&pathname==='/exhibition'&&!chapter&&!inside&&<Ranges/>}
   {!chapter&&<Header open={open} inside={inside} leave={leave}/>}
   <div hidden={inside||!!chapter}>
     <Heading t={t} small={small}/>
     <Detail p={p} open={open} slot={slot}/>
     <Footer p={p} actions={actions} open={open}/>
   </div>
   <div role="img" id="view" ref={canvas} aria-label={inside?'Монгол гэрийн дотор тал':'Таван ханатай монгол гэрийн 3D загвар'}/>
   <div id="loading" role="status" hidden={!!model}>{failed?'3D загварыг ачаалж чадсангүй. WebGL 2 дэмждэг хөтчөөр нээнэ үү.':'Гэрээ барьж байна…'}</div>
   {door&&!inside&&!chapter&&p===0&&<button id="enter" style={door} onClick={()=>enter()} aria-label="Орох">
     <span><svg viewBox="0 0 24 24"><path d="M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5"/></svg>Орох</span>
   </button>}
   {inside&&model&&<Interior walk={v2} model={model} leave={leave} viewport={viewport}/>}
   {chapter&&<Study model={model} viewport={viewport} chapter={chapter} back={()=>endChapter(true)} home={()=>endChapter(false)}/>}
   {dialog&&<Dialog id={dialog} close={()=>{open(null);if(pathname==='/library')navigate('/',{replace:true})}} visit={visit} ready={!!model} choose={actions.current.select} current={Math.round(p)}/>}
 </>
}
const pageNames={'/interior':'Гэрийн дотор','/assembly':'Өөрөө гэрээ барья','/exhibition':v2?'3D үзэсгэлэн · Гэр хураах дараалал':'Эд ангийн 3D үзэсгэлэн','/geometry':'Геометр ба хэмжээс','/library':'Мэдлэгийн сан'}
function Museum(){
 const {pathname}=useLocation()
 const navigate=useNavigate()
 useLayoutEffect(()=>{
   document.title=(pageNames[pathname]||'Монгол гэр')+' · Нүүдлийн музей'
   const gallery=pathname===(v2?'/':'/exhibition')
   document.body.classList.toggle('interactive',pathname==='/assembly'||gallery)
   document.body.dataset.page=pathname.slice(1)||'home'
   if(gallery||pathname==='/geometry'||pathname==='/assembly'){document.body.style.height='';scrollTo(0,0)}
 },[pathname])
 return <Routes>
   <Route path="/assembly" element={<Builder/>}/>
   <Route path={v2?'/':'/exhibition'} element={<Gallery homeTitle={v2?<TitleArt/>:null}/>}/>
   <Route path={v2?'/exhibition':'/'} element={<GerTour/>}/>
   {v2&&<Route path="/interior" element={<GerTour key="interior"/>}/>}
   <Route path="/geometry" element={<Geometry back={()=>navigate('/library')} home={()=>navigate('/')}/>}/>
   <Route path="*" element={<GerTour/>}/>
 </Routes>
}
// Preserve direct file bookmarks under static hosting and file://.
const entry=document.body.dataset.entry
if(!location.hash&&entry)history.replaceState(null,'','#/'+entry)
createRoot(document.getElementById('app')).render(<HashRouter><Museum/></HashRouter>)
