import {restoreVessels} from './Vessels.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {CylinderGeometry,CanvasTexture,SRGBColorSpace,EquirectangularReflectionMapping,ShaderChunk} from 'three'

const metals=new Set(['brass','iron','steel','blued_steel','gold','gilt','patina','silver','silver_trim',
 'silver_engraving','aged_band','copper','tarnish','burnished'])

// The original cloth stops at 337 mm, inside the 358 mm mattress piping.
// Remap the outer rows around the rounded shoulder. Keep the woven UVs and
// move the sewn cord with the hem, leaving the upper surface under the pillow.
function drapeQuilt(quilt){
 const halfWidth=.337,hem=.366,drop=.044
 quilt.traverse(mesh=>{
   if(!mesh.isMesh)return
   const geometry=mesh.geometry=mesh.geometry.clone()
   const pos=geometry.attributes.position
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),sign=Math.sign(x),u=Math.abs(x)
     let width,down
     if(mesh.material.name==='oxblood'){
       width=u+hem-halfWidth
       down=drop
     }else if(u>.323){
       width=hem
       down=drop
     }else if(u>.295){
       width=.362
       down=.019
     }else{
       width=u*(.345/(halfWidth*10/12))
       down=u>.267?.004:0
     }
     pos.setXY(i,sign*width,pos.getY(i)-down)
   }
   geometry.computeVertexNormals()
   geometry.computeBoundingBox()
   geometry.computeBoundingSphere()
 })
}

// Mirrored horn scrolls for the long painted aprons of the north table.
// These panels previously sampled the same atlas as the other furniture.
function paintTable(table,repeats){
 const panel=table.children.find(m=>m.material?.name==='painted')
 const canvas=document.createElement('canvas')
 const width=canvas.width=512*repeats
 canvas.height=216
 const ctx=canvas.getContext('2d')
 const red=ctx.createLinearGradient(0,0,0,216)
 red.addColorStop(0,'#711b13')
 red.addColorStop(.42,'#af371c')
 red.addColorStop(1,'#741b10')
 ctx.fillStyle=red
 ctx.fillRect(0,0,width,216)
 ctx.strokeStyle='#f1bf68'
 ctx.lineWidth=6
 ctx.strokeRect(8,8,width-16,200)
 ctx.lineWidth=2
 ctx.strokeRect(18,18,width-36,180)
 const horn=new Path2D('M30 6 C79 59 158 77 197 26 C238 -28 170 -92 118 -55 C76 -24 112 29 146 7 C164 -6 148 -26 136 -15 C154 -19 143 7 125 -6 C110 -18 134 -49 164 -31 C207 -1 153 58 97 18 C75 3 60 -17 37 -18 Z')
 const leaf=new Path2D('M47 -32 Q81 -69 114 -63 Q96 -58 88 -40 Q72 -46 47 -32 Z')
 const jewel=new Path2D('M0 -50 L36 0 L0 50 L-36 0 Z')
 const gold=ctx.createLinearGradient(0,-72,0,72)
 gold.addColorStop(0,'#f8c45c')
 gold.addColorStop(.47,'#ffe5a1')
 gold.addColorStop(1,'#e6a247')
 ctx.strokeStyle='#55150a'
 ctx.lineWidth=5
 ctx.lineJoin='round'
 const spacing=repeats===2?.84:.92
 for(let x=256;x<canvas.width;x+=512){
   ctx.save()
   ctx.translate(width/2+(x-width/2)*spacing,108)
   ctx.scale(spacing,1)
   for(let side=0;side<2;side++){
     ctx.fillStyle=gold
     ctx.stroke(horn);ctx.fill(horn)
     ctx.stroke(leaf);ctx.fill(leaf)
     ctx.scale(-1,1)
   }
   ctx.stroke(jewel);ctx.fill(jewel)
   ctx.scale(.63,.63)
   ctx.fillStyle='#12616b'
   ctx.fill(jewel)
   ctx.scale(.5,.5)
   ctx.fillStyle=gold
   ctx.fill(jewel)
   ctx.restore()
 }
 const map=new CanvasTexture(canvas)
 map.colorSpace=SRGBColorSpace
 map.anisotropy=4
 const geometry=panel.geometry=panel.geometry.clone()
 geometry.computeBoundingBox()
 const {min,max}=geometry.boundingBox
 const {position,uv}=geometry.attributes
 for(let i=0;i<position.count;i++){
   uv.setXY(i,(position.getX(i)-min.x)/(max.x-min.x),(position.getY(i)-min.y)/(max.y-min.y))
 }
 const finish=panel.material=panel.material.clone()
 finish.map=map
 finish.normalMap=finish.aoMap=finish.metalnessMap=finish.roughnessMap=null
 finish.metalness=0
 finish.roughness=.62
}

