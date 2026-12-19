import {explanation} from './reference/descriptions.js'

export const stages=[
 ['Бүслүүр',/^belt_/,'Дээд, дунд, доод гурван бүслүүр нь эсгий туурга, цагаан бүрээсийг хананд шахаж тогтооно. Мөн ханыг гадагш тэлэхээс хамгаална.'],
 ['Өрх ба оосор',/^(orh|roof_tie_)/,'Тоононы нээлхийг дөрвөлжин өрхөөр халхална. Оосроор нь өрхийг татаж, сөхөж, тогтооно.'],
 ['Дээврийн цагаан бүрээс',/^outer_roof$/,explanation('outer_roof')],
 ['Хаяавч',/^skirt$/,explanation('skirt')],
 ['Туургын цагаан бүрээс',/^outer_wall$/,explanation('outer_wall')],
 ['Усны хамгаалалт',/^rain_sheet$/,explanation('rain_sheet')],
 ['Дээврийн эсгий',/^roof_felt$/,explanation('roof_felt')],
 ['Туурга',/^wall_felt$/,explanation('wall_felt')],
 ['Дотуур бүрээс',/^inner_liner$/,explanation('inner_liner')],
 ['Тавилга, эдлэл',null,'Хойморт бурхны ширээ, хоёр талаар нь авдар, шүүгээ байрлана. Хана дагуу ор засаж, голд нь гал голомтоо байрлуулна.'],
 ['Унь',/^uni_/,explanation('uni')],
 ['Тооно',/^(toono|chagtaga)$/,explanation('toono')],
 ['Багана',/^bagana_/,explanation('bagana')],
 ['Хаалга',/^(door|jamb_tie_)/,explanation('door')],
 ['Ханын боолт, хошлон',/^(wall_lace_|hoslon)/,'Ханын боолтоор зэргэлдээ хоёр ханын захыг амлуулж холбоно. Хошлонг ханын гадуур тойруулж татна.'],
 ['Хана',/^khana_/,explanation('khana')]
]

export function drawTitle(img){
 const c=document.createElement('canvas'), ctx=c.getContext('2d')
 c.width=2134;c.height=434
 ctx.drawImage(img,-19,-149)
 const frame=ctx.getImageData(0,0,c.width,c.height), pixels=frame.data
 const mask=new Uint8Array(c.width*c.height), stack=new Int32Array(mask.length)
 let last=0
 function visit(i){
   if(i<0||i>=mask.length||mask[i])return
   mask[i]=1
   const k=i*4,d=Math.max(Math.abs(pixels[k]-249),Math.abs(pixels[k+1]-246),Math.abs(pixels[k+2]-239))
   if(d<17){pixels[k+3]=0;stack[last++]=i}
   else if(d<44)pixels[k+3]=Math.round(255*(d-17)/27)
 }
 visit(0)
 for(const [x,y] of [[545,211],[1110,211],[1974,187],[1730,151],[1740,239]])visit(x+y*c.width)
 while(last){const i=stack[--last];visit(i-1);visit(i+1);visit(i-c.width);visit(i+c.width)}
 ctx.putImageData(frame,0,0)
 return c.toDataURL()
}

let audio,mix,playing=false
export async function setSound(enabled){
 if(!enabled&&!audio)return
 if(!audio){
   audio=new AudioContext()
   mix=audio.createGain();mix.gain.value=0;mix.connect(audio.destination)
   const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
   const wave=noise.getChannelData(0)
   for(let i=0;i<wave.length;i++)wave[i]=2*Math.random()-1
   const wind=audio.createBufferSource(),filter=audio.createBiquadFilter()
   wind.buffer=noise;wind.loop=true;filter.frequency.value=470
   wind.connect(filter).connect(mix);wind.start()
   const lfo=audio.createOscillator(),gain=audio.createGain()
   gain.gain.value=180;lfo.frequency.value=.135;lfo.connect(gain).connect(filter.frequency);lfo.start()
   function bird(){
     if(audio.state==='running')for(let i=0;i<3;i++){
       const t=audio.currentTime+i*.19,osc=audio.createOscillator(),g=audio.createGain()
       osc.frequency.setValueAtTime(2060+Math.random()*620,t)
       osc.frequency.exponentialRampToValueAtTime(3400,t+.065)
       osc.frequency.exponentialRampToValueAtTime(2390,t+.145)
       g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.031,t+.045);g.gain.linearRampToValueAtTime(0,t+.15)
       osc.connect(g).connect(mix);osc.start(t);osc.stop(t+.16)
     }
     setTimeout(bird,4500+Math.random()*7000)
   }
   bird()
 }
 playing=enabled
 if(enabled)await audio.resume()
 mix.gain.setTargetAtTime(enabled?.31:0,audio.currentTime,.15)
 if(!enabled)setTimeout(()=>{if(!playing)audio.suspend()},750)
}

export async function modelData(){
 const tag=document.getElementById('glb')
 if(tag.dataset.chunks){
   const chunks=await Promise.all(JSON.parse(tag.dataset.chunks).map(async path=>{
     const response=await fetch(path)
     if(!response.ok)throw new Error('3D загвар ачаалж чадсангүй: '+path)
     return response.arrayBuffer()
   }))
   const stream=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))
   return new Response(stream).arrayBuffer()
 }
 const encoded=tag.textContent
 const buffer=new Uint8Array(encoded.length/4*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0))
 for(let i=0;i<encoded.length;i+=65536){
   const part=atob(encoded.substring(i,i+65536))
   for(let j=0;j<part.length;j++)buffer[i*.75+j]=part.charCodeAt(j)
 }
 tag.remove()
 return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
