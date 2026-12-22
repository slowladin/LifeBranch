// Temporary synthetic demo and static file, never an existing Personal journal.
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
   const timeout=setTimeout(()=>fail(Error('launcher')),18000)
   srv.stdout.on('data',d=>{
    const hit=String(d).match(/http:\/\/127\.0\.0\.1:\d+\/#[a-f0-9]{48}/)
    if(hit){clearTimeout(timeout);ok(hit[0])}
   })
  })
  browser=await chromium.launch({channel:'chrome',headless:true})
  const p=await browser.newPage({viewport:{width:1280,height:940},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin+'/')&&!r.url().startsWith('file:'))errors.push('external request')})
  p.setDefaultTimeout(7500)
  const click=name=>p.getByRole('button',{name,exact:true}).first().click()
  const check=async text=>{await p.getByText(text,{exact:false}).filter({visible:true}).first().waitFor()}
  const shot=async n=>{if(process.env.LB_SCREENSHOTS)await p.screenshot({path:path.join(process.env.LB_SCREENSHOTS,n+'.png')})}
  await p.goto(pathToFileURL(path.resolve(__dirname,'docs','lineage.html')).href)
  for(const w of [1440,768,390,360,320]){
   await p.setViewportSize({width:w,height:950})
   for(const name of ['Decision','Inheritance','Access','Research']){
    await click(name)
    if(name==='Inheritance'){
     const paths=p.locator('#season .sFamily path')
     await paths.evaluateAll(nodes=>Promise.all(nodes.flatMap(n=>n.getAnimations().map(a=>a.finished))))
     assert.deepEqual(await paths.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).strokeDasharray)),['none','none'])
    }
    if(name==='Access'){
     await p.getByText('Inspect the linked receipts',{exact:true}).click()
     const proof=p.locator('.sAccessCard')
     assert.deepEqual(await proof.locator('strong').allTextContents(),['read_only','read_write','read_only'])
     assert.deepEqual(await proof.locator('.sDigest code').allTextContents(),['df53a82b','df53a82b','df53a82b','45a511f7','df53a82b','df53a82b'])
     await check('Booking attempt · EPERM')
     await check('Write probe · EPERM')
     await check('0 model calls')
     const full=p.getByText('Full file policies and hashes',{exact:true})
     await full.click()
     assert.equal(await p.locator('.sPolicy').count(),3)
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
     await full.click()
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
    if(name==='Decision'){
     const paths=p.locator('#season .sFlow')
     await paths.evaluateAll(nodes=>Promise.all(nodes.flatMap(n=>n.getAnimations().map(a=>a.finished))))
     assert.deepEqual(await paths.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).strokeDasharray)),Array(4).fill('none'))
    }
    if([1440,390].includes(w)&&process.env.LB_SCREENSHOTS){
     await p.evaluate(()=>window.scrollTo(0,0))
     await p.locator('#season').screenshot({path:path.join(process.env.LB_SCREENSHOTS,'season-'+name+'-'+w+'.png')})
     if(name==='Decision')await shot('first-screen-'+w)
    }
   }
   await click('Fixed weeks')
   await click('8 parameters')
   await click('32 · repeat')
   await click('Refresh every 8 generations')
   await click('Decision')
  }
  await p.locator('[data-pick=case]').selectOption('1')
  await check('Goal missed')
  await p.locator('[data-pick=order]').selectOption({index:1})
  await check('Keep original · Goal missed')
  await click('Access')
  await check('EPERM')
  await p.setViewportSize({width:1280,height:960})
  await p.goto(url)
  await check('Trade dinner')
  await click('Evolution')
  await click('Try two finished weeks')
  await check('Matched 4/4')
  await shot('weekly')
  await click('Review Week 2')
  await click('Follow this version')
  await check('Following Week 2')
  await p.reload()
  await check('Following Week 2')
  await click('Evolution')
  await click('Enable weekly checks')
  await click('Pause weekly checks')
  await click('Branches')
  p.on('dialog',d=>d.accept())
  await click('Use goal default · Balanced')
  await check('Following Balanced')
  if(process.argv.includes('--ai')){
   await click('Today')
   await click('Access')
   await click('Run a new sandbox session')
   await p.locator('#modalTitle').filter({hasText:/Approve this test slot|No slot proposed/}).waitFor({timeout:145000})
   if(await p.getByText('Approve this test slot?').isVisible()){
     await shot('fresh-approval')
     await click('Approve test slot')
     await p.getByText('Test slot verified').waitFor({timeout:145000})
     await shot('fresh-receipt')
     console.log('Verified live executor')
   }else{
     assert.equal(await p.getByText('Approve test slot').count(),0)
     console.log('Live child did not propose a slot. No executor available.')
     await shot('fresh-no-slot')
   }
   await p.keyboard.press('Escape')
   await click('Review recorded draft')
   await check('Approve this test slot?')
   await shot('recorded-approval')
   await click('Approve test slot')
   await p.getByText('Test slot verified').waitFor({timeout:145000})
   await shot('recorded-receipt')
  }
  assert.deepEqual(errors,[])
  console.log('Passed 0.7 static + temporary Personal at 320–1440 px, adoption, reload, pause, controls'+(process.argv.includes('--ai')?', live synthetic session':''))
 }finally{if(browser)await browser.close();srv.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
