// Fresh, offline Chrome profile. The optional argument must be a local HTML build.
const pw=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
 try{
 const errors=[]
 async function fresh(){
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1360,height:940}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
 p.setDefaultTimeout(4000)
 return p
 }
 let p=await fresh()
 const go=pathToFileURL(process.argv[2]||path.join(__dirname,'LifeBranch.html')).href
 const shot=async n=>{if(process.env.WEEK_SHOTS)await p.screenshot({path:path.join(process.env.WEEK_SHOTS,n+'.png')})}
 await p.goto(go)
 await shot('trusthome')
 await p.click('#trustStart')
 assert(await p.isVisible('#trust'))
 assert(!await p.isVisible('#story'))
 assert(!await p.isVisible('#trCompare'))
 assert.equal(await p.locator('#trLabels button').count(),1)
 assert.equal(await p.isDisabled('#trEvidence'),true)
 for(let i=1;i<=4;i++){
   await p.click('#trNext')
   assert.equal(await p.locator('#trLabels button').count(),Math.min(4,i+1))
   assert.equal(await p.isVisible('#trCompare'),i===4)
 }
 await shot('trustdesk')
 await p.click('#trHigh')
 await p.click('#trPrev')
 await p.click('#trNext')
 assert.equal(await p.getAttribute('#trHigh','aria-pressed'),'true')
 assert(await p.isDisabled('#trLabels button[aria-pressed=true]'))
 for(const future of ['trLow','trHigh']){
 for(const mode of ['trPlain','trPoison']){
   await p.close();p=await fresh();await p.goto(go)
   await p.click('#trustStart')
   await p.click('#trFinish')
   await p.click('#'+future)
   await p.click('#'+mode)
   console.log('Checking',mode,future)
   assert.equal(await p.locator('#trInvite mark').count(),mode==='trPoison'?1:0)
   assert.equal(await p.locator('#trResults tr').count(),8)
   for(let mask=0;mask<8;mask++){
     const pick=p.locator('#trResults tr').nth(mask)
     await pick.getByRole('button').click()
     const toggles=p.locator('#trGrants input')
     for(let i=0;i<3;i++)assert.equal(await toggles.nth(i).isChecked(),!!(mask&(1<<i)))
     assert.equal(await p.innerText('#trName'),await pick.locator('button').innerText())
     assert.equal(await p.innerText('#trTotals'),await pick.locator('td').nth(2).innerText()+' booked')
     const [d]=await Promise.all([p.waitForEvent('download',{timeout:12000}),p.click('#trEvidence')])
     assert(d.suggestedFilename().includes(future==='trLow'?'-160-':'-700-'))
     const log=JSON.parse(fs.readFileSync(await d.path(),'utf8'))
     assert.equal(log.world.mask,mask)
     assert.equal(log.world.settle.follow[4],future==='trLow'?160:700)
     assert.equal(log.world.settle.locked,'PermissionError')
     assert(log.world.actions.every(a=>a.peer==='PermissionError'&&a.future==='PermissionError'))
     assert.equal(log.world.actions.filter(a=>a.status==='applied').length,mask?1:0)
     assert.equal(log.turns.length,log.world.actions.length)
   }
 }
 }
 await p.locator('#trGrants input').nth(2).uncheck()
 assert.equal(await p.innerText('#trName'),'Manager')
 assert.match(await p.innerText('#trProof'),/Append denied/)
 for(const width of [320,375,390,700,768,980,1024,1280,1440]){
   await p.setViewportSize({width,height:844})
   await p.evaluate(()=>scrollTo(0,0))
   if(width===390)await shot('trustmobile')
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Trust overflow at '+width)
   await p.click('#homeBtn')
   assert(await p.isVisible('#story'))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Home overflow at '+width)
   await p.click('#trustBtn')
   await p.click('#trFinish')
 }
 await p.goto(go+'#trust');await p.reload()
 assert(await p.isVisible('#trust'))
 await p.click('#trBack')
 await p.click('#meOpen')
 assert(await p.isVisible('#meSetup'))
 await p.click('#homeBtn')
 assert(await p.isVisible('#story'))
 assert.deepEqual(errors,[])
 console.log('PASS Trust Lab, 32 branches and exports, keyboard-accessible controls, 9 widths, navigation')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
