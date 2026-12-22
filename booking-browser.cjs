// Synthetic end-to-end booking checks, always an in-memory demo and a temporary browser.
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const path=require('node:path')
const assert=require('node:assert/strict')
const shots=process.env.LB_SCREENSHOTS
const ai=process.argv.includes('--ai')
async function run(){
 const exe=process.env.LB_TEST_EXE
 const srv=spawn(exe||'python',[...(exe?[]:['-I','-B','-u','personal.py']),'--demo','--no-browser'],{cwd:__dirname,windowsHide:true})
 let browser
 try{
  const url=await new Promise((ok,fail)=>{
   const timeout=setTimeout(()=>fail(Error('launcher')),8000)
   srv.stdout.on('data',d=>{
    const hit=String(d).match(/http:\/\/127\.0\.0\.1:\d+\/#[a-f0-9]{48}/)
    if(hit){clearTimeout(timeout);ok(hit[0])}
   })
  })
  browser=await chromium.launch({channel:'chrome',headless:true})
  const p=await browser.newPage({viewport:{width:1280,height:940}})
  const errors=[]
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{
   if(!r.url().startsWith(new URL(url).origin+'/'))errors.push('external request')
   if(r.postData()?.includes('Secret'))errors.push('label escaped')
  })
  p.setDefaultTimeout(7500)
  const click=name=>p.getByRole('button',{name,exact:true}).first().click()
  const check=text=>p.getByText(text,{exact:false}).first().waitFor()
  async function width(w){
    await p.setViewportSize({width:w,height:930})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
  }
  await p.goto(url)
  const shot=async file=>{
    if(shots)await p.locator('#modal').screenshot({path:path.join(shots,'lb-'+file+'.png')})
  }
  await click('Explore recorded runs')
  await check('Recorded · synthetic')
  await click('Case 2')
  await click('Reflection')
  await click('Inherited')
  await p.locator('.bkTrace details').first().locator('summary').click()
  await check('Available on this turn')
  await width(320)
  assert.equal(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
  await width(1280)
  await shot('recorded')
  await click('Close')
  if(ai){
    p.setDefaultTimeout(155000)
    async function run(){
      await click('Try a synthetic booking')
      await click('Run OpenClaw')
      await check('Sandbox reservation')
      await shot('parent')
      assert.equal(await p.locator('.bkTrace strong').count(),1)
    }
    for(let i=0;i<3;i++){
      await run()
      await click('Pass lesson to a child')
      await p.locator('.bkPair .bkTrace').nth(1).waitFor()
      await shot('child')
      await click('Close')
      await click('Review last run')
      await check('Sandbox reservation')
      if(await p.locator('[data-action="bkApprove"]').count())break
      if(i===2)throw Error('No eligible child draft')
      console.log('Child did not produce an approvable draft. Repeating synthetic flow.')
      await click('Close')
    }
    await p.locator('[data-action="bkApprove"]').click()
    await check('Added to your fictional week')
    await shot('approved')
    const pair=await p.evaluate(()=>state.bookings.at(-1))
    assert.ok(pair.ancestor&&pair.draft.lesson==='access_first'&&pair.executor.calls===0)
    assert.equal(pair.ancestor.bytes['calendar/booking.txt'],pair.draft.bytes['calendar/booking.txt'])
    if(shots)require('node:fs').writeFileSync(path.join(shots,'lb-approved.json'),JSON.stringify(pair,null,2))
    await click('Close')
    await click('Last demo booking')
    await check('Owner-approved executor')
  }
  assert.deepEqual(errors,[])
  console.log('PASS: recorded comparison, mobile, synthetic-only network'+(ai?', live agent, child and approved executor':''))
 }finally{if(browser)await browser.close();srv.kill()}
}
run().catch(e=>{console.error(e.message.replace(/#[a-f0-9]{48}/g,'#private'));process.exitCode=1})
