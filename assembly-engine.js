import * as T from 'three'
import {studio,v,smooth,reduced} from './workspace.js'

const groups=[
 ['khana','Хана','Ханаа дэлгэе','Ханын сараалжийг тойргийн дагуу дэлгэж, үүдний зайг үлдээнэ.'],
 ['door','Хаалга','Хаалгаа байрлуулъя','Хаалганы хоёр хатавчийг ханын үзүүртэй холбоно.'],
 ['bagana','Багана','Баганаа босгоё','Хос багана тоононы мөөрийг доороос нь тулна.'],
 ['toono','Тооно','Тооноо өргөе','Тооноо хос баганын толгой дээр тэгш байрлуулна.'],
 ['uni','Унь','Униа өлгөе','Унины зэтийг тоононд суулгаж, нөгөө үзүүрийг ханын толгой эсвэл тотгонд тулгана.'],
 ['inner_liner','Дотуур бүрээс','Дотуур бүрээсээ татъя','Унь, дээврийн эсгий хоёрын дунд дотуур бүрээс орно.'],
 ['wall_felt','Туурга','Туургаа тавья','Ханын гадуур дулаалгын эсгий туургаа тойруулна.'],
 ['roof_felt','Дээврийн эсгий','Дээврээ тавья','Дээврийн эсгийг унины налууг дагуулан байрлуулна.'],
 ['rain_sheet','Усны хамгаалалт','Усны хамгаалалтаа татъя','Дээврийн эсгийн дээгүүр усны хамгаалалт татна.'],
 ['outer_wall','Цагаан туурга','Туургаа бүрье','Эсгий туурганы гадуур цагаан даавуу татна.'],
 ['outer_roof','Цагаан дээвэр','Дээврээ бүрье','Усны хамгаалалт дээр цагаан бүрээсээ тэгшилж тавина.'],
 ['skirt','Хаяавч','Хаяагаа битүүлье','Хаяавчийг ханын доод ирмэгээр тойруулна.'],
 ['orh','Өрх','Өрхөө тавья','Өрхөө тоононд тааруулж, оосруудыг бэхэлнэ.'],
 ['belt','Бүслүүр','Бүслүүрээ татъя','Гэрийн гадуур гурван бүслүүрийг доороос дээш дараалуулан татна.']
]
export const lessons=groups.map(([key,label,title,hint],index)=>({key,label,title,hint,index}))
const byKey=Object.fromEntries(lessons.map(o=>[o.key,o]))
const choices=[
 ['khana','door','bagana'],['bagana','toono','door'],['door','bagana','uni'],['toono','bagana','uni'],['khana','uni','bagana'],
 ['wall_felt','roof_felt','inner_liner'],['wall_felt','outer_wall','roof_felt'],['belt','roof_felt','outer_roof'],
 ['skirt','orh','rain_sheet'],['outer_wall','skirt','outer_roof'],['orh','outer_roof','rain_sheet'],
 ['belt','outer_wall','skirt'],['orh','belt','inner_liner'],['uni','belt','skirt']
]
export function sequence(parts){
 return lessons.flatMap(section=>{
   const list=parts.filter(p=>p.k===section.key)
   if(!list.length)throw Error(section.key)
   const grouped=section.key==='khana'||section.key==='uni'
   return list.map((part,i)=>({part,...section,num:i+1,count:list.length,batch:grouped?list.slice(i):[part],options:choices[section.index].map(k=>byKey[k])}))
 })
}
function makeThumb(api,part){
 const {renderer,camera,scene,root}=api
 root.visible=false
 const pivot=new T.Group(),model=part.node.clone()
 model.position.sub(part.center)
 pivot.add(model);scene.add(pivot)
 pivot.rotation.set(['toono','belt','skirt','orh'].includes(part.k)?.66:.33,part.k==='uni'?1.54:part.k==='khana'?-.83:-.28,0)
 const box=new T.Box3().setFromObject(pivot,true),size=box.getSize(v())
 pivot.position.sub(box.getCenter(v()))
 const s=Math.min(196/size.x,104/size.y)
 Object.assign(camera,{left:-110/s,right:110/s,top:60/s,bottom:-60/s})
 camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 const png=renderer.domElement.toDataURL()
 scene.remove(pivot);root.visible=true
 return png
}
export async function gameScene(canvas){
 const api=await studio(canvas)
 const {parts,root,frame,renderer,scene}=api
 const tasks=sequence(parts),thumbs={}
 renderer.setPixelRatio(1);renderer.setSize(220,120,false)
 for(const l of lessons)thumbs[l.key]=makeThumb(api,tasks.find(t=>t.key===l.key).part)
 api.resize()
 const ring=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:160},(_,i)=>v(2.45*Math.sin(i*Math.PI/80),0,2.45*Math.cos(i*Math.PI/80)))),new T.LineDashedMaterial({color:0xfff0ac,dashSize:.15,gapSize:.08,depthTest:false,transparent:true,opacity:.94}))
 ring.computeLineDistances();root.add(ring)
 const shade=new T.Mesh(new T.CircleGeometry(2.53,128),new T.MeshBasicMaterial({color:0x3a321f,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}))
 shade.rotation.x=-Math.PI/2;shade.position.y=-.018;root.add(shade)
 const ghost=new T.MeshBasicMaterial({color:0xffe39a,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide})
 let active,copy,point,frameID=0,batch
 function prepare(index){
   cancelAnimationFrame(frameID)
   if(copy){root.remove(copy);copy=null}
   const task=tasks[index]
   const placed=new Set(tasks.slice(0,index).map(t=>t.part.id))
   const stage=task?.index??lessons.length
   for(const p of parts){
     api.reset(p)
     p.node.visible=placed.has(p.id)||p.id==='floor'||stage>=lessons.length||
       (stage>=1&&p.k==='wall_lace')||(stage>=2&&['hoslon','jamb_tie'].includes(p.k))||
       (stage>=5&&p.k==='chagtaga')||(stage>=13&&p.k==='roof_tie')
   }
   ring.visible=stage===0
   const high=stage===0||stage===4
   const tilt=stage===0?.52:stage===4?.46:stage===12?.72:.235
   root.rotation.set(tilt,-.32,0)
   const portrait=frame.w<frame.h
   const unit=Math.min(frame.w*(portrait?.156:.113),frame.h/(high?7.2:6.55))
   if(!task){
     const stacked=matchMedia('(max-aspect-ratio: 1/1)').matches
     if(stacked)api.fit(Math.min(frame.w*.166,frame.h*.133),frame.w*.5,frame.h*.31)
     else api.fit(Math.min(frame.w*.092,frame.h*.22),frame.w*.29,frame.h*.56)
   }else api.fit(unit,frame.w*.5,frame.h*(portrait?(high?.49:.52):(high?.45:.475)))
   root.position.copy(v(0,-1.07,0).applyEuler(root.rotation))
   active=task?.part
   batch=task?.batch
   if(active){
     copy=active.node.clone()
     copy.traverse(m=>{if(m.isMesh)m.material=ghost})
     copy.visible=true;root.add(copy)
     const dest=active.center.clone()
     if(['wall_felt','outer_wall','skirt','belt'].includes(task.key))dest.set(1.48,active.home.y,2.05)
     if(['inner_liner','roof_felt','outer_roof','rain_sheet'].includes(task.key))dest.set(-.6,1.95,1.43)
     if(task.key==='orh')dest.set(0,2.33,-.65)
     point=api.screen(root.localToWorld(dest))
   }
   api.render()
   return point
 }
 function carry(x,y){
   if(!active)return
   const pos=v((x-frame.w/2)/frame.unit,(frame.h/2-y)/frame.unit,7)
   active.node.visible=true
   active.node.scale.setScalar(.53)
   active.node.position.copy(root.worldToLocal(pos))
   api.render()
 }
 function attach(finish){
   // Animate the whole ring on one clock, independent of the frame rate.
   const stagger=active.k==='uni'?18:active.k==='khana'?155:0
   const duration=active.k==='uni'?330:440
   const items=batch.map((p,i)=>{
     const o=p.node,from=o.visible?o.position.clone():p.home.clone().add(v(0,.87,.35))
     return {p,o,from,init:o.visible?.53:.91,delay:i*stagger}
   })
   if(copy)copy.visible=false
   const start=performance.now()
   function pose({p,o,from,init},t){
     o.visible=true
     o.position.lerpVectors(from,p.home,t)
     o.position.y+=.28*Math.sin(t*Math.PI)
     o.scale.setScalar(init+(1-init)*t)
     if(p.k==='khana'){
       o.scale.x=.18+.82*t;o.scale.z=.18+.82*t
       o.scale.y=1+.18*(1-t)
     }
     if(p.k==='belt'){
       o.scale.set(1+.26*(1-t),1,1+.26*(1-t))
       o.position.copy(p.home);o.position.y+=.22*(1-t)
     }
     if(p.k==='uni'){
       o.quaternion.copy(p.q)
       o.rotateX((1-t)*.55)
     }
   }
   function step(now){
     const elapsed=reduced.matches?Infinity:Math.max(0,now-start)
     for(const item of items){
       if(item.done||elapsed<item.delay)continue
       const t=smooth((elapsed-item.delay)/duration)
       pose(item,t)
       item.done=t===1
     }
     api.render()
     if(!items.at(-1).done)frameID=requestAnimationFrame(step)
     else finish()
   }
   frameID=requestAnimationFrame(step)
 }
 return {tasks,thumbs,prepare,carry,attach,resize:api.resize,dispose(){cancelAnimationFrame(frameID);renderer.dispose()}}
}