// Tone-on-tone jacquard. The two ribbon directions alternate over and
// under at crossings, like the interlaced lines of an өлзий motif.
function silkWeave(){
 const c=document.createElement('canvas')
 c.width=512;c.height=2048
 const ctx=c.getContext('2d')
 ctx.fillStyle='#2189df'
 ctx.fillRect(0,0,c.width,c.height)
 const thread='#76c8fa',shadow='#176ec0'
 function stitch(path,width){
   ctx.strokeStyle=shadow;ctx.lineWidth=width+7;ctx.stroke(path)
   ctx.strokeStyle=thread;ctx.lineWidth=width;ctx.stroke(path)
 }
 const lines=new Path2D()
 for(const x of [20,47,465,492]){
   lines.moveTo(x,0);lines.lineTo(x,c.height)
 }
 stitch(lines,7)
 const band=new Path2D()
 for(const y of [-82,22])band.rect(-155,y,310,60)
 const curl=new Path2D('M0 -192 Q-66 -121 -115 -158 C-154 -191 -86 -222 -86 -181 Q-88 -167 -103 -173 M0 -192 Q66 -121 115 -158 C154 -191 86 -222 86 -181 Q88 -167 103 -173')
 for(let y=256;y<c.height;y+=512){
   ctx.save()
   ctx.translate(256,y)
   stitch(curl,10)
   ctx.rotate(Math.PI);stitch(curl,10)
   ctx.rotate(Math.PI/4);stitch(band,18)
   ctx.rotate(Math.PI/2);stitch(band,18)
   for(const x of [-82,-22,22,82])for(const y of [-82,-22,22,82]){
     if((x*y>0)===(Math.abs(x)===Math.abs(y))){
       ctx.fillStyle=shadow;ctx.fillRect(x-13,y-16,26,32)
       ctx.fillStyle=thread;ctx.fillRect(x-9,y-16,18,32)
     }
   }
   ctx.restore()
 }
 // Fine warp and weft merge naturally in the lower mip levels.
 ctx.fillStyle='rgba(5,49,123,.10)'
 for(let x=0;x<c.width;x+=4)ctx.fillRect(x,0,1,c.height)
 ctx.fillStyle='rgba(200,235,255,.10)'
 for(let y=0;y<c.height;y+=5)ctx.fillRect(0,y,c.width,1)
 const map=new CanvasTexture(c)
 map.colorSpace=SRGBColorSpace
 map.flipY=false
 map.anisotropy=8
 return map
}

// The point used to light the whole room is only centimetres from the
// knot. Treat it as a broad opening for silk, avoiding a near-field hotspot.
function lightSilk(shader){
 const lights=ShaderChunk.lights_pars_begin.replace(
   'getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )',
   'getDistanceAttenuation( sqrt(lightDistance * lightDistance + 1.0), pointLight.distance, pointLight.decay )')
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>',lights)
}

// Tuck the white wall covering under the separate felt hem. The hem
// flares towards the ground, with its tightest ring just below the belt.
function tuckCover(root){
 const cover=root.getObjectByName('outer_wall')
 const geometry=cover.geometry=cover.geometry.clone()
 const vertices=geometry.attributes.position
 const offset=cover.position
 for(let i=0;i<vertices.count;i++){
   const y=vertices.getY(i)+offset.y
   if(y>=.26)continue
   const x=vertices.getX(i)+offset.x,z=vertices.getZ(i)+offset.z
   const limit=2.495+(y<.205?(.205-y)*.17:(y-.205)*.55)
   const radius=Math.hypot(x,z)
   if(radius<=limit)continue
   const scale=limit/radius
   vertices.setXYZ(i,x*scale-offset.x,vertices.getY(i),z*scale-offset.z)
 }
 geometry.computeVertexNormals()
 geometry.computeBoundingBox()
 geometry.computeBoundingSphere()
}

