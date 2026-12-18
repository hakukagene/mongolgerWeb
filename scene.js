import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {furniture,lessons} from './tours.js'

const pi=Math.PI, tau=2*pi, sin=Math.sin,cos=Math.cos
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const vec=(...args)=>new T.Vector3(...args)

// Use object-space cloth coordinates so the woven borders travel with their respective covers.
export function border(mesh,roof){
 const c=document.createElement('canvas');c.width=384;c.height=192
 const ctx=c.getContext('2d')
 ctx.fillStyle='#15487e';ctx.fillRect(0,0,384,192)
 ctx.fillStyle='#f5bf52'
 for(const y of [7,176])ctx.fillRect(0,y,384,9)
 ctx.strokeStyle='#ffe09a';ctx.lineWidth=15
 for(const x of [0,192]){
   ctx.save();ctx.translate(x,0)
   ctx.beginPath();ctx.moveTo(-4,96);ctx.lineTo(32,96);ctx.lineTo(32,44);ctx.lineTo(105,44);ctx.lineTo(105,107)
   ctx.lineTo(67,107);ctx.lineTo(67,78);ctx.stroke()
   ctx.translate(192,192);ctx.rotate(pi)
   ctx.beginPath();ctx.moveTo(-4,96);ctx.lineTo(32,96);ctx.lineTo(32,44);ctx.lineTo(105,44);ctx.lineTo(105,107)
   ctx.lineTo(67,107);ctx.lineTo(67,78);ctx.stroke()
   ctx.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const material=mesh.material=mesh.material.clone()
 mesh.geometry.setAttribute('restPosition',mesh.geometry.attributes.position.clone())
 material.customProgramCacheKey=()=>roof?'eaves':'hem'
 material.onBeforeCompile=shader=>{
   shader.uniforms.ribbon={value:tex}
   shader.vertexShader='attribute vec3 restPosition;\nvarying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncloth=restPosition;')
   shader.fragmentShader='varying vec3 cloth; uniform sampler2D ribbon;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float v=(cloth.y+${roof?'1.85625-1.342':'0.105-0.020'})/${roof?'0.132':'0.115'};
     float u=atan(cloth.x,cloth.z)*6.3661977;
     vec3 embroidery=texture2D(ribbon,vec2(u,v)).rgb;
     if(v>0.0 && v<1.0) diffuseColor.rgb=embroidery * (0.67+0.62*diffuseColor.rgb);
   `)
 }
}
function shadow(){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(256,256,0,256,256,256)
 for(const [t,o] of [[0,.83],[.54,.79],[.68,.76],[.74,.54],[.81,.17],[1,0]])g.addColorStop(t,'rgba(32,28,10,'+o+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
 return new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(c)}))
}

// Map the existing braided rope vertices from a circular wall to several elliptical turns.
// The free end moves first. Each successive turn releases later, in both scroll directions.
function windBelt(mesh){
 const attribute=mesh.geometry.attributes.position,base=attribute.array.slice()
 const world=mesh.position,rows=[]
 for(let j=0;j<base.length;j+=3){
   const x=base[j]+world.x,z=base[j+2]+world.z,r=Math.hypot(x,z)
   const a=(Math.atan2(x,z)+tau)%tau, f=clamp((a-.2)/(tau-.4)), coil=4*tau*f
   const dr=(r-2.535)*2.1
   rows.push([f,x,z,(.75+dr)*sin(coil),(.49+dr)*cos(coil),base[j+1]*2.4+.26*(f-.5)])
 }
 let previous=-1
 return t=>{
   if(previous===t)return
   previous=t
   const a=attribute.array
   if(t===0)a.set(base)
   else for(let i=0,j=0;i<rows.length;i++,j+=3){
     const [f,x,z,cx,cz,cy]=rows[i]
     const q=ease((t-.52*f)/.48), lift=sin(pi*q), loose=1+.18*lift
     a[j]=lerp(x*loose,cx,q)+lift*1.5-world.x
     a[j+1]=lerp(base[j+1],cy,q)+lift*(.54+.32*cos(f*tau))
     a[j+2]=lerp(z*loose,cz,q)+lift*.84-world.z
   }
   attribute.needsUpdate=true
 }
}
// Ease the fabric away from the surface one edge at a time, then let it settle
// into its original shape for study. Displacement is zero at both endpoints.
function releaseCloth(mesh,isRoof){
 const pos=mesh.geometry.attributes.position
 const base=pos.array.slice(), shape=[]
 for(let j=0;j<base.length;j+=3){
   const x=base[j]+mesh.position.x,z=base[j+2]+mesh.position.z
   const angle=Math.atan2(x,z),radius=Math.hypot(x,z)
   const edge=isRoof?clamp((radius-.67)/1.8):1
   const along=(1+sin(angle))*.5
   shape.push([along,edge,x,z,sin(6*angle+radius*3)])
 }
 let prev=0
 return t=>{
   if(prev===t)return
   prev=t
   if(t===0||t===1)pos.array.set(base)
   else for(let i=0,j=0;i<shape.length;i++,j+=3){
     const [along,edge,x,z,fold]=shape[i]
     const wave=sin(pi*ease((t-.31*along)/.69))*edge
     const delta=wave*(.097+.026*fold)
     pos.array[j]=base[j]+delta*x
     pos.array[j+1]=base[j+1]+wave*((isRoof?.4:.21)+.07*fold)
     pos.array[j+2]=base[j+2]+delta*z
   }
   pos.needsUpdate=true
 }
}
function foldedWall(mesh){
 const attr=mesh.geometry.attributes.position,base=attr.array.slice()
 const {x,z}=mesh.parent.position, theta=Math.atan2(x,z)
 const ca=cos(theta),sa=sin(theta)
 const folded=base.slice()
 for(let i=0;i<base.length;i+=3){
   const u=base[i]+x,v=base[i+2]+z
   const arc=Math.atan2(u*ca-v*sa,u*sa+v*ca)
   folded[i]=arc*1.50
   folded[i+1]=base[i+1]*1.25
   folded[i+2]=Math.hypot(u,v)-2.43
 }
 let last=-1
 return t=>{
   if(t===last)return
   last=t
   for(let i=0;i<base.length;i++)attr.array[i]=lerp(base[i],folded[i],t)
   attr.needsUpdate=true
 }
}
export async function createScene(canvas,buffer,stages){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.setClearColor(0,0)
 const scene=new T.Scene(), camera=new T.OrthographicCamera(0,1,1,0,1,18000)
 camera.position.z=9000
 const key=new T.DirectionalLight(0xffefd2,2.04)
 key.position.set(-5,7,3.2)
 const fill=new T.DirectionalLight(0xfff6ea,.61)
 fill.position.set(2,1,6)
 const sky=new T.HemisphereLight(0xddeeff,0xf2d6b7,1.27)
 scene.add(key,sky,fill)
 const ground=shadow(),cast=shadow(),under=shadow()
 scene.add(ground,cast,under)
 const {scene:root}=await new GLTFLoader().parseAsync(await buffer,'')
 const parts=[]
 root.traverse(o=>{
   if(o.userData.mn)parts.push(o)
   if(!o.isMesh)return
   const old=o.material
   // Diffuse daylight keeps the textured fabrics readable even on mobile GPUs.
   if(!old.userData.day){
     const m=new T.MeshLambertMaterial({color:old.color,map:old.map,side:old.side})
     if(old.map)old.map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
     if(['canvas','felt','linen','rope','wood','red','painted','brocade'].includes(old.name)){
       m.normalMap=old.normalMap;m.normalScale.copy(old.normalScale).multiplyScalar(.65)
     }
     old.userData.day=m
   }
   o.material=old.userData.day
   if(o.name==='outer_roof'||o.name==='skirt')border(o,o.name==='outer_roof')
   o.frustumCulled=false
 })
 // Keep the original metre-scale assembly for the walk-in view. Only deformable
 // meshes need their own vertex buffers. All furniture and textures are shared.
 const room=new T.Scene(), eye=new T.PerspectiveCamera(74,1,.018,14)
 const assembled=root.clone()
 assembled.traverse(o=>{
   if(o.isMesh && (o.parent.name.startsWith('khana_')||/^(belt_|outer_|skirt|wall_felt|roof_felt|rain_sheet|inner_liner)/.test(o.name)))o.geometry=o.geometry.clone()
 })
 const skylight=new T.PointLight(0xffedce,3.4,5,1.75)
 skylight.position.set(.08,2.18,.12)
 const bounce=new T.PointLight(0xffdab0,1.1,5,1.6)
 bounce.position.set(.15,1.26,1.6)
 room.add(assembled,skylight,bounce,new T.HemisphereLight(0xfff7ed,0xffdec1,1.44))
 room.background=new T.Color(0xb3dcfb)
 const targets=furniture.map(item=>assembled.getObjectByName(item.id).getWorldPosition(vec()).add(vec(...item.offset)))
 const project=(point,cam)=>{
   const p=point.clone().project(cam)
   return {left:w*(1+p.x)/2,top:h*(1-p.y)/2,visible:Math.abs(p.z)<1}
 }
 let shiftX=0,shiftY=0
 function frameRoom({yaw,pitch,zoom},arrival=1,index=-1){
   const item=furniture[index]
   const portrait=w/h<=.8
   const position=item?vec(...item.eye):vec(0,1.13+.08*arrival,2.22-.52*arrival)
   const rot=item?new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,targets[index],vec(0,1,0))):
     new T.Quaternion().setFromEuler(new T.Euler(pitch,-yaw,0,'YXZ'))
   const fov=item?(portrait?87:55):T.MathUtils.clamp(78/Math.pow(w/h,.29),64,96)/zoom
   return {position,rot,fov,x:item&&!portrait?.18:0,y:item&&portrait?.145:0}
 }
 function capture(){
   return {position:eye.position.clone(),rot:eye.quaternion.clone(),fov:eye.fov,x:shiftX,y:shiftY}
 }
 function look(to,from=to,t=1){
   eye.aspect=w/h
   eye.fov=lerp(from.fov,to.fov,t)
   shiftX=lerp(from.x,to.x,t);shiftY=lerp(from.y,to.y,t)
   eye.setViewOffset(w,h,w*shiftX,h*shiftY,w,h)
   eye.updateProjectionMatrix()
   eye.position.lerpVectors(from.position,to.position,t)
   eye.quaternion.slerpQuaternions(from.rot,to.rot,t)
   renderer.render(room,eye)
   return targets.map(p=>project(p,eye))
 }
 const studyScene=new T.Scene(),studyModel=assembled.clone()
 const studyGround=shadow()
 studyGround.material.opacity=.48
 studyScene.add(studyModel,sky.clone(),key.clone(),fill.clone(),studyGround)
 const nodes=[]
 studyModel.traverse(node=>{if(node.userData.mn)nodes.push(node)})
 function study(chapter,index,rect,from,t){
   const topic=lessons[chapter][index]
   const pose=key=>lerp(from?.[key]??topic[key],topic[key],t)
   const scale=Math.min(rect.width/5.48,rect.height/4.36)*pose('scale')
   studyModel.rotation.set(pose('tilt'),pose('yaw'),0)
   studyModel.scale.setScalar(scale)
   const center=vec(0,1.22+pose('rise'),0)
   if(chapter===7)center.y=2.48
   if(chapter===6)center.z=Math.max(0,-pose('rise')*1.9)
   studyModel.position.copy(vec(rect.x,h-rect.y,0).sub(center.applyEuler(studyModel.rotation).multiplyScalar(scale)))
   studyGround.position.copy(studyModel.position)
   studyGround.position.z=-5000
   studyGround.scale.set(scale*6.65,scale*6.65*(sin(pose('tilt'))+.034),1)
   for(const part of nodes){
     const id=part.name
     const structure=part.userData.group==='GER_STRUCTURE'
     const ties=/^(hoslon|wall_lace_|jamb_tie_)/.test(id)
     const fabric=/^(wall_felt|roof_felt|inner_liner)$/.test(id)
     if(chapter===5){
       part.visible=structure||ties||(index===2&&id.startsWith('belt_'))
       const front=part.position.z*cos(topic.yaw)-part.position.x*sin(topic.yaw)
       if(index===1&&id.startsWith('uni_')&&front>.03)part.visible=false
     }
     if(chapter===6)part.visible=structure||ties||fabric||(index===2&&id==='skirt')
     if(chapter===7)part.visible=true
     if(id==='roof_felt')part.position.y=assembled.getObjectByName(id).position.y+(chapter===6?Math.max(0,pose('rise'))*1.36:0)
   }
   renderer.render(studyScene,camera)
   return project(studyModel.localToWorld(vec(...topic.anchor)),camera)
 }
 const groups=[null,...stages.map(()=>new T.Group())]
 groups.slice(1).forEach(g=>scene.add(g))
 for(const part of parts){
   const idx=part.userData.step===12?10:1+stages.findIndex(([,re])=>re?.test(part.name))
   if(!idx)throw Error('Unmapped part '+part.name)
   groups[idx].add(part)
   part.origin=part.position.clone()
   part.initialQ=part.quaternion.clone()
   part.number=Number(part.name.split('_').pop())
   if(idx===1)part.wind=windBelt(part)
   if(idx>=3&&idx<=9)part.release=releaseCloth(part,[3,6,7,9].includes(idx))
   if(idx===16)part.fold=part.children.map(foldedWall)
 }
 // Display fits are based on the oriented bounds of each detached group, in metres.
 const fit=[null,[1.94,1.44,.56,-.2],[2.9,2.48,.72,-.45],[5.25,2.9,.42,-.4],[5.2,1.9,.31,-.3],
   [5.2,3.35,.34,-.52],[5.1,2.7,.39,-.4],[5.1,2.7,.39,-.4],[5.1,3.35,.35,-.55],
   [5,2.66,.4,-.4],[5.15,4,.74,-.38],[2.35,1.1,.17,-.13],[1.44,1.27,.93,-.5],
   [1.55,2.45,.13,-.59],[1.44,1.61,.13,-.32],[5.1,2.5,.4,-.3],[2.62,2.15,.19,-.38]]
 groups.slice(1).forEach((g,i)=>{
   const bounds=new T.Box3().setFromObject(g)
   g.pivot=bounds.getCenter(vec())
   if(i+1===1)g.pivot.set(0,.755,0)
   if(i+1===2)g.pivot.set(0,1.97,-.15)
   if(i+1===12)g.pivot.set(0,2.485,0)
   if(i+1===15)g.pivot.set(0,1.22,0)
   if(i+1===16)g.pivot.set(0,.95,0)
 })
 const bundle=groups[16].clone()
 scene.add(bundle)
 let w,h
 function resize(width,height){
   w=width;h=height
   renderer.setPixelRatio(Math.min(devicePixelRatio,2,2300/Math.max(w,h)))
   renderer.setSize(w,h,false)
   Object.assign(camera,{right:w,top:h})
   camera.updateProjectionMatrix()
 }
 function draw(progress,box,small){
   const into=ease(progress), index=Math.max(1,Math.ceil(progress)), f=progress-index+1
   const width=lerp(Math.min(w*(small?.93:.63),h*.713),Math.min(w*(small?.81:.53),h*(small?.397:.74)),into)
   const unit=width/5.14, x=lerp(w*.5,w*(small?.5:w/h<1.2?.292:.323),into)
   const tilt=.173+.045*into+.22*ease((progress-7)/3)-.15*ease((progress-11)/2)
   const yaw=-.296-.106*into+.11*sin(progress*.73)
   const centerY=h*lerp(small?.556:.559,small?.385:.557,into)
   const baseY=centerY+unit*1.075
   const fade=ease((progress-15)/.92)
   ground.position.set(x,h-baseY,-1600)
   ground.scale.set(width*1.38,width*(sin(tilt)*1.27+.061),1)
   ground.material.opacity=.96-.30*ease((progress-8)/3)-.66*fade
   cast.position.set(x+width*(.115-.068*into),h-baseY+width*.022,-1650)
   cast.scale.set(width*(1.38-.22*into),width*(sin(tilt)*1.04+.075),1)
   cast.material.opacity=.49*(1-ease((progress-8)/5))
   const toPanel=ease((f-.24)/.76)
   const outgoing=index>1?1-ease((f-.06)/.18):0
   under.position.set(box.x,h-box.y-box.height*.46,-1750)
   under.scale.set(box.width*.93,box.height*.22,1)
   under.material.opacity=.19*(toPanel+outgoing)
   for(let i=1;i<groups.length;i++){
     const g=groups[i],current=i===index
     // Keep the opaque skins from spending draw calls on the furniture and rafters underneath.
     const leaving=i===index-1 && outgoing>0
     g.visible=leaving||i>=index && !(index<7&&[10,11,13].includes(i)) && !(index<4&&[8,15,16].includes(i))
     if(!g.visible)continue
     const a=leaving?1:current?f:0, move=leaving?1:current?toPanel:0, lift=sin(pi*ease(a))
     const [fw,fh,rx,ry]=fit[i]
     const scale=lerp(unit,Math.min(box.width/fw,box.height/fh),move)*(leaving?outgoing:1)
     g.rotation.set(lerp(tilt,rx,move),lerp(yaw,ry,move)-lift*.26,0)
     g.scale.setScalar(scale)
     const pivot=g.pivot
     const start=pivot.clone().applyEuler(new T.Euler(tilt,yaw,0)).multiplyScalar(unit).add(vec(x,h-baseY,0))
     const dest=vec(box.x,h-box.y,1100)
     const mid=start.lerp(dest,move)
     const rise=[3,6,7,9].includes(i)?1.13:i===1?.26:i===16?.12:.59
     mid.y+=lift*unit*rise
     mid.z+=lift*unit*1.4
     if(i===1||i===4||i===5||i===8||i===15)mid.x+=lift*unit*.39
     g.position.copy(mid.sub(pivot.clone().applyEuler(g.rotation).multiplyScalar(scale)))
     for(const part of g.children){
       const n=part.number
       part.release?.(a)
       if(i===1){
         const q=ease((a-.055*(3-n))/.72)
         part.wind(q)
         part.position.copy(part.origin)
         part.position.y=lerp(part.origin.y,.754+.236*(n-2),q)
         part.position.x=(n-2)*.125*q
       }
       if(i===2 && part.name.startsWith('roof_tie')){
         const k=ease(a/.60)
         part.position.copy(part.origin)
         // Shorten each dangling end towards its own corner of the crown cover.
         part.position.y+=k*(n<=2?.03:.12)
         part.position.z+=k*(n<=2?-.66:.32)
         part.scale.z=1-k*(n<=2?.48:.55)
       }
       if(i===15 && part.name.startsWith('wall_lace')){
         const k=ease(a/.75)
         part.position.copy(part.origin)
         part.position.y+=.60*k
         part.position.x*=1-.11*k
         part.position.z*=1-.11*k
       }
       if(i===10){
         const wave=sin(pi*ease((a-(part.origin.z+2.5)*.065)/.67))
         part.position.copy(part.origin);part.position.y+=wave*.58
       }
       if(i===11){
         const q=ease((a-.53*(n-1)/87)/.47)
         if(!part.packedQ)part.packedQ=new T.Quaternion().setFromEuler(new T.Euler(1.066,-.036,-1.32+.004*(n%11),'ZXY'))
         part.quaternion.slerpQuaternions(part.initialQ,part.packedQ,q)
         part.position.copy(part.origin).lerp(vec(0,1.92+((n%11)-5)*.038,(Math.floor((n-1)/11)-3.5)*.044),q)
         part.position.y+=sin(pi*q)*.55
       }
       if(i===12 && part.name==='chagtaga')part.visible=a<.55
       if(i===16){
         const q=ease((a-.078*(n-1))/.60)
         for(const fold of part.fold)fold(q)
         part.position.copy(part.origin).lerp(vec((n-3)*.11,.947,(n-3)*.122),q)
         part.position.y+=.21*sin(pi*q)
       }
     }
   }
   // Keep a folded stack on the grass when the last lattice section has closed.
   const finish=ease((progress-15.54)/.46)
   bundle.visible=finish>0
   if(finish>0){
     bundle.scale.setScalar(unit*(.77+.37*finish))
     bundle.rotation.set(-1.12*finish,0,-.24*finish,'ZXY')
     const anchor=vec(x,h-baseY+.36*unit,0)
     bundle.position.copy(anchor.sub(vec(0,.947,0).applyEuler(bundle.rotation).multiplyScalar(bundle.scale.x)))
     bundle.position.y-=unit*(1-finish)
     for(const [j,p] of bundle.children.entries()){
       p.position.set((j-2)*.10,.947,(j-2)*.126)
       p.scale.setScalar(finish)
     }
     ground.material.opacity+=.69*finish
     ground.scale.x*=1-.42*finish
     ground.scale.y*=1-.18*finish
   }
   renderer.render(scene,camera)
   if(progress===0){
     const door=groups[14].getObjectByName('door')
     const center=door.getWorldPosition(vec())
     return {left:center.x,top:h-center.y,width:unit*.97,height:unit*1.39}
   }
 }
 return {draw,resize,look,frameRoom,capture,study}
}
