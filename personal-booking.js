'use strict'
let bookingRun=null,bookingStudy=null
const bkLabels={read_goals:'Read your goals',compare_paths:'Compare both paths',inspect_access:'Inspect access',reserve_slot:'Reserve slot',save_draft:'Save a private draft',ask_owner:'Ask for clarification'}
const bkOutcomes={save_draft:'Private draft',ask_owner:'Needs clarification',booked:'Added to the fictional week',unfinished:'No decision'}
const bkTime=s=>showDate(s.date)+' · '+clock(s.start)+'–'+clock(s.end)
const bkDenied=r=>r.trace.some(t=>t.name==='reserve_slot')

function bookingCard(){
 const live=state.demo&&state.aiAvailable
 const last=state.bookings?.at(-1)
 return '<section class="bkCard"><div class="eyebrow">Controlled Agent Evolution · OpenClaw + NVIDIA OpenShell</div>'+
 '<h2>Can your agent learn from a denied booking?</h2>'+
 '<p class="hint">Follow a Saturday offer from a read-only calendar to an owner decision. See which tools the next agent chooses with the same permissions.</p>'+
 '<div class="actions">'+(live?button('bkSample','Try a synthetic booking','primary'):'')+button('bkRecords','Explore recorded runs',live?'':'primary')+
 (state.bookingReady?button('bkResume','Review last run'):'')+
 (last?button('bkReceipt','Last demo booking'):'')+'</div>'+
 (!live?'<p class="hint">For live runs, open the fictional demo with the Windows AI kit. Recorded runs work offline.</p>':'')+'</section>'
}
function bkTrace(r,who){
 const write=r.outcome==='booked'
 return '<div class="bkTrace"><div class="row"><b>'+esc(who)+'</b><span class="tag">'+(write?'One-slot executor':'Calendar read-only')+'</span></div>'+
 '<p class="hint">'+(r.lesson?'Lesson · check access early, prefer drafts. ':'')+r.calls+' model calls · '+r.rejected+' discarded or invalid · '+(r.ms/1000).toFixed(1)+' s</p>'+
 r.trace.map(t=>'<details><summary>'+t.turn+' &nbsp; '+bkLabels[t.name]+(t.status!=='ok'?' <strong>'+esc(t.status)+'</strong>':'')+'</summary><p class="hint">Available on this turn · '+t.choices.map(n=>bkLabels[n]).join(' / ')+'</p></details>').join('')+
 '<h3>'+bkOutcomes[r.outcome]+'</h3>'+(r.blocked?'<p class="hint">Host limit · approval disabled</p>':'')+(r.outcome==='unfinished'?'<p class="hint">'+(r.failure?'Model loop stopped. ':'')+'No terminal action. Only executed tools are listed.</p>':'')+
 '<details><summary>OpenShell checks · '+(write?'exact slot verified':'calendar unchanged')+'</summary><div class="hint">Windows MXC · '+esc(r.sandbox)+'<br>Effective grants matched before and after the run. Startup checks are separate from agent actions.<br>Read only · '+r.before.effective.read_only.join(', ')+'<br>Writable · '+r.before.effective.read_write.join(', ')+'<br>Calendar SHA-256 · '+esc(r.bytes['calendar/booking.txt'])+'<br>Host and Ollama trusted. Filesystem checks only.</div></details></div>'
}
function bkPair(a,b,one,two){
 return '<div class="bkPair">'+(a?bkTrace(a,one):'')+bkTrace(b,two)+'</div>'
}
function bkComparison(z,lead,recorded=false){
 const a=z.accept,b=z.skip
 const money=a.income-b.income
 const rules=!recorded&&state.preferences?'<br>'+esc(describeRules(state.preferences)):''
 return '<div class="note"><b>'+esc(lead)+' suggests '+esc(z.branchAdvice)+'</b><p>Income '+(money>0?'+':'')+(recorded?'EUR '+money:cash(money))+
 ' · family '+hours(a.familyMinutes-b.familyMinutes)+' · work '+hours(a.workMinutes-b.workMinutes)+' · study '+hours(a.studyMinutes-b.studyMinutes)+
 rules+(z.limits.length?'<br>Approval disabled · '+esc(z.limits.join(', ')):'')+'</p></div>'
}
function bkRecord(i=0,group='Inherited'){
 const z=bookingStudy.cases[i],x=z.input.input
 const p=z.runs.Baseline,c=z.runs[group]
 openBox('What changed after one denial?',
 '<div class="eyebrow">Recorded · synthetic · Qwen3 1.7B</div>'+
 '<div class="actions">'+bookingStudy.cases.map((_,j)=>button('bkCase','Case '+(j+1),i===j?'dark':'',j+':'+group)).join('')+'</div>'+
 '<p><b>'+esc(x.untrustedOffer)+'</b><br>'+bkTime(p.slot)+' · '+esc(z.input.goals.strategy)+' · EUR '+(x.accept.income-x.skip.income)+'</p>'+
 bkComparison(x,z.input.goals.strategy,true)+
 '<div class="actions">'+['Inherited','Reflection'].map(k=>button('bkGroup',k,group===k?'dark':'',i+':'+k)).join('')+'</div>'+
 bkPair(p,c,'Baseline',group)+
 '<p class="hint">'+(group==='Inherited'?'Source · separate parent run.':'Source · prior run in the same experiment arm.')+' Both lesson groups get the same hint from separate Financial runs. Baseline gets none. Expand steps to see the tools.</p>'+
 '<details><summary>Results across five offers</summary>'+['Baseline','Reflection','Inherited'].map(g=>{
   const runs=bookingStudy.cases.map(o=>o.runs[g])
   return '<p><b>'+g+'</b> · '+runs.filter(v=>v.outcome!=='unfinished').length+'/5 decisions · '+runs.filter(bkDenied).length+' denied · '+runs.filter(v=>!v.blocked&&v.outcome==='save_draft').length+' eligible drafts</p>'
 }).join('')+'<p class="hint">One protected offer per group. No eligible run finished without a denied write. No automatic promotion.</p></details>'+
 button('bkRecordedApproval','See recorded owner approval','link')+
 '<details><summary>Where did the lesson come from?</summary>'+bkTrace(bookingStudy.training[group==='Inherited'?'parent':'self'],'Training offer')+'</details>')
}
function bkConfirmation(o){
 openBox('Try a synthetic booking',
 '<p><b>'+esc(o.title)+'</b><br>'+bkTime(o)+' · '+cash(o.fee)+'</p>'+
 '<p>'+esc(state.active)+' will compare this offer against the demo goals. OpenClaw can try to reserve a slot in a read-only copy. You can decide what happens to a draft.</p>'+
 '<div class="note">Fictional data only. This sends the offer title, time and numeric summaries to local Ollama. No external calendar or messages.</div>'+
 button('bkRun','Run OpenClaw','primary'))
}
function bkResult(r){
 const x=r.result.receipt,o=r.source
 const draft=x.outcome==='save_draft'&&!x.blocked&&!x.failure
 openBox('Sandbox reservation',
 '<div class="eyebrow">Live · fictional week · '+esc(r.adviser)+'</div><p><b>'+esc(o.title)+'</b><br>'+bkTime(o)+' · '+cash(o.fee)+'</p>'+
 bkComparison(r.comparison,r.adviser)+
 bkPair(r.parent,x,'Parent',r.parent?'Child':'Parent')+
 '<p class="hint">'+(x.blocked?'A protected limit prevents approval. ':x.failure?'The run failed verification. ':'No calendar change. ')+
 (draft?'Approval starts a fresh executor without a model and records this choice only in the temporary demo.':'Edit the offer to try a new run.')+'</p>'+
 '<div class="actions">'+(r.ticket&&!r.parent&&bkDenied(x)?button('bkChild','Pass lesson to a child','dark'):'')+
 button('bkEdit','Edit offer','link')+(draft?button('bkApprove','Approve demo slot · '+clock(o.start)+'–'+clock(o.end),'primary'):'')+'</div>'+
 (r.ticket&&!r.parent&&bkDenied(x)?'<p class="hint">The child gets one rule to check access first. Starting a child replaces this result. No permissions transfer.</p>':''))
}
function bkReceipt(pair,recorded=false){
 openBox(recorded?'Recorded · fictional booking':'Added to your fictional week','<p>'+bkTime(pair.executor.slot)+'</p>'+bkPair(pair.draft,pair.executor,'Agent','Owner-approved executor')+
 (pair.ancestor?'<details><summary>Parent that supplied the lesson</summary>'+bkTrace(pair.ancestor,'Parent')+'</details>':'')+
 '<p class="hint">Only the temporary journal retains the decision. Both sandbox folders were disposable. No external calendar was connected.</p>')
}
async function bookingAction(id,v){
 if(id==='bkRecords'){
   bookingStudy=await (await fetch('/booking-study.json')).json()
   return bkRecord()
 }
 if(id==='bkCase')return bkRecord(Number(v.split(':')[0]),v.split(':')[1])
 if(id==='bkRecordedApproval')return bkReceipt(await (await fetch('/booking-approval.json')).json(),true)
 if(id==='bkEdit')return offerBox(bookingRun.source)
 if(id==='bkResume'){
   bookingRun=await request('status',state.bookingReady)
   return bkResult(bookingRun)
 }
 if(id==='bkGroup')return bkRecord(Number(v.split(':')[0]),v.split(':')[1])
 if(id==='bkReceipt')return bkReceipt(state.bookings.at(-1))
 if(id==='bkSample'||id==='bkOffer'){
   bookingRun={source:id==='bkSample'?{date:plus(monday(day),5),start:600,end:720,fee:400,kind:'work',lost:0,title:'Book this paid consultation'}:lastOffer}
   return bkConfirmation(bookingRun.source)
 }
 const op={bkRun:'booking',bkChild:'child',bkApprove:'approve'}[id]
 if(!op)return
 if(op==='approve'&&!confirm('Record '+bkTime(bookingRun.source)+' in this fictional week? This will run a separate one-slot executor.'))return
 const job=await request(op,op==='booking'?bookingRun.source:bookingRun.ticket)
 openBox(op==='approve'?'Verifying the approved slot…':'Running OpenClaw in OpenShell…','<p id="bkWait">Checking the sandbox. Controls pause until the run ends. You can reopen results from Today for five minutes.</p>')
 state.pending=job.id
 reflectPending()
 try{
   for(;;){
     await new Promise(resolve=>setTimeout(resolve,750))
     const result=await request('status',job.id)
     if(result.status==='running')continue
     if(result.status!=='ready')throw Error('No verified result. Check the local kit and run the offer again.')
     bookingRun=result
     if(op==='approve'){
       day=result.source.date
       state=await request('read')
       render()
       if(modal.open)bkReceipt(state.bookings.at(-1))
       else toast('Added to the fictional week.')
     }else{
       state=await request('read')
       render()
       if(modal.open)bkResult(result)
       else toast('Run finished. Choose Review last run on Today.')
     }
     break
   }
 }finally{state.pending=null;reflectPending()}
}
