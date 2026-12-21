// Optional offline UI test. Requires playwright-core and installed Chrome.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const url=pathToFileURL(path.resolve(__dirname,'docs','inside.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:900},offline:true})
   page.setDefaultTimeout(4500)
   const errors=[]
   page.on('pageerror',e=>errors.push(String(e)))
   page.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
   await page.goto(url)
   assert.equal(await page.locator('#bars > div > b:last-child').count(),4)
   const text=sel=>page.locator(sel).innerText()
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
   assert.match(await text('#pairTrace'),/EPERM[\s\S]*Draft saved/)
   await page.click('#pairTrace summary')
   assert(await fits())
   await page.click('[data-mode="1"]')
   assert(await page.locator('#pairTrace details').evaluate(d=>d.open))
   assert.match(await text('#pairTrace'),/Job booked/)
   await page.click('[data-mode="0"]')
   assert.match(await text('#pairTrace'),/Calendar unchanged/)
   const count=await page.evaluate(()=>{
     const ids=new Set()
     for(const btn of document.querySelectorAll('#groups button')){
       btn.click()
       for(const id of Array.from(document.querySelectorAll('#nodes button'),b=>b.dataset.id)){
         document.querySelector('[data-id="'+id+'"]').click()
         const s=document.querySelector('#week')
         for(let j=0;j<s.length;j++){
           s.selectedIndex=j
           s.dispatchEvent(new Event('change'))
           const r=document.querySelector('#run')
           r.querySelector('summary').click()
           ids.add(r.querySelector('.row code').textContent)
           if(document.documentElement.scrollWidth>innerWidth)throw Error('Overflow '+id)
           if(!r.innerText.includes('Exit 0'))throw Error('Status missing')
         }
       }
     }
     return ids.size
   })
   assert.equal(count,96)
   await page.click('#watch')
   await page.waitForSelector('#film video:visible')
   await page.goto(url+'#film')
   await page.reload()
   const video=page.locator('#film video')
   await video.evaluate(async v=>{v.muted=true;await v.play()})
   await page.waitForFunction(()=>document.querySelector('video').currentTime>0.08)
   assert(await video.evaluate(v=>{v.pause();return v.duration>60&&v.duration<180}))
   if(process.argv[2]){
     await page.goto(url)
     await page.evaluate(()=>window.scrollTo(0,0))
     await page.screenshot({path:path.join(process.argv[2],'inside-'+width+'.png')})
   }
   assert.deepEqual(errors,[])
   console.log(width,count,'verified')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
