// Inside the Evolution dialog. Keep draft controls separate from the confirmed objective.
const bp=id=>document.getElementById('bp'+id)
let activePlan=null,priceTests=[],otherPlans=[],draftVersion=0
const bpNames=Blueprint.fields
const goalLabel=i=>(i===2?'Less ':'More ')+bpNames[i].toLowerCase()
const originalMethod=el('Method').textContent
const currency=n=>'€'+Math.round(n).toLocaleString('en-US')
const inputs=bpNames.map((name,i)=>{
 bp('Goal').add(new Option(goalLabel(i),i))
 const row=add(bp('Rows'),'div','');row.className='bpRow'
 const title=add(row,'div',name);add(title,'small',Blueprint.units[i])
 return ['minimum','target','maximum'].map(k=>{
   const input=add(row,'input','')
   input.type='number';input.inputMode='numeric';input.min=0;input.max=i===0?1000000:i===6?24:168
   input.placeholder='—';input.setAttribute('aria-label',name+' '+k)
   return input
 })
})
function draft(p){
 draftVersion++
 inputs.forEach((xs,i)=>xs.forEach((x,k)=>x.value=p.bounds[i][k]??''))
 bp('Goal').value=p.priority;bp('Metric').value=p.priority;bp('Sunday').checked=p.sunday;bp('Dinner').checked=p.dinner
 bp('Error').textContent='';bp('Status').textContent='';syncInterval()
}
function syncInterval(){
 const i=+bp('Metric').value
 const [l,,h]=inputs[i]
 const ceiling=i===0?Math.max(12000,+h.value,+l.value):i===6?24:168
 const a=bp('Low'),b=bp('High')
 for(const input of [a,b]){input.min=0;input.max=ceiling;input.step=1}
 a.value=l.value||0;b.value=h.value||ceiling
 bp('Values').textContent=(l.value||'0')+' to '+(h.value||'unlimited')+' '+Blueprint.units[i]
 const track=a.parentElement
 track.style.setProperty('--l',100*a.value/ceiling+'%')
 track.style.setProperty('--h',100*b.value/ceiling+'%')
 a.style.zIndex=+b.value===ceiling&&+a.value===ceiling?'2':'0'
}
bpNames.forEach((k,i)=>{
 bp('Metric').add(new Option(k,i))
 for(const x of inputs[i]){
   x.onfocus=()=>{bp('Metric').value=i;syncInterval()}
   x.oninput=syncInterval
 }
})
bp('Metric').value=1
bp('Metric').onchange=syncInterval
for(const edge of [0,2]){
 const handle=bp(edge?'High':'Low')
 handle.oninput=()=>{
   const row=inputs[+bp('Metric').value],n=+handle.value
   row[edge].value=edge?Math.max(n,+bp('Low').value):Math.min(n,+bp('High').value)
   syncInterval()
 }
}
draft(Blueprint.defaults())
bp('Reset').onclick=()=>draft(Blueprint.defaults())
bp('Clear').onclick=()=>draft(Blueprint.blank())
bp('Panel').addEventListener('toggle',()=>{if(bp('Panel').open)pause()})
bp('Panel').addEventListener('input',()=>{draftVersion++;if(bp('AI').disabled)bp('Status').textContent='Draft edited. Ignoring pending reply.';bp('Error').textContent=''})
function visiblePlan(){
 return Blueprint.check({priority:+bp('Goal').value,bounds:inputs.map(xs=>xs.map(x=>x.value===''?null:+x.value)),sunday:bp('Sunday').checked,dinner:bp('Dinner').checked})
}
function parseDraft(){
 const {plan,mentions,unknown}=readBlueprint(bp('Text').value)
 const notice=unknown.length?'Check manually — '+unknown.join(' / ')+'. ':''
 if(!mentions.some(Boolean)){bp('Status').textContent=notice+'No supported goals found.';return}
 try{Blueprint.check(plan)}catch(e){bp('Status').textContent=e.message;return}
 draft(plan)
 bp('Status').textContent=notice+'Check every range and rule before confirming.'
}
async function interpret(){
 if(!bp('Form').reportValidity())return
 let plan
 try{plan=visiblePlan()}catch(e){bp('Error').textContent=e.message;return}
 const mentions=plan.bounds.map((b,i)=>Number(i===plan.priority||b.some(n=>n!==null)))
 const version=draftVersion
 const notice='Check every range and rule before confirming.'
 bp('AI').disabled=true;bp('Status').textContent='Asking local OpenClaw…'
 try{
   const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
   const res=await fetch('/blueprint',{method:'POST',headers:{'X-LifeBranch':accessKey,'X-Run':nonce,'Content-Type':'application/json'},
     body:JSON.stringify({priority:plan.priority,ranges:plan.bounds.map(b=>b.map(x=>x??-1)),mentions}),signal:AbortSignal.timeout(70000)})
   if(!res.ok)throw Error()
   const {priority}=await res.json()
   if(!Number.isInteger(priority)||!mentions[priority])throw Error()
   if(version===draftVersion){bp('Goal').value=priority;bp('Status').textContent='OpenClaw suggests '+goalLabel(priority)+'. '+notice}
 }catch{
   if(version===draftVersion)bp('Status').textContent='No valid local response. The on-device draft is available. '+notice
 }finally{bp('AI').disabled=false}
}
bp('Read').onclick=parseDraft
if(accessKey){
 bp('AI').hidden=false
 bp('Privacy').textContent+=' The OpenClaw button sends the numeric fields below and your selected goal to the local service.'
 bp('AI').onclick=interpret
}
function applyPlan(p){
 if(!el('Form').reportValidity())return
 draftVersion++;activePlan=p
 el('Goal').disabled=!!p;el('Goal').parentElement.hidden=!!p
 bp('Panel').open=false
 start()
 el('Slider').closest('section').scrollIntoView({block:'center'})
}
bp('Form').onsubmit=e=>{
 e.preventDefault()
 try{
   applyPlan(visiblePlan())
 }catch(err){bp('Error').textContent=err.message}
}
bp('Off').onclick=()=>applyPlan(null)
function describePlan(){
 const p=run.plan
 bp('Badge').textContent=p?'Active · '+goalLabel(p.priority):'Set your own limits'
 bp('Summary').hidden=!p
 el('Method').textContent=p?'Life Blueprint checks six training months and six validation months. Selection favors more complete months, smaller normalized boundary violations, then your goal and target fit. Additional slots preserve different time and income profiles. Only frozen finalists face 18 other months.':originalMethod
 if(!p)return
 const ranges=p.bounds.map(([l,t,h],i)=>l===null&&t===null&&h===null?'':bpNames[i]+' '+(l??'0')+'–'+(h??'∞')+' '+Blueprint.units[i]+(t===null?'':' (aim '+t+')')).filter(Boolean)
 bp('Summary').textContent=[goalLabel(p.priority),...ranges,p.sunday?'Sundays protected':'',p.dinner?'Dinners protected':'','Simulated only'].filter(Boolean).join(' · ')
}
function reportPlan(out){
 const row=exam.find(x=>x.id===selected.id)
 const comparison=Blueprint.compare(exam)
 add(out,'h2','Life Blueprint · 18 unseen months')
 add(out,'p',comparison.count?comparison.count+' of '+exam.length+' finalists met every bound in all 18 months.':'No finalist met all your bounds in these simulations. This does not establish that the goal is impossible.')
 if(comparison.count){
   const best=comparison.alternatives[0]
   add(out,'button','Explore best exam fit #'+best.id+' / '+currency(best.cash)+' / '+round(best.time)+' h family per week').onclick=()=>jump(20,best.id)
 }
 if(row){
   add(out,'h3','#'+row.id+' · '+row.passed+' of 18 months within bounds')
   const table=add(out,'table','')
   table.className='bpMetrics'
   function reportLine(values,bad,head=false){
     const line=add(table,'tr','');line.className=bad?'bpMiss':''
     values.forEach((value,i)=>add(line,head||i===0?'th':'td',value))
   }
   reportLine(['Measure','Mean','Lowest','Highest'],false,true)
   bpNames.forEach((k,i)=>reportLine([k,...[row.avg,row.low,row.high].map(a=>i?round(a[i]):currency(a[i]))],row.gaps[i].some(Boolean)))
   add(out,'p','Income per four weeks. Hours per week, except nightly sleep.')
   row.gaps.forEach(([low,high],i)=>{
     const fmt=n=>i?n+' '+Blueprint.units[i]:currency(n)
     if(low)add(out,'div',bpNames[i]+' fell '+fmt(low)+' below the '+fmt(run.plan.bounds[i][0])+' minimum.')
     if(high)add(out,'div',bpNames[i]+' exceeded the '+fmt(run.plan.bounds[i][2])+' maximum by '+fmt(high)+'.')
   })
 }else add(out,'p','This candidate did not advance to the exam.')
 if(!comparison.count){
   add(out,'h3','Closest compromises')
   add(out,'p','These ranges cover the observed extremes for each listed schedule. Protected rules stay fixed.')
   for(const a of otherPlans){
     const gaps=a.gaps.map(([lo,hi],i)=>{
       const fmt=n=>i?n+' '+Blueprint.units[i]:currency(n)
       return [lo?bpNames[i]+' minimum → '+fmt(a.low[i]):'',hi?bpNames[i]+' maximum → '+fmt(a.high[i]):''].filter(Boolean).join(', ')
     }).filter(Boolean)
     add(out,'button',(a.relax?'Inspect parent #':'#')+a.id+' · '+currency(a.cash)+' · '+round(a.time)+' family h/week').onclick=()=>jump(20,a.id)
     if(a.relax)add(out,'p','Tested without the '+bpNames[a.relax].toLowerCase()+' limits'+(a.relax===2?' and with maximum shift demand.':'.'))
     add(out,'p',gaps.join(' · '))
   }
 }else{
   add(out,'h3','The price of family time')
   const pairs=[...comparison.pairs,...priceTests].sort((a,b)=>a.hours-b.hours)
   const distinct=[]
   for(const a of pairs)if(!distinct.some(b=>Math.abs(a.hours-b.hours)<.1&&Math.abs(a.cost-b.cost)<1))distinct.push(a)
   if(!distinct.length)add(out,'p','No qualifying pair added half an hour per week while keeping every bound.')
   else{
     for(const a of new Set([distinct[0],distinct[Math.floor(distinct.length/2)],distinct.at(-1)])){
       const line=add(out,'div','');line.className='bpBar'
       add(line,'b','+'+round(a.hours)+' h/week · '+currency(Math.abs(a.cost))+(a.cost<0?' gained':' forgone')+' per month')
       add(line,'div','From #'+a.from+(a.id!==undefined?' to #'+a.id:' with adjusted time weights')+'. Monthly cost range '+currency(a.min)+' to '+currency(a.max)+'.')
     }
     add(out,'p','Paired averages on the same 18 months. Both policies meet every bound. Variants adjust paid hours and family weights after selection. These comparisons are exploratory, not forecasts.')
   }
 }
 add(out,'h3','Can the agent overwrite dinner?')
 add(out,'button','Try a separate calendar test →').onclick=()=>{modal.close();$('trustStart').click()}
 add(out,'p','Personalized policies run in this browser. The recorded MXC receipts belong to the separate reference experiment.')
}
