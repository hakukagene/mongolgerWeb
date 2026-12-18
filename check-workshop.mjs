import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const motion=process.argv.includes('--motion')
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:motion?'no-preference':'reduce',hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.log(e.stack.slice(0,700))})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,300));errors.push(m.text())}})
 page.setDefaultTimeout(6500)
 const open=async name=>page.goto(pathToFileURL(process.cwd()+'/'+name+'.html').href)
 const shot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:'checks/'+name+'.jpg',quality:92})}
 const click=async s=>page.locator(s).first().click()
 const size=async(width,height)=>page.setViewportSize({width,height})
 await open('ger')
 await page.waitForSelector('#enter')
 await shot('new-home')
 await size(390,844);await shot('mobile-home')
 await size(844,390);await shot('wide-home')
 await size(1440,900)
 await click('#exhibit-link')
 await page.waitForSelector('#catalog-toggle:enabled')
 await shot('gallery')
 await page.mouse.move(835,432)
 await page.mouse.wheel(0,-1080)
 await page.waitForFunction(()=>document.querySelector('.spread input').value==='0')
 if(motion)await page.waitForTimeout(850)
 await shot('closed')
 await click('.spread button:last-child')
 await page.waitForTimeout(1000)
 await page.mouse.move(470,254)
 await page.waitForSelector('.tip:visible')
 await page.mouse.click(470,254)
 await page.waitForSelector('.part-info')
 await page.waitForTimeout(650)
 await page.mouse.move(400,460);await page.mouse.down()
 await page.mouse.move(971,460,{steps:15});await page.mouse.up()
 await click('#unfocus')
 await click('#catalog-toggle')
 assert.equal(await page.locator('.results button').count(),164)
 await page.locator('.catalog input').fill('тооно')
 await click('.results button')
 await shot('focus-crown')
 await size(390,844)
 await shot('mobile-crown')
 await click('#unfocus');await shot('mobile-exhibit')
 const touch=await page.context().newCDPSession(page)
 for(const [type,y] of [['touchStart',310],['touchMove',400],['touchMove',640],['touchEnd',0]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:155,y}]:[]})
 }
 await page.waitForFunction(()=>Number(document.querySelector('.spread input').value)<70)
 await size(1440,900)
 await click('#build-link')
 await page.waitForSelector('#drop')
 await shot('build')
 await size(390,844);await shot('mobile-build')
 await size(1440,900)
 await click('[data-piece=door]')
 await page.waitForSelector('.wrong')
 await page.locator('[data-piece=khana]').dragTo(page.locator('#drop'),{steps:6})
 await page.waitForFunction(()=>document.querySelector('.build-progress').textContent.startsWith('1 /'))
 await shot('wall')
 if(process.argv.includes('--all')){
   const keys=[...Array(4).fill('khana'),'door','bagana','bagana','toono','uni','inner_liner','wall_felt','roof_felt','rain_sheet','outer_wall','outer_roof','skirt','orh','belt','belt','belt']
   for(const k of keys){
     if(k==='uni'){
       await shot('rafters')
       await page.locator('.hold').hover()
       await page.mouse.down()
       await page.waitForSelector('[data-piece=inner_liner]',{timeout:45000})
       await page.mouse.up()
       await shot('skeleton')
     }else{
       await click('[data-piece='+k+']');await click('#drop')
     }
   }
   await page.waitForSelector('.finish')
   await shot('complete')
   console.log(await page.locator('.finish').innerText())
   assert.match(await page.locator('.finish').innerText(),/1075 \/ 1080/)
   await size(390,844);await shot('mobile-complete')
   await click('.finish .primary');await page.waitForSelector('[data-piece=khana]')
 }
 assert.deepEqual(errors,[])
 console.log('Workshop checks passed.')
}finally{await browser.close()}
