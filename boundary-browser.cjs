// Run from the source directory. Use a disposable demo and the standalone viewer.
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function run(){
 const exe=process.env.LB_TEST_EXE
 const srv=spawn(exe||'python',[...(exe?[]:['-I','-B','-u','personal.py']),'--demo','--no-browser'],{cwd:__dirname,windowsHide:true})
 let browser
 try{
  const url=await new Promise((ok,fail)=>{
   const timeout=setTimeout(()=>fail(Error('launcher')),22000)
   srv.stdout.on('data',d=>{
    const hit=String(d).match(/http:\/\/127\.0\.0\.1:\d+\/#[a-f0-9]{48}/)
    if(hit){clearTimeout(timeout);ok(hit[0])}
   })
  })
  browser=await chromium.launch({channel:'chrome',headless:true})
  const p=await browser.newPage({reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin+'/')&&!r.url().startsWith('file:'))errors.push('external request')})
  p.setDefaultTimeout(5000)
  const click=v=>p.locator('[data-season="'+v+'"]').click()
  const pick=(k,v)=>p.locator('[data-inspect="'+k+'"]').selectOption(v)
  const text=s=>p.locator(s).innerText()
  const fits=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#season').scrollWidth<=document.querySelector('#season').offsetWidth),true)
  const shot=async n=>{if(process.env.LB_SCREENSHOTS)await p.locator('#season').screenshot({path:path.join(process.env.LB_SCREENSHOTS,n+'.png')})}
  for(const file of ['index','lineage']){
    await p.goto(pathToFileURL(path.resolve(__dirname,'docs',file+'.html')).href+'#permissions')
    await p.locator('.gDiagram').waitFor()
    await p.locator('.gChild').evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)))
    if(file==='index')await shot('permissions')
  }
  assert.equal(new URL(p.url()).hash,'#permissions')
  await click('view:Decision')
  assert.equal(new URL(p.url()).hash,'')
  await click('view:Permissions')
  assert.equal(new URL(p.url()).hash,'#permissions')
  await p.evaluate(()=>{location.hash=''})
  await p.locator('[data-pick="case"]').waitFor()
  await p.evaluate(()=>{location.hash='permissions'})
  await p.locator('.gDiagram').waitFor()
  for(const w of [1440,768,390,360,320]){
   await p.setViewportSize({width:w,height:950})
   await click('gateway:gateway')
   for(const k of ['mixed','shared']){
     await click('gateway:'+k)
     assert.equal(await p.locator('.gChild .unavailable').count(),k==='mixed'?2:1)
     await p.locator('.gDetails>summary').click()
     await p.locator('.gDetails details summary').nth(2).click()
     await p.locator('.gMatrix>summary').click()
     assert.match(await text('.gDetails'),/ad3041d22078/)
     await fits()
   }
   await click('gateway:mixed')
   if(w===1440||w===390)await shot('gateway-'+w)
   await click('gateway:earlier')
   for(const g of [2,3,4,5]){
    await click('boundary:'+g)
    assert.equal(await p.locator('.bChild .unavailable').count(),2)
    assert.match(await text('.bChild'),new RegExp('G'+g+'-3'))
    if(g===3){
     assert.equal(await p.locator('.bLimit strong').count(),3)
     assert.deepEqual(await p.locator('.bLimit strong').allTextContents(),['Read','EPERM','EPERM'])
     await p.locator('.bLimit summary').click()
    }
    await p.locator('.bScene>details summary').click()
    await fits()
    if(w===1440||w===390)await shot('g'+g+'-'+w)
    await click('boundary:if')
    assert.match(await text('.bVerdict'),/Simulation only/)
    assert.equal(await p.locator('.bChild .unavailable').count(),g===2?0:1)
    await fits()
    await click('boundary:record')
   }
   await p.getByText('Inspect recorded OpenShell sessions',{exact:true}).click()
   await p.getByText('Compare all 504 sessions',{exact:true}).click()
   for(const a of ['fixed','random','inherited']){
     await pick('arm',a)
     await pick('node','G1-1')
     await pick('run','4')
     assert.match(await text('#bInspect .bReceipt'),/read_only/)
     await fits()
   }
   if(w===1440){
     await click('boundary:2')
     await p.getByText('Inspect recorded OpenShell sessions',{exact:true}).click()
     await p.getByText('Compare with host files',{exact:true}).click()
     assert.match(await text('#bInspect .bReceipt'),/Inherited · G2-3/)
     await shot('receipts')
   }
   await p.getByText('Can two readers pass on a shared permission?',{exact:true}).click()
   await p.getByText('G1-2 × G1-4 · Both family readers',{exact:true}).waitFor()
   await fits()
   await click('view:Access')
   await click('study')
  }
  const count=await p.evaluate(()=>{
    let count=0
    const pick=(k,v)=>{
     const t=document.querySelector('[data-inspect="'+k+'"]')
     t.value=v
     t.dispatchEvent(new Event('change',{bubbles:true}))
    }
    for(const [a,group] of Object.entries(boundaryEvidence.arms)){
     pick('arm',a)
     for(const [id,n] of Object.entries(group.nodes)){
      pick('node',id)
      n.runs.forEach((r,i)=>{
       pick('run',i)
       const text=document.querySelector('.bReceipt').textContent
       if(![r.id,r.policy,r.rev,r.reads.client,r.reads.family].every(s=>text.includes(s)))throw Error('wrong receipt')
       count++
      })
     }
    }
    return count
  })
  assert.equal(count,504)
  await p.setViewportSize({width:1150,height:840})
  await p.goto(url)
  await click('view:Permissions')
  assert.notEqual(new URL(p.url()).hash,'#permissions')
  if(process.argv.includes('--ai')){
   for(const pair of ['mixed','shared']){
    await click('gateway:'+pair)
    await p.locator('.gMain [data-action]').click()
    await p.getByText('Synthetic Gateway test',{exact:true}).waitFor()
    await p.keyboard.press('Escape')
    assert.ok(await p.locator('dialog').isVisible())
    await p.getByText('Gateway check complete',{exact:true}).waitFor({timeout:145000})
    assert.match(await text('dialog'),pair==='mixed'?/Family note · EPERM/:/Family note · Read/)
    await p.keyboard.press('Escape')
   }
  }
  await click('gateway:earlier')
  await click('boundary:4')
  assert.match(await text('.bChild'),/G4-3/)
  await fits()
  await click('view:Decision')
  assert.deepEqual(errors,[])
  console.log('PASS 0.8 Permissions, 504 receipts, controls, 320–1440 px, standalone and temporary Personal')
 }finally{if(browser)await browser.close();srv.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
