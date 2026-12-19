import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'

// Serve the published files from a project subdirectory, as on GitHub Pages.
const v2=process.argv.includes('--v2')
const site='https://museum.test/mongolgerWeb/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 const requests=[]
 page.on('request',r=>requests.push(r.url()))
 page.on('pageerror',err=>errors.push(String(err)))
 await page.route('**/*',async route=>{
   const url=route.request().url()
   const path=url.slice(site.length).split('?')[0]||(v2?'index-v2.html':'index.html')
   if(!url.startsWith(site)||!/^((?:index(?:-v2)?|play|exhibit)\.html|assets\/ger-\d+\.bin|assets\/steppe\.png|mongol-ger\.png)$/.test(path)){
     errors.push(url);return route.abort()
   }
   const contentType=path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.png')?'image/png':'application/octet-stream'
   await route.fulfill({body:readFileSync(path),contentType})
 })
 page.setDefaultTimeout(20000)
 await page.goto(site)
 if(v2){
   await page.waitForSelector('#catalog-toggle:enabled')
   await page.locator('#exhibit-link').tap()
 }
 await page.waitForSelector('#loading[hidden]',{state:'attached'})
 await page.evaluate(()=>window.firstCanvas=document.querySelector('#view canvas'))
 await page.keyboard.press('End')
 await page.getByRole('link',{name:'Гэрээ бариарай'}).tap()
 await page.waitForSelector('#drop')
 assert.equal(page.url(),site+'#/assembly')
 await page.locator('[data-piece=khana]').tap()
 await page.waitForFunction(()=>document.querySelector('.build-progress').textContent.startsWith('5 /'))
 await page.locator('#exhibit-link').tap()
 await page.waitForSelector(v2?'#enter':'#catalog-toggle:enabled')
 assert.equal(page.url(),site+'#/exhibition')
 await page.locator(v2?'#museum':'.home-link').tap()
 await page.waitForSelector(v2?'#catalog-toggle:enabled':'#loading[hidden]',{state:'attached'})
 assert.equal(page.url(),site+'#/')
 assert.equal(await page.evaluate(()=>window.firstCanvas===document.querySelector('#view canvas,#exhibit-canvas canvas')),true)
 const chunks=requests.filter(url=>url.includes('.bin'))
 assert.equal(chunks.length,7)
 assert.equal(new Set(chunks).size,7)
 assert.deepEqual(errors,[])
 console.log('Web build passed: wall → game → five walls → exhibition → home')
}finally{await browser.close()}
