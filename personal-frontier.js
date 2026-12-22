'use strict'
const axisNames={family:'More family time',net:'Higher net fees',learning:'More study',rest:'More rest',work:'Less work'}
const axisUnits={family:'Family Δ',net:'Net fees',learning:'Study',rest:'Rest',work:'Work'}
const fmtAxis=(k,x)=>k==='net'||k==='income'?cash(x):hours(x)
function defaultRules(){
 const p=state.profile
 return {...(state.preferences||{first:'family',second:'net',income:p.income,family:null,learning:null,work:p.work})}
}
function describeRules(r){
 return axisNames[r.first]+', then '+axisNames[r.second].toLowerCase()+' · '+
   [r.income===null?'':cash(r.income)+' / month minimum',r.family===null?'':r.family+' h family minimum',
    r.learning===null?'':r.learning+' h study minimum',r.work+' h work cap'].filter(Boolean).join(' · ')
}
function priorityControls(){
 const r=rp.rules
 const axis=(k,label)=>'<label>'+label+'<select id="pref-'+k+'">'+Object.entries(axisNames).map(([v,title])=>
   '<option value="'+v+'" '+(r[k]===v?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'
 const limits={income:'Income / month · '+state.profile.currency,family:'Family hours / week',learning:'Study hours / week',work:'Work cap / week'}
 return '<div class="priorityForm"><div class="form">'+axis('first','First priority')+axis('second','Break ties by')+'</div>'+
 '<h3>Required for every period</h3><div class="limits">'+Object.entries(limits).map(([k,label])=>{
   const active=r[k]!==null
   return '<div><label>'+(k==='work'?'':'<input type="checkbox" id="use-'+k+'" '+(active?'checked':'')+'>')+label+'</label>'+
    '<input aria-label="'+label+'" id="pref-'+k+'" type="number" step="1" min="'+(k==='work'?state.profile.regular:0)+'" max="'+(k==='income'?1000000:k==='work'?state.profile.work:168)+'" value="'+(r[k]??state.profile[k])+'" required '+(active?'':'disabled')+'></div>'
 }).join('')+'</div><p class="hint">Only checked minimums and the work cap filter the results. Each week and month touched by Replay includes your recurring baseline, even at the edges. Regular safety limits still apply.</p>'+
 '<div class="actions tight">'+button('rpRemember','Save priorities','link')+button('rpRestore','Reset draft to defaults','link')+'</div><p class="hint">Save to flag gaps on future offers. You still decide what to accept.</p></div>'
}
function readRules(){
 if(!$('pref-first'))return rp.rules
 const r={first:$('pref-first').value,second:$('pref-second').value}
 for(const k of ['income','family','learning','work']){
   const field=$('pref-'+k)
   if(!field.reportValidity())throw Error('Check the limits.')
   r[k]=field.disabled?null:Number(field.value)
 }
 if(r.first===r.second)throw Error('Choose a different tie-breaker.')
 return r
}
function missesText(arr){
 return arr.slice(0,4).map(x=>esc(x.period+' · '+(x.key==='income'?'Income':axisUnits[x.key])+' '+fmtAxis(x.key,x.actual)+' vs '+fmtAxis(x.key,x.target))).join('<br>')+
   (arr.length>4?'<br>And '+(arr.length-4)+' more.':'')
}
function frontChart(f){
 const {first:y,second:x}=f.settings,rows=f.front
 const axis=(k,start,end)=>{
  const v=rows.map(z=>z.totals[k]),min=Math.min(...v),max=Math.max(...v)
  return z=>max===min?(start+end)/2:start+(end-start)*(z.totals[k]-min)/(max-min)
 }
 const X=axis(x,16,384),Y=axis(y,161,15)
 const path=rows.map(z=>X(z)+','+Y(z)).join(' ')
 return '<div class="tradePlot"><div class="hint">'+axisUnits[y]+' · '+fmtAxis(y,(y==='work'?Math.min:Math.max)(...rows.map(z=>z.totals[y])))+(y==='work'?' min · less is better':' max')+'</div>'+
 '<div class="tradeCanvas"><svg viewBox="0 0 400 176" preserveAspectRatio="none" aria-hidden="true">'+
 [15,64,112,161].map(y=>'<line x1="0" x2="400" y1="'+y+'" y2="'+y+'" stroke="#e0e5ec"/>').join('')+
 '<polyline points="'+path+'" stroke="#1664bc" vector-effect="non-scaling-stroke" stroke-width="2.5" fill="none"/></svg>'+
 rows.map((z,i)=>'<button data-action="rpPoint" data-value="'+z.name+'" class="point" aria-pressed="'+(z.name===rp.selected)+'" aria-label="Inspect '+z.name+' · '+fmtAxis(y,z.totals[y])+' · '+fmtAxis(x,z.totals[x])+'" style="left:'+X(z)/4+'%;top:'+Y(z)/1.76+'%">'+(rows.length<11?i+1:'')+'</button>').join('')+
 '</div><div class="row"><small>'+fmtAxis(x,Math.min(...rows.map(z=>z.totals[x])))+'</small><small>'+axisUnits[x]+(x==='work'?' · less is better':'')+'</small><small>'+fmtAxis(x,Math.max(...rows.map(z=>z.totals[x])))+'</small></div></div>'
}
function frontierPanel(f){
 if(!f)return ''
 const r=f.settings,rows=f.front
 const head='<section id="tradeoffs"><div class="row"><h2>Pareto frontier</h2>'+button('rpBack','Adjust priorities','link')+'</div><p>'+esc(describeRules(r))+'</p>'
 if(f.reason==='missing')return head+'<p class="warnbox">No financial ranking. Enter the missing fees, or turn off the income minimum and choose two time objectives. Unknown means unverified.</p></section>'
 if(!rows.length)return head+'<p class="warnbox">No strategy met all your limits among '+f.tested+' tested. None was selected.</p><p>One failed strategy</p><p class="hint">'+missesText(f.closest)+'</p></section>'
 const match=rows.find(z=>z.name===rp.selected||z.ties.includes(rp.selected))
 const chosen=match||rows[0]
 const lead=rows[0],x=r.first,y=r.second
 const metric=(z,key)=>fmtAxis(key,z.totals[key])
 const diff=k=>signed(chosen.totals[k]-lead.totals[k],v=>fmtAxis(k,v))
 const actions=match?'<div class="actions tight">'+button('rpJump','Inspect '+rp.selected,'',rp.selected)+button('rpPick','Follow '+rp.selected,'primary',rp.selected)+'</div>':''
 const b=chosen.bounds
 const minIncome=rp.result.unknown?'Income incomplete':'Lowest month '+cash(b.income)
 const detail=match?'<p>'+esc(rp.selected)+' · '+chosen.origin+(chosen.name!==rp.selected?' · tied with '+chosen.name:'')+'</p>'+
   '<p>'+minIncome+' · least study '+hours(b.learning)+' / week · least family '+hours(b.family)+' / week · most work '+hours(b.work)+' / week.</p>':
   '<p class="warn">'+esc(rp.selected)+' · '+(f.checks[rp.selected]?.length?missesText(f.checks[rp.selected]):'Another tested rule improves at least one objective without reducing the other.')+'</p>'
 const misses=Object.entries(f.checks).filter(([,v])=>v.length)
 const explanation=misses.length?'<details><summary>Why '+misses.map(([k])=>k).join(', ')+' missed a limit</summary>'+misses.map(([k,v])=>'<p><b>'+k+'</b> · '+missesText(v)+'</p>').join('')+'</details>':''
 return head+'<p class="hint">'+f.eligible.toLocaleString('en')+' of '+f.tested.toLocaleString('en')+' rules meet your limits. '+rows.length+' distinct trade-offs. No tested feasible rule improves either chosen objective without worsening the other.</p>'+
 '<div class="tradeGrid">'+frontChart(f)+'<div class="tradeList"><div class="tradeHead"><span>Strategy</span><span>'+axisUnits[x]+'</span><span>'+axisUnits[y]+'</span></div>'+rows.map((z,i)=>
 '<button data-action="rpPoint" data-value="'+z.name+'" aria-pressed="'+(match===z)+'"><span>'+(i+1)+' · '+z.name+(i===0?' ★':'')+'</span><span>'+metric(z,x)+'</span><span>'+metric(z,y)+'</span></button>').join('')+'</div></div>'+
 '<p class="hint">Family Δ compares with your recurring schedule. Net fees exclude regular income of '+cash(state.profile.base)+' / month. The limits below include both.</p>'+
 '<div class="note"><b>'+lead.name+' ranks first</b><p>First, choose '+axisNames[x].toLowerCase()+'. For a tie, prefer '+axisNames[y].toLowerCase()+'. '+(chosen!==lead?chosen.name+' changes '+axisUnits[x].toLowerCase()+' by '+diff(x)+' and '+axisUnits[y].toLowerCase()+' by '+diff(y)+' vs '+lead.name+'.':'The other metrics do not add points.')+'</p>'+
 detail+actions+'</div>'+explanation+
 '<p class="hint">'+(f.cut?'Bred '+f.generated.toLocaleString('en')+' candidates on dates before '+f.cut+'. ':'Short history · starting and active rules only. ')+
 'Ranking uses the full replay. This is a historical comparison. Ties on both axes share one representative, favoring a familiar strategy. Weekly changes and net fees are summed across the period.</p></section>'
}
async function selectPoint(name,jump=false){
 const f=rp.result.priorities
 if(!f.front.some(z=>z.name===name||z.ties.includes(name)))return
 if(!rp.result.paths[name]){
   const steps=await request('front_path',{token:rp.result.token,input:rp.input,name})
   if(rp.extra){delete rp.paths[rp.extra];delete rp.result.paths[rp.extra]}
   rp.extra=name
   rp.paths[name]={moves:steps.map(s=>s.take)}
   rp.result.paths[name]=steps
   $('rpTree').replaceChildren()
 }
 rp.selected=name
 frame(rp.count)
 const dest=jump?$('rpCompare'):document.querySelector('.tradeList button[aria-pressed=true]')
 dest.focus({preventScroll:true})
 dest.scrollIntoView({block:jump?'center':'nearest'})
}
async function pickPoint(name){
 if(!confirm('Follow '+name+' and save these priorities? They filter historical paths and flag gaps on future offers. No future target is guaranteed. Replay balances stay separate.'))return
 await change('pick',{token:rp.result.token,name},'Today')
 if(state.demo)document.querySelector('.bkCard')?.scrollIntoView({block:'center'})
 else window.scrollTo(0,0)
 toast('Following '+name+' · Priorities saved.')
}
function futureRules(x){
 const r=state.preferences
 if(!r)return ''
 function gaps(m){
   const below=['income','family','learning'].filter(k=>r[k]!==null&&m[k]<r[k]*(k==='income'?1:60))
   if(m.work>r.work*60)below.push('work cap')
   return below.length?'Check '+below.join(', '):'Within saved limits'
 }
 return '<div class="note"><b>Your priorities</b><p>'+esc(describeRules(r))+'</p><p>Pass · '+gaps(x.skip)+'<br>Accept · '+(x.limits.length?'Blocked':gaps(x.accept))+'</p><small>Based on known commitments. A warning allows manual acceptance. Demo reservations cannot worsen a shortfall or exceed a saved limit. Your calendar, work and reserve protections still apply.</small></div>'
}
document.addEventListener('change',e=>{
 const id=e.target.id
 if(!rp||!$('pref-first'))return
 if(id.startsWith('use-'))$('pref-'+id.slice(4)).disabled=!e.target.checked
 if(id==='pref-first'||id==='pref-second'){
   const k=id==='pref-first'?'second':'first'
   if($('pref-'+k).value===e.target.value)$('pref-'+k).value=rp.rules[k==='second'?'first':'second']
 }
 if(id.startsWith('use-')||id.startsWith('pref-')){
   try{rp.rules=readRules()}catch{/* Report invalid input on submission. */}
 }
})
