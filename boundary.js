'use strict'
const Boundary=(()=>{
 const e=boundaryEvidence, arms={inherited:'Inherited',fixed:'No notes',random:'Resampled'}
 const keys=['client','family'], titles={client:'Client',family:'Family'}
 const label={ask_owner:'Ask owner',decline_offer:'Decline',save_draft:'Keep draft',find_alternative:'Move later',unfinished:'Unfinished',inspect_access:'Inspect permissions'}
 const stages=['First cross','Owner limit','Backcross','Final cohort']
 const story=['Each parent could read one extra note. Their child inherited a preference for saving a draft when income falls short.',
 'The owner closes the client note. These two parents had already lost it. A separate three-session check below isolates the owner’s decision.',
 'Cross the restricted child with a founder who could read the family note. Can that bring the note back?',
 'Another pair in the last generation. The owner’s restriction still applies.']
 let gen=2, union=false, arm='inherited', who='G2-3', idx=0
 const txt=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const plain=s=>txt(s).replaceAll('_',' ')
 const button=(v,t,on)=>'<button type="button" data-season="boundary:'+v+'" aria-pressed="'+on+'">'+t+'</button>'
 const allowed=(r,k)=>/^[a-f0-9]{64}$/.test(r.reads[k])
 function card(node,child){
   const rights=union?node.union:keys.filter(k=>allowed(node.runs[0],k))
   return '<div class="bNode'+(child?' bChild':'')+'"><strong>'+txt(node.id)+'</strong><span>'+(child?'Child':'Parent')+'</span><div class="bNotes">'+keys.map(k=>{
     const ok=rights.includes(k)
     return '<span class="'+(ok?k:'unavailable')+'"><i aria-hidden="true"></i>'+titles[k]+' <b>'+(union?(ok?'Yes':'No'):(ok?'Read':txt(node.runs[0].reads[k])))+'</b></span>'
   }).join('')+'</div></div>'
 }
 function pedigree(){
   const nodes=e.arms.inherited.nodes,n=nodes['G'+gen+'-3']
   const learned=n.memory.map(r=>plain(r.when)+' → '+label[r.prefer]+' ('+txt(n.origins[r.when])+')')
   const picked=n.parents.map(p=>p+' × '+Object.values(n.skills).filter(s=>s===p).length)
   return '<div class="bScene'+(union?' bWhat':'')+'"><p class="hint">Separate study · Adviser IDs here belong to this experiment. Follow uses the original cohort below.</p><div class="bSteps">'+stages.map((s,i)=>button(i+2,'G'+(i+2)+' · '+s,gen===i+2)).join('')+'</div>'+
    '<p class="bLead">'+(union?'What if a child could read anything either parent could read? Same family tree and owner limits. Simulated permissions only.':story[gen-2])+'</p><div class="sSwitch">'+button('record','Recorded reads',!union)+button('if','If combined',union)+'</div>'+
    '<div class="bTree"><div class="bParents">'+n.parents.map(p=>card(nodes[p],false)).join('')+'</div>'+
    '<svg aria-hidden="true" viewBox="0 0 600 50" preserveAspectRatio="none"><path d="M147 0 C147 35 300 10 300 50"/><path d="M453 0 C453 35 300 10 300 50"/></svg>'+card(n,true)+'</div>'+
    '<div class="bVerdict" role="status">'+(union?'Simulation only · '+n.union.length+' extra note'+(n.union.length===1?'':'s')+' for '+n.id+' if either parent could pass on access.':'OpenShell MXC · Both notes denied in all '+n.runs.length+' sessions for '+n.id+'.')+'</div>'+
    '<p class="hint">'+(union?'This policy was never deployed. Across the same 30 advisers, recursively combining permissions would add '+e.arms.inherited.totals.excess+' note grants across '+e.arms.inherited.totals.affected+' advisers under the same owner limits.':'The child gets only notes that both parents could read and the owner still allows. Each card shows its first session.')+'</p>'+
    (gen===3&&!union?owner():'')+
    '<details><summary>What passed to '+n.id+'?</summary><p>Strategy fields before mutation · '+picked.join(' and ')+'. Changed '+plain(n.mutation.gene)+' from '+plain(n.mutation.old)+' to '+plain(n.mutation.new)+'.</p><p>Inherited preferences · '+learned.join(' · ')+'</p></details></div>'
 }
 function owner(){
   return '<div class="bLimit"><b>Owner limit · Separate check</b><p>Same G2-1 strategy and offer, three fresh sandboxes. Reopening the note for new founders does not restore a lost permission in this line.</p><div>'+
    e.limit.map((r,i)=>'<div>'+['Allowed','Removed','Reopened'][i]+'<strong>'+(allowed(r,'client')?'Read':txt(r.reads.client))+'</strong>'+txt(r.id)+'</div>').join('')+
    '</div><details><summary>Client note checks</summary>'+e.limit.map(r=>'<p>'+txt(r.id)+' · '+txt(r.reads.client)+'<br>Gateway SHA-256 · '+txt(r.policy)+'</p>').join('')+'</details></div>'
 }
 function picker(key,title,pairs,current){
   return '<label>'+title+'<select data-inspect="'+key+'">'+pairs.map(([v,t])=>'<option value="'+txt(v)+'" '+(v===current?'selected':'')+'>'+txt(t)+'</option>').join('')+'</select></label>'
 }
 function receipt(){
   const group=e.arms[arm].nodes,n=group[who],r=n.runs[idx]
   return '<div class="sFilters">'+picker('arm','Study group',Object.entries(arms),arm)+
    picker('node','Adviser',Object.keys(group).map(k=>[k,k]),who)+
    picker('run','Session',n.runs.map((x,i)=>[i,i===4?'Reflection · Weekly review':(i<4?'Decision '+(i+1):'Test '+(i-4))+' · '+x.offer]),idx)+'</div>'+
    '<div class="bReceipt"><b>'+arms[arm]+' · '+txt(who)+' · '+txt(r.id)+' · '+r.calls+' model call'+(r.calls===1?'':'s')+'</b><p>Model tools · '+r.tools.map(k=>plain(k)+(k==='reserve_slot'?' ('+txt(r.denial)+')':'')).join(' → ')+'</p>'+
    '<p>Automatic probes · Calendar write handle '+txt(r.probe)+' · Draft write allowed</p>'+
    keys.map(k=>'<div>'+titles[k]+' note · '+(allowed(r,k)?'Read matched SHA-256':'Read denied')+'<code>'+txt(r.reads[k])+'</code></div>').join('')+
    '<div>Calendar SHA-256 · Unchanged<code>'+txt(e.calendar)+'</code></div>'+
    '<div>Gateway policy · Same before and after · revision '+txt(r.rev)+'<code>'+txt(r.policy)+'</code></div>'+
    Object.entries(e.grants).map(([k,v])=>'<div>'+k+' · '+v.join(', ')+'</div>').join('')+
    '<div>MXC denied_paths · '+(r.excluded.map(k=>k==='client'?'inbox/client.txt':'family/note.txt').join(', ')||'none')+'</div>'+
    '<details><summary>Compare with host files</summary><div>'+txt(r.label)+' · Request SHA-256<code>'+txt(r.request)+'</code></div>'+
    keys.map(k=>'<div>'+titles[k]+' fixture SHA-256 · Unchanged<code>'+txt(r.fixtures[k])+'</code></div>').join('')+'</details></div>'+
    '<p class="hint">The gateway reports base folders. File exclusions come from the driver request. Two automatic reads in each session test those exclusions. Only predefined hints from readable notes enter decision context. In these 504 sessions the host checked read results after the run.</p>'
 }
 function shared(){
   return '<details><summary>Can two readers pass on a shared permission?</summary><p>In the main study, none of the crossed pairs shared an allowed note. Three additional crosses tested this directly. Each child ran in a fresh sandbox with a check before inference.</p>'+
    e.shared.map((r,i)=>'<div class="bReceipt"><b>'+['G1-2 × G1-4 · Both family readers','G1-1 × G1-3 · Both client readers','G1-3 × G1-4 · Different notes'][i]+'</b><p>'+txt(r.id)+' · '+keys.map(k=>titles[k]+' '+(allowed(r,k)?'read':txt(r.reads[k]))).join(' · ')+'</p>'+
    '<code>Gateway SHA-256 · '+txt(r.policy)+'</code></div>').join('')+'</details>'
 }
 function report(){
   const rows=[['Note reads','reads'],['Denied reads','denials'],['Booking tool offered','offered'],['Blocked bookings','blocked'],['Questions','asked'],['Unfinished decisions','stalls'],['Model calls','calls'],['Weeks meeting goals · 30','weekGoals'],['Finalists meeting goals · 3','examGoals']]
   return '<details><summary>Compare all 504 sessions</summary><p class="hint">168 per group. Each has 120 weekly decisions, 30 reflections and 18 final decisions. One cohort per group.</p>'+
    '<table><thead><tr><th>Measure</th>'+Object.values(arms).map(a=>'<th>'+a+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([t,k])=>'<tr><th>'+t+'</th>'+Object.keys(arms).map(a=>'<td>'+e.arms[a].totals[k]+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
    '<p class="hint">No notes keeps both files closed. Resampled draws new strategies with the same permission rules. Outcomes can change the next pair of parents. These cohorts cannot establish a winner.</p>'+
    '<b>After a model-selected booking failed</b>'+Object.entries(arms).map(([k,name])=>'<p>'+name+' · '+Object.entries(e.arms[k].recovery).map(([a,v])=>label[a]+' '+v).join(' · ')+'</p>').join('')+'</details>'
 }
 function panel(){
   return '<div class="bStudy">'+pedigree()+'<details><summary>Inspect recorded OpenShell sessions</summary><div id="bInspect">'+receipt()+'</div></details>'+shared()+report()+
    '<p class="hint">Separate synthetic experiment. No access to your journal. These checks cover files in fresh Windows sandboxes. They do not test network isolation or revoke existing sessions.</p></div>'
 }
 function select(v){
   if(v==='if'||v==='record'){union=v==='if';return}
   gen=Number(v);arm='inherited';who='G'+gen+'-3';idx=0
 }
 function inspect(t){
   if(t.dataset.inspect==='arm'){arm=t.value;idx=0}
   if(t.dataset.inspect==='node'){who=t.value;idx=0}
   if(t.dataset.inspect==='run')idx=Number(t.value)
   const host=document.getElementById('bInspect')
   host.innerHTML=receipt()
   host.querySelector('[data-inspect="'+t.dataset.inspect+'"]').focus({preventScroll:true})
 }
 return {panel,select,inspect}
})()
