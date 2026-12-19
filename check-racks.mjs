import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:1120},reducedMotion:'reduce',hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,300));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,200));errors.push(m.text())}})
 const click=q=>p.locator(q).first().click()
 const category=i=>p.locator('.filters button').nth(i).click()
 const shot=async key=>{await p.waitForTimeout(180);await p.screenshot({path:'checks/'+key+'.jpg',quality:93})}
 p.setDefaultTimeout(10000)
 await p.goto(pathToFileURL(process.cwd()+'/exhibition.html').href)
 await p.waitForSelector('#catalog-toggle:enabled')
 await category(3)
 const labels=p.locator('.cover-labels button')
 assert.equal(await labels.count(),6)
 await shot('cords')
 const belt=await labels.first().boundingBox()
 await p.mouse.click(belt.x+belt.width/2,belt.y-104)
 await p.waitForSelector('#unfocus')
 await shot('cord-close')
 assert.match(await p.locator('.part-steps').innerText(),/\/ 16/)
 await p.keyboard.press('ArrowRight')
 await click('.part-steps button:last-child')
 await click('#unfocus')
 for(let i=1;i<6;i++){
   await labels.nth(i).click()
   await p.waitForSelector('#unfocus')
   await click('#unfocus')
 }
 await click('.spread button:first-child')
 await p.waitForSelector('.cover-labels',{state:'hidden'})
 await click('.spread button:last-child')
 await labels.first().waitFor()
 await category(1)
 assert.equal(await labels.count(),5)
 await shot('wood')
 await category(2);await shot('covers-new')
 await category(4)
 let count=0
 for(let page=0;page<6;page++){
   count+=await labels.count()
   await shot('furniture'+page)
   if(page<5)await click('.rack-pages button:last-child')
 }
 assert.equal(count,43)
 await p.setViewportSize({width:1440,height:900})
 await category(3);await shot('cords-wide')
 await category(0);await shot('new-gallery')
 await p.setViewportSize({width:390,height:844})
 await category(3);await shot('cords-phone')
 await category(4);await shot('items-phone')
 await p.setViewportSize({width:320,height:568})
 await category(3);await shot('cords-small')
 await category(4);await shot('items-small')
 assert.deepEqual(errors,[])
 console.log('All categories passed')
}finally{await browser.close()}
