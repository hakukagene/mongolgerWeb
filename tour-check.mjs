import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,450))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}})
p.setDefaultTimeout(4200)
const url=pathToFileURL(process.cwd()+'/ger.html').href
await p.goto(url)
await p.waitForSelector('#enter',{timeout:18000})
const click=s=>p.locator(s).first().click()
for(const [width,height] of [[1280,800],[390,844]]){
 await p.setViewportSize({width,height})
 const shot=async key=>{await p.waitForTimeout(140);await p.screenshot({path:'checks/'+key+'-'+width+'.jpg',quality:91})}
 await click('#learn');await shot('topics')
 await click('#articles button:has-text("Уламжлалт тавилга")')
 await p.waitForSelector('.hotspot')
 await shot('pins')
 await click('.hotspot');await shot('altar')
 for(let i=1;i<13;i++){
   await click('.steps button:last-child')
   if([2,3,4,6,8,10].includes(i)&&width===1280||i===10)await shot('item'+i)
 }
 await click('.return-room');await click('#furnish')
 await click('.room-list button:has-text("Баруун ор")')
 assert.equal(await p.locator('.focus-info h2').innerText(),'Баруун ор')
 await click('#exit')
 for(const [i,n] of [[5,3],[6,3],[7,2]]){
   await click('#articles button:has-text("0'+i+'")')
   for(let j=0;j<n;j++){
     await p.locator('.topic-tabs button').nth(j).click()
     await shot('lesson'+i+j)
     const point=await p.locator('.callout').boundingBox()
     const card=await p.locator('.lesson').boundingBox()
     if(point.x+point.width>card.x&&point.y+point.height>card.y||point.y<60||point.x<0)console.log('check label',i,j,width,point,card)
   }
   await click('.study-nav button:first-child')
 }
 await click('#articles button:has-text("Геометр")')
 await click('.geo-data button:nth-of-type(4)')
 await shot('geometry')
 await click('.geo-wrap nav button')
 await click('#library .bar button')
}
await p.goto(pathToFileURL(process.cwd()+'/geometry.html').href)
await click('.geo-data button:nth-of-type(3)')
assert.match(await p.locator('.formula h3').innerText(),/15.39/)
assert.deepEqual(errors,[])
console.log('Tour checks passed')
}finally{await browser.close()}
