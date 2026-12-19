import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:640},reducedMotion:'reduce'})
 await page.goto(pathToFileURL(process.cwd()+'/ger-v2.html').href+'#/interior')
 await page.waitForSelector('.walk-pad')
 // Aim below the horizon. The sky colour should never appear at floor level.
 await page.addStyleTag({content:'.hotspot,.walk-pad,.walk-hint{visibility:hidden}'})
 await page.mouse.move(430,456)
 await page.mouse.down()
 await page.mouse.move(430,166,{steps:3})
 await page.mouse.up()
 const gaps=[]
 for(let i=0;i<12;i++){
   const png=await page.screenshot({clip:{x:0,y:100,width:960,height:445}})
   const count=await page.evaluate(async src=>{
     const img=new Image()
     img.src=src
     await img.decode()
     const c=document.createElement('canvas')
     c.width=img.width;c.height=img.height
     const ctx=c.getContext('2d')
     ctx.drawImage(img,0,0)
     const data=ctx.getImageData(0,0,c.width,c.height).data
     let n=0
     for(let j=0;j<data.length;j+=4){
       if(Math.abs(data[j]-179)<4&&Math.abs(data[j+1]-220)<4&&Math.abs(data[j+2]-251)<4)n++
     }
     return n
   },'data:image/png;base64,'+png.toString('base64'))
   gaps.push(count)
   if(i===4||i===8)await page.screenshot({path:'checks/v2-seam-'+i+'.jpg',quality:94})
   await page.locator('.compass button:last-child').click()
 }
 console.log('Sky pixels below horizon every 30 degrees:',gaps)
 assert.equal(Math.max(...gaps),0)
}finally{await browser.close()}
