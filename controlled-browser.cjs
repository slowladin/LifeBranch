// Optional offline tests with playwright-core and installed Chrome
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const home=require('node:url').pathToFileURL(path.resolve(__dirname,'docs/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const width of [320,390,1180]){
   const page=await browser.newPage({offline:true,viewport:{width,height:900},deviceScaleFactor:width>500?2:1})
   page.setDefaultTimeout(5000)
   const errors=[]
   page.on('pageerror',e=>errors.push(String(e)))
   page.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
   await page.goto(home)
   await page.locator('a[href="controlled.html"]').first().click()
   await page.waitForSelector('#gen')
   const text=sel=>page.locator(sel).innerText()
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
   assert.match(await text('#event'),/1?000 minimum/)
   assert(await fits())
   const snap=async label=>{
     if(!process.argv[2])return
     await page.evaluate(()=>window.scrollTo(0,0))
     await page.screenshot({path:path.join(process.argv[2],label+width+'.png'),fullPage:width>500})
   }
   await snap('family')
   await page.locator('#era button').first().click()
   assert.match(await text('#event'),/Flexible/)
   await page.locator('#era button').last().click()
   await page.locator('#ancestry summary').click()
   await page.click('#child')
   assert.match(await text('#pedigree'),/561/)
   assert.match(await text('#traits'),/512/)
   await snap('lineage')
   const n=await page.evaluate(()=>{
    let count=0
    const el=id=>document.getElementById(id)
    for(let i=0;i<6;i++){
      el('search').selectedIndex=i;el('search').onchange()
      for(let j=1;j<=30;j++){
        el('gen').value=j;el('gen').oninput()
        if(document.documentElement.scrollWidth>innerWidth)throw Error('chart overflow '+i+' '+j)
        if(el('traits').children.length!==6)throw Error('missing traits')
        if(el('tree').firstChild)el('tree').firstChild.click()
        el('leader').click()
        count++
      }
    }
    return count
   })
   assert.equal(n,180)
   await page.click('[aria-label="Monday pass"]')
   assert.match(await text('#balance'),/1 manual/)
   await page.click('#reset')
   assert.match(await text('#balance'),/0 manual/)
   await page.fill('#floor','900')
   assert.equal(await text('#money'),'$900')
   await page.fill('#cap','32')
   await page.uncheck('#evening')
   await page.selectOption('#sample','4')
   await page.locator('#phase button').first().click()
   assert.match(await text('#results'),/96\.7%/)
   await page.click('#evidence details summary')
   assert(await fits())
   const runs=await page.evaluate(()=>{
    let count=0
    const el=id=>document.getElementById(id)
    for(let i=0;i<el('run').length;i++){
      el('run').selectedIndex=i;el('run').onchange()
      for(let j=0;j<el('case').length;j++){
        el('case').selectedIndex=j;el('case').onchange()
        el('receipt').parentElement.open=true
        if(!el('receipt').innerText.includes('exit 0'))throw Error('receipt missing')
        if(document.documentElement.scrollWidth>innerWidth)throw Error('receipt overflow')
        count++
      }
    }
    return count
   })
   assert.equal(runs,57)
   assert.deepEqual(errors,[])
   if(width===1180){
    console.log(await page.evaluate(()=>['#event','#chart','#period','#pedigree','#traits','#try','#evidence','#contrast','#agents'].map(sel=>{const el=document.querySelector(sel);return [sel,Math.round(el.getBoundingClientRect().top+scrollY)]})))
   }
   console.log(width,n,'generation views,',runs,'agent views')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
