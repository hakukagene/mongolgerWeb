import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {modelData} from './main.js'
import {border} from './scene.js'
import {describe} from './catalog.js'

export const v=(...a)=>new T.Vector3(...a)
export const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a))
export const smooth=a=>{const x=clamp(a);return x*x*(3-2*x)}
export const reduced=matchMedia('(prefers-reduced-motion:reduce)')
export async function studio(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0,0)
 const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,160)
 camera.position.z=80
 const sunlight=new T.DirectionalLight(0xffefd6,2.06)
 sunlight.position.set(-4,7,4)
 const fill=new T.DirectionalLight(0xfff4e4,.70)
 fill.position.set(4,1,6)
 scene.add(root,sunlight,fill,new T.HemisphereLight(0xe3f0ff,0xf2d3b2,1.35))
 const gltf=await new GLTFLoader().parseAsync(await modelData(),'')
 const nodes=[]
 gltf.scene.traverse(o=>{
   if(o.userData.mn)nodes.push(o)
   if(!o.isMesh)return
   const old=o.material
   const m=o.material=new T.MeshLambertMaterial({map:old.map,color:old.color,side:T.DoubleSide})
   if(m.map)m.map.anisotropy=4
   if(['canvas','red','wood','felt','rope'].includes(old.name)){
     m.normalMap=old.normalMap;m.normalScale.copy(old.normalScale).multiplyScalar(.65)
   }
   if(o.name==='outer_roof'||o.name==='skirt')border(o,o.name==='outer_roof')
 })
 const parts=nodes.map(node=>{
   root.add(node)
   const box=new T.Box3().setFromObject(node,true),size=box.getSize(v())
   const meta=describe(node,size,nodes)
   const p={...meta,node,home:node.position.clone(),q:node.quaternion.clone(),center:box.getCenter(v()),extent:size,mats:[],step:node.userData.step}
   node.traverse(m=>{if(m.isMesh){m.part=p;p.mats.push(m.material)}})
   return p
 }).sort((a,b)=>a.step-b.step||a.id.localeCompare(b.id))
 const byId=Object.fromEntries(parts.map(p=>[p.id,p]))
 const ray=new T.Raycaster()
 const frame={w:1,h:1,unit:1}
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   frame.w=w;frame.h=h
   renderer.setPixelRatio(Math.min(devicePixelRatio,2,2200/Math.max(w,h)))
   renderer.setSize(w,h,false)
 }
 function fit(unit,x=frame.w/2,y=frame.h/2){
   frame.unit=unit
   Object.assign(camera,{left:-x/unit,right:(frame.w-x)/unit,top:y/unit,bottom:(y-frame.h)/unit})
   camera.updateProjectionMatrix()
 }
 function screen(pos){
   const p=pos.clone().project(camera)
   return {x:(1+p.x)*frame.w/2,y:(1-p.y)*frame.h/2}
 }
 function hit(x,y){
   ray.setFromCamera({x:2*x/frame.w-1,y:1-2*y/frame.h},camera)
   return ray.intersectObjects(parts.filter(p=>p.node.visible).map(p=>p.node),true)[0]?.object.part
 }
 function render(){renderer.render(scene,camera)}
 function reset(p){
   const o=p.node
   o.position.copy(p.home);o.quaternion.copy(p.q);o.scale.setScalar(1);o.visible=true
 }
 resize()
 return {renderer,scene,camera,root,parts,byId,frame,resize,fit,screen,hit,reset,render}
}
