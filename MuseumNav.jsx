import {Link} from 'react-router-dom'
import {useState} from 'react'
export function PageLinks({active,onHome}){
 const v2=document.body.dataset.version==='2'
 return <div className="page-links">
  {v2&&<>
  <Link to="/" id="home-link" aria-current={active==='home'?'page':undefined} onClick={onHome}>
   <svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/></svg>Гэрийн бүтэц</Link>
  <Link to="/interior" state={{from:active}} id="inside-link">
   <svg viewBox="0 0 24 24"><path d="M13 3h7v18h-7M3 12h12m-5-5 5 5-5 5"/></svg>Гэрт орох</Link>
  </>}
  <Link to="/exhibition" id="exhibit-link" aria-current={active==='exhibition'?'page':undefined}>
   <svg viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>{v2?'Гэр барих дараалал':'3D үзэсгэлэн'}</Link>
  <Link to="/assembly" id="build-link" aria-current={active==='assembly'?'page':undefined}>
   <svg viewBox="0 0 24 24"><path d="m3 18 10-10 3 3L6 21l-3-3ZM9 5l4-3 4 2 5 5-5 5-3-3 1-2-4-4z"/></svg>Гэр барих</Link>
 </div>
}
export function MuseumHeader({active,children,onHome}){
 return <header className="museum-head">
   <Link className="home-link" to="/" onClick={onHome} aria-label="Нүүдлийн музей · Нүүр хуудас">
    <svg viewBox="0 0 52 44"><path d="M3 21 20 11h12l17 10v16q-23 6-46 0zM3 21q23 6 46 0M20 11l-8 11m20-11 8 11M23 12l-2 12m8-12 2 12M3 27l17 2m12 0 17-2M3 32l17 2m12 0 17-2M20 39V24h12v15M19 11q7-7 14 0M26 2v2M17 5l2 2m16-2-2 2"/></svg>
    <span>Нүүдлийн музей</span>
   </Link>
   <PageLinks active={active} onHome={onHome}/>
   <div className="tools">{children}</div>
 </header>
}
export function Help({children}){
 const [show,set]=useState(false)
 return <><button className="tool q" aria-label="Заавар" title="Заавар" onClick={()=>set(true)}>?</button>
 {show&&<dialog className="help" ref={node=>{if(node&&!node.open)node.showModal()}} onCancel={()=>set(false)}>
   <div className="bar"><h2>Заавар</h2><button className="round" aria-label="Хаах" onClick={()=>set(false)}>×</button></div>
   {children}<button className="primary" onClick={()=>set(false)}>Ойлголоо</button>
 </dialog>}</>
}
