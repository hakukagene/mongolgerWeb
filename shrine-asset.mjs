import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'

// The archived scarf used box-projected UVs, splitting the design at folds.
// Both hanging panels are 22 x 32 quads. Map them by row and column so
// duplicated vertices along each fold receive the same woven pattern.
function unwrapSilk(src,bin,doc,primitive){
 const offset=id=>{
   const a=doc.accessors[id]
   return bin+(doc.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0)
 }
 const coords=primitive.attributes.TEXCOORD_0,uv=offset(coords)
 const triangles=offset(primitive.indices)
 const index=i=>src.readUInt16LE(triangles+2*i)
 if(index(5010)!==1167||index(13536)!==3697||doc.accessors[coords].count!==5723)
   throw Error('Unexpected khadag topology')
 // Leave the knot, narrow hem strips and tassels on plain silk.
 function set(i,u,v){
   src.writeFloatLE(u,uv+i*8)
   src.writeFloatLE(v,uv+i*8+4)
 }
 for(let i=0;i<doc.accessors[coords].count;i++)set(i,.5,0)
 for(const start of [5010,13536]){
   for(let row=0;row<32;row++)for(let col=0;col<22;col++){
     const q=start+6*(row*22+col)
     set(index(q),col/22,row/32)
     set(index(q+1),(col+1)/22,row/32)
     set(index(q+2),(col+1)/22,(row+1)/32)
     set(index(q+5),col/22,(row+1)/32)
   }
 }
}

// Recover the shrine, silk scarf, stove and flue from the archived GLB. The rest of the
// current museum, including its seven shared model chunks, stays unchanged.
export function interiorAsset(){
 const src=Buffer.concat(Array.from({length:10},(_,i)=>{
   const {gzip}=JSON.parse(readFileSync('assets/820fa083ee47-'+i+'.json','utf8'))
   return gunzipSync(Buffer.from(gzip,'base64'))
 }))
 const end=20+src.readUInt32LE(12)
 const original=JSON.parse(src.toString('utf8',20,end))
 const nodes=['shrine','khadag','hearth','flue'].map((name,mesh)=>({...original.nodes.find(n=>n.name===name),mesh}))
 const bufferViews=[],accessors=[],materials=[],chunks=[]
 let offset=0
 function attribute(index){
   const a=original.accessors[index],view=original.bufferViews[a.bufferView]
   const start=end+8+(view.byteOffset||0)
   const bytes=src.subarray(start,start+view.byteLength)
   const pad=Buffer.alloc((4-bytes.length%4)%4)
   chunks.push(bytes,pad)
   const bufferView=bufferViews.push({...view,byteOffset:offset})-1
   offset+=bytes.length+pad.length
   return accessors.push({...a,bufferView})-1
 }
 function primitive(p){
   const {name,doubleSided,pbrMetallicRoughness:props}=original.materials[p.material]
   if(name==='sky_silk')unwrapSilk(src,end+8,original,p)
   // The current GLB already provides the textured red and steel finishes.
   const pbrMetallicRoughness=Object.fromEntries(Object.entries(props).filter(([k])=>!k.endsWith('Texture')))
   const extensions=original.materials[p.material].extensions
   const sheen=extensions?.KHR_materials_sheen
   const material=materials.push({name,doubleSided,pbrMetallicRoughness,
     extensions:sheen?{KHR_materials_sheen:sheen}:undefined})-1
   const attributes=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attribute(i)]))
   return {material,attributes,indices:attribute(p.indices)}
 }
 const meshes=nodes.map(({name})=>{
   const {mesh}=original.nodes.find(n=>n.name===name)
   return {primitives:original.meshes[mesh].primitives.map(primitive)}
 })
 const doc={asset:{version:'2.0'},extensionsUsed:['KHR_materials_sheen'],scene:0,
   scenes:[{nodes:nodes.map(n=>n.mesh)}],nodes,meshes,materials,accessors,bufferViews,buffers:[{byteLength:offset}]}
 const json=Buffer.from(JSON.stringify(doc))
 const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const words=(...values)=>{
   const b=Buffer.alloc(values.length*4)
   values.forEach((v,i)=>b.writeUInt32LE(v,i*4))
   return b
 }
 const glb=Buffer.concat([words(0x46546c67,2,28+padded.length+offset,padded.length,0x4e4f534a),
   padded,words(offset,0x004e4942),...chunks])
 return gzipSync(glb).toString('base64')
}
