import { chromium } from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,300))})
 page.on('request',req=>{if(req.url().startsWith('http'))errors.push('Network '+req.url())})
 await page.goto(pathToFileURL(process.cwd()+'/ger.html').href)
 await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:17000})
 const read=async (index)=>{
   await page.waitForFunction(expected=>document.getElementById('now').textContent===String(expected).padStart(2,'0')&&Math.abs(scrollY-innerHeight*expected)<2,index,{timeout:5000})
   console.log('At step',index,await page.locator('#name').textContent())
 }
 const shot=async name=>page.screenshot({path:'checks/'+name+'.jpg',quality:92})
 await page.mouse.wheel(0,80)
 await page.waitForTimeout(480)
 assert.equal(await page.evaluate(()=>scrollY),80)
 await page.mouse.wheel(0,720);await read(1)
 await page.waitForTimeout(870)
 await shot('wheel')
 await page.locator('#next').click();await read(2);await page.waitForTimeout(700)
 await shot('next')
 await page.keyboard.press('ArrowUp');await read(1)
 await page.waitForTimeout(570)
 await page.mouse.wheel(0,-800);await read(0)
 assert.equal(await page.locator('#build-after-walls').count(),0)
 await page.waitForTimeout(700)
 await page.locator('#parts').click();await page.locator('#list button').last().click();await read(16)
 await page.waitForSelector('#build-after-walls')
 await page.waitForTimeout(710)
 await page.locator('#start').click();await read(0)
 await page.waitForTimeout(420)
 await page.locator('#sound').click()
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
 await page.locator('#sound').click()
 await page.locator('#museum').click()
 await page.locator('summary').first().click()
 await page.keyboard.press('Escape')
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const [width,height] of [[844,390],[320,568],[768,1024],[1366,768]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(200);await shot('home'+width)
   let issues=[]
   for(let n=1;n<=16;n++){
     await page.evaluate(i=>scrollTo(0,i*innerHeight),n)
     await page.waitForFunction(i=>document.getElementById('now').textContent==String(i).padStart(2,'0'),n,{timeout:4000})
     const info=await page.evaluate(()=>{
       const rect=id=>document.querySelector(id).getBoundingClientRect()
       const p=rect('#panel'),a=rect('#arrows'),b=rect('header'),s=rect('#start')
       return {over:p.bottom>a.top||p.top<b.bottom,buttons:s.right>a.left,overflow:p.right>innerWidth+1||p.left<0||document.body.scrollWidth>innerWidth}
     })
     if(Object.values(info).some(Boolean))issues.push([n,info])
     if(n===11)await shot('uni'+width)
     if(n===15)assert.equal(await page.locator('#build-after-walls').count(),0)
     if(n===16){
       await page.locator('#build-after-walls').click({trial:true})
       await shot('wall-end'+width)
     }
   }
   console.log(width,issues)
   await page.keyboard.press('Home');await read(0)
 }
 await page.keyboard.press('End')
 await page.getByRole('link',{name:'Гэрээ бариарай'}).click()
 await page.waitForSelector('#drop')
 assert.ok(page.url().endsWith('/assembly.html'))
 await page.locator('[data-piece=khana]').click()
 await page.locator('#drop').click()
 await page.waitForFunction(()=>document.querySelector('.build-progress').textContent.startsWith('1 /'))
 assert.deepEqual(errors,[])
 console.log('No errors or remote requests.')
}finally{await browser.close()}
