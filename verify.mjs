import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
fs.mkdirSync('checks',{recursive:true})
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
let page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
page.on('pageerror',e=>console.log(e.message,e.stack))
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1400))})
await page.goto(pathToFileURL(process.cwd()+'/ger.html').href)
await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:18000})
let capture=async n=>{
 await page.evaluate(i=>scrollTo(0,Math.round(i*innerHeight)),n)
 await page.waitForTimeout(370)
 await page.screenshot({path:'checks/'+(page.viewportSize().width)+'-'+n+'.jpg',quality:90})
}
for(const n of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,3,8,10,11,12,16]))await capture(n)
await page.setViewportSize({width:390,height:844})
for(const n of [0,1,11,16])await capture(n)
} finally {await browser.close()}
