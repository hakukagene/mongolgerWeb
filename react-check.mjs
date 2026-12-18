import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.log(err.message,err.stack?.slice(0,240))})
 page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text().slice(0,400))}})
 page.setDefaultTimeout(7000)
 await page.goto(pathToFileURL(process.cwd()+'/ger.html').href)
 await page.waitForSelector('#enter')
 for(const [width,height] of [[1280,800],[390,844],[320,568],[844,390],[1150,975]]){
   await page.setViewportSize({width,height})
   const shot=async id=>{await page.waitForTimeout(220);await page.screenshot({path:'checks/'+id+'-'+width+'.jpg',quality:92})}
   await shot('entry')
   if(width===1280||width===390){
     await page.locator('#enter').click()
     await page.waitForTimeout(780)
     await shot('interior')
     await page.mouse.move(width*.86,height*.55)
     await page.mouse.down()
     await page.mouse.move(width*.14,height*.50,{steps:6})
     await page.mouse.up()
     await page.mouse.wheel(0,-150)
     await shot('turn')
     assert.equal(await page.evaluate(()=>scrollY),0)
     if(width===1280)await page.keyboard.press('Escape')
     else await page.locator('#exit').click()
     await page.waitForSelector('#enter')
   }
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.mouse.wheel(0,height)
   await page.waitForFunction(()=>document.querySelector('#now').textContent==='01')
   await shot('measure')
   assert.equal(await page.locator('#enter').count(),0)
   await page.locator('#dimensions').click()
   await page.locator('.levels button').last().click()
   assert.equal(await page.locator('.diagram text').textContent(),'24 см')
   await shot('diagram')
   await page.keyboard.press('Escape')
   await page.keyboard.press('Home')
   await page.waitForSelector('#enter')
   console.log('OK',width)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
