import {
 CanvasTexture, CatmullRomCurve3, DoubleSide, LatheGeometry, Mesh,
 MeshStandardMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry,
 TubeGeometry, Vector2, Vector3
} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tau=2*Math.PI
const turn=points=>new LatheGeometry(points.map(([r,h])=>new Vector2(r,h)),80)
const bead=(r,h,wire)=>new TorusGeometry(r,wire,8,80).rotateX(Math.PI/2).translate(0,h,0)
const stud=(r,h,a,d)=>new SphereGeometry(d,10,6).scale(1,1,.55)
 .translate(0,h,r).rotateY(a)

// Profiles are in mm relative to the original object centres. Each finish
// uses a single draw call, including its decorative rings and fasteners.
function finish(node,material,...pieces){
 const geometry=mergeGeometries(pieces).scale(.001,.001,.001)
 node.add(new Mesh(geometry,material))
}

function staveGrain(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=384
 const ctx=canvas.getContext('2d')
 let seed=123
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let x=0;x<1024;x+=64){
   ctx.fillStyle=['#b87740','#d89656','#c28348','#d18d4b','#c08047'][Math.floor(random()*5)]
   ctx.fillRect(x,0,64,384)
   ctx.save()
   ctx.beginPath();ctx.rect(x,0,64,384);ctx.clip()
   const phase=random()*tau
   for(let i=0;i<115;i++){
     const u=random()*64,offset=random()*4,drift=random()*6-3
     ctx.beginPath()
     for(let y=0;y<=384;y+=4){
       const dx=Math.sin(y/51+phase+u*.02)*offset+Math.sin(y/18+u)*.6+y/384*drift
       ctx.lineTo(x+u+dx,y)
     }
     ctx.strokeStyle=random()>.5?'rgba(81,33,11,.15)':'rgba(255,219,161,.18)'
     ctx.lineWidth=.4+random()*1.3;ctx.stroke()
   }
   ctx.restore()
   ctx.fillStyle='#55290e';ctx.fillRect(x,0,1.6,384)
   ctx.fillStyle='#edb276';ctx.fillRect(x+1.6,0,1.4,384)
 }
 const tex=new CanvasTexture(canvas)
 tex.colorSpace=SRGBColorSpace;tex.anisotropy=4
 return tex
}

// A rough-cut board with a small knot and grain running across the face.
function boardGrain(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(512,512)
 let seed=72
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const dx=x-365,dy=y-189
   const r=Math.hypot(dx*.55,dy)
   const grain=y+4*Math.sin(x*.013+y*.031)+dy*19*Math.exp(-r/47)/(r+3)
   const ring=grain*.41+1.8*Math.sin(grain*.067)
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const tone=9*Math.sin(grain*.095)-19*Math.pow(.5+.5*Math.cos(ring),8)
     +5*Math.sin(grain*2.5)+26*(seed/4294967296-.5)
     -Math.exp(-r/15)*(64+24*Math.cos(r*.9))
   pixels.data.set([169+tone,111+tone*.84,65+tone*.6,255],4*(y*512+x))
 }
 ctx.putImageData(pixels,0,0)
 const tex=new CanvasTexture(canvas)
 tex.colorSpace=SRGBColorSpace;tex.anisotropy=4
 return tex
}

// Keep the hammer marks in object space so highlights shift on rotation.
function hammered(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=320
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#999';ctx.fillRect(0,0,1024,320)
 for(let j=-1;j<25;j++)for(let i=-1;i<=64;i++){
   const phase=(i+64)%64*123.4+j*52.7
   const x=(i+(j%2)*.5)*16+2*Math.sin(phase),y=j*14+1.5*Math.cos(phase)
   const g=ctx.createRadialGradient(x,y,0,x,y,10+2*Math.sin(phase))
   g.addColorStop(0,'#444');g.addColorStop(.8,'#aaa');g.addColorStop(1,'rgba(155,155,155,0)')
   ctx.fillStyle=g;ctx.fillRect(x-12,y-12,24,24)
 }
 const tex=new CanvasTexture(canvas)
 tex.anisotropy=4
 return tex
}

