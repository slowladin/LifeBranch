'use strict'
// Replay drafts are scoped to one journal revision. Never store labels outside the tab.
let rp=null,playback
const modeName=m=>m==='priorities'?'My priorities':m==='learn'?'Learn from me':'Help me change'
function trialDescription(name){
 if(state.weekly?.branches[name])return 'Weekly transfer · '+esc(state.weekly.branches[name].label)+' from '+esc(state.weekly.branches[name].donor)+'.'
 if(state.lineages?.[name])return 'Inherited strategy · '+state.lineages[name].memory.length+' conditional lessons for OpenClaw.'
 const t=state.trials.find(x=>x.name===name)
 return t?.mode?t.source+' · '+modeName(t.mode)+(t.unknown?' · amounts incomplete':''):'Fitted to your past choices.'
}
const tag=(s)=>'<span class="tag">'+esc(s)+'</span>'
const endYesterday=()=>plus(iso(new Date()),-1)
function lastMonth(){
 const end=plus(iso(new Date()).slice(0,8)+'01',-1)
 return {start:end.slice(0,8)+'01',end}
}
function replaySync(){
 clearInterval(playback)
 playback=null
 if(rp&&state.rev!==rp.rev)rp=null
}
function freshReplay(){
 return {rev:state.rev,...lastMonth(),mode:'priorities',rules:defaultRules(),rows:[],origin:'',result:null}
}
function periodValid(start,end){
 const days=1+(Date.parse(end)-Date.parse(start))/86400000
 if(!Number.isInteger(days)||days<1||days>93||start<'2000-01-03'||end>endYesterday())throw Error('Choose 1–93 past days, ending yesterday or earlier.')
 return days
}
function replayPage(){
 rp??=freshReplay()
 if(rp.result)return resultPage()
 const d=rp.rows.length
 const n=rp.rows.filter(r=>!['fixed','ignore'].includes(r.kind)).length
 const m=rp.mode==='learn',p=state.profile
 return '<section><div class="row"><div class="grow"><h2>Relive a past decision</h2><p class="hint">Use the same offers and your current goals. Follow a strategy to advise your next decision.</p></div>'+
 button('rpDemo','Try a fictional month','dark')+'</div>'+
 '<div class="form">'+input('rpStart','From',rp.start,'date','max="'+endYesterday()+'"')+input('rpEnd','Through',rp.end,'date','max="'+endYesterday()+'"')+'</div>'+
 '<div class="actions tight">'+button('rpApply','Apply dates')+['Last 7 days','Last month','Last 90 days'].map((l,i)=>button('rpPeriod',l,'link',i)).join('')+'</div>'+
 '<div class="actions">'+button('rpFile','Import .ics','primary')+button('rpJournal','Use my journal')+button('rpNew','Add a decision')+
 '<input type="file" id="rpICS" accept=".ics,text/calendar" hidden></div>'+
 '<p class="hint">Calendar labels stay in this tab. The simulation runs locally. The fictional month uses 24 Nov – 21 Dec 2026 when available. Save priorities or follow a strategy to keep your settings. Following a new strategy saves its weights and a summary. Changing the range clears the draft. Reloading discards it. '+(calendarHandle?'The weekly file watcher pauses here.':'')+'</p>'+
 '<details><summary>What counts as a decision?</summary><p>Fixed events protect a time slot. Include regular work and routine activities in your baseline only once. Mark extra activities as optional. Add invitations you declined by hand. Calendar imports and journal loads replace the current draft.</p>'+
 '<p>Journal mode carries earlier accepted decisions into the starting balances and limits. Other sources start from your current baseline alone. Journal mode uses recorded offers and the latest saved busy intervals for these dates. We replay by scheduled start, using input order for ties. This approximates when offers arrived. The simulation assumes fixed commitments were known and the same opportunities would still arrive.</p></details></section>'+
 (d?'<section><div class="row"><div><h2>'+esc(rp.origin)+' · '+n+' decisions</h2><p class="hint">'+d+' rows · '+rp.rows.filter(r=>r.kind==='fixed').length+' protected · '+rp.rows.filter(r=>r.kind==='ignore').length+' ignored</p></div>'+button('rpReset','Clear draft','link')+'</div>'+
 '<p class="hint">Check what you could decline. Fixed blocks only reserve time. Choose Ignore for duplicates. All-day and overnight blocks stay protected unless ignored.</p>'+
 '<div class="rpRows">'+rp.rows.map(rowSummary).join('')+'</div></section>':'')+
 '<section><h2>What should your adviser learn?</h2><div class="grid rpMode">'+
 [['priorities','Choose a goal, a tie-breaker and required limits. Compare the Pareto frontier.'],['learn','Fit your recorded accept and pass decisions.'],['change','Use the original points formula to balance money, family, study, rest and work.']].map(([k,desc])=>
 '<button data-action="rpMode" data-value="'+k+'" aria-pressed="'+(k===rp.mode)+'"><b>'+modeName(k)+'</b><small>'+desc+'</small></button>').join('')+'</div>'+
 (rp.mode==='priorities'?priorityControls():'')+
 '<p class="hint">'+cash(p.income)+' monthly target · '+p.family+' h family · '+p.learning+' h study · '+p.work+' h work cap · '+p.focus+' preference. Baseline per month '+cash(p.base)+', per week '+p.regular+' h work, '+p.planned+' h family, '+p.study+' h study. Opening cash '+cash(p.savings)+'.</p>'+
 (rp.mode==='priorities'?'<p class="hint">With at least 6 offers on 3 dates, evolution adds 2,048 candidates. The frontier compares the full history. No fixed exchange rate between time and money.</p>':'<p class="hint">'+(m?'Agreement measures imitation.':'Goal points reward closing income, family and study gaps, give extra weight to your preferred goal and charge for work time.')+' A trial needs 6 eligible choices across at least 3 days, including 2 in training, 1 in selection and 2 in the final test. Shorter histories still show the starting strategies.</p>')+
 (d?'<div class="actions">'+button('rpRun','Run Replay','primary')+'</div>':'')+'<p id="rpErr" class="warn" role="alert"></p></section>'
}
function rowSummary(r,i){
 const status=r.kind==='fixed'?'Protected':r.kind==='ignore'?'Ignored':(r.take?'Accepted':'Passed')+' · '+r.kind+' · '+(r.fee===null?'Amount unknown':cash(r.fee))
 return '<div class="line row"><div class="grow"><b>'+(i+1)+'. '+esc(r.title)+'</b><p class="hint">'+showDate(r.date)+' · '+clock(r.start)+'–'+clock(r.end)+' · '+status+'</p></div>'+button('rpEdit','Edit','',i)+'</div>'
}
function rowBox(i){
 const p=rp.rows[i]||{date:rp.start,start:600,end:660,title:'',kind:'work',fee:null,lost:0,take:false}
 const types=p.locked?['fixed','ignore']:['fixed','work','family','learning','rest','ignore']
 openBox(rp.rows[i]?'Review decision':'Add a decision','<div class="form" id="rpFields">'+input('rpTitle','Private label',p.title,'text','maxlength="96"')+
 input('rpDate','Day',p.date,'date','min="'+rp.start+'" max="'+rp.end+'"')+
 input('rpA','Start',clock(p.start),'time')+input('rpB','End · 24:00 allowed',clock(p.end),'text','placeholder="18:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00"')+
 select('rpKind','Classification',types,p.kind)+select('rpTake','Your decision',['Accepted','Passed'],p.take?'Accepted':'Passed')+
 '<label>Net amount · '+state.profile.currency+'<input type="number" min="-1000000" max="1000000" id="rpFee" placeholder="Unknown" value="'+(p.fee??'')+'"></label>'+
 input('rpLost','Family minutes displaced',p.lost,'number','min="0" max="1440"')+'</div>'+
 '<p class="hint">Fixed protects a slot. Ignore excludes it. Other categories are optional. Enter zero for unpaid, a negative amount for a cost or leave it blank if unknown.</p>'+
 (p.series&&!p.locked?'<p><label><input id="rpSeries" type="checkbox">Apply classification, choice, amount and family cost to all '+rp.rows.filter(r=>r.series===p.series&&!r.locked).length+' occurrences in this series</label></p>':'')+
 '<div class="actions">'+button('rpSave','Save decision','primary',i)+button('close','Cancel')+'</div>')
 rowControls()
}
function rowControls(){
 const kind=$('rpKind').value,off=['fixed','ignore'].includes(kind)
 $('rpTake').disabled=$('rpFee').disabled=off
 $('rpLost').disabled=off||kind==='family'
}
function saveRow(i){
 const fields=[...$('rpFields').querySelectorAll('input')]
 if(fields.some(f=>!f.reportValidity()))return
 const a=mins($('rpA').value),b=mins($('rpB').value),kind=$('rpKind').value
 const lost=$('rpLost').disabled?0:Number($('rpLost').value)
 const title=$('rpTitle').value.trim()
 if(!title||a>=b||lost>b-a)throw Error('Check label, times and family minutes.')
 const data={kind,lost,take:$('rpTake').disabled||$('rpTake').value==='Accepted',
  fee:$('rpFee').disabled||$('rpFee').value===''?null:Number($('rpFee').value)}
 const old=rp.rows[i]
 if($('rpSeries')?.checked){
   const series=rp.rows.filter(r=>r.series===old.series&&!r.locked)
   if(series.some(r=>r.end-r.start<lost))throw Error('Family time exceeds one of the occurrences.')
   series.forEach(r=>Object.assign(r,data))
 }
 rp.rows[i]={...old,...data,title,date:$('rpDate').value,start:a,end:b}
 rp.origin||='My decisions'
 const scroll=document.querySelector('.rpRows')?.scrollTop||0
 modal.close()
 render()
 const list=document.querySelector('.rpRows')
 list.scrollTop=scroll
 const btn=list.querySelector('[data-value="'+i+'"]')
 btn.focus({preventScroll:true})
 btn.scrollIntoView({block:'nearest'})
}
function fictional(){
 const end=endYesterday()>='2026-12-21'?'2026-12-21':endYesterday(),start=plus(end,-27),rows=[],usage=new Map(),p=state.profile
 for(let k=0;k<4;k++){
   const specs=[
    ['Language class',0,9,2,'learning',0,0,false],
    ['Client workshop',1,12,3,'work',240,180,true],
    ['Afternoon walk',2,14,1,'rest',0,0,false],
    ['Dinner together',3,17,2,'family',0,0,true],
    ['Extra shift',4,10,3,'work',95,180,true],
    ['Freelance project',5,10,6,'work',400,360,false],
    ['Study group',6,10,2,'learning',-30,0,true]]
   for(const [title,offset,h,len,kind,fee,lost,take] of specs){
     const date=plus(start,k*7+offset),week=monday(date)
     const total=usage.get(week)||{family:p.planned*60,spare:(168-p.regular-p.planned-p.study)*60}
     const displacement=Math.min(lost,total.family)
     const accepted=take&&len*60-displacement<=total.spare
     if(accepted){
       total.spare-=len*60-displacement
       total.family+=(kind==='family'?len*60:0)-displacement
       usage.set(week,total)
     }
     rows.push({title,date,start:h*60,end:(h+len)*60,kind,fee,lost:displacement,take:accepted})
   }
 }
 return {start,end,rows}
}
function replaceDraft(){
 return !rp.rows.length||confirm('Replace the current Replay draft? Your journal stays unchanged.')
}
function setupRange(start,end){
 periodValid(start,end)
 if((start!==rp.start||end!==rp.end)&&replaceDraft())rp={...freshReplay(),mode:rp.mode,rules:rp.rules,start,end}
 render()
}
function journalDraft(){
 const rows=state.history.filter(v=>v.offer.date>=rp.start&&v.offer.date<=rp.end).map(v=>({...v.offer,take:v.take}))
 for(const [date,slots] of Object.entries(state.calendar)){
   if(date<rp.start||date>rp.end)continue
   for(const [start,end] of slots)rows.push({title:'Busy interval',date,start,end,kind:'fixed',fee:null,take:true,lost:0})
 }
 if(!rows.length)throw Error('No recorded events in that period. Choose other dates or add a decision.')
 if(replaceDraft()){
   rp.rows=rows.sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start)
   rp.origin='Journal snapshot'
   render()
 }
}
async function replayFile(file){
 if(file.size>1000000)throw Error('Choose a calendar under 1 MB.')
 const span=periodValid(rp.start,rp.end)
 const draft=rp,text=await file.text()
 if(draft!==rp||section!=='Replay')return
 const data=readBusyICS(text,rp.start,Intl.DateTimeFormat().resolvedOptions().timeZone,span)
 if(!data.length)throw Error('No busy events found during this period.')
 if(!replaceDraft())return
 rp.rows=data.map(v=>({date:plus(rp.start,v.offset),start:v.start,end:v.end,locked:v.locked,series:v.series,
  title:v.label,fee:null,lost:0,kind:'fixed',take:true}))
 rp.origin='Calendar'
 render()
 toast('Review imported blocks. Mark optional activities to simulate them.')
}
function requestRows(){
 periodValid(rp.start,rp.end)
 const rows=rp.rows.filter(r=>r.kind!=='ignore')
 if(!rows.some(r=>r.kind!=='fixed'))throw Error('Edit a block and choose an optional category, or add a decision.')
 const input={...(rp.mode==='priorities'?{priorities:rp.rules}:{}),source:rp.origin,start:rp.start,end:rp.end,mode:rp.mode,rows:rows.map(({date,start,end,kind,fee,lost,take})=>({date,start,end,kind,fee,lost,take}))}
 return {input,rows}
}
async function runReplay(){
 const draft=rp,{input,rows}=requestRows()
 const run=$('rpErr')
 if(run)run.textContent='Comparing your paths…'
 let result
 try{result=await request('replay',input)}catch(e){
   e.message=e.message.replace(/Row (\d+)/,(_,id)=>'Row '+(rp.rows.indexOf(rows[Number(id)-1])+1))
   throw e
 }
 if(draft!==rp||section!=='Replay')return
 const events=result.order.map(i=>rows[i])
 const paths=Object.fromEntries(Object.entries(result.paths).map(([name,steps])=>[name,{moves:steps.map(s=>s.take)}]))
 const lead=result.priorities?.front[0]?.name
 Object.assign(rp,{input,events,result,paths,count:0,selected:lead||result.trial?.name||state.active,
   extra:lead&&!state.paths[lead]?lead:null})
 render()
 window.scrollTo(0,0)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)frame(events.length)
 else play()
}
function trialInfo(t){
 if(t.mode==='priorities')return '<h3>'+t.name+' · My priorities</h3><p>'+esc(t.source)+' · '+esc(describeRules(t.settings))+'</p><p>Historical option '+t.rank+' · '+hours(t.totals.family)+' family Δ · '+(t.unknown?'fees incomplete':cash(t.totals.net))+'</p><p class="hint">Generation '+t.generation+' · '+(t.parents.length?'Crossover and mutation':'Random candidate')+' · weights '+t.genes.join(' · ')+'</p>'
 const learn=t.mode==='learn',unit=learn?' matches':' points'
 return '<h3>'+t.name+' · '+modeName(t.mode)+'</h3><p class="hint">'+esc(t.source)+(t.unknown?' · amounts incomplete':'')+' · one decision at a time from the recorded history. Full paths also include training days.</p><p>On '+t.holdout+' held-out decisions, '+t.name+' scored <b>'+t.hits+unit+'</b> and Balanced scored '+t.reference+'. '+(learn?'': 'Your choices scored '+t.real+'. ')+(t.hits>t.reference?'Ahead on this sample only.':'No improvement over Balanced.')+'</p>'+
 '<details><summary>How this strategy was selected</summary><p>2,048 candidates · 16 generations. Training on '+t.train+' choices scored '+t.matches+unit+'. From '+t.validationStart+', '+t.validation+' validation choices ranked the top 64. The winner scored '+t.validScore+unit+'. The final '+t.holdout+' choices from '+t.testStart+' were hidden until selection ended.</p>'+
 '<p>Each test decision starts from your preceding choices. The full timeline separately applies the selected rule from the beginning. It includes training days. Rerunning on the same history reuses test data.</p>'+
 (learn?'<p>One point per match. A match can reproduce a bad habit.</p>':'<p>Goal points count minutes of family, learning and rest, convert income to minutes at 1/120 of the monthly target per hour (rounded down, minimum 10 currency units), count progress up to targets four times and subtract two points per work minute. Your preferred category counts twice. Passing scores zero. These are assumptions, not a measure of wellbeing.</p>')+
 '<p>Generation '+t.generation+' · '+(t.parents.length?'Parents '+t.parents.map(g=>g.join(' · ')).join(' × ')+'. Split after '+t.cut+', mutated coordinate '+(t.edit+1)+'.':'Random candidate.')+' Weights '+t.genes.join(' · ')+'.</p></details>'
}
function replayTrial(t){
 return '<section>'+trialInfo(t)+'<div class="actions">'+button('path','Compare & follow','',t.name)+'</div></section>'
}
function resultPage(){
 const {start,end,result,events,origin,count}=rp
 const n=events.length
 return '<section class="rpPlayback"><div class="row"><div><div class="eyebrow">'+esc(origin)+' · '+modeName(rp.mode)+'</div><h2>'+showDate(start)+' – '+showDate(end)+'</h2></div>'+button('rpBack','Edit inputs')+'</div>'+
 '<p class="hint">'+n+' decisions · '+result.fixed+' protected blocks · current goals · scheduled order. Dotted guides label identical paths. Early decisions are spaced farther apart.</p>'+
 '<div id="rpTree"></div><div class="rpBar">'+button('rpPlay','Play','dark')+
 '<input type="range" min="0" max="'+n+'" id="rpRange" aria-label="Decision number" value="'+count+'">'+button('rpEndNow','See results','link')+'</div>'+
 '<div id="rpCaption"></div></section><div id="rpReport"></div>'
}
function frame(count){
 if(!rp?.result||!$('rpTree'))return
 const n=rp.events.length
 rp.count=count
 if(count>=n)pause()
 const tree=$('rpTree'),html=pathTree({paths:rp.paths,count,length:n})
 if(!tree.firstChild)tree.innerHTML=html
 else{
   const next=document.createElement('template')
   next.innerHTML=html
   tree.querySelector('svg').replaceWith(next.content.querySelector('svg'))
 }
 for(const btn of tree.querySelectorAll('button')){
   if(btn.dataset.value==='Reality')btn.disabled=true
   else btn.setAttribute('aria-pressed',String(btn.dataset.value===rp.selected))
 }
 $('rpRange').value=count
 const r=rp.events[count-1]
 $('rpCaption').innerHTML=count?'<div class="line"><small>Decision '+count+' of '+n+' · '+showDate(r.date)+'</small><p><b>'+esc(r.title)+'</b> · You '+(r.take?'accepted':'passed')+' · '+rp.selected+' '+(rp.paths[rp.selected].moves[count-1]?'accepted':'passed')+'</p></div>':'<p>All strategies start from the same baseline.</p>'
 if(count){
   const real=rp.result.paths.Reality[count-1],chosen=rp.result.paths[rp.selected][count-1]
   const summary=signed(chosen.family-real.family,hours)+' family · '+signed(chosen.work-real.work,hours)+' work'+
      (rp.result.unknown?' · fees incomplete':' · '+signed(chosen.net-real.net,cash))
   $('rpCaption').insertAdjacentHTML('beforeend','<small>So far vs Reality · '+esc(summary)+'</small>')
 }
 $('rpReport').innerHTML=count===n?report()+(rp.mode==='priorities'?lineageReplay():''):''

}
function pause(){
 clearInterval(playback)
 playback=null
 const b=document.querySelector('[data-action="rpPlay"]')
 if(b)b.textContent=rp?.events&&rp.count===rp.events.length?'Play again':'Play'
}
function play(){
 if(rp.count===rp.events.length)frame(0)
 document.querySelector('[data-action="rpPlay"]').textContent='Pause'
 playback=setInterval(()=>frame(rp.count+1),Math.max(80,Math.min(750,6500/rp.events.length)))
}
const signed=(v,format)=>v>0?'+'+format(v):format(v)
function report(){
 const {paths,trial,unknown,eligible}=rp.result
 const name=rp.selected,f=rp.result.priorities
 const a=paths.Reality.at(-1),b=paths[name].at(-1)
 const blocked=paths.Reality.flatMap((step,i)=>step.limits.length?[{step,i}]:[])
 const changes=rp.events.map((r,i)=>({r,i})).filter(({r,i})=>r.take!==paths[name][i].take)
 const delta=(key,fmt)=>signed(b[key]-a[key],fmt)
 const summary=changes.length?'<p class="rpDelta">'+delta('family',hours)+' family · '+delta('work',hours)+' work'+(unknown?'':' · '+delta('net',cash))+'</p>':'<p>All choices match your history.</p>'
 return frontierPanel(f)+'<section><h2>How your paths compare</h2><p class="hint">Changes from optional decisions in this period. Fixed routines and regular salary are excluded. Compare each row with Reality. Select an adviser for details.</p>'+
 (blocked.length?'<details><summary>'+blocked.length+' choices excluded by current limits · '+blocked.filter(x=>x.step.take).length+' originally accepted</summary>'+blocked.map(({step,i})=>'<p class="hint">'+showDate(rp.events[i].date)+' · '+esc(rp.events[i].title)+' · '+esc(step.limits.join(', '))+'</p>').join('')+'</details>':'')+
 (unknown?'<p class="warnbox">Missing amounts. Money totals are hidden. Unknown fees are treated as neutral for scoring, so income and reserve checks are incomplete.</p>':'')+
 '<div class="rpScroll"><table class="rpTable"><thead><tr><th>Path</th><th>Net fees</th><th>Work</th><th>Family Δ</th><th>Study</th><th>Rest</th></tr></thead><tbody>'+
 Object.entries(paths).map(([k,steps])=>{
  const z=steps.at(-1)
  return '<tr class="'+(k===name?'rpChosen':'')+'"><td>'+(k==='Reality'?'<b>Reality</b>':button('rpSelect',k,'link',k))+'</td><td>'+(unknown?'—':cash(z.net))+'</td>'+['work','family','learning','rest'].map(f=>'<td>'+hours(z[f])+'</td>').join('')+'</tr>'
 }).join('')+'</tbody></table></div><p class="hint">Family Δ is time gained or displaced relative to the recurring family baseline. Negative values mean time displaced. Other hours are additions.</p></section>'+
 '<section><div class="row"><h2 id="rpCompare" tabindex="-1">'+name+' vs Reality</h2>'+(f?(f.front.some(z=>z.name===name||z.ties.includes(name))?button('rpPick','Follow '+name,'primary',name):tag(f.reason==='missing'?'Not ranked':f.checks[name]?.length?'Missed a limit':'Dominated')):name===state.active?tag('Following'):button('rpFollow','Follow '+name,'primary',name))+'</div>'+summary+
 '<p class="hint">'+changes.length+' different choices · '+(b.minutes<=a.minutes?hours(a.minutes-b.minutes)+' less':hours(b.minutes-a.minutes)+' more')+' committed to optional activities.</p>'+
 (trial&&name===trial.name?'<div class="note">'+trialInfo(trial)+'</div>':'')+
 (f?.checks[name]?.length?'<p class="warnbox">'+missesText(f.checks[name])+'</p>':'')+
 (trial||f?'':'<p class="hint">'+eligible+' eligible choices. Use at least six across three or more days, with two in training, one in selection and two in the test. The starting strategies are available now.</p>')+
 (changes.length?'<h3 class="rpHeading">Key decisions</h3><p class="hint">First split first, followed by the largest time differences. Each row shows the direct impact of one choice.</p><div class="rpRows">'+
  [changes[0],...changes.slice(1).sort((a,b)=>(b.r.end-b.r.start)-(a.r.end-a.r.start))].map(({r,i})=>{
    const dir=r.take?-1:1,step=paths[name][i]
    return '<div class="row line"><div class="grow"><small>'+showDate(r.date)+' · '+clock(r.start)+'–'+clock(r.end)+'</small><p><b>'+esc(r.title)+'</b></p><p class="hint">You chose '+pick(r.take)+' · '+name+' chose '+pick(step.take)+' · '+signed(dir*(r.end-r.start),hours)+' '+r.kind+(r.fee===null?'':' · '+signed(dir*r.fee,cash))+(r.lost?' · '+signed(-dir*r.lost,hours)+' family':'')+'</p></div>'+button('rpDetail','Inspect','',i)+'</div>'
  }).join('')+'</div>':'')+
 '<div class="actions">'+button('rpBack','Edit inputs')+button('rpReset','Clear Replay','link')+'</div></section>'
}
function replayDetail(i){
 const name=rp.selected,r=rp.events[i],x=rp.result.paths[name][i]
 const missing=rp.events.slice(0,i+1).some(v=>v.fee===null)
 openBox(r.title,'<p>'+showDate(r.date)+' · '+clock(r.start)+'–'+clock(r.end)+' · '+r.kind+'</p><p>You chose '+pick(r.take)+'. '+name+' chose '+pick(x.take)+'.</p>'+
 '<p>'+(x.limits.length?'Protected by '+esc(x.limits.join(', '))+'.':'This choice cleared the hard limits. The strategy weighed '+hours(r.end-r.start)+' of '+r.kind+(r.fee===null?' at an unknown fee':' for '+cash(r.fee))+' against '+hours(r.lost)+' of displaced family time and its other priorities.')+'</p>'+
 (state.aiAvailable&&!missing?'<div class="actions">'+button('rpAsk','Ask OpenClaw','dark',i)+'</div><p class="hint">Local review uses the numeric comparison, goals and category. '+(state.lineages?.[name]?'The descendant gets its behavior and conditional lessons without a vote.':'The adviser gets the strategy and votes on this branch.')+' Calendar files and private labels stay out of the sandbox. The simulation stays unchanged.</p><div id="rpAI"></div>':
 '<p class="hint">'+(missing?'Confirm amounts up to this decision for a model review.':'Optional local AI kit unavailable.')+'</p>'))
}
async function replayAsk(i,b){
 const box=$('rpAI')
 b.disabled=true
 box.textContent='Reviewing this decision in OpenShell…'
 try{
  const {id}=await request('replay_ai',{token:rp.result.token,input:rp.input,index:i,name:rp.selected,...(rp.extra?{selected:rp.extra}:{})})
  observeJob(id)
  while(box.isConnected&&modal.open){
   await new Promise(resolve=>setTimeout(resolve,1250))
   if(!modal.open||!box.isConnected)return
   const x=await request('status',id)
   if(!modal.open||!box.isConnected)return
   if(x.status==='running')continue
   if(x.status!=='ready')throw Error('No verified result. Check the local kit and try again.')
   const {draft,receipt}=x.result
   box.innerHTML='<h3>OpenClaw · '+esc(draft.choice)+'</h3><p>Reason · '+esc(draft.reason)+'</p>'+proof(receipt)
   break
  }
 }finally{b.disabled=false}
}
async function replayAction(id,v,b){
 if(section!=='Replay'||!rp)return
 try{
  if($('rpStart')&&!['rpApply','rpPeriod','rpReset','rpDemo'].includes(id)&&
     ($('rpStart').value!==rp.start||$('rpEnd').value!==rp.end))throw Error('Choose Apply dates first.')
  if($('pref-first')&&!['rpRestore','rpReset','rpMode'].includes(id))rp.rules=readRules()
  switch(id){
   case 'rpPoint':return selectPoint(v)
   case 'rpJump':return selectPoint(v,true)
   case 'rpPick':return pickPoint(v)
   case 'rpRestore':rp.rules={first:'family',second:'net',income:state.profile.income,learning:null,family:null,work:state.profile.work};render();break
   case 'rpRemember':
     state=await request('preferences',rp.rules)
     rp.rev=state.rev
     render();toast('Saved for future offers and Replay.');break
   case 'rpApply':setupRange($('rpStart').value,$('rpEnd').value);break
   case 'rpDemo':if(replaceDraft()){
    rp={...freshReplay(),mode:rp.mode,rules:rp.rules,...fictional(),origin:'Fictional month'}
    render();await runReplay()
   }break
   case 'rpPeriod':{
    const end=endYesterday(),p=v==='1'?lastMonth():{start:plus(end,v==='0'?-6:-89),end}
    setupRange(p.start,p.end);break
   }
   case 'rpNew':periodValid(rp.start,rp.end);rowBox(rp.rows.length);break
   case 'rpJournal':journalDraft();break
   case 'rpFile':$('rpICS').click();break
   case 'rpEdit':rowBox(Number(v));break
   case 'rpSave':saveRow(Number(v));break
   case 'rpMode':rp.mode=v;render();break
   case 'rpRun':await runReplay();break
   case 'rpPlay':playback?pause():play();break
   case 'rpEndNow':frame(rp.events.length);$('rpReport').scrollIntoView({block:'start'});break
   case 'rpSelect':
     if(v==='Reality'){toast('Reality is your recorded history. Choose an adviser to compare.');break}
     rp.selected=v;frame(rp.count)
     if($('rpCompare')){$('rpCompare').focus({preventScroll:true});$('rpCompare').scrollIntoView({block:'center'})}
     break
   case 'rpDetail':replayDetail(Number(v));break
   case 'rpAsk':await replayAsk(Number(v),b);break
   case 'rpBack':rp.result=rp.paths=rp.input=rp.events=null;render();window.scrollTo(0,0);break
   case 'rpReset':if(confirm('Discard this Replay? Your saved journal stays unchanged.')){rp=null;render();window.scrollTo(0,0)}break
   case 'rpFollow':{
    const trial=v===rp.result.trial?.name
    if(!confirm('Follow '+v+' for future decisions? '+(trial?rp.origin+' · '+modeName(rp.mode)+(rp.result.unknown?' · amounts incomplete':'')+'. The strategy and test summary will be saved. ':'')+'Replay events and balances stay out of your journal. This closes Replay.'))break
    await change(trial?'adopt':'follow',trial?rp.result.token:v,'Today')
    window.scrollTo(0,0)
    toast('Following '+v+' · Your actual choices are unchanged.')
    break
   }
  }
 }catch(e){if(!modal.open&&$('rpErr'))$('rpErr').textContent=e.message;throw e}
}
document.addEventListener('change',e=>{
 const el=e.target
 if(el.id==='rpKind'){rowControls();return}
 if(el.id==='rpICS'&&el.files[0]){
   const file=el.files[0];el.value=''
   guard(()=>replayFile(file))
 }

})
document.addEventListener('input',e=>{
 if(e.target.id==='rpRange'){pause();frame(Number(e.target.value))}
})
