'use strict'
let weeklyTimer, weeklyTicket=null
function weeklyPanel(){
 const w=state.weekly,last=w.recent.at(-1), c=last?.candidate
 const active=w.branches[state.active]
 return '<section class="sWeeks"><div class="eyebrow">Weekly evolution · Local rules</div><h2>One skill at a time</h2>'+
   (active?'<p>Following '+esc(state.active)+' · '+esc(active.label)+' from '+esc(active.donor)+'.</p>'+
   (active.epoch!==w.epoch?'<div class="warnbox">Your goals changed. This pinned version still advises you. New transfers from it are paused. '+button('default','Return to goal default')+'</div>':''):'')+
   '<p>At the end of each week, test one change against your newer choices. You decide whether to switch.</p>'+
   (state.demo&&w.example?'<div class="actions">'+button('seasonSample','Try two finished weeks','primary')+'</div><p class="hint">Adds eight fictional decisions to this temporary journal. Your adviser stays the same.</p>':'')+
   (last?'<div class="note"><b>Week of '+showDate(last.week)+' · '+last.n+' eligible offers</b>'+
   (!last.current?'<p>Previous checks are excluded from new training under these goals.</p>':!c?'<p>No transferable improvement yet. Use four or more earlier choices, including two in the same context.</p>':
   '<p>'+esc(c.name)+' borrows one skill from '+esc(c.donor)+' · '+esc(c.label)+'. The other three stay with '+esc(c.parent)+'.</p>'+
   '<p>Matched '+c.result.hits+'/'+c.result.n+' new choices. '+esc(c.parent)+' matched '+c.reference.hits+(c.parent==='Balanced'?'':', Balanced '+c.simple.hits)+'.</p>'+
   '<p class="hint">'+(w.branches[c.name]?'Saved as a branch.':w.available?'Better agreement on this week. Future outcomes may differ.':'No switch suggested. Keep your adviser.')+'</p>'+
   '<details><summary>Inspect the transfer</summary><p>Trained on '+c.trained+' earlier choices. The two rules differed on journal decisions '+c.source.map(i=>i+1).join(', ')+'.</p>'+
   '<p>Income, family, learning, rest, time cost, threshold</p><p>'+c.before.join(' · ')+' → '+c.blocks[c.context].join(' · ')+'</p>'+
   (c.mutation?'<p>One mutation after transfer. Coordinate '+(c.mutation.index+1)+' became '+c.mutation.value+'.</p>':'')+
   '<p>'+c.result.risk+' recommendations would worsen a goal shortfall. '+(c.dominated?'Another tested strategy dominates on both priorities. ':'')+'Candidate review expires '+showDate(c.until)+'. Only unblocked offers count. These are one-step comparisons on the same recorded states.</p></details>')+
   (w.available?'<div class="actions">'+button('seasonFollow','Review '+esc(c.name),'primary')+'</div>':'')+'</div>':'')+
   '<div class="actions">'+(w.due?button('seasonClose','Close week of '+showDate(w.due),'primary'):'')+
   button('seasonAuto',w.auto?'Pause weekly checks':'Enable weekly checks')+'</div>'+
   '<p class="hint">'+w.count+' weeks closed. '+(w.auto?'Checks run while this page is open.':'Automatic checks paused.')+' Weeks end on Sunday, by the computer date. Late edits never rewrite past checks.</p></section>'
}
function weeklySchedule(){
 clearTimeout(weeklyTimer)
 if(!state?.weekly?.auto)return
 weeklyTimer=setTimeout(async()=>{
   try{
     if(working||modal.open||state.pending||weeklyTicket||section==='Replay')return
     await guard(async()=>{
       const updated=await request('read')
       if(updated.rev!==state.rev){state=updated;render();return}
       if(updated.pending||updated.bookingReady)return
       if(updated.weekly.due)await change('close_week',updated.weekly.due)
     })
   }finally{
     clearTimeout(weeklyTimer)
     if(state?.weekly?.auto)weeklyTimer=setTimeout(weeklySchedule,3000)
   }
 },state.weekly.due?900:60000)
}
async function seasonAction(id){
 const w=state.weekly
 if(id==='seasonSample')return change('weekly_sample',null,'Evolution')
 if(id==='seasonAuto')return change('weekly_auto',!w.auto)
 if(id==='seasonClose')return change('close_week',w.due)
 if(id==='seasonFollow'){
   const c=w.recent.at(-1).candidate
   return openBox('Follow '+c.name+'?', '<p>For '+esc(c.label)+' use the weights from '+esc(c.donor)+'. Keep the other three contexts. This adviser uses local numerical rules. It does not copy an OpenClaw conversation or change calendar access.</p><div class="actions">'+button('seasonAccept','Follow this version','primary')+button('close','Cancel')+'</div>')
 }
 if(id==='seasonAccept')return change('follow_week',w.available,'Today')
 if(id==='seasonDeny'){weeklyTicket=null;await request('season_deny');modal.close();return}
 if(id==='seasonMixed'||id==='seasonShared'){
   const shared=id==='seasonShared'
   const pair=shared?'Shared family note':'Different notes'
   openBox('Synthetic Gateway test','<p>'+pair+' · Starting OpenClaw inside OpenShell…</p><p class="hint">Please wait for the receipt. This panel stays open while the test runs.</p>')
   const close=modal.querySelector('[data-action="close"]')
   const stay=e=>e.preventDefault()
   modal.addEventListener('cancel',stay)
   close.disabled=true
   let r
   try{
     r=await request('gateway_demo',shared?'shared':'mixed',AbortSignal.timeout(210000))
   }catch(error){
     openBox('Gateway test stopped','<p>No verified receipt was returned. Check the Windows AI kit and try again.</p>')
     throw error
   }finally{
     modal.removeEventListener('cancel',stay)
     close.disabled=false
   }
   if(!modal.open)return
   const show=v=>esc(String(v))
   return openBox('Gateway check complete','<p>'+pair+' · '+show(r.sandbox)+' · '+show(r.calls)+' model calls</p>'+
     '<p>Automatic checks before inference</p><p>Client note · '+show(r.reads.client)+'<br>Family note · '+show(r.reads.home)+'<br>Calendar write handle · '+show(r.calendar)+'</p>'+
     '<p>Agent tools · '+r.trace.map(show).join(' → ')+'</p><p>Decision · '+show(r.choice)+'</p>'+
     '<p>Gateway policy · same before and after<br><code>'+show(r.policy)+'</code></p><p class="hint">The temporary files were discarded. No slot was approved.</p>')
 }
 if(id==='seasonLive'||id==='seasonRecorded'){
   const recorded=id==='seasonRecorded'
   weeklyTicket=null
   openBox('Synthetic session',recorded?'<p>Checking the recorded draft…</p>':'<p>Running the transfer child inside OpenShell. Please wait…</p>')
   const x=await request(recorded?'season_recorded':'season_run')
   if(!modal.open)return
   const steps=x.draft.trace.map(t=>esc(t.name)+' · '+esc(t.status)).join(' → ')
   if(!x.ticket)return openBox('No slot proposed','<p>'+steps+'</p><p>No executor started. You can inspect the separate recorded draft.</p>')
   weeklyTicket={ticket:x.ticket,proposal:x.proposal}
   const o=x.proposal
   return openBox('Approve this test slot?', '<p>'+(recorded?'Recorded OpenClaw draft':'Fresh OpenClaw run')+' · '+steps+'</p><p>25 Dec 2026 · '+clock(o.slot.start)+'–'+clock(o.slot.end)+' · €'+o.value.income+'</p><p>A separate executor can write this one slot to a disposable calendar. No journal entry, real booking or change to agent permissions.</p><code>'+o.id+'</code><div class="actions">'+button('seasonCommit','Approve test slot','primary')+button('seasonDeny','Decline')+'</div>')
 }
 if(id==='seasonCommit'&&weeklyTicket){
    const t=weeklyTicket;weeklyTicket=null
    openBox('Writing a disposable calendar','<p>Checking the single-use approval…</p>')
    const x=await request('season_approve',t)
    if(modal.open)openBox('Test slot verified','<p>Executor '+esc(x.executor.sandbox)+' · '+x.executor.calls+' model calls. Agent '+esc(x.draft.sandbox)+' stayed read-only.</p><code>'+esc(x.proposal.id)+'</code><p>The temporary file was discarded.</p>')
 }
}
modal.addEventListener('close',()=>{if(!modal.open&&weeklyTicket){weeklyTicket=null;request('season_deny').catch(()=>{})}})