export function restoreVessels(root,light){
 const metal=(color,roughness,metalness=.82)=>new MeshStandardMaterial({
   color,roughness,metalness,envMap:light,envMapIntensity:.87,side:DoubleSide
 })
 const copper=metal(0xde814d,.27,.74)
 copper.bumpMap=hammered()
 copper.bumpScale=.00034
 const brass=metal(0xe2a858,.29)
 const bronze=metal(0x795036,.42)
 const walnut=metal(0x612e18,.53,0)
 const pail=root.getObjectByName('pail')
 pail.clear()
 // A hollow spun body, folded lip and a dark recess inside the foot.
 const shell=turn([[0,-165],[88,-165],[92,-170],[98,-170],[101,-166],
   [101,-158],[100,-155],[116,32],[118,45],[118,53],[114,54],
   [113,47],[112,33],[96,-152],[93,-158],[0,-158]])
 const {uv,position}=shell.attributes
 for(let i=0;i<position.count;i++)uv.setY(i,(position.getY(i)+171)/229)
 finish(pail,copper,shell)
 finish(pail,brass,bead(115,52,5.5),bead(98,-167,4),bead(116,34,1.6),
   bead(115.8,29,1),bead(102,-140,1.5),bead(102,-135,1))
 finish(pail,bronze,bead(101,-155,2.4),bead(116,44,2.1))
 // Pivot plates, pins and a bent brass bail with a turned wooden grip.
 const fixings=[],pins=[]
 for(const side of [-1,1]){
   fixings.push(new SphereGeometry(1,18,12).scale(3.5,23,14).translate(side*116,7,0))
   for(const y of [-7,19])pins.push(new SphereGeometry(3.6,12,8).translate(side*118,y,0))
   pins.push(new LatheGeometry([[0,114],[8,114],[8,127],[10,128],[10,131],[7,134],[0,135]]
     .map(([r,x])=>new Vector2(r,x)),24).rotateZ(-side*Math.PI/2).translate(0,6,0))
 }
 const bail=new CatmullRomCurve3([[-124,6],[-126,47],[-110,99],[-72,142],[-40,160],
   [40,160],[72,142],[110,99],[126,47],[124,6]].map(([x,y])=>new Vector3(x,y,0)))
 finish(pail,bronze,...fixings)
 finish(pail,brass,...pins,new TubeGeometry(bail,72,3.5,10))
 finish(pail,walnut,turn([[0,-43],[6,-43],[9,-40],[9,-35],[7,-32],[10,-24],
   [11,0],[10,24],[7,32],[9,35],[9,40],[6,43],[0,43]]).rotateZ(Math.PI/2).translate(0,162,0))
 pail.rotation.y=-.84

 const pot=root.getObjectByName('container')
 pot.clear()
 const oak=metal(0xffffff,.58,0)
 oak.map=staveGrain()
 finish(pot,oak,turn([[0,-105.5],[90,-105.5],[94,-102],[96,-92],
   [103,-35],[104,-10],[102,25],[98,58],[98,62],[0,62]]))
 // Plain, hand-cut lid. The underside seats flat on the vessel.
 const lid=metal(0xf2ebdf,.95,0)
 lid.map=boardGrain()
 lid.bumpMap=lid.map
 lid.bumpScale=.00045
 lid.flatShading=true
 const disc=new LatheGeometry([[0,62],[103,62],[105,64],[105,78],[102,80],[0,80]]
   .map(([r,y])=>new Vector2(r,y)),32)
 const {position:face,uv:grain}=disc.attributes
 for(let i=0;i<face.count;i++){
   const angle=tau*Math.floor(i/6)/32
   const cut=1+.013*Math.sin(7*angle)+.009*Math.sin(13*angle)
   const x=face.getX(i)*cut,z=face.getZ(i)*cut
   const y=face.getY(i)+(i%6===3?1.25*Math.cos(9*angle):0)
   face.setXYZ(i,x,y,z)
   grain.setXY(i,.5+x/240,.5+(z+(80-y)*.64)/240)
 }
 finish(pot,lid,disc)
 const bands=[],rivets=[]
 for(const [y,r] of [[-80,98],[39,101]]){
   bands.push(turn([[r-2,y-8],[r+2,y-8],[r+3,y-6],[r+2,y+6],[r+1,y+8],[r-3,y+8]]))
   rivets.push(bead(r+2,y-6,1),bead(r+1.6,y+6,1))
   for(let i=0;i<16;i++)rivets.push(stud(r+2.7,y,tau*(i+.5)/16,2.6))
 }
 finish(pot,bronze,...bands)
 finish(pot,brass,...rivets)
}
