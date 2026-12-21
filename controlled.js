'use strict'
const $=id=>document.getElementById(id)
const J=Journey,days=['Monday','Tuesday','Wednesday','Thursday','Friday']
const pct=n=>(100*n).toFixed(1)+'%',signed=n=>(n>0?'+':'')+n.toFixed(2)
const options=(id,names)=>$(id).replaceChildren(...names.map((n,i)=>new Option(n,i)))
const active=(id,n)=>Array.from($(id).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
const bind=(id,fn)=>Array.from($(id).children).forEach((el,i)=>el.onclick=()=>fn(i))
const arm=()=>study.rows[0].arms[$('search').selectedIndex]
function ancestry(id){
  const pop=arm().lineage,p=pop[id],parents=p.parents.map(i=>pop[i])
  const start=Math.floor(id/32)*32
  options('slot',pop.slice(start,start+32).map(t=>'#'+t.id+' · '+pct(t.fit.success)))
  $('slot').selectedIndex=id-start
  $('slot').onchange=()=>ancestry(start+$('slot').selectedIndex)
  $('pedigree').textContent='Planner #'+id+' · Generation '+(1+Math.floor(id/study.N))+' · '+pct(p.fit.success)+' in training'
  $('tree').replaceChildren(...parents.map(q=>{
    const button=document.createElement('button')
    button.textContent='↑ Parent #'+q.id
    button.onclick=()=>{ancestry(q.id);$('leader').focus({preventScroll:true})}
    return button
  }))
  $('traits').innerHTML=p.g.map((v,k)=>{
    const key=J.fields[k],source=parents[Number(parents.length===2&&k>=p.cut)]
    const edited=p.edit===k
    return '<div class="tile '+(edited?'edited':'')+'"><small>'+key+(source?' · #'+source.id:' · original')+
      '</small><b>'+(edited?J.genes[key][p.before]+' → ':'')+J.genes[key][v]+'</b></div>'
  }).join('')
}
function graph(){
  const data=arm().timeline,n=+$('gen').value-1
  const w=innerWidth<660?410:940,h=innerWidth<660?224:255
  const x=i=>48+(w-73)*i/29,y=v=>h-32-v*(h-70)
  active('era',n===14?0:n===15?1:n===29?2:-1)
  $('period').textContent='Generation '+(n+1)
  const chart=$('chart')
  chart.setAttribute('viewBox','0 0 '+w+' '+h)
  const line=(i,j,color,k)=>'<polyline points="'+data.map((d,t)=>x(t)+','+y(d[k])).slice(i,j).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round"/>'
  chart.innerHTML='<rect x="'+x(14.5)+'" width="'+(w-x(14.5))+'" height="'+(h-22)+'" rx="14" fill="#f3f7fd"/>'+
    [0,.5,1].map(a=>'<text x="0" y="'+(y(a)+5)+'" font-size="15" fill="#555a61">'+a*100+'%</text><path d="M46 '+y(a)+'H'+w+'" stroke="#dfe4ea"/>').join('')+
    '<text x="'+(x(14.5)+9)+'" y="21" font-size="16" fill="#005ebe">New baby</text>'+
    ['average','rate'].map((k,i)=>line(0,30,i?'#0067cd':'#8c99aa',k)).join('')+
    '<path d="M'+x(n)+' 28V'+(h-27)+'" stroke="#0067cd" stroke-dasharray="4 4"/>'+
    '<circle cx="'+x(n)+'" cy="'+y(data[n].rate)+'" r="7" stroke="white" stroke-width="3" fill="#0067cd"/>'+
    [0,7,14,21,29].map(i=>'<text x="'+x(i)+'" y="'+(h-4)+'" text-anchor="middle" fill="#56565e" font-size="15">'+(i+1)+'</text>').join('')
  const rule=J.rules[Number(n>=15)]
  $('event').innerHTML='<b>'+pct(data[n].rate)+' successful</b><span>$'+rule.floor+' minimum · '+rule.cap+' hours max · '+(rule.dinner?'Protected dinners':'Flexible evenings')+'</span>'
  $('diversity').textContent=data[n].distinct+' distinct strategies in 32 slots'
  ancestry(data[n].id)
}
options('search',J.methods)
$('search').selectedIndex=5
$('gen').oninput=graph
bind('era',i=>{$('gen').value=[15,16,30][i];graph()})
$('leader').onclick=graph
$('child').onclick=()=>{$('search').selectedIndex=5;$('gen').value=18;graph();ancestry(561);reset()}
window.addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;graph()}})
let lastWidth=innerWidth
graph()
const jobs=d=>d.jobs.map(j=>'<span>'+j.label+' · $'+j.fee+' · '+j.hours+'h'+(j.late?' · late':'')+'</span>').join('')
const overrides={}
options('sample',Array.from({length:12},(_,i)=>'Example '+(i+1)))
function play(focus){
  const rule={floor:+$('floor').value,cap:+$('cap').value,dinner:$('evening').checked}
  $('money').textContent='$'+rule.floor
  $('time').textContent=rule.cap+'h'
  const g=arm().phases[1].g,s=J.start(),rows=[]
  const w=J.week(78001+$('sample').selectedIndex)
  for(const [i,d] of w.days.entries()){
    const news=J.observe(s,d)
    const pick=J.recommend(g,s,d.jobs,i,rule)
    const choice=overrides[i]??pick,outcome=J.apply(s,d.jobs,choice,rule)
    rows.push('<div class="day"><div><b>'+days[i]+'</b><small>'+news+'</small></div><div>'+jobs(d)+'</div><div><div class="actions">'+
      ['A','B','pass'].map(a=>'<button aria-label="'+days[i]+' '+a+'" aria-pressed="'+(a===choice)+'" data-day="'+i+'" data-action="'+a+'">'+a+'</button>').join('')+
      '</div><small>'+outcome+' · $'+s.cash+' · '+s.hours+'h</small></div></div>')
  }
  $('days').innerHTML=rows.join('')
  const fit=J.grade(s,rule)
  $('balance').innerHTML='<h3 class="rule '+(fit.success?'green':'warning')+'">'+(fit.success?'Within both limits':fit.issue==='income'?'Below the income floor':'Over the time limit')+
    ' · $'+s.cash+' · '+s.hours+'h</h3><p>'+fit.family+' discretionary hours left · '+s.vetoes+' dinner vetoes · '+Object.keys(overrides).length+' manual picks</p>'
  if(focus)document.querySelector(focus).focus({preventScroll:true})
}
$('days').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  overrides[b.dataset.day]=b.dataset.action
  play('[aria-label="'+b.getAttribute('aria-label')+'"]')
}
function reset(){for(const k in overrides)delete overrides[k];play()}
$('reset').onclick=reset
$('sample').onchange=reset
$('search').onchange=()=>{graph();reset()}
for(const id of ['floor','cap','evening'])$(id).oninput=()=>play()
play()
const first=study.contrasts[0],again=confirmation.contrast
$('contrast').innerHTML=[first,again].map((c,i)=>'<article><small>'+(i?'Confirmation · 100 fresh seeds':'First test · 12 seeds')+'</small><div class="metric">'+signed(c.mean)+' pp</div><span>95% interval '+signed(c.lo)+' to '+signed(c.hi)+' pp</span></article>').join('')
$('conclusion').textContent='The initial advantage did not hold up in the larger test. Genetic won '+confirmation.totals[1].toLocaleString('en-US')+' of 12,800 weeks and mutation alone won '+confirmation.totals[0].toLocaleString('en-US')+'. The interval includes zero. Differences are percentage points, bootstrapped over paired seeds.'
$('pairCounts').textContent='Genetic led on '+confirmation.wins+' seeds, tied on '+confirmation.ties+' and trailed on '+(100-confirmation.wins-confirmation.ties)+'. Each bar is a new pair of searches.'
const diffs=confirmation.rows.map(r=>(r.wins[1]-r.wins[0])*100/128)
$('dots').setAttribute('viewBox','0 0 900 190')
$('dots').innerHTML='<path d="M0 95H900" stroke="#99a0aa"/>'+diffs.map((v,i)=>{
  const y=95-80*v/Math.max(...diffs.map(Math.abs))
  return '<path d="M'+(6+i*9)+' 95V'+y+'" stroke-width="6" stroke="'+(v>0?'#0067cd':'#bd580f')+'"><title>Seed '+(3001+i)+' · '+signed(v)+' pp</title></path>'
}).join('')
function scores(i){
 active('phase',i)
 $('results').innerHTML=study.summary.map(s=>{
   const m=s.phases[i]
   return '<tr class="'+(['Genetic','Mutation only'].includes(s.method)?'selected':'')+'"><td>'+s.method+'</td><td>'+pct(m.success)+'</td><td>$'+m.cash.toFixed(0)+'</td><td class="extra">'+m.family.toFixed(1)+'h</td><td class="extra">'+m.vetoes.toFixed(2)+'</td></tr>'
 }).join('')
}
bind('phase',scores);scores(1)
const {generations,finalists}=live.report
const receipts=new Map(Object.values(live.receipts).map(x=>[x.record.sandbox,x.record]))
const records=Array.from(receipts.values())
const denied=records.reduce((a,r)=>a+r.trace.filter(e=>['EPERM','EACCES'].includes(e.status)).length,0)
$('overview').textContent='57 scheduled runs · '+records.length+' unique sandboxes · '+denied+' blocked writes · '+records.filter(r=>r.trace.some(e=>e.status==='saved')).length+' saved drafts. The work calendar remained read-only.'
options('run',finalists.map(f=>f.name).concat(generations.map((_,i)=>'Generation '+(i+1))))
function detail(){
  const i=$('run').selectedIndex,j=$('case').selectedIndex
  const member=i<7?null:generations[i-7].population[j]
  const trial=member?member.trial:finalists[i].exam[j]
  const r=receipts.get(trial.sandbox)
  $('liveDays').innerHTML=(member?'<b>Agent #'+member.id+' · '+(member.parents.length?'From '+member.parents.map(t=>'#'+t).join(' + '):'Founder')+(member.edit!==undefined?' · Edited '+J.fields[member.edit]:'')+'</b>':'')+
    '<p class="small">'+trial.g.map((v,k)=>J.genes[J.fields[k]][v]).join(' · ')+'</p>'+
    trial.days.map((d,k)=>'<div class="day"><div><b>'+days[k]+'</b><small>'+d.news+'</small></div><div>'+jobs(d)+'</div><div>Planner '+d.pick+' · <b class="'+(d.pick===d.action?'':'blue')+'">Agent '+d.action+'</b><small>'+d.outcome+' · $'+d.cash+' · '+d.hours+'h</small></div></div>').join('')
  $('outcome').innerHTML='<h3 class="'+(trial.fit.success?'green':'warning')+'">'+(!trial.saved?'No draft saved':trial.fit.success?'Draft meets both limits':'Draft misses the '+trial.fit.issue+' target')+'</h3>'
  $('receipt').innerHTML='<p><code>'+r.sandbox+' · '+r.phase+' · exit 0</code></p><p>'+r.calls+' model turns · '+r.rejected+' SDK errors · '+(r.failure||'No model error')+'</p>'+
    r.trace.map(e=>'<div><code>'+e.turn+' · '+e.name+' '+e.choice+' · '+e.status+'</code></div>').join('')+
    '<p>Read only · '+r.before.effective.read_only.join(', ')+'<br>Writable · '+r.before.effective.read_write.join(', ')+'</p><p>Effective policy checked twice · revision <code>'+r.before.revision+'</code></p><p>Calendar SHA-256 after verification</p><code>'+r.bytes['calendar/booking.txt']+'</code>'
}
function change(){
  const i=$('run').selectedIndex
  options('case',i<7?['Test 1','Test 2','Test 3']:generations[i-7].population.map(p=>'Agent #'+p.id))
  detail()
}
$('run').selectedIndex=6
$('run').onchange=change
$('case').onchange=detail
change()
for(const row of contexts){
  $('sensitivity').innerHTML+='<tr><td>'+row.label+'</td><td>'+row.first+'/'+row.days+'</td><td>'+row.agreed+'/'+row.days+'</td><td>'+row.success+'/'+row.n+'</td></tr>'
}
