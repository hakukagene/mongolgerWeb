import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'

// Serve the published files from a project subdirectory, as on GitHub Pages.
const site='https://museum.test/mongolgerWeb/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 await page.route('**/*',async route=>{
   const url=route.request().url()
   const path=url.slice(site.length).split('?')[0]||'index.html'
   if(!url.startsWith(site)||!/^((?:index|play|exhibit)\.html|assets\/ger-\d+\.bin|assets\/steppe\.png|mongol-ger\.png)$/.test(path)){
     errors.push(url);return route.abort()
   }
   const contentType=path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.png')?'image/png':'application/octet-stream'
   await route.fulfill({body:readFileSync(path),contentType})
 })
 page.setDefaultTimeout(20000)
 await page.goto(site)
 await page.waitForSelector('#loading[hidden]',{state:'attached'})
 await page.keyboard.press('End')
 await page.getByRole('link',{name:'Гэрээ бариарай'}).tap()
 await page.waitForSelector('#drop')
 assert.equal(page.url(),site+'play.html')
 await page.locator('[data-piece=khana]').tap()
 await page.locator('#drop').tap()
 await page.waitForFunction(()=>document.querySelector('.build-progress').textContent.startsWith('1 /'))
 await page.locator('#exhibit-link').tap()
 await page.waitForSelector('#catalog-toggle:enabled')
 assert.equal(page.url(),site+'exhibit.html')
 await page.locator('.home-link').tap()
 await page.waitForSelector('#loading[hidden]',{state:'attached'})
 assert.equal(page.url(),site+'index.html')
 assert.deepEqual(errors,[])
 console.log('Web build passed: wall → game → first wall → exhibition → home')
}finally{await browser.close()}
