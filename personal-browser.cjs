// Optional synthetic integration checks. Uses only a temporary profile and in-memory demo.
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
  const p=await browser.newPage({viewport:{width:1250,height:940}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin+'/'))errors.push('external request')})
  p.setDefaultTimeout(5000)
  const click=name=>p.getByRole('button',{name,exact:true}).first().click()
  const check=async text=>{await p.getByText(text,{exact:false}).first().waitFor()}
  async function width(w){
    await p.setViewportSize({width:w,height:930})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)
  }
  await p.goto(url)
  await check('Your parallel lives')
  // Pin the fixture week even when the host and browser straddle midnight.
  const day=await p.locator('#day').inputValue()
  await p.waitForTimeout(1700)
  if(shots)await p.screenshot({path:path.join(shots,'lb-personal.png')})
  await click('Branches')
  await p.locator('#tree [data-value="Financial"]').click()
  await click('Follow Financial')
  await check('Following Financial')
  await p.reload()
  await check('Following Financial')
  await click('Saturday example')
  await click('Compare outcomes')
  await check('Financial suggests accept')
  if(ai){
    await click('Ask OpenClaw')
    await p.waitForFunction(()=>/Verified OpenShell session|stopped|expired|Invalid|No verified|Error/.test(document.querySelector('#agent').textContent),null,{timeout:165000})
    assert.match(await p.locator('#agent').innerText(),/Verified OpenShell session/)
    await click('Save receipt')
    await check('Saved locally')
  }
  p.on('dialog',d=>d.accept())
  await p.getByText('Other advisers on the same facts').click()
  await click('Follow Family')
  await check('Family suggests pass')
  assert.equal(await p.locator('#modalTitle').innerText(),'Saturday freelance project')
  await check('Family suggests pass')
  await width(320)
  if(shots)await p.screenshot({path:path.join(shots,'lb-mobile.png')})
  await click('Record pass')
  await check('8 recorded choices')
  await click('Evolution')
  await click('Evolve a strategy')
  await check('Trial 1')
  await click('Compare & follow')
  await click('Follow Trial 1')
  await check('Following Trial 1')
  await click('Privacy')
  const date=new Date(day+'T00:00Z')
  date.setUTCDate(date.getUTCDate()+(6-date.getUTCDay()+7)%7-(date.getUTCDay()===0?7:0))
  const stamp=date.toISOString().slice(0,10).replaceAll('-','')
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','UID:private','SUMMARY:Secret','DTSTART:'+stamp+'T110000','DTEND:'+stamp+'T120000','END:VEVENT','END:VCALENDAR',''].join('\r\n')
  await p.locator('#ics').setInputFiles({name:'sample.ics',mimeType:'text/calendar',buffer:Buffer.from(ics)})
  await check('1 busy blocks')
  await click('Today')
  await click('Saturday example')
  await click('Compare outcomes')
  await check('Blocked by Already busy')
  assert.equal(await p.locator('[data-action="accept"]').count(),0)
  if(ai){
    await click('Ask OpenClaw')
    await p.waitForFunction(()=>/Verified OpenShell session|stopped|expired|Invalid|No verified|Error/.test(document.querySelector('#agent').textContent),null,{timeout:165000})
    assert.match(await p.locator('#agent').innerText(),/OpenClaw · (pass|clarify)/)
    await click('Save receipt')
    await check('Saved locally')
  }
  await click('Close')
  for(const w of [320,390,800,1280]){
    for(const name of ['Goals','Branches','Decisions','Evolution','Privacy','Today']){
      await click(name)
      await width(w)
    }
  }
  await click('Privacy')
  if(ai)await check('Verified OpenShell session')
  await click('Erase journal')
  await p.locator('#confirm').fill('ERASE')
  await p.locator('[data-action="doErase"]').click()
  await check('Set my goals')
  await click('Set my goals')
  await click('Confirm goals')
  await check('0 recorded choices')
  await click('Compare an offer')
  await p.locator('#note').fill('Saturday 10:00–18:00 for €350. I promised my family the day.')
  await click('Fill locally')
  await check('Draft filled')
  assert.equal(await p.locator('#kind').inputValue(),'work')
  assert.equal(await p.locator('#lost').inputValue(),'480')
  await p.locator('#note').fill('В субботу с 10:00 до 18:00 предложили работу за 350 евро. Обещал семье.')
  await click('Fill locally')
  await check('Draft filled')
  assert.equal(await p.locator('#lost').inputValue(),'480')
  assert.equal(await p.locator('#fee').inputValue(),'350')
  await click('Compare outcomes')
  await check('Balanced suggests')
  await click('Record acceptance')
  await check('1 recorded choices')
  assert.deepEqual(errors,[])
  console.log('Personal UI passed · 320–1280 px · follow, replay, evolution, calendar, reset, natural input'+(ai?' and live MXC':''))
 }finally{if(browser)await browser.close();srv.kill()}
}
run().catch(e=>{console.error(e.message.replace(/#[a-f0-9]{48}/g,'#private'));process.exitCode=1})
