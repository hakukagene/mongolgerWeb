import {WebGLRenderer} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {restoreInterior} from './restore-interior.js'
import {modelData} from './main.js'

// One canvas and one decoded asset per document. A route owns its transforms,
// while the immutable mesh buffers and texture images stay on the same GPU.
let renderer,source
const views=new Map()
export async function mountView(host,key,init){
 if(!renderer){
   renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
   renderer.setClearColor(0,0)
 }
 host.appendChild(renderer.domElement)
 source??=modelData().then(bytes=>new GLTFLoader().parseAsync(bytes,'')).then(gltf=>restoreInterior(gltf.scene))
 const original=await source
 if(!host.isConnected||renderer.domElement.parentNode!==host)return null
 if(!views.has(key))views.set(key,init(renderer,original.clone()))
 return views.get(key)
}
