import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Separate presentation meshes. Their bounds are never used for ger measurements.
const tau=Math.PI*2, {sin,cos}=Math
const V=(...xyz)=>new T.Vector3(...xyz)
const shades={
  umber:[0x392319,0x785039,0x4b3027],
  camel:[0xc79a67,0x68482d,0xe8cc92],
  horse:[0x392623,0x785344,0x291e1b],
  ivory:[0xfbe5b5,0xcfa979,0xfff5d6],
  russet:[0x9b4929,0x783720,0xc0753d]
}
function fabric(band){
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle=band?'#582f23':'#e3dcd1';ctx.fillRect(0,0,512,256)
 if(band){
   for(const y of [0,186]){
     for(const [i,color] of ['#f1d18f','#863826','#192d3d','#e0ae6a','#5c2e20'].entries()){
       ctx.fillStyle=color;ctx.fillRect(0,y+14*i,512,14)
     }
   }
   for(let x=0;x<=512;x+=128){
     for(const [r,col] of [[60,'#f6db9c'],[44,'#a65c31'],[30,'#25222a'],[14,'#f9db9e']]){
       ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-r,128);ctx.lineTo(x,128-r);ctx.lineTo(x+r,128);ctx.lineTo(x,128+r);ctx.fill()
     }
   }
 }
 let seed=431
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<3600;i++){
   ctx.strokeStyle=random()<.5?'#291b1238':'#fff8e836'
   ctx.lineWidth=.35+random()*1.2
   const x=random()*600-90,y=random()*256
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*104,y+random()*4-2);ctx.stroke()
 }
 if(band){
   ctx.fillStyle='#1c110c50'
   for(let x=0;x<512;x+=4)ctx.fillRect(x,0,1,256)
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
function samples(n,fn){return Array.from({length:n+1},(_,i)=>V(...fn(i/n)))}
const points=a=>a.map(p=>V(...p))

function create(kind,hair,trim){
 const group=new T.Group(),pieces=new Map()
 function add(geo,color,pattern=false){
   const key=pattern?'band':color
   if(!pieces.has(key))pieces.set(key,[])
   pieces.get(key).push(geo)
 }
 function tube(path,r,color,steps=path.length*2){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(path),Math.max(steps,16),r,7,false)
   const uv=g.attributes.uv,repeat=g.parameters.path.getLength()/(r*10)
   for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*repeat)
   add(g,color)
 }
 // Transport the strand frame around bends, so individual plies keep their lay.
 function braid(path,r,palette){
   const axis=new T.CatmullRomCurve3(path)
   axis.arcLengthDivisions=Math.max(path.length*4,300)
   const turns=axis.getLength()/(r*6.2)
   const n=Math.ceil(turns*11)
   const pts=axis.getSpacedPoints(n),frame=axis.computeFrenetFrames(n,false)
   for(let j=0;j<3;j++){
     const strand=pts.map((p,i)=>{
       const t=tau*(turns*i/n+j/3)
       return p.clone().addScaledVector(frame.normals[i],cos(t)*r*.51).addScaledVector(frame.binormals[i],sin(t)*r*.51)
     })
     tube(strand,r*.535,palette[j],n)
   }
 }
 function whip(x,y,z,r,width,color){
   tube(samples(120,t=>[x+(t-.5)*width,y+r*cos(t*8*tau),z+r*sin(t*8*tau)]),width*.07,color)
 }
 if(kind==='belt'){
   // A compact stack of turns, a loose lead and a spliced eye.
   const coil=samples(170,t=>{
     const a=(t*5.15-.26)*tau
     return [.84*cos(a),.36-.72*t,.75*sin(a)]
   })
   coil.push(...points([[.91,-.36,-.18],[1.12,-.36,.29],[.97,-.36,.88],[.51,-.36,1.05],[.24,-.36,1.04]]))
   braid(coil,.073,shades.umber)
   braid(points([[.32,-.36,1.04],[.04,-.36,.98],[-.23,-.35,.88],[-.39,-.36,1.05],[-.25,-.36,1.20],[.02,-.36,1.17],[.26,-.36,1.04]]),.051,shades.umber)
   whip(.22,-.36,1.04,.084,.23,0xc29a67)
   group.rotation.set(.44,-.27,.04)
 }else if(kind==='hoslon'){
   // Double-sided, rolled woven webbing with selvedges and visible thickness.
   const pos=[],uv=[],idx=[]
   const path=samples(380,t=>{
     const a=(t*5.7+.54)*tau,r=.36+.48*t
     return [r*cos(a),.013*sin(a*2),r*sin(a)]
   })
   path.push(...points([[.29,0,.94],[.66,-.01,1],[1.18,-.018,.84],[1.48,-.018,.87]]))
   const curve=new T.CatmullRomCurve3(path),steps=720,centers=curve.getSpacedPoints(steps)
   const rails=[[],[],[],[]]
   centers.forEach((p,i)=>{
     const t=curve.getTangentAt(i/steps),normal=V(-t.z,0,t.x).normalize()
     for(let j=0;j<4;j++){
       const q=p.clone().addScaledVector(normal,j<2?.032:-.032)
       q.y+=j===1||j===2?.23:-.23
       rails[j].push(q);pos.push(...q.toArray());uv.push(i/steps*23,j===1||j===2?1:0)
       const a=i*4+j,b=i*4+(j+1)%4
       if(i)idx.push(a-4,b-4,b,a-4,b,a)
     }
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals();add(g,0xffffff,true)
   for(const rail of rails)tube(rail,.014,0xcda675,steps)
   group.rotation.set(.52,-.35,0)
 }else if(kind==='roof_tie'){
   // Long folded hank, secured across the middle.
   for(let i=0;i<5;i++){
     const a=i*tau/5
     braid(samples(55,t=>[.97*cos(t*tau)+.035*sin(a),.205*sin(t*tau)+.115*cos(a),.14*sin(a)+.05*sin(t*tau*2+a)]),.053,shades.ivory)
   }
   braid(samples(115,t=>[(t-.5)*.55,.362*cos(t*6*tau),.25*sin(t*6*tau)]),.046,shades.ivory)
   whip(-.01,0,0,.367,.08,0x9a4025)
   group.rotation.set(.18,-.35,-.17)
 }else if(kind==='chagtaga'){
   braid(points([[-1.22,.08,.05],[-1.42,.26,0],[-1.32,.49,-.02],[-1.03,.5,-.04],[-.75,0,0],[-1.07,-.36,.06],[-1.45,-.22,.05],[-1.22,.08,.05],[-.83,.1,.075],[-.24,-.12,.12],[.18,.04,.2],[.45,.35,.05],[.78,.2,-.1],[.76,-.18,-.06],[.37,-.24,.15],[.26,.04,.02],[.39,.18,-.15],[.93,-.08,.22],[1.3,-.09,.17]]),.083,shades.horse)
   whip(1.21,-.09,.17,.09,.13,0xad4e28)
   for(let i=0;i<32;i++){
     const a=tau*i/32
     tube(samples(7,t=>[1.28+t*(.35+.068*sin(i*7)), -.09+(.05+.1*t)*cos(a)-.075*t*t,.17+(.035+.078*t)*sin(a)]),.014,shades.horse[i%3])
   }
   group.rotation.set(.21,-.23,-.17)
 }else if(kind==='wall_lace'){
   braid(points([[-1.12,-.36,.1],[-.85,-.32,.15],[-.32,.12,.12],[.07,.38,0],[.7,.39,-.025],[.98,.16,0],[.89,-.23,.05],[.42,-.32,.05],[-.12,-.16,-.05],[-.61,.26,-.07],[-.98,.39,0],[-1.17,.12,.06],[-.88,-.08,.08],[-.33,-.08,.22],[.16,.18,.14],[.23,.04,-.19],[.04,-.26,-.06],[.34,-.5,.04],[1.13,-.5,.12]]),.071,shades.russet)
   whip(1.05,-.5,.12,.079,.13,0xe3ba7f)
   group.rotation.set(.3,-.28,.08)
 }else{
   braid(points([[-1.26,-.38,0],[-.94,-.3,.06],[-.24,.18,.05],[.28,.24,.07],[.88,.41,0],[1.24,.19,0],[1.23,-.1,.02],[.94,-.28,.08],[.3,-.21,.11],[.01,-.05,.24],[-.46,.24,-.06],[-1.1,.36,-.02],[-1.26,.19,.03],[-.99,-.03,.1],[-.29,.06,.26],[.24,-.12,.36],[.77,-.51,.21]]),.074,shades.camel)
   whip(.02,.01,.11,.29,.33,0x613522)
   group.rotation.set(.35,-.17,-.12)
 }
 for(const [color,list] of pieces){
   const striped=color==='band'
   const mat=new T.MeshStandardMaterial({color:striped?0xffffff:color,map:striped?trim:hair,roughness:.91,side:T.DoubleSide})
   const mesh=new T.Mesh(mergeGeometries(list),mat)
   group.add(mesh)
   for(const geo of list)geo.dispose()
 }
 const node=new T.Group()
 node.add(group)
 const box=new T.Box3().setFromObject(node,true)
 group.position.sub(box.getCenter(V()))
 return {node,extent:box.getSize(V()),home:V(),center:V(),q:new T.Quaternion()}
}
export function wallLacePreview(){
 return create('wall_lace',fabric(false),null).node
}
export function cordModels(parts,root){
 const hair=fabric(false),trim=fabric(true)
 for(const p of parts){
   if(p.type!==3)continue
   const first=parts.find(a=>a.k===p.k)
   if(!first.preview){
     first.preview=create(p.k,hair,trim)
     first.preview.node.visible=false
     first.preview.node.traverse(m=>{
       if(m.isMesh){m.part=first;first.mats.push(m.material)}
     })
     root.add(first.preview.node)
   }
   p.preview=first.preview
 }
}
