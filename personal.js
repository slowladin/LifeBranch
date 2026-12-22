'use strict'
const $=id=>document.getElementById(id)
let key=location.hash.slice(1)
try{
 if(key){sessionStorage.setItem('lifebranch-key',key);history.replaceState(null,'','/')}
 else key=sessionStorage.getItem('lifebranch-key')||''
}catch{/* Keep the private fragment if browser storage is disabled. */}
const app=$('app'),modal=$('modal')
modal.addEventListener('close',()=>{if(!modal.open)$('body').replaceChildren()})
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
function pad(n){return String(n).padStart(2,'0')}
const plus=(day,n)=>new Date(Date.parse(day+'T00:00Z')+86400000*n).toISOString().slice(0,10)
const monday=day=>plus(day,-((new Date(day+'T00:00Z').getUTCDay()+6)%7))
const clock=m=>pad(Math.floor(m/60))+':'+pad(m%60)
const mins=v=>v==='24:00'?1440:Number(v.slice(0,2))*60+Number(v.slice(3,5))
const hours=m=>Number((m/60).toFixed(2))+' h'
const cash=x=>new Intl.NumberFormat('en',{style:'currency',currency:(state.profile||state.defaults).currency,maximumFractionDigits:0}).format(x)
const showDate=d=>new Date(d+'T00:00Z').toLocaleDateString('en-GB',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const pick=b=>b?'Accept':'Pass'
const button=(id,label,style='',value='')=>'<button type="button" class="'+style+'" data-action="'+id+'" data-value="'+esc(value)+'">'+esc(label)+'</button>'
const input=(id,label,value,type='number',attrs='')=>'<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'" required '+attrs+'></label>'
const select=(id,label,values,selected)=>'<label>'+label+'<select id="'+id+'">'+values.map(v=>'<option '+(v===selected?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
const descriptions={
 Balanced:'Weigh income against family, learning and rest.',Family:'Protect time with family, especially below your weekly goal.',
 Financial:'Give extra weight to pay and closing an income gap.',Career:'Make room for study and paid opportunities.',
 Wellbeing:'Prioritize recovery and limit extra work.'}
const sections=['Today','Replay','Branches','Decisions','Goals','Evolution','Privacy']
const colors=['#222831','#086bd2','#258567','#a36829','#895ec2','#267993','#b25375']
let state,section='Today',day=iso(new Date()),lastOffer=null,proposal=null,toastTimer,working=false
function reflectPending(){
 const running=!!state.pending
 $('local').textContent=running?'AI running…':state.demo?'Demo':state.inbox?'Telegram on':'Local only'
}
function observeJob(id){
 state.pending=id
 reflectPending()
 const timer=setInterval(async()=>{
   try{
     if(state.pending===id){
       const r=await request('status',id)
       if(r.status==='running')return
       if(['action','commit'].includes(r.mode)&&state.pending===id&&r.status==='ready'){
         const fresh=await request('read')
         if(state.pending===id&&fresh.demo&&fresh.rev===r.rev){state=fresh;render()}
       }
     }
   }catch{/* Stale results are never applied. */}
   clearInterval(timer)
   if(state.pending===id){state.pending=null;reflectPending()}
 },2500)
}
let calendarHandle=null,watchTimer=null,watchWeek='',calendarHash='',lastAI=null
function toast(text){
  clearTimeout(toastTimer)
  $('status').textContent=text
  toastTimer=setTimeout(()=>$('status').textContent='',4700)
}
function error(e){
  if(e.name==='AbortError')return
  const msg=e.message||String(e)
  if(modal.open&&$('err')){$('err').textContent=msg;$('err').scrollIntoView({block:'nearest'})}
  else toast(msg)
}
async function request(op,data=null,signal){
  const res=await fetch('/personal',{signal,method:'POST',headers:{'X-LifeBranch':key,'Content-Type':'application/json'},
    body:JSON.stringify({op,data,day,rev:state?.rev})})
  const obj=await res.json()
  if(!res.ok)throw Error(obj.error||'Open the private link from the local launcher.')
  return obj
}
function openBox(title,body){
  $('body').innerHTML='<div class="row"><h2 id="modalTitle">'+esc(title)+'</h2>'+button('close','Close','plain')+'</div><div role="alert" id="err"></div>'+body
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
async function change(op,data,go=section){
  const prev=state
  try{state=await request(op,data)}catch(e){if(op==='decision')day=prev.day;throw e}
  if(modal.open)modal.close()
  section=go
  render()
}
function heading(title,sub,extra=''){
  return '<div class="row"><div><h1>'+esc(title)+'</h1><p class="hint">'+esc(sub)+'</p></div>'+extra+'</div>'
}
function picker(){
  return '<label class="compact">View date<input id="day" type="date" min="2000-01-03" max="2100-12-31" value="'+day+'"></label>'
}
function metric(name,val,goal,label,ok){
  return '<div class="metric"><small>'+name+'</small><strong>'+esc(label)+'</strong><div class="track"><i style="width:'+Math.max(0,Math.min(100,val*100/Math.max(1,goal)))+'%;background:'+(ok?'#248267':'#ce8435')+'"></i></div><small>'+esc(goal===0&&name!=='Work'?'No minimum':name==='Income'?cash(goal)+' target':hours(goal)+(name==='Work'?' cap':' target'))+'</small></div>'
}
function metrics(m){
  const p=state.profile
  return '<div class="stats">'+metric('Income',m.income,p.income,cash(m.income),m.income>=p.income)+
    metric('Work',m.work,p.work*60,hours(m.work),m.work<=p.work*60)+
    metric('Family',m.family,p.family*60,hours(m.family),m.family>=p.family*60)+
    metric('Learning',m.learning,p.learning*60,hours(m.learning),m.learning>=p.learning*60)+'</div>'
}
function comparison(a,b,aLabel,bLabel,p=state.profile){
  const cols=[['income','Monthly income',cash,v=>v>=p.income],['work','Work',hours,v=>v<=p.work*60],['family','Family',hours,v=>v>=p.family*60],
     ['learning','Learning',hours,v=>v>=p.learning*60],['rest','Extra rest',hours,()=>true],['savings','Reserve',cash,v=>v>=p.reserve]]
  return '<table><thead><tr><th>Plan</th><th>'+esc(aLabel)+'</th><th>'+esc(bLabel)+'</th></tr></thead><tbody>'+
    cols.map(([k,label,fmt,ok])=>'<tr><td>'+label+'</td>'+[a,b].map(m=>'<td class="'+(ok(m[k])?'':'warn')+'">'+esc(fmt(m[k]))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function pathTree(replay=null){
  // Order by complete decision prefixes. Allocate one lane per path, split only when moves differ.
  const paths=replay?.paths||state.paths,n=replay?.count??state.history.length
  const names=Object.keys(paths).sort((a,b)=>paths[a].moves.map(Number).join('').localeCompare(paths[b].moves.map(Number).join('')))
  const y=i=>20+i*40, color=i=>names[i]==='Reality'?colors[0]:colors[1+i%6]
  const x=i=>36+714*(replay?Math.sqrt(i/replay.length):i/Math.max(1,n))
  let svg=''
  function route(from,to,step){
    const mid=y((from+to)/2)
    if(step===n){
      if(from===to)line(from,x(step),mid,810,mid,step)
      else{
        line(-1,x(step),mid,770,mid,step)
        for(let i=from;i<=to;i++)svg+='<polyline points="770,'+mid+' 785,'+y(i)+' 810,'+y(i)+'" fill="none" stroke="#8594a8" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>'
      }
      return
    }
    const pos=step
    while(step<n&&paths[names[from]].moves[step]===paths[names[to]].moves[step])step++
    if(step>pos){
      line(from===to?from:-1,x(pos),mid,x(step),mid,pos)
      if(step===n){route(from,to,n);return}
    }
    let a=from
    for(let i=from;i<=to;i++){
      if(i===to||paths[names[i]].moves[step]!==paths[names[i+1]].moves[step]){
        const end=y((a+i)/2)
        line(a===i?a:-1,x(step),mid,x(step+1),end,step)
        route(a,i,step+1);a=i+1
      }
    }
  }
  function line(i,l,t,r,b,step){
    const c=i<0?'#8894a5':color(i)
    if(replay&&step===n&&n<replay.length){
      svg+='<line x1="'+l+'" x2="'+r+'" y1="'+t+'" y2="'+b+'" stroke="'+c+'" stroke-opacity=".22" stroke-width="2"/>'
      return
    }
    svg+='<path d="M'+l+' '+t+' C'+((l+r)/2)+' '+t+','+((l+r)/2)+' '+b+','+r+' '+b+'" stroke="'+c+'" stroke-width="2.6" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke" pathLength="1" style="--delay:'+Math.min(1.3,step*.12)+'s"/>'
  }
  if(n||replay)route(0,names.length-1,0)
  if(replay&&n<replay.length)svg+='<path d="M'+x(n)+' 0 v'+names.length*40+'" stroke="#226fd0" opacity=".55" stroke-width="1.5" vector-effect="non-scaling-stroke"/>'
  return (replay?'':'<section><div class="row"><h2>Your parallel lives</h2><small>'+n+' decisions · '+(names.length-1)+' strategies</small></div>')+
    (n||replay?'<div id="tree"><svg aria-label="Timeline of decisions" viewBox="0 0 820 '+(names.length*40)+'" preserveAspectRatio="none">'+svg+'<circle cx="36" cy="'+(names.length*20)+'" r="6" fill="#222831"/></svg><div class="labels">'+
    names.map((name,i)=>'<button class="plain" data-action="'+(replay?'rpSelect':'path')+'" data-value="'+name+'"><span class="dot" style="--dot:'+color(i)+'"></span>'+name+(replay?'':state.active===name?'<span class="tag">Lead</span>':'')+'</button>').join('')+'</div></div>':
    '<p>One starting point. Record your first choice to see where the strategies disagree.</p>')+
    (replay?'':'<p class="hint">Paths share a line while choices match. Dotted guides label identical paths. Select a name to compare it with Reality or change your lead adviser.</p></section>')
}
function adviser(name,restore=false){
  const path=state.paths[name],real=state.paths.Reality
  const first=path.moves.findIndex((v,i)=>v!==real.moves[i]),h=state.history[first]
  const desc=descriptions[name]||trialDescription(name)
  const isLead=state.active===name
  openBox(name,name==='Reality'?'<p>Your recorded choices. Switching advisers keeps this history intact.</p><div class="actions">'+button('history','View decisions','primary')+'</div>':
   '<p>'+desc+'</p><p class="hint">Week of '+showDate(monday(day))+'. Income covers the selected month. This replay holds other incoming events constant.</p>'+
   comparison(real.metrics,path.metrics,'Reality',name)+
   (h?'<p><b>First split</b> · '+esc(h.offer.title)+' on '+showDate(h.offer.date)+'. You chose '+pick(h.take)+'. '+name+' chose '+pick(!h.take)+'.</p>':'<p>No disagreement with your recorded decisions yet.</p>')+
   '<div class="note">'+(isLead?'Your current lead adviser.':'<b>Follow '+name+' from now on?</b><p>It will advise on new offers using your actual calendar and balance. History, goals and permissions stay the same. You decide what to accept.</p>')+'</div>'+
   (restore?'<p class="hint">This restores automatic selection from your current goal.</p>':'')+
   '<div class="actions">'+(isLead?'':button(restore?'defaultBack':'confirmFollow','Follow '+name,'primary',name))+button('close',isLead?'Done':'Cancel')+'</div>')
}
function branches(){
  return pathTree()+'<section><h2>Choose your adviser</h2>'+
    (state.follow?'<div class="actions tight">'+button('default','Use goal default · '+state.profile.focus)+(state.previous&&state.previous!==state.active?button(state.previousFollow===null?'restoreGoal':'path','Back to '+(state.previousFollow||state.profile.focus),'',state.previousFollow||state.profile.focus):'')+'</div>':'')+Object.keys(state.paths).filter(n=>n!=='Reality').map(name=>{
    const p=state.paths[name],m=p.metrics
    return '<div class="row line"><div class="grow"><b>'+name+'</b> '+(state.active===name?'<span class="tag">Following</span>':'')+'<p class="hint">'+(descriptions[name]||trialDescription(name))+'</p><small>'+cash(m.income)+' · '+hours(m.family)+' family · '+hours(m.learning)+' study</small></div>'+button('path',state.active===name?'Inspect':'Compare & follow','',name)+'</div>'
  }).join('')+'</section><section><h2>Adviser history</h2>'+(!state.switches.length?'<p class="hint">Your first switch will appear here.</p>':'')+
    state.switches.slice().reverse().map(v=>'<div class="line">'+v.before+' → '+v.after+'<p class="hint">'+esc(new Date(v.stamp).toLocaleString())+' · after '+v.at+' decisions</p></div>').join('')+'</section>'
}
function decisionHistory(limit){
  const rows=state.history
  return '<section><div class="row"><h2>Recent decisions</h2>'+button('new','Compare an offer','link')+'</div>'+
   (rows.length?rows.slice().reverse().slice(0,limit).map((v,i)=>{
      const o=v.offer
      return '<div class="row line"><div class="grow"><b>'+esc(o.title)+'</b><p class="hint">'+showDate(o.date)+' · '+clock(o.start)+'–'+clock(o.end)+' · '+cash(o.fee)+'</p><small>'+decisionAdvice(v)+'</small></div>'+button('detail',v.take?'Accepted':'Passed','',rows.length-1-i)+'</div>'
   }).join(''):'<p class="hint">Nothing recorded. Compare an invitation before deciding.</p>')+'</section>'
}
function decisionAdvice(v){
 return esc(v.adviser)+' · local rule '+pick(v.advice)+(v.opinion?' · saved OpenClaw opinion '+esc(v.opinion):'')
}
function detail(i){
  const v=state.history[i]
  openBox(v.offer.title,'<p>'+showDate(v.offer.date)+' · '+clock(v.offer.start)+'–'+clock(v.offer.end)+'</p><p>You chose '+pick(v.take)+'. '+decisionAdvice(v)+'.</p>'+
  '<p class="hint">At the time of this decision, your target was '+cash(v.goals.income)+' and '+v.goals.family+' h with family.</p>'+
  comparison(v.before,v.after,'Pass',v.limits.length?'Blocked':'Accept',v.goals)+v.limits.map(k=>'<p class="warn">'+esc(k)+'</p>').join('')+
  Object.entries(state.paths).filter(([n])=>n!=='Reality').map(([n,p])=>{
    const t=state.trials.find(t=>t.name===n)
    const born=state.lineageBirths[n]??t?.born??0
    return '<div class="line row">'+n+' <b>'+(i<born?'Not born yet':pick(p.moves[i]))+'</b></div>'
  }).join(''))
}
function today(){
  const start=state.demo?Season.card():weeklyPanel()
  return start+'<section>'+metrics(state.paths.Reality.metrics)+'<p class="hint">Recorded plan · monthly income and week of '+showDate(monday(day))+'. Only known choices and your baseline are included.</p></section>'+
  '<section class="row"><div class="grow"><div class="eyebrow">Following '+state.active+'</div><h2>What are you deciding?</h2><p class="hint">See both outcomes before saying yes.</p></div><div class="actions tight">'+button('new','Compare an offer','primary')+button('sample','Saturday example')+'</div></section>'+
  pathTree()+lineageTeaser()+bookingCard()+'<section class="row"><div class="grow"><h2>What if you could replay last month?</h2><p class="hint">Revisit your calendar and try a different adviser.</p></div><button data-go="Replay">Open Replay</button></section>'+(state.eligible>=6&&state.newCount>=6?'<section class="row"><div class="grow"><h3>Ready for a new strategy?</h3><p class="hint">'+state.newCount+' new choices. Compare a trial before you follow it.</p></div>'+button('goEvolve','Review evolution')+'</section>':'')+decisionHistory(3)
}
function goals(){
 const p=state.profile
 return (state.preferences?'<section><h2>Your priorities</h2><p>'+esc(describeRules(state.preferences))+'</p><p class="hint">These preferences filter Replay and flag gaps on new offers. Editing the blueprint resets them.</p><div class="actions">'+button('adjustPreferences','Adjust in Replay')+''+button('clearPrefs','Clear priorities','link')+'</div></section>':'')+'<section><div class="row"><h2>Your blueprint</h2>'+button('edit','Edit goals','primary')+'</div>'+
   [['Income target',cash(p.income)+' / month'],['Work limit',p.work+' h / week'],['Family minimum',p.family+' h / week'],['Learning minimum',p.learning+' h / week'],['No work after',clock(p.cutoff)],['Cash floor',cash(p.reserve)],['Starting preference',p.focus]].map(([k,v])=>'<div class="row line">'+k+'<b>'+v+'</b></div>').join('')+
   '<p class="hint">A new blueprint updates the current plan. Recorded decisions and their original goals stay in history. A manually followed adviser stays selected.</p></section>'+
   '<section><h2>Goal history</h2>'+state.goals.slice().reverse().map(({profile:g,stamp})=>'<div class="line">'+esc(new Date(stamp).toLocaleString())+' · '+cash(g.income)+' · '+g.work+' h work cap · '+g.family+' h family · '+g.learning+' h study</div>').join('')+'</section>'
}
function evolution(){
  return weeklyPanel()+Season.card()+lineagePage()+'<section><h2>Learn from your choices</h2><p>Compare 2,048 rules over 16 generations. We fit your accept and pass choices, then check against your most recent decisions. This measures agreement, not future success.</p>'+
   '<p class="hint">Income · family · learning · rest · time cost · acceptance threshold. Permissions are never inherited from a candidate.</p>'+
   '<p>'+state.eligible+' eligible decisions under the current goals. '+(state.eligible<6?'Record '+(6-state.eligible)+' more.':state.newCount?'Ready for a new trial.':'Add a new decision before another trial.')+'</p>'+
   (state.eligible>=6&&state.newCount?'<div class="actions">'+button('evolve','Evolve a strategy','primary')+'</div>':'')+'</section>'+
   state.trials.slice().reverse().map(t=>t.mode?replayTrial(t):'<section><div class="row"><h2>'+t.name+'</h2>'+button('path','Compare & follow','',t.name)+'</div><p>Born after decision '+t.born+' · generation '+t.generation+'</p><p>Matched '+t.hits+' of '+t.holdout+' held-out decisions. Balanced matched '+t.reference+'.</p><p class="hint">Training agreement '+t.matches+'/'+t.train+'. '+(t.hits<=t.reference?'No improvement over Balanced.':'A small retrospective comparison.')+'</p><details><summary>Strategy ancestry</summary><p>'+t.parents.map(g=>g.join(' · ')).join(' × ')+'</p><p>'+(t.parents.length?'Split after '+t.cut+', changed position '+(t.edit+1)+'.':'Random founder.')+' Genes '+t.genes.join(' · ')+'</p></details></section>').join('')
}
function proof(r){
 return '<div class="note"><b>Verified OpenShell session</b><p>'+esc(r.tools.join(' → '))+'</p><p class="hint">Isolated calendar test file · write access blocked ('+esc(r.checks.calendar)+'). Draft permitted. Protected files unchanged. Effective policy checked before and after.</p><details><summary>Session details</summary><p><code>'+esc(r.sandbox)+' · '+esc(r.policy)+'</code></p><p>'+r.calls+' model turns · '+r.rejected+' rejected calls · '+(r.ms/1000).toFixed(1)+' s</p></details></div>'
}
function privacy(){
 const w=monday(day)
 const blocks=Object.entries(state.calendar).filter(([d])=>monday(d)===w).flatMap(([d,spans])=>spans.map(([a,b])=>showDate(d)+' · '+clock(a)+'–'+clock(b)))
 return '<section><h2>Calendar</h2><p>Only busy intervals for the week of '+showDate(w)+' are retained. Titles, locations and participants are discarded. Re-import replaces this week’s active snapshot. Prior intervals stay in history and exports until you erase the journal. The calendar is never edited.</p>'+
    '<p class="hint">Time zone · '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+' · '+blocks.length+' busy blocks</p><div class="actions">'+
    button('import','Import .ics','primary')+'<input hidden style="display:none" type="file" id="ics" accept=".ics,text/calendar">'+
    (window.showOpenFilePicker?(calendarHandle?button('stopWatch','Stop watching'):button('watch','Watch a local file')):'')+(blocks.length?button('clear','Remove from current plan'):'')+'</div>'+
    (calendarHandle?'<p class="good">Watching a local file for the week of '+showDate(watchWeek)+' while this page stays open.</p>':'')+
    (blocks.length?'<details><summary>View busy times</summary>'+blocks.map(b=>'<p>'+b+'</p>').join('')+'</details>':'')+'</section>'+
    '<section><h2>Local AI & permissions</h2><p><b>'+(state.aiAvailable?'Kit found · a verified run requires Ollama and a working sandbox':'Optional AI kit not detected · using planning rules')+'</b></p><p>Optional OpenClaw sessions run inside NVIDIA OpenShell on a configured Windows PC. Ordinary reviews share a selected note or numeric comparison. Demo reservations also share the offer title, date and time. Never include secrets.</p>'+
    '<p class="hint">The model runs on the local Ollama host. This check covers filesystem permissions, not host or network isolation. No mail or external calendar tools are enabled. The fictional demo alone can try a temporary slot. A separate executor writes only after your approval. A crash can leave temporary session files under work/lf-private-*. A failed check stops the AI review.</p>'+
    '<p>Telegram · '+(state.inbox?'Dedicated input enabled':'Off')+'</p>'+
    (state.inbox?button('inbox','Review inbox','link'):'')+
    '<p class="hint">See PERSONAL.md for optional setup and private storage details.</p></section>'+
    '<section><h2>Saved AI receipts</h2>'+(!state.reviews.length?'<p class="hint">Use the review button on a comparison and choose Save receipt.</p>':'')+
    state.reviews.slice().reverse().map(v=>'<div class="line"><b>'+v.adviser+' · '+esc(v.draft.choice)+'</b><p>'+esc(new Date(v.stamp).toLocaleString())+' · '+esc(v.draft.reason)+'</p><p class="hint">'+esc(v.comparison.type)+' · '+cash(v.comparison.accept.income-v.comparison.skip.income)+' · work if accepted '+hours(v.comparison.accept.workMinutes)+'</p>'+ (v.priorities?'<p class="hint">'+esc(describeRules(v.priorities))+'</p>':'')+proof(v.receipt)+'</div>').join('')+'</section>'+
    '<section><h2>Your data</h2><p>'+(state.demo?'This temporary demo ends when the server stops.':'Stored locally in an unencrypted SQLite journal under your OS account. Keep the launcher URL private.')+'</p><p class="hint">Export includes labels, decisions, goals, receipts and busy times in plain JSON. Keep it private.</p><div class="actions">'+button('export','Export journal')+button('erase','Erase journal','danger')+'</div></section>'
}
function render(){
  if(typeof weeklySchedule==='function')weeklySchedule()
 if(typeof lgStop==='function'&&section!=='Evolution'){lgStop();lgStage=5}
  if(typeof replaySync==='function')replaySync()
  reflectPending()
  $('nav').innerHTML=state.profile?sections.map(s=>'<button data-go="'+s+'" '+(section===s?'aria-current="page"':'')+'>'+s+'</button>').join(''):''
  if(!state.profile){
    app.innerHTML='<div class="onboard"><div class="eyebrow">LifeBranch Personal · 0.8</div><h1>What kind of life do you want to live?</h1><p class="lead">Compare everyday decisions against the life you want. Pick a strategy to follow. Keep the final say.</p><div class="actions">'+button('edit','Set my goals','primary')+(state.inbox?'':button('example','Try a fictional week'))+(state.canLeave?button('leave','Exit demo'):'')+'</div><p class="hint">Your journal stays on this computer. The fictional week uses a separate temporary journal. Exit the demo to return to your own data.</p></div>'
    return
  }
  const top=heading(section==='Today'?'Your week':section,(state.demo?'Fictional demo · ':'')+'Following '+state.active+' · '+state.history.length+' recorded choices',section==='Replay'?'':picker())
  app.innerHTML=(state.canLeave?'<div class="row note">Temporary example'+button('leave','Exit demo')+'</div>':'')+top+({Today:today,Replay:()=>replayPage(),Branches:branches,Decisions:()=>decisionHistory(state.history.length),Goals:goals,Evolution:evolution,Privacy:privacy}[section]())+
    '<footer>LifeBranch Personal 0.8 · Local planning rules'+(state.demo?' · Temporary journal':' · Saved on this computer')+'<br>Alternative paths replay known offers. They are estimates, not predictions.</footer>'
  if(section==='Replay'&&rp.result)frame(rp.count)
}
function noteBox(mode){
 return '<details '+(mode==='offer'?'open':'')+'><summary>Describe '+(mode==='offer'?'the offer':'your goals')+'</summary><label><textarea id="note" maxlength="600" placeholder="'+(mode==='offer'?'Saturday 10:00–18:00 for €350. I promised my family the day.':'€4000 monthly, 40 h work, 20 h family and 5 h study.')+'"></textarea></label><div class="actions tight">'+button('parse','Fill locally','',mode)+(state.aiAvailable?button('extract','Ask OpenClaw','',mode):'')+'</div><p class="hint">Fill locally uses patterns. '+(state.aiAvailable?'Ask OpenClaw sends this note to your local model via the sandbox.':'AI kit not detected. Local rules only.')+' Check every field.</p><div id="agent"></div></details>'
}
function edit(){
 const p=state.profile||state.defaults
 openBox(state.profile?'Edit goals':'Your blueprint',noteBox('goals')+
 '<form id="goalsForm"><div class="form">'+select('focus','Default strategy',Object.keys(descriptions),p.focus)+
 (state.profile?'<label>Currency<input id="currency" readonly value="'+p.currency+'"></label>':select('currency','Currency',['EUR','CZK','USD','GBP'],p.currency))+
 input('income','Monthly income floor',p.income)+input('base','Regular monthly income',p.base)+
 input('work','Work cap · h / week',p.work)+input('regular','Regular work · h / week',p.regular)+
 input('family','Family goal · h / week',p.family)+input('planned','Family planned · h / week',p.planned)+
 input('learning','Study goal · h / week',p.learning)+input('study','Study planned · h / week',p.study)+
 input('savings','Opening cash balance',p.savings)+input('reserve','Protected reserve',p.reserve)+
 input('cutoff','Stop work by',clock(p.cutoff),'text','pattern="([01][0-9]|2[0-3]):[0-5][0-9]|24:00"')+
 '</div><p class="hint">Set regular hours before extra offers. The cash balance tracks additional payments and costs only. New goals apply to future advice and the live plan. Currency locks at setup.</p>'+
 (state.follow?'<p class="hint">Following '+state.active+' overrides the default. Switch in Branches.</p>':'')+
 '<div class="actions"><button class="primary">Confirm goals</button></div></form>')
}
function offerBox(o){
  openBox('Compare an offer',noteBox('offer')+'<form id="offerForm"><div class="form">'+
  input('title','Short label',o?.title||'','text','maxlength="96"')+input('date','Date',o?.date||day,'date')+
  input('start','From',o?clock(o.start):'','time')+input('end','Until',o?clock(o.end):'','time')+
  input('fee','Amount · '+state.profile.currency,o?.fee??'')+select('kind','Type',['work','family','learning','rest'],o?.kind||'work')+
  input('lost','Family minutes displaced',o?.lost??0,'number','min="0"')+'</div>'+
  '<p class="hint">Use a negative amount for a cost. Keep existing commitments separate from new offers. Include only time actually displaced.</p><div class="actions"><button class="primary">Compare outcomes</button></div></form>')
}
function fill(mode,fields){
 const currency=state.profile?.currency||$('currency')?.value
 const raw=$('note').value
 const units={EUR:/€|\beur\b|евро/i,USD:/\$|\busd\b/i,GBP:/£|\bgbp\b/i,CZK:/\bczk\b|kč|крон/i}
 if(Object.entries(units).some(([k,r])=>k!==currency&&r.test(raw))){
    if(mode==='offer')$('fee').value=''
    throw Error('Currency mismatch. Enter the amount in '+currency+' manually. No exchange rate was applied.')
 }
 let count=0
 for(const [k,v] of Object.entries(fields)){
  if(v===null||v===undefined||v===''||(mode==='goals'&&v<0)||!$(k)||k==='conflict')continue
  $(k).value=v
  count++
 }
 if(mode==='offer'){
   if(!$('title').value)$('title').value='New offer'
   if($('kind').value!=='family'&&fields.conflict&&fields.start&&fields.end)$('lost').value=Math.max(0,mins(fields.end)-mins(fields.start))
   else $('lost').value=0
 }
 return count?'Draft filled. Check all fields. Missing values may keep defaults.':'No reliable match. Fill in the form below.'
}
function parse(mode){
 const s=$('note').value.toLowerCase().replace(/(?<![:\d])(\d{1,3})[ ,\u00a0](?=\d{3}\b)/g,'$1')
 if(!s.trim())throw Error('Enter a note first.')
 const fields={}
 if(mode==='offer'){
    const times=s.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g)||[]
    const names=[/\bmon(day)?\b|понед/,/\btue(sday)?\b|вторн/,/\bwed(nesday)?\b|среду|среда/,/\bthu(rsday)?\b|четвер/,/\bfri(day)?\b|пятниц/,/\bsat(urday)?\b|суббот/,/\bsun(day)?\b|воскрес/]
    const dow=names.findIndex(r=>r.test(s))
    fields.date=s.match(/\d{4}-\d\d-\d\d/)?.[0]||(/tomorrow|завтра/.test(s)?plus(day,1):dow<0?null:plus(day,(dow-new Date(day+'T00:00Z').getUTCDay()+8)%7))
    fields.start=times[0]?.padStart(5,'0');fields.end=times[1]?.padStart(5,'0')
    fields.fee=s.match(/(?:€|\$|£|eur|czk|usd|gbp)\s*(-?\d+)/)?.[1]||s.match(/(-?\d+)\s*(?:eur|€|\$|£|евро|czk|kč|usd|gbp)/)?.[1]
    fields.conflict=/promis|обещ|conflict|instead of/.test(s)
    fields.kind=Number(fields.fee)>0||/shift|работ|freelance|client|job|paid/.test(s)?'work':/study|course|курс|уч[её]б/.test(s)?'learning':/family|семь/.test(s)?'family':/rest|отдых/.test(s)?'rest':'work'
 }else{
    fields.income=s.match(/(?:€|\$|£|eur|czk|usd|gbp)\s*(\d+)/)?.[1]||s.match(/(\d+)\s*(?:€|eur|евро|czk|kč|usd|gbp)/)?.[1]
    fields.family=s.match(/(\d+)\s*(?:h\w*|час[а-я]*)\s*(?:with |с )?(?:family|семь)/)?.[1]
    fields.work=s.match(/(\d+)\s*(?:h\w*|час[а-я]*)\s*(?:work|работ)/)?.[1]
    fields.learning=s.match(/(\d+)\s*(?:h\w*|час[а-я]*)\s*(?:study|learning|уч[её]б)/)?.[1]
 }
 $('agent').textContent=fill(mode,fields)
}
function preview(){
  const why=['income','family time','learning','rest','time cost','the threshold for taking extra work']
 const x=proposal,o=lastOffer,p=state.profile
 let msg=x.limits.length?'Blocked by '+x.limits.join(', ')+'.':x.accept.family<p.family*60&&x.accept.family<x.skip.family?
   'Accepting leaves '+hours(x.accept.family)+' with family, below your '+p.family+' h minimum.':
   x.skip.income<p.income&&x.accept.income>x.skip.income?'Accepting closes '+cash(Math.min(o.fee,p.income-x.skip.income))+' of your income gap.':
   'This changes your cash by '+cash(o.fee)+' and uses '+hours(o.end-o.start)+'.'
 if(!x.limits.length){
    const ix=x.contributions.indexOf(x.advice?Math.max(...x.contributions):Math.min(...x.contributions))
    msg=(x.advice?'The strongest benefit is ':'The strongest trade-off is ')+why[ix]+'. '+msg
    if(o.lost)msg+=' '+cash(o.fee)+' for '+hours(o.lost)+' of family time.'
  }
  openBox(o.title,'<p class="hint">'+showDate(o.date)+' · '+clock(o.start)+'–'+clock(o.end)+' · '+esc(o.kind)+'</p><div class="'+(x.limits.length?'warnbox':'note')+'"><b>'+x.adviser+' suggests '+pick(x.advice).toLowerCase()+'</b><p>'+esc(msg)+'</p></div>'+
  futureRules(x)+comparison(x.skip,x.accept,'Pass',x.limits.length?'Blocked':'Accept')+
  '<p class="hint">Both options start from Reality. No future offers are assumed.</p>'+
  '<details><summary>Other advisers on the same facts</summary>'+Object.entries(x.choices).map(([name,v])=>'<div class="line row">'+name+' <b>'+pick(v)+'</b>'+(name!==x.adviser?button('switchOffer','Follow '+name,'link',name):'')+'</div>').join('')+'</details>'+
  '<div class="actions">'+(state.aiAvailable?button('review','Ask OpenClaw','dark'):'')+(state.demo&&state.aiAvailable?button('bkOffer','Try sandbox reservation'):'')+button('revise','Edit offer','link')+'</div>'+
  '<p class="hint">'+(state.aiAvailable?(state.lineages?.[x.adviser]?'This agent uses its inherited strategy and lessons with the numeric comparison. No vote, title, slot or calendar file.':'Ask OpenClaw shares the comparison, limits, votes and strategy. No title or calendar file.')+(state.demo?' A sandbox reservation also shares the offer title, date and time with local Ollama.':''):'Local rules only. OpenClaw requires the Windows AI kit.')+'</p><div id="agent"></div>'+
  '<div class="actions">'+(x.limits.length?'':button('accept','Record acceptance','primary'))+button('pass','Record pass')+'</div><p class="hint">Recording never sends a reply or books a calendar.</p>')
}
async function runAI(mode){
 const source=mode==='review'?lastOffer:$('note').value
 const box=$('agent')
 const formSignature=()=>JSON.stringify([...document.querySelectorAll('#body form input,#body form select')].map(x=>x.value))
 const initialFields=formSignature()
 box.innerHTML='<p>Opening a private OpenShell session… Closing this dialog discards the result. The local task will finish in the background.</p>'
 try{
   const {id}=await request('ai',{mode,source})
   observeJob(id)
   let r
   do{
    await new Promise(resolve=>setTimeout(resolve,1250))
    if(!modal.open||box!==$('agent'))return
    r=await request('status',id)
    if(!modal.open||box!==$('agent'))return
   }while(r.status==='running')
   if(r.status!=='ready')throw Error('No verified result. AI review stopped. Check local setup and retry.')
   const {draft,receipt}=r.result
   if(mode==='review'){
     lastAI=id
     box.innerHTML='<h3>OpenClaw · '+esc(draft.choice)+'</h3><p>Reason · '+esc(draft.reason)+'</p>'+proof(receipt)+
       '<p class="hint">Saving includes numeric outcomes, category, strategy and permission checks.</p>'+button('saveReceipt','Save receipt','link')+' '+button('draft','View reply draft','link',draft.choice)
   }else{
     if($('note').value!==source||initialFields!==formSignature())throw Error('Your input changed. Request a fresh review.')
     box.innerHTML='<p>'+esc(fill(mode,draft))+'</p>'+proof(receipt)
   }
 }catch(e){if(box.isConnected)box.textContent=e.message}
}
async function importFile(file,w,auto=false){
 if(file.size>1000000)throw Error('Choose a calendar under 1 MB.')
 const v=readBusyICS(await file.text(),w,Intl.DateTimeFormat().resolvedOptions().timeZone)
 const hash=JSON.stringify(v)
 if(auto&&hash===calendarHash)return
 if(auto&&(section==='Replay'||!calendarHandle||watchWeek!==w||modal.open||working))return
 if(!auto&&!confirm('Replace the busy snapshot for '+w+' with '+v.length+' blocks? Calendar titles are discarded.'))return false
 await change('calendar',{monday:w,blocks:v})
 calendarHash=hash
 toast('Calendar updated · '+v.length+' busy blocks')
 return true
}
function stopWatch(){clearInterval(watchTimer);calendarHandle=null;watchWeek='';calendarHash=''}
async function watch(){
 const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:'Calendar',accept:{'text/calendar':['.ics']}}]})
 const w=monday(day)
 if(!await importFile(await handle.getFile(),w))return
 watchWeek=w;calendarHandle=handle
 watchTimer=setInterval(async()=>{
   if(!calendarHandle||modal.open||working)return
   try{await importFile(await handle.getFile(),watchWeek,true)}
   catch(e){stopWatch();render();error(e)}
 },60000)
 render()
}
function submit(id){
 if(id==='goalsForm'){
  const p={}
  for(const k in state.defaults)p[k]=['focus','currency'].includes(k)?$(k).value:k==='cutoff'?mins($(k).value):Number($(k).value)
  return change('profile',p,'Today')
 }
 if(id==='offerForm'){
  lastOffer={title:$('title').value.trim(),date:$('date').value,start:mins($('start').value),end:mins($('end').value),
    kind:$('kind').value,fee:Number($('fee').value),lost:Number($('lost').value)}
  return request('preview',lastOffer).then(x=>{proposal=x;preview()})
 }
}
let inboxRows=[]
async function act(id,v,b){
 if(id.startsWith('season'))return seasonAction(id)
 if(id.startsWith('lg'))return lineageAction(id,v)
 if(id.startsWith('bk'))return bookingAction(id,v)
 if(id.startsWith('rp'))return replayAction(id,v,b)
 switch(id){
  case 'close':modal.close();break
  case 'default':if(confirm('Return to the strategy in your goals for future decisions?'))await change('follow',null);break
  case 'switchOffer':{
    if(!confirm('Follow '+v+' for this and future comparisons? Your choices, goals and permissions will stay the same.'))break
    state=await request('follow',v)
    proposal=await request('preview',lastOffer)
    render();preview()
    break
  }
  case 'leave':stopWatch();await change('leave_demo',null,'Today');bookingRun=lastOffer=proposal=lastAI=null;break
  case 'example':await change('example',null,'Today');break
  case 'adjustPreferences':rp={...(rp||freshReplay()),mode:'priorities',rules:defaultRules(),result:null,paths:null,events:null,input:null};section='Replay';render();document.querySelector('.priorityForm').scrollIntoView({block:'center'});break
  case 'clearPrefs':await change('preferences',null,'Goals');break
  case 'edit':edit();break
  case 'new':offerBox();break
  case 'sample':offerBox({title:'Saturday freelance project',date:plus(monday(day),5),start:600,end:1080,fee:350,kind:'work',lost:480});break
  case 'revise':offerBox(lastOffer);break
  case 'parse':parse(v);break
  case 'extract':await runAI(v);break
  case 'review':await runAI('review');break
  case 'draft':{
    const reply=v==='accept'?'Thank you for the offer. I would like to accept this time slot.':v==='pass'?'Thank you for thinking of me. I can’t commit to this slot. Could we consider another time?':'Could you clarify the commitment and timing before I decide?'
    const t=document.createElement('textarea');t.value=reply;t.readOnly=true;t.setAttribute('aria-label','Unsent reply template')
    b.after(t);b.remove();t.select();break
  }
  case 'saveReceipt':state=await request('record',lastAI);render();b.textContent='Saved locally';b.disabled=true;break
  case 'accept':case 'pass':{
    day=lastOffer.date
    await change('decision',{offer:lastOffer,take:id==='accept'},'Today')
    toast('Choice recorded. Nothing was sent.');break
  }
  case 'path':adviser(v);break
  case 'restoreGoal':adviser(state.profile.focus,true);break
  case 'defaultBack':await change('follow',null);break
  case 'confirmFollow':await change('follow',v);toast('Following '+v+' for new decisions.');break
  case 'history':modal.close();section='Decisions';render();break
  case 'detail':detail(Number(v));break
  case 'goEvolve':section='Evolution';render();break
  case 'evolve':await change('evolve',null,'Evolution');toast('New trial ready. Your adviser is unchanged.');break
  case 'import':$('ics').click();break
  case 'watch':await watch();break
  case 'stopWatch':stopWatch();render();break
  case 'clear':if(confirm('Remove this week’s imported busy blocks?')){stopWatch();await change('calendar',{monday:monday(day),blocks:[]})}break
  case 'export':{
    const file=await request('export')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
    a.download='LifeBranch-private-'+day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);break
  }
  case 'erase':openBox('Erase the local journal?','<p>All saved goals, calendar snapshots, choices and receipts in this journal will be removed. Exported files are not affected.</p>'+input('confirm','Type ERASE to confirm','','text')+'<div class="actions">'+button('doErase','Erase journal','danger')+button('close','Cancel')+'</div>');break
  case 'doErase':await change('erase',$('confirm').value,'Today');stopWatch();bookingRun=lastOffer=proposal=lastAI=null;inboxRows=[];break
  case 'inbox':{
    const result=await request('inbox')
    inboxRows=result.rows
    openBox('Telegram inbox','<p>'+ (result.online?'Online':'Offline')+' · Confirm a fixed slot before recording. Use the first available time from each command.</p>'+
      inboxRows.map(([date,s,e,d,fee],k)=>'<div class="line">'+button('useRow',date+' · '+clock(s)+'–'+clock(s+d)+' · '+cash(fee),'',k)+'</div>').join('')+button('clearInbox','Clear server inbox','link'))
    break
  }
  case 'useRow':{
    const [date,s,e,d,fee]=inboxRows[Number(v)]
    offerBox({title:'Telegram offer',date,start:s,end:s+d,fee,kind:'work',lost:0});break
  }
  case 'clearInbox':await change('clear_inbox',null);inboxRows=[];break
 }
}
async function guard(fn){
 if(working)return
 working=true
 try{if($('err'))$('err').textContent='';await fn()}catch(e){error(e)}
 finally{working=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.action==='close'){modal.close();return}
 if(b.dataset.go&&state&&state.profile&&!working){section=b.dataset.go;render();window.scrollTo(0,0)}
 if(b.dataset.action)guard(()=>act(b.dataset.action,b.dataset.value,b))
})
document.addEventListener('submit',e=>{e.preventDefault();guard(()=>submit(e.target.id))})
document.addEventListener('change',e=>{
 if(e.target.id==='day'&&e.target.value)guard(async()=>{
  const prior=day
  try{day=e.target.value;state=await request('read');render()}catch(e){day=prior;render();throw e}
 })
 if(e.target.id==='ics'&&e.target.files[0])guard(async()=>{stopWatch();await importFile(e.target.files[0],monday(day))})
})
request('read').then(data=>{state=data;render();if(state.pending)observeJob(state.pending)}).catch(e=>{app.textContent=e.message})