// The original floor was a single surface coplanar with the furniture
// feet. Keep that upper level, but close the underside down to ground.
function closeFloor(root){
 const floor=root.getObjectByName('floor'),hem=root.getObjectByName('skirt')
 const edge=hem.geometry.attributes.position
 const rim=[]
 for(let i=0;i<edge.count;i++){
   if(edge.getY(i)+hem.position.y>.006)continue
   const x=edge.getX(i)+hem.position.x,z=edge.getZ(i)+hem.position.z
   rim.push({x,z,angle:Math.atan2(x,z)})
 }
 // Follow the hem around the perimeter and close across the threshold.
 rim.sort((a,b)=>a.angle-b.angle)
 const door=rim.findIndex(p=>p.angle>0)
 rim.splice(door,0,{x:-.525,z:2.461},{x:.525,z:2.461})
 const depth=floor.position.y
 const base=new CylinderGeometry(1,1,depth,rim.length).translate(0,-depth/2,0)
 const {position,uv}=base.attributes
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i)
   if(x===0&&z===0){uv.setXY(i,0,1);continue}
   const index=Math.round(Math.atan2(x,z)*rim.length/(2*Math.PI))
   const p=rim[(index+rim.length)%rim.length]
   position.setXYZ(i,p.x,position.getY(i),p.z)
   if(i>=2*(rim.length+1))uv.setXY(i,p.x/.62,1+p.z/.62)
 }
 base.computeVertexNormals()
 floor.geometry=base
}

export async function restoreInterior(root){
 const model=document.getElementById('interior-model')
 if(!model)return root
 closeFloor(root)
 tuckCover(root)
 paintTable(root.getObjectByName('table'),5)
 paintTable(root.getObjectByName('tea_table'),2)
 for(const side of ['east','west'])drapeQuilt(root.getObjectByName('quilt_'+side))
 const lighting=document.getElementById('metal-light')
 const bytes=Uint8Array.from(atob(model.textContent),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const [asset,light]=await Promise.all([
   new Response(stream).arrayBuffer().then(data=>new GLTFLoader().parseAsync(data,'')),
   new HDRLoader().loadAsync('data:application/octet-stream;base64,'+lighting.textContent)
 ])
 model.remove()
 lighting.remove()
 light.mapping=EquirectangularReflectionMapping
 restoreVessels(root,light)
 const finishes=new Map()
 root.traverse(m=>{
   if(m.isMesh)finishes.set(m.material.name,m.material)
   if(m.userData.group==='INTERIOR_FURNITURE'&&m.userData.mn){
     m.userData.mn=m.name==='table'?'Хоймрын ширээ':m.userData.mn.replace(/ · (зүүн|баруун)$/u,'')
   }
 })
 // The archived pipe fits the side outlet of the archived stove. Keep
 // their world-space alignment and move them as one furnishing.
 const stove=asset.scene.getObjectByName('hearth')
 const pipe=asset.scene.getObjectByName('flue')
 pipe.userData={}
 stove.attach(pipe)
 for(const id of ['shrine','hearth']){
   const replacement=asset.scene.getObjectByName(id)
   replacement.traverse(m=>{
     if(m.isMesh&&finishes.has(m.material.name))m.material=finishes.get(m.material.name)
   })
   const old=root.getObjectByName(id)
   replacement.userData=old.userData
   if(id==='hearth')replacement.userData.mn='Зуух, яндан'
   old.parent.add(replacement)
   old.removeFromParent()
 }
 // The scarf belongs to the crown, so it follows the crown in every view
 // without becoming an extra assembly step or a separate catalogue item.
 const scarf=asset.scene.getObjectByName('khadag')
 scarf.userData={}
 root.getObjectByName('toono').attach(scarf)
 const silk=silkWeave()
 scarf.traverse(m=>{
   if(!m.isMesh)return
   const mat=m.material
   if(mat.name==='sky_silk'){
     mat.map=silk
     mat.color.set(0xffffff)
   }else mat.color.set(0x86ceff)
   mat.envMap=light
   mat.envMapIntensity=.18
   mat.roughness=.45
   if(mat.isMeshPhysicalMaterial){
     mat.sheen=.54
     mat.sheenColor.set(0x90ccff)
     mat.sheenRoughness=.52
     mat.specularIntensity=.48
   }
   mat.onBeforeCompile=lightSilk
 })
 root.traverse(m=>{
   if(!m.isMesh||!metals.has(m.material.name))return
   m.material.envMap=light
   m.material.envMapIntensity=.68
 })
 return root
}
