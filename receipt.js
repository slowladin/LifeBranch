// Standalone read-only run log. No app source, server credentials, external assets or scripts.
function runLog(state){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const {events,branches}=state
 const amount=n=>(n>0?'+':'')+n
 const result=b=>{
   const n=Math.min(events.length,b.born+35)
   if(n===b.born)return 'Awaiting offers'
   const p=branches.find(a=>a.name===b.parent)
   const change=b.trace[n-1].slice(1,5).map((v,i)=>v-p.trace[n-1][i+1])
   const [cash,time,career,social]=change
   const score=change.reduce((s,v,i)=>s+v*b.goal[i]/[100,2,5,5][i],0)/b.goal.reduce((a,b)=>a+b)
   return (n-b.born)+'/35 events · '+amount(cash)+' USD · '+amount(time)+' h · '+amount(career)+' career · '+amount(social)+' social · '+score.toFixed(3)+' score'
 }
 function guard(v){
  if(Array.isArray(v))return 'Protect '+v[0]+'h until offer '+v[1]+(v[2]?' except pay of $'+v[2]+'+':'')
  return ['No extra guard','Protect 2h until offer 4','Skip costs over $60','Skip unpaid blocks of 3h or more'][v||0]
 }
 const trials=branches.filter(b=>b.born)
 const table=(headers,rows)=>'<div><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(a=>'<tr>'+a.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const complete=events.length===210
 const sources=trials.filter(b=>b.source==='OpenClaw').length
 const final=branches.map(b=>[b.name,...b.trace.at(-1).slice(1,5),b.policy.join(' / '),guard(b.guard)])
 const decisions=events.map(([day,title,cash,time,career,social],i)=>[day,i%7||'Fixed',title,cash,time,career,social,...branches.map(b=>b.born>i?'Inherited':b.trace[i][0])])
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>LifeBranch · Simulation log</title><style>body{background:#f5f5f7;color:#1d1d1f;margin:4vw auto;max-width:1180px;padding:0 22px 4vw;font:16px/1.5 system-ui}b,h3,small{color:#0066cc}h1{font-size:clamp(28px,5vw,46px);margin:8px 0}article,details{border:1px solid #dedee3;padding:14px 20px;margin:12px auto;border-radius:12px}h3{margin:0}div{max-height:70vh;overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px}td,th{white-space:nowrap;text-align:left;padding:9px 14px;border-bottom:1px solid #dedee3}th{position:sticky;top:0;background:#ffffff}summary{cursor:pointer}p{color:#54545a;margin:6px 0 15px}tr:hover{background:#ebf3fc}@media print{body{color:black;background:white}p,h3,b,small{color:#234}div{max-height:none}th{color:black}}</style><body><small>LIFEBRANCH / SYNTHETIC DATA ONLY</small>'+
 '<h1>'+events.length+' events · '+branches.length+' branches</h1><p>'+(complete?'Completed month':'Partial month through day '+events.at(-1)[0])+' · '+sources+' new OpenClaw proposals accepted · '+(trials.length-sources)+' local proposals used. Saved results are read-only.</p>'+
 '<h2>Trial outcomes</h2><p>Changes are relative to the parent over up to 35 events after each fork. Priorities are frozen in cash, free time, career and social order. One unit equals $100, two hours, five career points or five social points.</p>'+
 (trials.map(b=>'<article><h3>Day '+b.born/7+' · '+esc(b.parent)+' → '+esc(b.name)+'</h3><p>'+esc(b.source)+' · priorities '+esc(b.goal.join(' / '))+' · '+esc(guard(b.guard))+'</p>'+esc(result(b))+(b.council?'<p>OpenClaw · analyst / critic '+esc(b.council.methods.join(' / '))+' · replay scores '+esc(b.council.ratings.join(' / '))+' · peer '+esc(b.council.donor)+' · OpenShell denied '+b.council.blocked.filter(Boolean).length+'/3 file operations</p>':'')+'</article>').join('')||'<p>No five-day review yet.</p>')+
 '<h2>Ledgers</h2><p>Weights are cash, time, career, social and reserve in hundreds of dollars. Adopted and test rules start on day one. A manual Mix is replayed over past events.</p>'+
 table(['Branch','Cash (USD)','Free hours','Career','Social','Weights','Guard'],final)+
 '<details><summary>Inspect all decisions</summary>'+table(['Day','Slot','Offer','USD','Hours','Career','Social',...branches.map(b=>b.name)],decisions)+'</details><p>Use horizontal scrolling to inspect every branch. Inherited entries follow the parent before the fork. Fictional outcomes only.</p></body></html>'
}
if(typeof module!=='undefined')module.exports=runLog
