import {useState} from 'react'
import {createPortal} from 'react-dom'
import {topics,sources} from './reference/content.js'

export function Sources({topic,inline=false,model=false,ropes=false}){
 const [show,set]=useState(false)
 const [title,,,ids]=topics[topic-1]
 const links=<div className="references">
   {model&&<p>Тоо ширхэг, хэмжээ, байрлалыг үзүүлэнгийн таван ханатай гэрийн 3D загвараас авсан. Бодит гэрийн хийц өөр байж болно.</p>}
   <strong>Холбогдох эх сурвалж</strong>
   {ids.map(i=><a key={i} href={sources[i][1]} target="_blank" rel="noopener noreferrer">
     <span>{sources[i][0]}</span><span aria-hidden="true">↗</span>
   </a>)}
   {ropes&&<>
     <a href="https://www.si.edu/object/rope%3Anmnhanthropology_8939100" target="_blank" rel="noopener noreferrer">Смитсоны музей · Сүлжмэл уяа <span>↗</span></a>
     <a href="https://silkroadmongolia.com/product/horse-hair-ropes-for-mongolian-yurt/" target="_blank" rel="noopener noreferrer">Хялгасан оосрын гэрэл зураг <span>↗</span></a>
   </>}
 </div>
 if(inline)return links
 return <>
   <button className="cite" type="button" title="Эх сурвалж" aria-label={'Эх сурвалж · '+title} aria-haspopup="dialog" onClick={()=>set(true)}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1"/></svg><span>Эх сурвалж</span>
   </button>
   {show&&createPortal(<dialog className="source-sheet" aria-label="Эх сурвалж" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>set(false)}>
    <div className="bar"><h2>{title}</h2><button className="round" aria-label="Хаах" onClick={()=>set(false)}>×</button></div>
    {links}
   </dialog>,document.body)}
 </>
}
