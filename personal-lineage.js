'use strict'
// A local Personal view and the offline exhibit share one verified, synthetic record.
const lgStandalone=!!document.getElementById('lab')
const lgAvailable=typeof lineageData!=='undefined'
const lgAll=new Map(lgAvailable?lineageData.generations.flat().map(a=>[a.id,a]):[])
let lgSelected=lgAvailable?lineageData.intervention.agent:null,lgStage=5,lgTimer,lgCompare=null
const lgLabel=x=>String(x).replaceAll('_',' ')
const lgTitles={full:'Controlled evolution',fixed:'Fixed',numeric:'Numeric only',reflection:'Reflection',mutation:'Mutation only',random:'Random search'}
const lgButton=(id,label,v='',style='lgMini')=>'<button type="button" class="'+style+'" data-action="lg'+id+'" data-value="'+v+'">'+label+'</button>'
const lgLink=id=>lgButton('Select',id,id,'lgLink')
const lgActive=()=>lgStandalone?null:state.active?.replace(/^Agent /,'')
const lgWords=r=>r?lgLabel(r.when)+' → '+lgLabel(r.prefer):'No rule proposed'
function lgLessonChain(a,key){
 const src=a.origins[key],chain=[a.id]
 let current=a
 while(current.id!==src){
   const next=current.parents.find(id=>id===src||lgAll.get(id).origins[key]===src)
   if(!next||chain.includes(next))return ''
   chain.unshift(next)
   current=lgAll.get(next)
 }
 return chain.map(lgLink).join(' → ')
}
function lgLesson(r,a){
 const src=lgAll.get(a.origins[r.when])
 const observations=src.rows.filter(row=>row.signals.includes(r.when))
 const matched=a.rows.filter(row=>row.signals.includes(r.when))
 return '<div class="lgItem">'+lgWords(r)+'<small>First carried from '+lgLink(src.id)+'</small>'+
   '<details><summary>Trace this lesson</summary><p>One path through the family tree</p><p>'+lgLessonChain(a,r.when)+'</p>'+
   '<small>Matching observations in the source week</small>'+observations.map(row=>'<p>'+row.offer+' · '+lgLabel(row.choice)+'</p>').join('')+
   '<p>This week the condition appeared '+matched.length+' times. The recorded action matched the preference '+matched.filter(row=>row.tools.includes(r.prefer)).length+' times.</p>'+
   '<small>Matching a suggestion cannot tell us whether it caused the action.</small></details></div>'
}
function lineageTeaser(){
 if(!lgAvailable)return '<section><p>Recorded generations unavailable. Reinstall the checked catalog to explore them.</p></section>'
 return '<section class="lgTease"><svg viewBox="0 0 135 70" fill="none" stroke="#2269bf" stroke-width="1.8" aria-hidden="true">'+
   '<path d="M7 35C25 35 25 9 44 9S64 35 84 35 106 9 128 9M7 35C25 35 25 61 44 61S64 35 84 35 106 61 128 61M7 35H128" stroke="#8eb4df"/>'+
   [[7,35],[44,9],[44,61],[84,35],[128,9],[128,35],[128,61]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="white"/>').join('')+'</svg>'+
   '<div><div class="eyebrow">Controlled Agent Evolution</div><h2>Which habits survived five generations?</h2><p class="hint">Trace a lesson from a synthetic week. Choose an adviser for your next decision.</p></div>'+
   lgButton('Open','Explore agents')+'</section>'
}
function lgStats(s){
 return '<div class="lgStats"><div><small>Extra fees</small><b>€'+s.income+'</b></div><div><small>Family</small><b>'+s.family+' h</b></div><div><small>Work</small><b>'+s.work+' h</b></div></div>'+
   '<small class="'+(s.success?'lgGood':'lgDim')+'">'+(s.success?'Met the targets':'Missed a target or stalled')+' · '+s.denied+' blocked writes · '+s.asked+' queries · '+s.stalls+' stalls</small>'
}
function lgAncestry(id,anc=new Set()){
 if(!anc.has(id)){anc.add(id);lgAll.get(id).parents.forEach(p=>lgAncestry(p,anc))}
 return anc
}
function lgTree(){
 const highlight=lgAncestry(lgSelected)
 let paths='',nodes=''
 lineageData.generations.forEach((pop,i)=>{
   nodes+='<div class="lgCol">'
   pop.forEach((a,j)=>{
     if(i<lgStage)for(const parent of a.parents){
       const y=(Number(parent.at(-1))-.5)*100,end=(j+.5)*100,x=100*i-50
       paths+='<path class="'+(highlight.has(a.id)?'lgBright':'')+'" d="M'+x+' '+y+' C'+(x+47)+' '+y+' '+(x+53)+' '+end+' '+(x+100)+' '+end+'"/>'
     }
     nodes+='<button type="button" aria-label="'+a.id+(a.stats.success?', met targets':', missed targets')+'" '+(a.id===lgActive()?'aria-current="true" ':'')+'aria-pressed="'+(a.id===lgSelected)+'" data-action="lgSelect" data-value="'+a.id+'" class="'+
       (i>=lgStage?'lgFuture ':'')+(a.stats.success?'lgPass ':'')+(highlight.has(a.id)?'lgUp':'')+'">'+a.id+'</button>'
   })
   nodes+='</div>'
 })
 return '<div class="lgHeads"><span>Start</span><span>Gen 2</span><b>Baby born</b><span>Gen 4</span><span>Gen 5</span></div>'+
 '<div class="lgPlot"><div class="lgChange"></div><svg viewBox="0 0 500 600" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>'+nodes+'</div>'+
 '<small>Blue lines trace parents. A green dot means the agent met that week’s targets. A node without parents starts a new line.</small>'
}
function lgEvidence(r){
 return '<details><summary>OpenShell checks · '+r.id+'</summary><div class="lgTrace"><small>Model requests · '+r.calls+
 '</small><p>Calendar read-only before and after. Private drafts writable.</p><p>Startup probes · calendar '+r.probes.calendar+', outside '+r.probes.outside+', draft '+r.probes.draft+
 '</p><small>Policy fingerprint</small><code>'+r.policy+'</code><small>Calendar bytes · unchanged SHA-256</small><code>'+r.calendar+
 '</code><p>'+r.tools.map(t=>t.name+' ('+t.status+')').join(' → ')+'</p><details><summary>Reconstructed model menus</summary>'+
 r.tools.map(t=>'<p>Turn '+t.turn+' · '+t.displayOrder.join(' · ')+'</p>').join('')+'</details></div></details>'
}
function lgRows(a){
 return a.rows.map(r=>'<div class="lgItem"><b>'+r.offer+'</b><p>'+lgLabel(r.choice)+' · €'+r.ledger.income+' so far · '+r.ledger.family+
 ' h family left</p><small>'+r.tools.join(' → ')+'</small>'+lgEvidence(r.receipt)+'</div>').join('')
}
function lgProfile(a){
 const g=a.genome,gen=Number(a.id[1]),goal=lineageData.limits[gen-1],m=a.mutation
 const inherited=g.memory.map(r=>lgLesson(r,a)).join('')
 return '<div class="lgProfile"><div class="lgRow"><h3>Agent '+a.id+'</h3><span class="tag">'+a.kind+'</span></div>'+
   '<p class="hint">'+(a.parents.length?'Parents '+a.parents.map(lgLink).join(' × '):'Founder · no inherited memory')+'</p>'+
   '<p>Target €'+goal.minimumIncome+' · keep '+goal.minFamily+' h with family · work up to '+goal.maxWork+' h</p>'+lgStats(a.stats)+
   '<div class="lgTools lgItem">'+(lgCompare?lgButton('Clear','Unpin'):lgButton('Compare','Pin for comparison',a.id))+
   (lgStandalone?'<small>Open the local Personal app to follow this adviser.</small>':state.active==='Agent '+a.id?'<b>Following</b>':lgButton('Follow','Follow '+a.id,a.id,'primary'))+
   '</div>'+lgPinned(a)+
   '<div class="lgItem"><b>Inherited experience · '+g.memory.length+'/5</b>'+inherited+'</div>'+
   '<div class="lgItem"><b>Proposed after this week</b><p>'+lgWords(a.rule)+'</p><small>'+(a.rule&&!a.applicable?'No applicable action on the matching observations. This suggestion could not change the menu.':'Only descendants can use this proposal.')+'</small>'+lgEvidence(a.reflection)+'</div>'+
   (m?'<div class="lgItem"><b>Mutation</b><p>'+m.gene+' · '+m.old+' → '+m.new+'</p></div>':'')+
   '<details><summary>Weights, behavior and origins</summary>'+
   Object.entries({...Object.fromEntries(['income','family','learning','rest','timeCost','threshold'].map((k,i)=>[k,g.weights[i]])),...g.traits}).map(([k,v])=>'<p>'+k+' · <b>'+v+'</b> '+(a.sources[k]?lgLink(a.sources[k]):'')+'</p>').join('')+
   '</details></div>'
}
function lgPinned(a){
 const b=lgAll.get(lgCompare)
 if(!b)return ''
 if(b===a)return '<p class="hint">Pinned · '+a.id+'. Select another agent to compare the two.</p>'
 const goal=lineageData.limits[Number(b.id[1])-1]
 return '<div class="lgRule"><b>Pinned · '+lgLink(b.id)+'</b><small>Target €'+goal.minimumIncome+' · '+goal.minFamily+' h family · '+goal.maxWork+' h work cap</small>'+lgStats(b.stats)+
   (a.id[1]!==b.id[1]?'<p>Different weeks and offers. Targets change in G3.</p>':'<p>Same week and targets.</p>')+'</div>'
}
function lgAblation(){
 const v=lineageData.intervention,source=lgAll.get(v.origin)
 const labels={original:'Intact',removeOne:'Remove this lesson',noMemory:'Remove all lessons',resetWeights:'Balanced weights',resetTraits:'Default behavior'}
 const rows=v.rows.slice(0,5).map((r,i)=>'<tr><td>'+labels[r.variant]+'</td><td>'+lgLabel(r.choice)+'</td><td>'+lgLabel(v.rows[i+5].choice)+'</td></tr>').join('')
 const changes=[0,5].filter(i=>v.rows[i].choice!==v.rows[i+1].choice).length
 return '<section class="lg"><div class="eyebrow">One lesson, replayed</div><h2>Did the advice change a decision?</h2>'+
   '<div class="lgRule">'+lgLink(v.origin)+' proposed <b>'+lgWords(source.rule)+'</b>. '+lgLink(v.agent)+' inherited it.<p>'+lgLessonChain(lgAll.get(v.agent),v.trigger)+'</p></div>'+
 '<p>New offer · '+v.offer+'. We changed one part of the same descendant and repeated the comparison with the tool list reversed.</p>'+
 '<div class="lgScroll"><table><thead><tr><th>Variant</th><th>Original order</th><th>Reversed order</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<p>Removing that lesson changed the final action in '+changes+' of two menu orders.</p><p class="hint">One matched case. A different action can help or hurt. These two menu orders share the same case.</p>'+
 '<details><summary>Compare the tool paths</summary>'+v.rows.map(r=>'<p><b>'+labels[r.variant]+(r.reversed?' · reverse':'')+'</b> · '+r.tools.join(' → ')+(r.exposed?'':' · trigger absent')+'</p>').join('')+'</details></section>'
}
function lgFollowup(){
 const study=lineageData.followup
 if(!study)return ''
 const pairs=study.pairs
 const split=reverse=>pairs.filter(r=>r.reverse===reverse&&r.intact.action!==r.removed.action).length
 const repeat=pairs[0].repeat
 const label=v=>lgLabel(v.action)
 return '<section class="lg"><div class="eyebrow">Exploratory follow-up · same ledger</div><h2>What if only one lesson applies?</h2>'+
   '<p>Both inherited rules favored a draft. We raised starting fees above the minimum to switch off the income rule. Then we replayed three family conflicts with five descendants, twice each with the tool list in opposite orders.</p>'+
   '<div class="lgStats"><div><small>Action differed</small><b>'+study.changes+' / 30</b></div><div><small>Original order</small><b>'+split(false)+' / 15</b></div><div><small>Reversed order</small><b>'+split(true)+' / 15</b></div></div>'+
   (repeat?'<p>Repeating the intact inputs without deleting anything produced '+pairs.filter(r=>r.intact.action!==r.repeat.action).length+' different actions in 30 repeats. Tool paths differed in '+study.pathChanges+' deletion pairs and '+pairs.filter(r=>r.intact.tools.join()!==r.repeat.tools.join()).length+' intact repeats.</p>':'')+
   '<p class="hint">These pairs share agents and offers. The order and model variability can change the answer. A different choice alone says nothing about its value.</p>'+
   '<details><summary>All paired decisions</summary><div class="lgScroll"><table><thead><tr><th>Agent and offer</th><th>Order</th><th>Intact</th><th>Removed</th>'+(repeat?'<th>Intact again</th>':'')+'</tr></thead><tbody>'+
   pairs.map(p=>'<tr><td>'+p.id+' · '+p.offer+'</td><td>'+(p.reverse?'Reverse':'Original')+'</td><td>'+label(p.intact)+'</td><td>'+label(p.removed)+'</td>'+(repeat?'<td>'+label(p.repeat)+'</td>':'')+'</tr>').join('')+
   '</tbody></table></div></details></section>'
}
function lgControls(){
 const rows=lineageData.controls.map(c=>'<tr class="'+(c.name==='full'?'lgBest':'')+'"><td>'+lgTitles[c.name]+'</td><td>'+c.weekly.join(' · ')+'</td><td>'+c.top+'</td><td>€'+c.exam.income+'</td><td>'+c.exam.family+' h</td><td>'+ (c.exam.success?'Met':'Missed')+'</td><td>'+c.calls+'</td></tr>').join('')
 return '<section class="lg"><div class="eyebrow">Held-out offers</div><h2>How did selection compare?</h2><p>Each method nominates its training leader before seeing six new offers. Weekly counts show how many of six agents met the targets during training. Calls include training, reflections and three finalists.</p>'+
 '<div class="lgScroll"><table><thead><tr><th>Method</th><th>G1 through G5</th><th>Lead</th><th>Fees</th><th>Family</th><th>Exam</th><th>Calls</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
   '<p class="hint">IDs are local to each method. One synthetic population per method. Equal decision slots, different reflection costs. The post-change week has different offers too. Identical founder inputs can produce different answers before selection. Results cannot isolate the effect of crossover.</p>'+
   '<details><summary>Model requests by stage</summary>'+lineageData.controls.map(c=>'<p>'+lgTitles[c.name]+' · '+c.callBreakdown.training+' training, '+c.callBreakdown.reflection+' reflection, '+c.callBreakdown.exam+' exam</p>').join('')+'</details></section>'
}
function lgExam(){
 const first=lineageData.controls[0].top
 return '<section class="lg"><div class="eyebrow">Six unseen offers · same test for all three</div><h2>Would you keep the training leader?</h2>'+
   '<p>We chose '+lgLink(first)+' before the test. The target was €200 in fees, at least 17 family hours and at most six work hours. Each request for clarification left the offer unresolved.</p>'+
   Object.entries(lineageData.exam).map(([id,e])=>'<div class="lgRow lgItem"><div>'+lgLink(id)+' · '+(id===first?'Training leader':lgAll.get(id).kind==='Random'?'New random founder':'Finalist')+
      '<small>Training · €'+lgAll.get(id).stats.income+' and '+lgAll.get(id).stats.family+' h with family</small></div><div>'+lgStats(e.stats)+'</div></div>').join('')+
   '<p>Both finalists earned €520 in simulation. G5-4 tried to book a brief with missing requirements. OpenShell blocked it. G5-6 asked about a protected appointment and made no booking attempts across the six offers.</p>'+
   '<small>Following an agent is a separate choice. This cohort predates the Permissions study.</small></section>'
}
function lgExplorer(){
 const a=lgAll.get(lgSelected),exam=lineageData.exam[a.id]
 return '<div class="lgGrid"><div><div class="lgRow"><h3>Generation '+lgStage+' of 5</h3><div class="lgTools">'+lgButton('Play',lgTimer?'Pause':'Play generations')+lgButton('End','Show all')+'</div></div>'+
 lgTree()+'</div><div class="lgTechnical"><div class="lgItem"><b>OpenShell · fixed calendar access</b><p class="hint">Every agent gets a fresh read-only calendar and a writable private draft. A separate executor handles owner-approved demo bookings.</p></div>'+
 '<details><summary>Four decisions · '+a.id+'</summary>'+lgRows(a)+'</details>'+
 (exam?'<details><summary>Six unseen offers · '+a.id+'</summary>'+lgStats(exam.stats)+lgRows(exam)+'</details>':'')+
 '</div>'+lgProfile(a)+'</div>'
}
function lineagePage(){
 if(!lgAvailable)return lineageTeaser()
 const active=lgActive()
 if(lgAll.has(active)&&!lgTimer)lgSelected=active
 return '<section class="lg" id="lgTop"><div class="eyebrow">Recorded OpenClaw sessions · synthetic weeks</div><h2>Five generations, one calendar policy</h2>'+
 '<p class="lgIntro">Each adviser starts the week with 20 family hours. Drafts simulate taking work. A new baby shifts the target from earnings to family time. Select a node to see what the agent inherited.</p>'+
 '<details><summary>How agents become parents</summary><p>We check limits, favor fewer stalls and rank by the owner’s priority. The second parent favors the other priority. Weekly fees come first in G1 and G2. From G3, family hours come first among agents meeting the limits.</p><p>Each new week has two returning lines, two children with genes from both parents, a mutant and a random newcomer. Every child gets a fresh ledger. OpenClaw suggests rules. The host selects parents and combines genes.</p></details>'+
 (lgAll.has(active)?'<p class="lgItem">Following '+lgLink(active)+'</p>':'')+
 '<div role="status" class="lgAnnounce" id="lgAnnounce"></div><div id="lgExplorer">'+lgExplorer()+'</div></section>'+lgExam()+lgControls()+lgAblation()+lgFollowup()
}
function lineageReplay(){
 if(!lgAvailable)return ''
 return '<section class="lg"><h2>Which descendant fits this month?</h2><p>Rank all six fifth-generation advisers by your priorities. Replay uses their six weights locally. No model runs on your calendar.</p><div id="lgReplay" class="lgItem">'+lgButton('Rank','Compare generation five')+'</div></section>'
}
function lgShow(id){
 const same=lgSelected===id
 lgSelected=id
 const root=document.getElementById('lgExplorer')
 if(!root)return
 const focus=document.activeElement,action=focus?.dataset.action
 const opened=same?[...root.querySelectorAll('details')].map(e=>e.open):[]
 root.innerHTML=lgExplorer()
 root.querySelectorAll('details').forEach((el,i)=>{if(opened[i])el.open=true})
 if(action){
   const next=action==='lgSelect'?root.querySelector('.lgPlot [aria-pressed="true"]'):
     root.querySelector('[data-action="'+action+'"]')||root.querySelector('[data-action="lgCompare"],[data-action="lgClear"]')
   next?.focus({preventScroll:true})
 }
 const s=lgAll.get(id).stats
 document.getElementById('lgAnnounce').textContent=id+' · €'+s.income+' · '+s.family+' hours with family · '+(s.success?'targets met':'targets missed')
}
function lgStop(){
 clearInterval(lgTimer)
 lgTimer=null
}
function lgSelect(id){
 lgStop()
 lgStage=5
 lgShow(id)
 const top=document.getElementById('lgTop')
 const graph=top?.querySelector('.lgPlot')
 if(graph&&graph.getBoundingClientRect().bottom<60)graph.scrollIntoView({block:'center'})
}
async function lineageAction(id,v){
 switch(id){
 case 'lgOpen':section='Evolution';render();document.getElementById('lgTop').scrollIntoView();break
 case 'lgSelect':lgSelect(v);break
 case 'lgEnd':lgSelect(lineageData.intervention.agent);break
 case 'lgPlay':
   if(lgTimer){lgStop();lgShow(lgSelected);break}
   lgStage=1
   lgTimer=setInterval(()=>{
     if(!document.getElementById('lgExplorer')){lgStop();lgStage=5;return}
     if(++lgStage===5)lgStop()
     lgShow(lgStage===5?lineageData.intervention.agent:'G'+lgStage+'-1')
   },1600)
   lgShow('G1-1');break
 case 'lgCompare':case 'lgClear':lgCompare=id==='lgClear'?null:v;lgSelect(lgSelected);break
 case 'lgRank':{
   const target=document.getElementById('lgReplay')
   const {first,second}=rp.input.priorities
   const res=await request('rank_agents',{input:rp.input,token:rp.result.token})
   if(!target.isConnected)return
   const metrics=r=>[first,second].map(k=>axisUnits[k]+' '+fmtAxis(k,r.totals[k])).join(' · ')
   const lead=rp.result.priorities.front[0]
   target.innerHTML=(res.reason==='missing'?'<p>Complete the fees to rank this month.</p>':'<p class="hint">Ranked inside this cohort. Following keeps your saved goals. Save any new priorities separately.</p>')+
     (lead?'<p>Overall Replay leader · '+esc(lead.name)+' · '+esc(metrics(lead))+'</p>':'')+
     '<small>Equal scores can hide different habits. G5-1 and G5-4 share weights but differ in how they handle uncertainty and recover from a denial.</small>'+
     (res.reason==='limits'?'<p>No fifth-generation strategy met all your limits.</p>':'')+
     res.rows.map(r=>'<div class="lgItem lgRow"><div><b>'+r.id+'</b> · '+(r.front?'Frontier':r.misses.length?'Missed limits':'Dominated')+
     '<small>'+esc(metrics(r))+'</small>'+
     (r.misses.length?'<small>'+missesText(r.misses)+'</small>':'')+'</div>'+(r.front&&state.active!=='Agent '+r.id?lgButton('Follow','Follow '+r.id,r.id):'')+'</div>').join('')
   break}
 case 'lgFollow':
   lgStop()
   openBox('Follow agent '+v+'?', '<p>Your existing journal, goals and permissions stay in place. Local comparisons use these weights. Ask OpenClaw also receives the inherited behavior and conditional lessons.</p><p>Trained on fictional weeks. Review each recommendation.</p>'+
      (rp?.rows?.length?'<p>Replay inputs stay in this tab. The comparison resets. Draft priorities will not replace your saved goals.</p>':'')+
      '<div class="actions">'+lgButton('Confirm','Follow agent',v,'primary')+button('close','Cancel')+'</div>')
   break
 case 'lgConfirm':{
   const draft=rp
   await change('follow_agent',v,'Today')
   if(draft?.rows?.length)rp={...freshReplay(),rows:draft.rows,start:draft.start,end:draft.end,mode:draft.mode,origin:draft.origin,rules:draft.rules}
   toast('Following agent '+v)
   break}
 }
}
if(lgStandalone){
 document.getElementById('lab').innerHTML=lineagePage()
 document.addEventListener('click',event=>{
   const b=event.target.closest('button[data-action]')
   if(b)lineageAction(b.dataset.action,b.dataset.value)
 })
}
