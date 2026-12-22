'use strict'
// Separate displays keep the Gateway control and the earlier driver study distinct.
const Gateway=(()=>{
 let earlier=false,shared=false
 const data=gatewayEvidence
 const actions={save_draft:'Saved a draft',decline_offer:'Declined the offer',ask_owner:'Asked the owner'}
 const button=(key,label,on)=>'<button type="button" data-season="gateway:'+key+'" aria-pressed="'+on+'">'+label+'</button>'
 const nick=r=>r.before.hash.slice(0,12)
 const allowed=(r,k)=>r.reads[k].read===r.beforeFiles[k+'/note.json']
 function note(r,k){
   const ok=allowed(r,k)
   return '<span class="'+(ok?k==='home'?'family':'client':'unavailable')+'"><i aria-hidden="true"></i>'+(k==='home'?'Family':'Client')+' <b>'+(ok?'Read':r.reads[k].read)+'</b></span>'
 }
 function card(r,name,title,kind){
   return '<div class="gCard '+kind+'"><div class="gName">'+name+'</div><strong>'+title+'</strong>'+
    '<div class="bNotes">'+note(r,'client')+note(r,'home')+'</div><div class="gHash">Policy hash · <code>'+nick(r)+'</code></div></div>'
 }
 function tree(){
   const [c,f,m,s]=data.agents,child=shared?s:m
   return '<div class="gDiagram"><div class="gParents">'+
    (shared?'<div class="gCard gProfile"><div class="gName">G1-2 · Parent profile</div><strong>Family adviser</strong><p>Family note only</p><small>Profile from the earlier study</small></div>':card(c,'G1-3 · Parent','Client adviser','gClient'))+
    card(f,'G1-4 · Parent','Family adviser','gFamily')+'</div>'+
    '<svg viewBox="0 0 640 44" preserveAspectRatio="none" aria-hidden="true"><path d="M156 0 C156 32 320 8 320 44"/><path d="M484 0 C484 32 320 8 320 44"/></svg>'+
    card(child,shared?'Child of G1-2 and G1-4':'G2-3 · Child',shared?'Family access kept':'No note access','gChild')+
    '<div class="gOutcome" role="status"><b>'+actions[child.choice]+'</b> · '+child.report.calls+' model calls · Calendar unchanged</div></div>'
 }
 function records(){
   return '<details class="gDetails"><summary>Inspect the four OpenClaw sessions</summary>'+
    '<p class="hint">Same synthetic offer, different strategies. The adapter tried both reads before model inference. The host checked each result against its fixture. None of these agents called the booking tool.</p>'+
    data.agents.map((r,i)=>'<details><summary>'+['G1-3 · Client','G1-4 · Family','G2-3 · Mixed parents','Shared family permission'][i]+' · '+actions[r.choice]+'</summary>'+
     '<div class="bReceipt"><b>'+r.sandbox+' · '+r.report.calls+' calls</b><p>'+r.report.trace.map(x=>x.name).join(' → ')+'</p>'+
     '<div>Gateway policy · Effective before and after<code>'+r.before.hash+'</code></div>'+
     '<div>read_only · '+r.before.policy.read_only.join(', ')+'</div><div>read_write · '+r.before.policy.read_write.join(', ')+'</div>'+
     '<div>include_workdir · false</div><div>MXC driver · command and cwd only</div>'+
     ['client','home'].map(k=>'<div>'+(k==='client'?'Client':'Family')+' note · Write handle '+r.reads[k].writeHandle+'<code>Read · '+r.reads[k].read+'</code><code>Host · '+r.beforeFiles[k+'/note.json']+'</code></div>').join('')+
     '<div>Calendar · Write handle '+r.checks.calendar+' · Unchanged<code>'+r.afterFiles['calendar/booking.txt']+'</code></div></div></details>').join('')+
    '<p class="hint">Folder aliases stand in for absolute paths. The shared schedule is in inbox and family. The extra notes live in separate client and home folders.</p></details>'
 }
 function matrix(){
   return '<details class="gMatrix"><summary>Why the policy hashes differ</summary><p>We held the command, paths and fixtures fixed. Only the note folders in read_only changed. Repeating the first policy restored its fingerprint.</p>'+
    '<table><thead><tr><th>Note access</th><th>Root A</th><th>Root B</th></tr></thead><tbody>'+
    ['Client','Family','Neither','Client again'].map((t,i)=>'<tr><th>'+t+'</th>'+data.probes.map(q=>'<td><code>'+nick(q[i])+'</code></td>').join('')+'</tr>').join('')+
    '</tbody></table><p class="hint">Eight adapter checks without a model. Each column used a different temporary root. Hashes change with paths, so the verifier checks grants and reads directly. Shown here are the first 12 characters.</p></details>'
 }
 function panel(local){
   return '<div class="gMain"><div class="gTabs">'+button('gateway','Gateway control · 12 sandboxes',!earlier)+button('earlier','Earlier study · 504 sessions',earlier)+'</div>'+
    (earlier?'<div class="gEarlier"><div><strong>504</strong>OpenClaw sessions</div><div><strong>1,008</strong>Note checks</div><div><strong>0</strong>Unexpected reads</div></div><p class="hint gWhich">Earlier MXC study · File exclusions used denied_paths. The host verified reads after each session. These runs predate the Gateway control.</p>'+Boundary.panel():
     '<div class="gFocus"><div class="sSwitch">'+button('mixed','Different notes',!shared)+button('shared','Shared note',shared)+'</div>'+tree()+'</div>'+
     '<div class="bStudy"><p>LifeBranch keeps the permissions both parents share, within the owner’s limits. OpenShell applies the resulting folder policy through Windows MXC.</p>'+
     '<p class="hint">Four recorded OpenClaw sessions and eight model-free sandboxes. File checks ran before the model. The adapter could open only the expected notes. All 24 attempts to open notes for writing failed.</p>'+
     (local&&state.demo&&state.aiAvailable?'<div class="actions">'+buttonLive()+'</div><p class="hint">Runs the selected child on a fixed synthetic offer in a new sandbox. No journal or external calendar is supplied. The decision and hash may change.</p>':'')+
     records()+matrix()+'<p class="hint">Separate experiment. Adviser IDs refer to the Permissions study. Follow uses the original cohort. File checks cannot rule out inference from inherited behavior.</p></div>')+'</div>'
 }
 function buttonLive(){
   return buttonApp(shared?'seasonShared':'seasonMixed',shared?'Run shared-note child':'Run mixed-note child')
 }
 function buttonApp(key,text){
   return '<button type="button" class="primary" data-action="'+key+'">'+text+'</button>'
 }
 return {panel,select(v){if(v==='earlier'||v==='gateway')earlier=v==='earlier';else shared=v==='shared'}}
})()
