import {Sources} from './Sources.jsx'
import {useState} from 'react'

const diameter=4.9,radius=diameter/2,crown=1.4
const n=x=>x.toFixed(2)
const metrics=[
 ['Гэрийн голч',n(diameter),'м','D = 2 × 2.45','Ханын нэг захаас гол цэгийг дайран эсрэг талд хүрэх зай.'],
 ['Ханын радиус',n(radius),'м','r = 4.90 ÷ 2','Гэрийн төвөөс хана хүртэлх зай нь голчийн хагастай тэнцүү.'],
 ['Ханын тойргийн урт',n(Math.PI*diameter),'м','C = π × 4.90','Хаалганы хэсгийг оруулж, ханын бүтэн тойргоор тооцсон урт.'],
 ['Шалны талбай',n(Math.PI*radius*radius),'м²','S = π × 2.45²','Тойргийн талбайг олохдоо радиусыг квадрат зэрэгт дэвшүүлж, π тоогоор үржүүлнэ.'],
 ['Тоононы голч',n(crown),'м','D = 2 × 0.70','Тоононы төвийг дайран мөөрний гадна хоёр захыг холбосон зай.']
]
const r=174,cr=r*crown/diameter
function Plan({index}){
 const axis=index===4?cr:r
 return <svg className="blueprint" viewBox="-228 -228 456 456" role="img" aria-label={metrics[index].slice(0,3).join(' ')}>
   <defs>
     <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#acc8d4" opacity=".33"/></pattern>
     <pattern id="shade" width="7" height="7" patternTransform="rotate(35)" patternUnits="userSpaceOnUse"><path d="M1 0v7" stroke="#ffcd70" opacity=".55"/></pattern>
   </defs>
   <rect x="-228" y="-228" width="456" height="456" fill="url(#dots)"/>
   <g stroke="#dce7e9" opacity=".88">
    <circle r="191" strokeDasharray="1 6" opacity=".6"/>
    <path d="M-207 0h414M0-207v414" strokeDasharray="4 6" opacity=".6"/>
    <circle r={r} fill="#143853" strokeWidth="3"/>
    <circle r="165"/>
    {Array.from({length:88},(_,i)=><g key={i} transform={`rotate(${360*i/88})`}>
      <path d={`M0 ${cr}V165`} strokeWidth={i%11===0?2:1} opacity={i%11===0?.9:.48}/>
      <path d="M-5.9 165 5.9 174m-11.8 0 11.8-9" strokeWidth=".8"/>
    </g>)}
    <circle r={cr} fill="#0d2a42" strokeWidth="3"/>
    <circle r={cr-6}/>
    <circle r="13" strokeWidth="2"/>
    {[0,45,90,135,180,225,270,315].map(a=><path d="M0 13V44" strokeWidth="2" key={a} transform={`rotate(${a})`}/>)}
    <path d="M-37 162h74v16h-74z" fill="#163954"/>
    <path d="M-32 166h64v8h-64zM0 166v8"/>
   </g>
   <g key={index} stroke="#ffcc73" strokeWidth="3" className="measure-ink">
    {index===3?<circle r={r} fill="url(#shade)"/>:index===2?<circle r={r} strokeWidth="6"/>:
    <g>{index===4&&<circle r={cr}/>}
      <path d={`M${index===1?0:-axis} 0H${axis}m-8 -5 8 5-8 5`}/>
      {index!==1&&<path d={`M${-axis+8} -5l-8 5 8 5`}/>}
      <circle r="4" fill="#ffcc73"/>
    </g>}
    <g transform={`translate(${index===1?87:0} ${index===2?-174:index===3?0:-24})`}>
     <rect x="-52" y="-15" width="104" height="30" rx="7" fill="#ffdb90" stroke="none"/>
     <text fill="#113048" stroke="none" textAnchor="middle" y="6" fontSize="16" fontWeight="800">{metrics[index][1]} {metrics[index][2]}</text>
    </g>
   </g>
   <text stroke="none" fill="#f8f2de" textAnchor="middle" y="210" fontSize="11" letterSpacing="3">ҮҮД</text>
 </svg>
}
export default function Geometry({back,home}){
 const [index,select]=useState(0)
 const [name,value,unit,formula,body]=metrics[index]
 return <article className="geometry" aria-label="Геометр ба хэмжээс">
   <div className="geo-wrap">
     <nav><button onClick={back}>← Мэдлэгийн сан</button><button onClick={home}>Нүүр хуудас ↗</button></nav>
     <div className="geo-heading"><div className="meta-row"><small>08  /  Таван ханатай гэр</small><Sources topic={8} model/></div><h1>Геометр ба хэмжээс</h1></div>
     <div className="geo-layout">
      <section className="plan">
        <Plan index={index}/>
        <div>Дээрээс харсан байдал <span>5 хана  ·  88 унь</span></div>
      </section>
      <section className="geo-data">
        <h2>Ханын тойрог ба тооно</h2>
        <p>Хэмжээсээ сонгож, зураг дээр хаанаас хаа хүртэл хэмжсэнийг хараарай.</p>
        {metrics.map(([label,num,u],i)=><button key={label} aria-pressed={index===i} onClick={()=>select(i)}>
          <span>{label}</span><strong>{num} {u}</strong></button>)}
        <div className="formula" aria-live="polite"><small>{name}</small><h3>{formula} {index===2||index===3?'≈':'='} {value} {unit}</h3><p>{body}</p></div>
      </section>
     </div>
     <p className="fineprint">Эдгээр нь үзүүлэнгийн таван ханатай гэрийн хэмжээс. Ханын дэлгэлтээс хамаарч ижил тооны ханатай гэрийн голч өөр байж болно.</p>
   </div>
 </article>
}
