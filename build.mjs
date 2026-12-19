import {build} from 'esbuild'
import {interiorAsset} from './shrine-asset.mjs'
import fs from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const v2=process.argv.includes('--v2')
const read = path => fs.readFileSync(path,'utf8')
const data = path => fs.readFileSync(path).toString('base64')
// The online pages share one compressed model. Offline pages embed the original GLB.
const modelFile='assets/ger.glb'
const names=fs.readdirSync('assets').filter(f=>/^ger-\d+\.bin$/.test(f)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(f=>'assets/'+f)
const unpacked=names.length?gunzipSync(Buffer.concat(names.map(f=>fs.readFileSync(f)))):null
if(!fs.existsSync(modelFile)&&unpacked)fs.writeFileSync(modelFile,unpacked)
const model=fs.readFileSync(modelFile)
if(!model.equals(unpacked??Buffer.alloc(0))){
 const packed=gzipSync(model,{level:9}),chunkSize=4320000
 const files=[]
 for(let offset=0;offset<packed.length;offset+=chunkSize){
   const file='assets/ger-'+files.length+'.bin'
   fs.writeFileSync(file,packed.subarray(offset,offset+chunkSize))
   files.push(file)
 }
 for(const f of names)if(!files.includes(f))fs.unlinkSync(f)
 names.splice(0,names.length,...files)
}
const version=createHash('sha256').update(model).digest('hex').slice(0,12)
const packedModel=Buffer.concat(names.map(f=>fs.readFileSync(f)))
if(!gunzipSync(packedModel).equals(model))throw Error('Model verification failed')
const manifest=JSON.stringify(names.map(f=>f+'?v='+version))
function emit(file,template){
 const offline=template.replace('STEPPE',()=> 'data:image/png;base64,'+data('assets/steppe.png'))
   .replace('LOGO',()=> 'data:image/png;base64,'+data('mongol-ger.png'))
   .replace('MODEL',()=>packedModel.toString('base64'))
 fs.writeFileSync(file+'.html',offline)
 const online=template.replace('STEPPE','assets/steppe.png').replace('LOGO','mongol-ger.png')
   .replace('type="application/octet-stream">MODEL',()=>`type="application/octet-stream" data-chunks='${manifest}'>`)

 fs.writeFileSync(({'ger-v2':'index-v2',ger:'index',assembly:'play',exhibition:'exhibit'})[file]+'.html',online)
}
const {outputFiles} = await build({entryPoints:['App.jsx'],jsx:'automatic',bundle:true,minify:true,write:false,format:'iife',target:'es2021'})
const fonts=['manrope','lora'].map(name=>['cyrillic-ext','cyrillic','latin'].map((set,i)=>{
 const ranges=['U+0460-052F,U+1C80-1C8F,U+20B4,U+2DE0-2DFF,U+A640-A69F','U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116','U+0000-00FF,U+2000-206F,U+2190-21FF']
 return '@font-face{font-family:'+name+';font-weight:200 800;src:url(data:font/woff2;base64,'+data('node_modules/@fontsource-variable/'+name+'/files/'+name+'-'+set+'-wght-normal.woff2')+') format("woff2");unicode-range:'+ranges[i]+'}'
}).join('')).join('')
const licenses=['assets/three.txt','node_modules/react-router/LICENSE.md','node_modules/react-router-dom/LICENSE.md','node_modules/cookie/LICENSE','node_modules/set-cookie-parser/LICENSE',...['react','react-dom','scheduler','@fontsource-variable/manrope','@fontsource-variable/lora'].map(n=>'node_modules/'+n+'/LICENSE')].map(read).join('\n')
const css=fonts+read('style.css')+read('explore.css')+read('workshop.css')+read('museum.css')+(v2?read('v2.css'):'')
const html = read('page.html').replace('</body>',()=>'<script type="text/plain" id="licenses">'+licenses+'</script></body>').replace('/*style*/',()=>css)
 .replace('/*script*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
if(v2){
 const interior=interiorAsset()
 const restored='<script type="application/octet-stream" id="interior-model">'+interior+'</script>'+
   '<script type="application/octet-stream" id="metal-light">'+data('assets/daylight.hdr')+'</script>'
 emit('ger-v2',html.replace('<body>',()=>'<body data-version="2">'+restored))
}else{
 emit('ger',html)
 for(const entry of ['assembly','exhibition']){
  emit(entry,html.replace('<body>',`<body data-entry="${entry}">`))
 }
 const geometry=await build({entryPoints:['geometry-entry.jsx'],jsx:'automatic',bundle:true,minify:true,write:false,format:'iife',target:'es2021'})
 fs.writeFileSync('geometry.html',`<!doctype html><html lang="mn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Геометр ба хэмжээс · Монгол гэр</title><style>${css}</style><body><div id="app"></div><script>${geometry.outputFiles[0].text.replaceAll('</script','<\\/script')}</script><script type="text/plain" id="licenses">${licenses}</script></body></html>`)
}
