// The personal diary has its own schema, rendering and lifecycle.
;(()=>{
 const telegramEnabled=false
 const linked=telegramEnabled&&/^#mine-[0-9a-f]{48}$/.test(location.hash)
 if(linked){
   try{sessionStorage.setItem('lifebranch.inbox',location.hash.slice(6))}catch{}
   history.replaceState(null,'','#mine')
 }
 const M=weeklyModel(),{names,axes,need}=M
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
 const localDay=new Date()
 const iso=new Date(+localDay-localDay.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const KEY='lifebranch.week.1',JOB=KEY+'.job'
 const pane=$('mine'),setup=$('meProfile'),offer=$('meOffer'),block=$('meBlock')
 const fmt=n=>String(n).padStart(2,'0')
 const time=n=>fmt(Math.floor(n/60))+':'+fmt(n%60)
 const interval=([a,b])=>time(a)+'–'+time(b)
 const duration=m=>(m<0?'−':'')+([Math.floor(Math.abs(m)/60)+'h',Math.abs(m)%60+'m'].filter(x=>x[0]!=='0').join(' ')||'0m')
 const dateLabel=(date,opts={weekday:'short',day:'numeric',month:'short'})=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{...opts,timeZone:'UTC'})
 const text=(id,t)=>$(id).textContent=t
 const input=(form,n)=>form.elements.namedItem(n)
 const val=(form,n)=>input(form,n).value
 const minute=(form,n)=>{const [h,m]=val(form,n).split(':').map(Number);return h*60+m}
 const area=(id,visible)=>$(id).hidden=!visible
 const busy=()=>index!==state.weeks.length-1
 let state=null,index=0,day=0,editing=-1,view=null,chosen=1,dirty=false,job=null,poll=0,report=''
 const week=()=>state.weeks[index]
 const date=d=>M.plus(state.profile.start,index*7+d)
 const cash=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:state.profile.currency,maximumFractionDigits:0}).format(n)
 const sign=n=>(n>0?'+':'')+n
 const dc=n=>(n>0?'+':'')+cash(n)
 const dt=n=>(n>0?'+':'')+duration(n)
 const clone=x=>JSON.parse(JSON.stringify(x))
 function node(tag,parent,content,cls){
   const el=document.createElement(tag)
   if(content!=null)el.textContent=content
   if(cls)el.className=cls
   parent.append(el)
   return el
 }
 function action(el,label,fn,cls='meLink'){
   const b=node('button',el,label,cls)
   b.type='button';b.onclick=fn
   return b
 }
 function table(id,head,rows){
   const el=$(id);el.replaceChildren()
   const tr=node('tr',node('thead',el))
   head.forEach(label=>node('th',tr,label))
   const body=node('tbody',el)
   return rows.map(values=>{
     const row=node('tr',body)
     for(const v of values)node('td',row,v)
     return row
   })
 }
 function err(message,form=false){
   text('meFormError',form?message:'')
   text('meError',form?'':message)
   area('meError',!form&&!!message)
   if(message&&!form)$('meError').focus()
 }
 const persistent=location.protocol==='file:'
 const canStore=persistent||!!accessKey
 let saved=null,draft=false,profileEdit=false
 const storage=()=>persistent?localStorage:sessionStorage
 const notice=message=>text('meStorageNotice',message)
 const discardDraft=()=>!draft||confirm('Discard the unfinished offer?')
 $('meRemember').checked=false
 $('meRemember').parentElement.hidden=!canStore
 if(accessKey)text('meStorageText','Keep through reloads in this tab')
 function stale(){
   $('meRemember').checked=false
   dirty=!!state
   notice('Saved data changed in another tab. Automatic saving stopped. Save a separate file before reloading.')
 }
 if(persistent)addEventListener('storage',e=>{
   if((e.key===KEY||e.key===null)&&e.newValue!==saved)stale()
 })
 function remember(){
   if(!canStore||!$('meRemember').checked)return
   try{
     if(storage().getItem(KEY)!==saved)return stale()
     const raw=JSON.stringify(state)
     storage().setItem(KEY,raw)
     saved=raw
     dirty=false
     if(job)storage().setItem(JOB,job.id)
     else storage().removeItem(JOB)
     notice('')
   }catch{
     $('meRemember').checked=false
     dirty=true
     notice('Storage is unavailable or full. An older copy may remain. Save a file and check browser storage.')
   }
 }
 function clearSaved(){
   $('meRemember').checked=false
   if(!canStore)return
   try{
     if(storage().getItem(KEY)!==saved)return stale()
     storage().removeItem(KEY)
     saved=null
     storage().removeItem(JOB)
     notice('')
   }catch{notice('Could not delete the saved copy. Clear browser storage to remove it before reloading.')}
 }
 function resetJob(){
   clearTimeout(poll);job=null
   text('meStatus','');$('meReview').disabled=false
   $('meBlend').value='-1'
 }
 function commit(s,next=s.weeks.length-1,preserve=false){
   const result=M.simulate(s,next)
   resetJob()
   state=s;index=next;view=result;dirty=true;profileEdit=false
   text('meStart','Continue my week')
   err('');remember();render()
   if(!preserve)resetOffer()
 }
 function revise(fn,inForm=false,preserve=true){
   if(busy())return
   try{
     const s=clone(state)
     fn(s.weeks[index])
     commit(s,index,preserve)
   }catch(error){
     const conflict=error.message?.startsWith('Reality conflict in week ')
     err(conflict?error.message:'That change cannot be applied. Check the time limits, accepted offers and existing commitments.',inForm)
   }
 }
 function enter(){
   if(pending)return
   stop();story.hide()
   document.body.classList.add('personal')
   pane.hidden=false
   area('meDesk',!!state&&!profileEdit);area('meSetup',!state||profileEdit);area('meSettings',!!state&&!profileEdit)
   area('meSave',!!state);area('meForget',!!state)
   if(state&&!profileEdit)render()
   window.scrollTo(0,0)
 }
 function exitMine(){
   pane.hidden=true
   document.body.classList.remove('personal')
   story.show()
 }
 $('meBack').onclick=exitMine
 for(const id of ['meOpen','meStart'])$(id).onclick=enter
 $('meAlex').onclick=()=>openChoice()
 $('homeBtn').addEventListener('click',()=>{pane.hidden=true;document.body.classList.remove('personal')},true)
 window.addEventListener('beforeunload',event=>{if(dirty||draft||profileEdit){event.preventDefault();event.returnValue=true}})
 text('meZone','Times use '+zone+'. Windows must end on the same day.')
 input(setup,'start').value=iso
 const sliders=axes.map((name,i)=>{
   const label=node('label',$('meWeights'),name)
   const output=node('span',label)
   const control=node('input',label)
   control.type='range';control.min=0;control.max=10;control.value=[6,5,4,3,4][i]
   control.oninput=()=>{output.textContent=control.value;syncRange(control)}
   control.oninput()
   return control
 })
 $('meCompare').replaceChildren(...names.slice(1).map((v,i)=>new Option(v,String(i+1))))
 $('meBlend').replaceChildren(new Option('Keep my original weights','-1'),...names.slice(1,6).map((v,i)=>new Option(v,String(i))))
 function setupMode(editingProfile){
   profileEdit=editingProfile
   area('meSample',!profileEdit);area('meDismiss',profileEdit)
   text('meCreate',profileEdit?'Recalculate all weeks':'Create my week →')
   input(setup,'start').disabled=profileEdit
   input(setup,'currency').disabled=profileEdit
 }
 $('meSettings').onclick=()=>{
   if(!discardDraft())return
   resetOffer()
   setupMode(true)
   const p=state.profile
   for(const k of ['start','currency','balance','income','costs','reserve','rate'])input(setup,k).value=p[k]
   ;['from','to','weekend','until'].forEach((k,i)=>input(setup,k).value=time(p.windows.flat()[i]))
   sliders.forEach((x,i)=>{x.value=p.weights[i];x.oninput()})
   text('meZone','Times use '+p.zone+'. Changes recalculate all weeks, including archived weeks.')
   enter()
 }
 $('meDismiss').onclick=()=>{setupMode(false);err('');enter()}
 setup.onsubmit=e=>{
   e.preventDefault()
   const p={start:val(setup,'start'),zone,currency:val(setup,'currency'),windows:[[minute(setup,'from'),minute(setup,'to')],[minute(setup,'weekend'),minute(setup,'until')]],weights:sliders.map(x=>+x.value)}
   for(const k of ['balance','income','costs','reserve','rate'])p[k]=+val(setup,k)
   try{
     need(p.windows.every(([a,b])=>b>a),'End times must be later than start times.')
     if(profileEdit)p.zone=state.profile.zone
     const s=M.validate({version:1,profile:p,weeks:profileEdit?state.weeks:[M.empty()]})
     if(profileEdit){
       M.simulate(s)
       if(!confirm('Recalculate every week with these settings? This also changes historical results.'))return
     }
     if(e.submitter===$('meSample'))s.weeks[0]=M.sample(p)
     day=0;chosen=1;commit(s);setupMode(false)
     window.scrollTo(0,0)
   }catch(e){err(e.message)}
 }
 offer.oninput=()=>{draft=true}
 offer.onkeydown=e=>{
   if(e.key==='Enter'&&e.target.tagName==='INPUT'){
     e.preventDefault()
     text('meFormError','Choose I accepted or I passed to record this decision.')
   }
 }
 function resetOffer(){
   editing=-1;draft=false
   text('meDecision','What did you decide?')
   text('meFormError','')
   offer.reset();setDay(day)
   text('meFormTitle','A new decision');area('meCancel',false)
 }
 function setDay(d){
   day=d
   input(offer,'day').value=d
   const [lo,hi]=M.span(state.profile,index*7+day)
   input(offer,'start').value=time(lo);input(offer,'end').value=time(hi)
   input(block,'from').value=time(lo);input(block,'to').value=time(Math.min(lo+60,hi))
   showDays()
 }
 input(offer,'day').onchange=()=>setDay(+val(offer,'day'))
 $('meCancel').onclick=resetOffer
 function edit(o,i){
   if(!discardDraft())return
   editing=i;draft=true
   text('meDecision',(i<0?'Incoming':'Recorded')+' decision · '+(o.chosen?'Accepted':'Passed'))
   setDay(o.day)
   for(const k of ['title','length','cash','career','social','health'])input(offer,k).value=o[k]
   for(const k of ['start','end'])input(offer,k).value=time(o[k])
   text('meFormTitle',i<0?'Preview incoming offer':'Edit decision '+(i+1))
   area('meCancel',true);offer.scrollIntoView({block:'center'});input(offer,'title').focus({preventScroll:true})
 }
 offer.onsubmit=e=>{
   e.preventDefault()
   const o={title:val(offer,'title').trim(),day:+val(offer,'day'),start:minute(offer,'start'),end:minute(offer,'end'),chosen:e.submitter?.value==='yes'}
   for(const k of ['length','cash','career','social','health'])o[k]=+val(offer,k)
   if(!o.title||o.end-o.start<o.length)return err('Give the offer a label and enough time before its deadline.',true)
   const draft=clone(state)
   if(editing<0)draft.weeks[index].offers.push(o)
   else draft.weeks[index].offers[editing]=o
   try{commit(draft)}
   catch(error){err(error.message,true);return}
   $('meLedger').scrollIntoView({block:'nearest'})
 }
 block.onsubmit=e=>{
   e.preventDefault()
   const a=minute(block,'from'),b=minute(block,'to')
   if(b<=a)return err('Busy time must end after it starts.')
   revise(w=>w.blocks.push([day,a,b]))
 }
 $('meImport').onclick=()=>$('meCalendar').click()
 const fileText=async (f,mb=1)=>{need(f&&f.size<=mb*1000000,'Choose a file up to '+mb+' MB.');return f.text()}
 $('meCalendar').onchange=async e=>{
   const f=e.target.files[0],base=state,n=index;e.target.value=''
   if(!f)return
   try{
     const raw=await fileText(f)
     if(state!==base||n!==index||busy()||profileEdit)return
     const slots=readBusyICS(raw,date(0),state.profile.zone)
     need(slots.length,'No busy time found for this week. Your previous blocks are unchanged.')
     if(week().busy.length&&!confirm('Replace the existing calendar import for this week?'))return
     revise(w=>w.busy=slots)
   }catch(error){err(error.message)}
 }
 $('meClearICS').onclick=()=>revise(w=>w.busy=[])
 function showDays(){
   const w=week(),free=view.runs[0].free
   const el=$('meDays');el.replaceChildren()
   for(let d=0;d<7;d++){
     const [lo,hi]=M.span(state.profile,index*7+d)
     const btn=action(el,'',()=>{if(!draft)setDay(d);else{day=d;showDays();const [a,b]=M.span(state.profile,index*7+d);input(block,'from').value=time(a);input(block,'to').value=time(Math.min(a+60,b))}},'slotDay')
     btn.setAttribute('aria-pressed',String(day===d))
     node('span',btn,dateLabel(date(d),{weekday:'short',day:'numeric'}))
     const track=node('div',btn,null,'slotTrack')
     const draw=([a,b],cls)=>{
       const bar=node('span',track,null,cls)
       bar.style.left=(100*(a-lo)/(hi-lo))+'%';bar.style.width=(100*(b-a)/(hi-lo))+'%'
     }
     view.slots[d].forEach(t=>draw(t,'slotFree'))
     view.runs[0].rows.forEach((r,k)=>{if(r.start!==undefined&&w.offers[k].day===d)draw([r.start,r.end],'slotTaken')})
     node('span',btn,duration(M.total([free[d]])))
   }
   text('meDayDetail',dateLabel(date(day))+' · '+(free[day].map(interval).join(', ')||'No free time')+' · '+state.profile.zone)
   text('meBusySummary',w.busy.length+' calendar blocks · '+w.blocks.length+' manual. Choose a day to inspect it.')
   area('meClearICS',!!w.busy.length)
   $('meBlocks').replaceChildren()
   w.blocks.forEach(([d,a,b],i)=>{
     if(d===day)action($('meBlocks'),'Remove '+interval([a,b]),()=>revise(x=>x.blocks.splice(i,1)))
   })
 }
 function describe(delta){
   return [dc(delta[0]),dt(delta[1]),...delta.slice(2).map((x,i)=>sign(x)+' '+axes[i+2].toLowerCase())].join(' · ')
 }
 function compare(){
   const w=week(),r=view.runs[0],b=view.runs[chosen]
   $('meCompare').value=chosen
   text('meCompareText',names[chosen]+' vs Reality this week · '+describe(M.change(b.week,r.week)))
   const pick=row=>row.start===undefined?row.reason:interval([row.start,row.end])
   const rows=table('meLedger',['Decision','Terms','Reality',names[chosen],''],w.offers.map((o,i)=>[(i+1)+'. '+o.title,dateLabel(date(o.day))+' · '+duration(o.length)+' · '+dc(o.cash),pick(r.rows[i]),pick(b.rows[i]),'']))
   if(!rows.length)text('meCompareText','Record your first decision to see where the paths diverge.')
   rows.forEach((row,i)=>{
     if((r.rows[i].start===undefined)!==(b.rows[i].start===undefined))row.classList.add('different')
     if(!busy()){
       action(row.lastChild,'Edit',()=>edit(w.offers[i],i)).setAttribute('aria-label','Edit decision '+(i+1)+' · '+w.offers[i].title)
       action(row.lastChild,'Delete',()=>{if(discardDraft()&&confirm('Delete this offer and replay the week?'))revise(v=>v.offers.splice(i,1),false,false)}).setAttribute('aria-label','Delete decision '+(i+1)+' · '+w.offers[i].title)
     }
   })
   drawPaths()
 }
 $('meCompare').onchange=()=>{chosen=+$('meCompare').value;compare()}
 function drawPaths(){
   const w=week(),el=$('meTree');el.replaceChildren()
   if(!w.offers.length)return
   const frames=storyFrames({branches:view.runs.map(r=>({trace:r.rows.map(x=>[x.reason])})),events:w.offers})
   const groups=frames.at(-1).leaves
   const height=groups.length*40+14
   const plot=node('div',el,null,'mePlot')
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('viewBox','0 0 480 '+height)
   svg.setAttribute('preserveAspectRatio','none')
   svg.setAttribute('aria-hidden','true')
   plot.append(svg);plot.style.height=height+'px'
   const labels=node('div',el,null,'meNames'),pos=new Map()
   groups.forEach((g,i)=>{
     pos.set(g,[478,i*40+27])
     const list=g.ids.map(j=>names[j]).join(', ')
     const label=action(labels,g.ids.length===1?list:g.ids.length+' paths',()=>{
       chosen=g.ids.find(j=>j>0)||1;compare()
     },g.ids.includes(0)?'meReal':g.ids.includes(chosen)?'meChosen':'')
     label.title=list;label.setAttribute('aria-label',list)
     if(g.ids.length===1&&g.ids[0]===0)label.disabled=true
   })
   for(let j=frames.length-2;j>0;j--){
     const f=frames[j]
     pos.set(f.node,[j*445/(frames.length-1),(pos.get(f.yes)[1]+pos.get(f.no)[1])/2])
   }
   for(const [g,[x,y]] of pos){
     const [a,b]=pos.get(g.parent)||[2,height/2],k=Math.min(36,(x-a)/2)
     const path=document.createElementNS(svg.namespaceURI,'path')
     path.setAttribute('d','M'+a+' '+b+' C'+(a+k)+' '+b+' '+(a+k)+' '+y+' '+(a+k*2)+' '+y+' H'+x)
     path.setAttribute('fill','none')
     path.setAttribute('stroke',g.ids.includes(0)?'#0071e3':g.ids.includes(chosen)?'#09866d':'#b7bfcc')
     path.setAttribute('stroke-width',g.ids.includes(0)||g.ids.includes(chosen)?3:2)
     path.setAttribute('vector-effect','non-scaling-stroke')
     svg.append(path)
   }
   const shared=groups.filter(g=>g.ids.length>1).map(g=>g.ids.map(i=>names[i]).join(', '))
   if(shared.length)node('small',el,'Same decisions · '+shared.join(' / '))
 }
 function render(){
   const draftDay=draft?val(offer,'day'):null
   const w=week(),p=state.profile,{runs,leader,insight}=view,r=runs[0],locked=busy()
   area('meDesk',true);area('meSetup',false);area('meSettings',!locked);area('meSave',true);area('meForget',true)
   text('meDates',dateLabel(date(0))+' – '+dateLabel(date(6))+' · '+date(6).slice(0,4))
   text('meHeading','Week '+(index+1))
   $('meWeek').replaceChildren(...state.weeks.map((_,i)=>new Option('Week '+(i+1)+(i===state.weeks.length-1?' · Current':''),String(i))))
   $('meWeek').value=index
   input(offer,'day').replaceChildren(...Array.from({length:7},(_,i)=>new Option(dateLabel(date(i)),String(i))))
   input(offer,'day').value=draftDay??day
   for(const id of ['meOffer','meBlocksPanel','meCoach','meImport'])area(id,!locked)
   for(const id of ['meNext','meAdvance'])area(id,!locked&&state.weeks.length<52)
   area('meEnd',!locked&&state.weeks.length===52)
   area('meCoach',!locked&&state.weeks.length<52)
   area('meHistory',locked);area('meArchiveNote',locked)
   area('meInbox',!!accessKey&&telegramEnabled&&!locked);area('meAgent',!!accessKey);area('meOffline',!accessKey)
   text('meCashLabelText','Pay (+) or cost (−) · '+p.currency)
   const stats=$('meStats');stats.replaceChildren()
   for(const [title,v] of [['Reality · cash',cash(r.values[0])],['Free time left',duration(r.week[1])],['Accepted',r.rows.filter(x=>x.start!==undefined).length+' of '+r.rows.length],['Longest free block',duration(Math.max(0,...r.free.flat().map(([a,b])=>b-a)))] ]){
     const box=node('div',stats);node('small',box,title);node('strong',box,v)
   }
   showDays();compare()
   table('meRules',['Rule',...axes],runs.slice(1).map((b,j)=>[names[j+1],...b.weights]))
   const summary=runs.map((b,j)=>[names[j],cash(b.values[0]),dc(b.week[0]),duration(b.week[1]),...b.week.slice(2)])
   const headings=['Path','Closing cash','Net change','Free time',...axes.slice(2)]
   const tableRows=table('meResults',headings,summary)
   tableRows[0].classList.add('baseline')
   if(r.rows.length)tableRows[leader].classList.add('different')
   const winners=runs.flatMap((b,j)=>b.score===runs[leader].score?[names[j]]:[])
   const overview=!r.rows.length?'Record a decision to start comparing paths.':winners.length>1?'Tied on your priorities · '+winners.join(', '):names[leader]+' leads on your priorities. '+(leader?'Compared with Reality · '+describe(M.change(runs[leader].week,r.week)):'')
   text('meReportText',overview)
   const what=$('meInsight');what.replaceChildren()
   if(insight){
     const a=w.offers[insight.j]
     node('h3',what,'What if you had '+(a.chosen?'passed on ':'accepted ')+a.title+'?')
     node('p',what,describe(insight.delta))
     node('small',what,'Best single change in hindsight. Later decisions stay the same when they fit.'+(insight.displaced.length?' Displaced offers · '+insight.displaced.map(j=>w.offers[j].title).join(', '):''))
   }else if(w.offers.length)node('p',what,'No feasible single change scored higher under your priorities.')
   report=['LifeBranch · '+$('meDates').textContent,overview,insight?'Change decision #'+(insight.j+1)+' · '+describe(insight.delta)+' · Displaced decisions '+(insight.displaced.map(j=>j+1).join(', ')||'none'):what.textContent,headings.join(' | '),...summary.map(row=>row.join(' | ')),'Estimates based on entered decisions only.'].join('\n')
   text('meGuide',w.guide<0?'My rule follows your original priorities this week.':'My rule blends your priorities with '+names[w.guide+1]+' this week.')
   if(accessKey){
     text('mePayload',JSON.stringify(M.packet(state),null,1))
     $('meReview').disabled=!w.offers.length||!!job
   }
 }
 $('meWeek').onchange=()=>{
   if(!discardDraft()){$('meWeek').value=index;return}
   index=+$('meWeek').value;day=0;view=M.simulate(state,index);err('');render();resetOffer()
 }
 function advance(){
   if(busy()||state.weeks.length>=52)return
   const guide=+$('meBlend').value
   if(!discardDraft()||!confirm((week().offers.length?'':'This week is empty. ')+'Archive this week and carry each balance forward? Past weeks become read only. '+(guide<0?'Keep your own rule.':'Blend with '+names[guide+1]+'.')+' Import next week’s calendar separately.'))return
   const s=clone(state);s.weeks.push(M.empty(guide));day=0;commit(s)
   $('meMessages').replaceChildren();window.scrollTo(0,0)
 }
 $('meNext').onclick=$('meAdvance').onclick=advance
 function download(name,content,type){
   const url=URL.createObjectURL(new Blob([content],{type}))
   const link=document.createElement('a');link.href=url;link.download=name;link.click()
   setTimeout(()=>URL.revokeObjectURL(url),20000)
 }
 $('meDownload').onclick=()=>download('LifeBranch-report-'+date(0)+'.txt',report,'text/plain')
 $('meSave').onclick=()=>{download('LifeBranch-private.json',JSON.stringify(state),'application/json');notice('Check your downloads for the private file. Changes stay in this tab until you close it.')}
 $('meRemember').onchange=()=>{
   if($('meRemember').checked)remember()
   else{clearSaved();dirty=true}
 }
 $('meLoad').onclick=()=>$('meOpenFile').click()
 $('meOpenFile').onchange=async e=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   try{
     const s=JSON.parse(await fileText(f,6))
     M.simulate(s)
     if(state&&!confirm('Replace the current profile and history with this file?'))return
     clearSaved();day=0;chosen=1;commit(s);setupMode(false);dirty=false;window.scrollTo(0,0)
     $('meMessages').replaceChildren()
   }catch{err('Invalid or incompatible file. Your current week was not changed.')}
 }
 $('meForget').onclick=()=>{
   if(!confirm('Remove this profile and all weeks from this browser? Downloaded files are not affected.'))return
   clearSaved();resetJob();setupMode(false);draft=false
   text('meZone','Times use '+zone+'. Windows must end on the same day.')
   state=null;view=null;dirty=false;report='';day=0;chosen=1
   text('meStart','Simulate my life');setup.reset();sliders.forEach((x,i)=>{x.value=[6,5,4,3,4][i];x.oninput()})
   input(setup,'start').value=iso
   offer.reset();block.reset();err('')
   for(const id of ['meMessages','meTree','meDays','meLedger','meResults','meStats','meRules','meInsight','meReportText','mePayload','meBlocks','meCompareText','meDayDetail','meDates','meBusySummary','meGuide','meWeek'])$(id).replaceChildren()
   enter()
 }
 async function api(endpoint,id,data){
   const response=await fetch(endpoint,{method:'POST',headers:{...(endpoint==='/inbox'?{'X-Inbox':sessionStorage.getItem('lifebranch.inbox')||''}:{}),'X-LifeBranch':accessKey,'X-Run':id,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
   if(!response.ok)throw Error('Local service unavailable')
   return response
 }
 const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('')
 function stopped(){
   resetJob();remember()
   text('meStatus','No verified rule. The local service may be busy or unavailable. You can retry. No plans changed.')
 }
 async function checkJob(current){
   if(current!==job)return
   try{
     const response=await api('/week-status',current.id,{})
     if(current!==job)return
     if(response.status===202){
       text('meStatus','Review in progress · keep the local server running. Editing this week discards the recommendation.')
       poll=setTimeout(()=>checkJob(current),2000)
       return
     }
     const v=await response.json()
     if(current!==job)return
     const scores=M.ranking(current.packet)
     need(JSON.stringify(scores)===JSON.stringify(v.scores)&&JSON.stringify(v.blocked)==='[true,true,true]')
     need(Array.isArray(v.votes)&&v.votes.length===2&&v.votes[0]!==v.votes[1]&&v.methods.length===2)
     v.votes.forEach((vote,i)=>{
       M.number(vote,-1,4)
       need(vote===-1?v.methods[i]==='invalid':['session','retry'].includes(v.methods[i]))
     })
     const winner=v.votes.filter(x=>x>=0).sort((a,b)=>scores[b]-scores[a])[0]
     need(v.pick===(scores[winner]>0?winner:-1))
     let advice='Keep your own priorities.'
     if(v.pick>=0){
       const test=clone(state),w=test.weeks.at(-1)
       w.guide=v.pick
       const blended=M.simulate(test).runs[6]
       w.guide=-1
       const original=M.simulate(test).runs[6]
       const ahead=blended.score>Math.max(original.score,M.simulate(test).runs[0].score)
       advice=names[v.pick+1]+' blend vs your original rule · '+describe(M.change(blended.week,original.week))+'. '+(ahead?'Suggested blend · '+names[v.pick+1]+'. Select it below to use it.':'This blend did not beat both Reality and your original rule. Keep your priorities.')
     }
     const explain=v.votes.map((n,i)=>(i?'Critic':'Analyst')+' · '+(n<0?'No vote':names[n+1]+' ('+v.methods[i]+')')).join('. ')
     const selection=$('meBlend').value
     resetJob();remember();$('meBlend').value=selection
     text('meStatus',explain+'. OpenShell denied 3/3 file operations. '+advice+' Agents see directions only. The local replay checks actual amounts.')
   }catch{if(current===job)stopped()}
 }
 $('meReview').onclick=async()=>{
   if(!accessKey||busy()||job||!week().offers.length||profileEdit)return
   const current=job={id:id(),packet:M.packet(state)}
   $('meReview').disabled=true
   text('meStatus','Starting local review…')
   try{await api('/week-review',current.id,current.packet);if(current===job){remember();checkJob(current)}}
   catch{if(current===job)stopped()}
 }
 $('mePurge').onclick=async()=>{
   if(!confirm('Clear all offers held in server memory? This keeps decisions already entered.'))return
   try{await api('/inbox',id(),{clear:true});text('meMessages','Server inbox cleared.')}
   catch{err('Open the paired link from the local server to clear the inbox.')}
 }
 $('meCheckInbox').onclick=async()=>{
   const out=$('meMessages'),base=state,n=index
   try{
     const answer=await (await api('/inbox',id(),{start:date(0)})).json()
     if(base!==state||index!==n)return
     out.replaceChildren()
     let count=0
     for(const [stamp,start,end,length,cashValue,career,social,health,chosen] of answer.rows){
       const d=Array.from({length:7},(_,i)=>date(i)).indexOf(stamp)
       if(d<0||end>=1440)continue
       const item={title:'Telegram offer',day:d,start,end,length,cash:cashValue,career,social,health,chosen}
       action(out,stamp+' · '+interval([start,end])+' · '+duration(length)+' · '+dc(cashValue)+' · '+(chosen?'Accept':'Pass'),()=>{
         if(n===index&&!busy())edit(item,-1)
       })
       count++
     }
     node('p',out,!answer.online?'Bot is waiting for Telegram.':count?'Review each item before confirming. Repeated imports create new offers.':'No offers for this week.')
   }catch{out.textContent='Reopen the private link printed by the server with --telegram.'}
 }
 let restored=false
 try{
   const raw=saved=canStore?storage().getItem(KEY):null
   if(raw&&raw.length<=6000000){
     const s=JSON.parse(raw),result=M.simulate(s)
     state=s;index=s.weeks.length-1;view=result;restored=true
     $('meRemember').checked=true
     const key=storage().getItem(JOB)
     if(accessKey&&key&&/^[a-f0-9]{16}$/.test(key)){
       job={id:key,packet:M.packet(s)};checkJob(job)
     }
   }
 }catch{}
 if(restored){render();resetOffer();text('meStart','Continue my week')}
 if(location.hash==='#mine')enter()
})()
