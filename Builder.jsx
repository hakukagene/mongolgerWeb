import {Link} from 'react-router-dom'
import {mountView} from './runtime.js'
import {Sources} from './Sources.jsx'
import {useRef,useState,useEffect,useLayoutEffect} from 'react'
import {gameScene,lessons} from './assembly-engine.js'
import {MuseumHeader,Help} from './MuseumNav.jsx'

function clock(ms){
 const s=Math.floor(ms/1000)
 return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function play(audio,ok,final){
 if(!audio.current)audio.current=new AudioContext()
 const ctx=audio.current
 if(ctx.state==='suspended')ctx.resume()
 const notes=final?[392,494,587,784]:ok?[523,784]:[270,185]
 notes.forEach((freq,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.077
   osc.type='sine';osc.frequency.value=freq
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.105,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.26)
   osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+.28)
 })
}
export function Builder(){
 const canvas=useRef(),api=useRef(),audio=useRef(),start=useRef(null),busy=useRef(false)
 const drag=useRef()
 const [ready,loaded]=useState(false),[error,fail]=useState(false)
 const [index,setIndex]=useState(0),[wrong,miss]=useState(0),[elapsed,time]=useState(0)
 const [selected,select]=useState(null),[sound,setSound]=useState(true),[feedback,say]=useState(null)
 const [target,place]=useState(null),[moving,move]=useState(false),[restart,ask]=useState(false)
 const game=api.current,task=game?.tasks[index],total=game?.tasks.length||0,done=ready&&!task
 const grouped=task?.batch.length>1
 const action=grouped?(task.key==='khana'?'5 хана дэлгэх':'88 унь өлгөх'):''
 const score=Math.max(0,index*10-wrong*5)
 const begin=()=>{
   if(start.current===null)start.current=performance.now()
   if(sound&&!audio.current)audio.current=new AudioContext()
 }
 useEffect(()=>{
   mountView(canvas.current,'assembly',gameScene).then(data=>{if(!data||!canvas.current)return;api.current=data;loaded(true)}).catch(e=>{console.error(e);fail(true)})
   const timer=setInterval(()=>{if(start.current!==null)time(performance.now()-start.current)},250)
   return ()=>{api.current?.dispose();clearInterval(timer);audio.current?.close()}
 },[])
 useLayoutEffect(()=>{
   if(!game)return
   const prepare=()=>{
     if(busy.current)return
     game.resize()
     const pt=game.prepare(index)
     place(task?pt:null)
   }
   prepare()
   const obs=new ResizeObserver(prepare)
   obs.observe(canvas.current)
   return ()=>obs.disconnect()
 },[game,index])
 useEffect(()=>{
   if(!feedback)return
   const id=setTimeout(()=>say(null),feedback.bad?3500:1100)
   return ()=>clearTimeout(id)
 },[feedback])
 function mistake(msg){
   miss(n=>n+1);say({bad:true,msg})
   if(sound)play(audio,false)
 }
 function correct(){
   if(busy.current||!task)return
   begin()
   busy.current=true;move(true);select(null)
   const next=index+task.batch.length,final=next===total
   if(sound)play(audio,true,final)
   say({msg:task.label+'  +'+task.batch.length*10})
   game.attach(()=>{
     busy.current=false;move(false)
     if(final){time(performance.now()-start.current);start.current=null;say(null)}
     setIndex(next)
   })
 }
 function choose(option){
   if(busy.current)return
   begin()
   if(option.key!==task.key){
     select(null)
     mistake('Энэ бол '+option.label.toLowerCase()+'. Одоо «'+task.label+'»-ыг сонгоно. '+task.hint)
     return
   }
   if(grouped){correct();return}
   select(option.key);say(null)
 }
 function down(e,option){
   if(busy.current||e.button!==0)return
   begin()
   e.currentTarget.setPointerCapture(e.pointerId)
   drag.current={x:e.clientX,y:e.clientY,option}
 }
 function onMove(e){
   const d=drag.current
   if(!d||busy.current)return
   if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return
   d.moved=true
   select(d.option.key)
   const r=canvas.current.getBoundingClientRect()
   if(d.option.key===task.key)game.carry(e.clientX-r.x,e.clientY-r.y)
   else{
     const ghost=document.getElementById('wrong-piece')
     ghost.src=game.thumbs[d.option.key];ghost.hidden=false
     ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'
   }
 }
 function cancel(){
   drag.current=null;select(null)
   const img=document.getElementById('wrong-piece')
   if(img)img.hidden=true
   if(!busy.current)game.prepare(index)
 }
 function release(e){
   const d=drag.current
   drag.current=null
   if(!d||busy.current)return
   document.getElementById('wrong-piece').hidden=true
   if(!d.moved||d.option.key!==task.key){choose(d.option);return}
   const r=canvas.current.getBoundingClientRect()
   if(Math.hypot(e.clientX-r.x-target.x,e.clientY-r.y-target.y)<Math.max(44,Math.min(85,r.width*.09)))correct()
   else{cancel();mistake('Гэрэлтсэн дугуй дээр тавиарай. '+task.hint)}
 }
 function reset(){
   if(busy.current)return
   start.current=null;miss(0);time(0);select(null);say(null);ask(false)
   setIndex(0);place(game.prepare(0))
 }
 return <div className="work builder">
   <MuseumHeader active="assembly">
    <button className="tool" disabled={moving||index===0&&!wrong} aria-label="Дахин эхлэх" title="Дахин эхлэх" onClick={()=>ask(true)}>↺</button>
    <button className="tool" id="game-sound" aria-pressed={sound} aria-label="Тоглоомын чимээ" onClick={()=>setSound(!sound)}>
     <svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>{sound?<path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>:<path d="m16 10 5 5m0-5-5 5"/>}</svg>
    </button>
    <Help><p>Заасан эд ангийг доороос чирж гэрэлтсэн дугуй дээр тавина. Эсвэл эд ангиа сонгоод дугуйг дарна.</p>
    <p>Хугацаа эхний сонголтоос эхэлнэ. Зөв байрлуулбал 10 оноо нэмнэ. Буруу сонголт, алдсан байрлал бүрд 5 оноо хасна.</p>
    <p>«5 хана дэлгэх» болон «88 унь өлгөх» товчийг тус бүр нэг удаа дарна. Ханын боолт, оосрууд автоматаар бэхлэгдэнэ.</p></Help>
   </MuseumHeader>
   <main className="playfield">
    <div role="img" ref={canvas} id="build-canvas" aria-label="Гэр угсрах талбай"/>
    {!ready&&<div className="work-load">{error?'WebGL 2 дэмждэг хөтчөөр нээнэ үү.':'Гэрийн модоо бэлдэж байна…'}</div>}
    {task&&<>
      <section className="instruction">
        <div className="meta-row"><small>Алхам {String(task.index+1).padStart(2,'0')} / {lessons.length}</small><Sources topic={4} model/></div>
        <h1>{task.title}</h1>
        <p className="wide-hint">{task.hint}</p>
        <details className="step-hint" key={task.key}><summary>Заавар</summary><p>{task.hint}</p></details>
        {grouped?<b>{moving?(task.key==='khana'?'Ханаа дэлгэж байна…':'Униа өлгөж байна…'):'Нэг удаа дараарай'}</b>:task.count>1&&<b>{task.label} {task.num} / {task.count}</b>}
      </section>
      <div className="scoreboard">
        <div><small>Оноо</small><strong>{score}</strong></div>
        <div><small>Хугацаа</small><strong>{clock(elapsed)}</strong></div>
      </div>
      {target&&!moving&&<button id="drop" aria-label={action||'Энд байрлуулах'} className={selected?'armed':''} style={{left:target.x,top:target.y}}
       onClick={()=>grouped||selected===task.key?correct():say({bad:true,msg:'Эхлээд доорх сонголтоос «'+task.label+'»-ыг авна уу.'})}>+</button>}
      <div className="tray-wrap">
       {feedback&&<div role="status" className={feedback.bad?'feedback wrong':'feedback'}>{feedback.msg}</div>}
       <div className="tray">
        {task.options.map(o=><button key={o.key} data-piece={o.key} className={grouped&&task.key===o.key?'batch-action':''} aria-pressed={selected===o.key} disabled={moving}
          onPointerDown={e=>down(e,o)} onPointerMove={onMove} onPointerUp={release} onPointerCancel={cancel} onClick={e=>{if(e.detail===0)choose(o)}}>
          <img draggable="false" src={game.thumbs[o.key]} alt=""/><span>{grouped&&o.key===task.key?action:o.label}</span>
        </button>)}
       </div>
      </div>
      <img id="wrong-piece" hidden alt=""/>
    </>}
   </main>
   <footer className="work-bar"><Link to="/">← Нүүр</Link>
    <span className="game-instruction">{done?'Гэр бэлэн боллоо':grouped?(moving?'Байрлуулж байна…':'«'+action+'» товчийг дараарай'):selected?'Гэрэлтсэн дугуй дээр тавиарай':'Эд ангиа сонгоод чирж тавина уу'}</span>
    <div className="build-progress"><progress max={total||1} value={index}/>{index} / {total}</div>
   </footer>
   {(done||restart)&&<dialog className={'finish'+(done?' won':'')} ref={node=>{if(node&&!node.open)node.showModal()}} onCancel={e=>{if(done)e.preventDefault();else ask(false)}}>
    <small>Өөрөө гэрээ барья</small>
    <h2>{done?'Гэрээ барьж дууслаа!':'Дахин эхлэх үү?'}</h2>
    {done?<><p>Таван ханаа дэлгэж, 88 униа өлгөж, гурван бүслүүрээ татлаа.</p>
     <dl><div><dt>Оноо</dt><dd>{score} / {total*10}</dd></div><div><dt>Хугацаа</dt><dd>{clock(elapsed)}</dd></div><div><dt>Алдаа</dt><dd>{wrong}</dd></div></dl></>:<p>Одоогийн оноо, явц шинээр эхэлнэ.</p>}
    <button className="primary" onClick={reset}>Дахин эхлэх</button>
    {done?<Link to="/">Нүүр хуудас руу буцах</Link>:<button onClick={()=>ask(false)}>Үргэлжлүүлэх</button>}
   </dialog>}
 </div>
}
