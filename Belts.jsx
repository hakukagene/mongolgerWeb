import {Sources} from './Sources.jsx'
import {useState} from 'react'

// Measured in the assembled GLB, in metres. Radius is the centre of the braid.
// The unwrapped arc runs between the two jambs, without knot allowance.
const radius=2.533
const arc=radius*(2*Math.PI-2*Math.asin(.542/radius))
const heights=[1.269,.7602,.24425].map(y=>Math.round(y*100))
const labels=['Дээд','Дунд','Доод']
const gap=Math.round(50*(1.269-.24425))
export function BeltFacts({open}){
 return <div className="belt-facts">
    <dl>
      <div><dt>Тоо ширхэг</dt><dd>3 ш</dd></div>
      <div><dt>Нэг ороолт</dt><dd>≈ {arc.toFixed(1)} м</dd></div>
      <div><dt>Хоорондын зай</dt><dd>≈ {gap} см</dd></div>
    </dl>
    <button id="dimensions" onClick={open} aria-haspopup="dialog">
      <svg viewBox="0 0 24 24"><path d="M2 16 16 2l6 6L8 22zM6 12l3 3m1-7 3 3m1-7 3 3"/></svg>
      Хэмжээс, байрлал <span>→</span>
    </button>
 </div>
}
export function BeltDiagram(){
 const [index,select]=useState(0)
 return <div className="measurements">
   <p>Бүслүүр бүрийг хаалганы нэг хатавчнаас нөгөө хатавч хүртэл гэрийн гадуур тойруулж татна. Хураахдаа үзүүрийн уяаг тайлж, бүслүүрээ суллан орооно.</p>
   <h3>Газраас хэмжсэн өндөр</h3>
   <svg className="diagram" viewBox="0 0 440 210" role="img" aria-label={labels[index]+' бүслүүр газраас '+heights[index]+' см өндөрт байна'}>
     <g stroke="#8d7d62" strokeWidth="1.6" fill="#fffbef">
       <path d="M30 84 141 32h68l111 52v104H30z"/>
       <path d="M141 32Q175 9 209 32M30 84h290M141 32 108 84M209 32l33 52"/>
       <path d="M10 188h410" stroke="#ac9566"/>
       <path d="M30 178h290v10H30z" fill="#325374"/>
       <path d="M138 84h74v104h-74z" fill="#b04f27" stroke="#74301d"/>
       <path d="M146 92h58v88h-58zM146 136h58m-29-44v88m-25-65 10-12 10 12-10 12zm30 0 10-12 10 12-10 12zm-30 43 10-12 10 12-10 12zm30 0 10-12 10 12-10 12z" fill="none" stroke="#f7bc6b"/>
     </g>
     {heights.map((v,i)=><path key={v} d={`M30 ${188-v*.72}h108m74 0h108`} stroke={i===index?'#aa481e':'#635b51'} strokeWidth={i===index?6:2.5}/>)}
     <path d={`M323 ${188-heights[index]*.72}h32M345 ${188-heights[index]*.72}V188m-8 0h16`} stroke="#aa481e"/>
     <text x="391" y={Math.min(184,194-heights[index]*.72)} stroke="none" fill="#8a3918" textAnchor="middle" fontSize="17" fontWeight="800">{heights[index]} см</text>
   </svg>
   <div className="levels">{labels.map((name,i)=><button key={name} aria-pressed={index===i} onClick={()=>select(i)}>{name}<b>{heights[i]} см</b></button>)}</div>
   <p className="note">Эдгээр нь таван ханатай энэ 3D загварын ойролцоо хэмжээс. Нэг ороолтын {arc.toFixed(1)} м уртад зангилаа хийхэд үлдээх үзүүрүүдийг тооцоогүй.</p><Sources topic={3} inline/>
 </div>
}
