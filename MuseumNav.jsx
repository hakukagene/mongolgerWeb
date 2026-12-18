import {useState} from 'react'
export function PageLinks({active}){
 return <div className="page-links">
  <a href="exhibition.html" id="exhibit-link" aria-current={active==='exhibition'?'page':undefined}>
   <svg viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>3D үзэсгэлэн</a>
  <a href="assembly.html" id="build-link" aria-current={active==='assembly'?'page':undefined}>
   <svg viewBox="0 0 24 24"><path d="m3 18 10-10 3 3L6 21l-3-3ZM9 5l4-3 4 2 5 5-5 5-3-3 1-2-4-4z"/></svg>Гэр барих</a>
 </div>
}
export function MuseumHeader({active,children}){
 return <header className="museum-head">
   <a className="home-link" href="ger.html" aria-label="Нүүдлийн музей · Нүүр хуудас">
    <svg viewBox="0 0 52 44"><path d="M3 21 20 11h12l17 10v16q-23 6-46 0zM3 21q23 6 46 0M20 11l-8 11m20-11 8 11M23 12l-2 12m8-12 2 12M3 27l17 2m12 0 17-2M3 32l17 2m12 0 17-2M20 39V24h12v15M19 11q7-7 14 0M26 2v2M17 5l2 2m16-2-2 2"/></svg>
    <span>Нүүдлийн музей</span>
   </a>
   <PageLinks active={active}/>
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
