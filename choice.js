// Both paths start at the same instant and end at their respective ledgers.
function drawStreams(){
 const lines=[]
 for(const [side,color] of [[-1,'blueStream'],[1,'greenStream']]){
   const to=500+side*255
   for(let i=0;i<24;i++){
      const u=i/23
      const d='M500 2 C500 '+(42+u*58)+' '+to+' '+(77-77*u)+' '+to+' 100'
      lines.push('<path d="'+d+'" stroke="url(#'+color+')" opacity="'+(.25+u*.36)+'" stroke-width="1.15"/>')
   }
 }
 $('strands').innerHTML=lines.join('')
}
drawStreams()
const toolsForDay=decisionTools({decide,delta,utility})
let lens=null
const amount=n=>(n<0?'−':n>0?'+':'')+'$'+Math.abs(n).toLocaleString('en-US')
function openChoice(b=field.branches[0],events=field.events,limit=events.length,at=99,returnTo=null){
 if(pending)return
 hideConditions();stop();draw()
 const cases=toolsForDay.rank(b,events,limit,defaults)
 if(!cases.length)return
 lens={b,events,limit,cases,returnTo}
 $('choice').hidden=false
 $('dashboard').hidden=true
 for(const el of document.querySelectorAll('#mode button'))el.setAttribute('aria-pressed',String(el.id==='choiceBtn'))
 $('casePick').replaceChildren()
 for(const {i} of cases.slice().sort((a,b)=>a.i-b.i)){
   const [day,label]=events[i]
   $('casePick').add(new Option('Day '+day+' · '+label+' · '+(i%7)+'/6',String(i)))
 }
 $('scoring').value='default'
 selectFork(cases.some(c=>c.i===at)?at:cases[0].i)
}
function leaveChoice(){
 story.hide()
 $('choice').hidden=true
 $('dashboard').hidden=false
 $('choiceBtn').setAttribute('aria-pressed','false')
 $('fieldBtn').setAttribute('aria-pressed',String(reviewMode&&!isProtected))
 $('securedBtn').setAttribute('aria-pressed',String(isProtected))
 $('replayBtn').setAttribute('aria-pressed',String(!reviewMode&&!live))
 $('liveBtn').setAttribute('aria-pressed',String(live))
 lens=null
}
function selectFork(i,blind=false){
 story.hide()
 $('choiceBtn').setAttribute('aria-pressed','true')
 const {b,events}=lens
 lens.i=i;lens.guess=null;lens.blind=blind
 const [day,title,cash,hours,c,s]=events[i],row=b.trace[i-1]
 $('casePick').value=i
 $('casePick').disabled=blind
 $('blind').hidden=!lens.cases.some(x=>x.i!==i&&x.i%7<6&&x.i+1<lens.limit)
 $('at').textContent=b.name+' · Day '+day+' · Offer '+(i%7)+' of 6'
 $('question').textContent=title==='Prepare a pitch'?'Would you spend four hours on a pitch?'.replace('four hours',hours===4?'four hours':hours+' h'):title+'?'
 $('facts').textContent='Alex has '+row[5]+(row[5]===1?' hour':' hours')+' left today and $'+row[1].toLocaleString('en-US')+' available.'
 $('offerChips').innerHTML=[amount(cash),hours+(hours===1?' hour':' hours'),'+'+c+' career','+'+s+' social'].map((x,i)=>{
   const lines=['<rect x="2" y="4.5" width="16" height="11" rx="2"/><circle cx="10" cy="10" r="2.6"/>','<circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/>','<rect x="2" y="6" width="16" height="11" rx="2"/><path d="M7 6V3h6v3m-11 5h16M10 10v2"/>','<circle cx="7" cy="7" r="3"/><path d="M1 17c0-6 12-6 12 0m0-13c4 0 4 6 0 6m1 3q4 0 5 4"/>']
   return '<span><svg viewBox="0 0 20 20" aria-hidden="true">'+lines[i]+'</svg>'+x+'</span>'
 }).join('')
 $('guess').hidden=!blind
 $('unfold').hidden=blind
 $('blind').textContent=blind?'Pick another round':'Try a blind round'
 $('order').value='actual'
 $('return').textContent=lens.returnTo?'Back to comparison →':'View experiment →'
 $('seeRule').hidden=events!==field.events||i!==99||b.name!=='Prime'
 $('later').hidden=$('seeRule').hidden||lens.limit<119
 $('future').hidden=true
 $('openLater').setAttribute('aria-expanded','false')
 $('openLater').textContent='Look two days ahead →'
 if(!blind)calculateCase()
 window.scrollTo(0,0)
}
function calculateCase(){
 const {b,events,i,limit}=lens
 const goal=priorities[$('scoring').value]
 const original=toolsForDay.history(b,events,i,limit)
 const options=toolsForDay.enumerate(b,events,i,limit,goal)
 const permutations=toolsForDay.summarize(options)
 const forecast=i%7===6?null:toolsForDay.simulate(b,events,i,goal,catalog)
 let tail=original.events.slice(1)
 const order=$('order').value
 if(order==='reverse')tail.reverse()
 if(order==='low'||order==='high')tail=options.find(x=>x.score===permutations[order]).ordered
 if(order==='cancel')tail=tail.map(e=>e[2]>0?[e[0],'Canceled · '+e[1],0,0,0,0,false]:e)
 lens.pair=toolsForDay.pair(b,events,i,tail)
 lens.goal=goal
 $('inspectStep').max=tail.length
 $('inspectStep').disabled=$('order').disabled=!tail.length
 $('inspectStep').value=tail.length
 $('scope').textContent='The priority you choose scores both paths without changing the decisions.'
 const card=(title,s)=>{
  const percent=n=>100*n/s.n+'%'
  return '<article><small>'+title+'</small><strong>Pass wins '+s.ahead+' of '+s.n+'</strong><div class="meter"><i style="background:#10866d;width:'+percent(s.ahead)+'"></i><i style="background:#c5c6cc;width:'+percent(s.tie)+'"></i><i style="background:#1071d9;width:'+percent(s.behind)+'"></i></div><p>'+s.ahead+' pass · '+s.tie+' tied · '+s.behind+' accept</p></article>'
 }
 $('trials').innerHTML=(tail.length?card('Same offers, every order',permutations):'<article>No later offers in this view to reorder.</article>')+(forecast?card('Fresh offers, seeded sample',forecast):'<article>Final offer. The two outcomes are fixed.</article>')
 $('caseNotes').hidden=!forecast
 $('caseNotes').textContent='These tests keep the original starting point, independent of the order selected above. The first uses only visible later offers. The second simulates the remaining '+(6-i%7)+' slots from scratch.'
 showStep()
}
function showStep(){
 const {pair:r,guess,goal}=lens
 syncRange($('inspectStep'))
 const step=+$('inspectStep').value
 $('rewindCase').hidden=!step
 $('prevStep').disabled=!step
 $('nextStep').disabled=step===r.events.length-1
 $('stepLabel').textContent=(step===r.events.length-1?'Result · ':'')+(step+1)+' / '+r.events.length
 $('forkCards').innerHTML=['yes','no'].map(key=>{
   const row=r[key][step],tokens=[amount(row[1]-r.before[1]),row[5]+' h',signed(row[3]-r.before[3]),signed(row[4]-r.before[4])]
   const tag=[key===r.actual?'Original':'Alternative',guess===key?'Your pick':''].filter(Boolean).join(' · ')
   const icon=key==='yes'?'M5 10l3.5 3.5L15 7':'M5 10h10m-5-5 5 5-5 5'
   return '<article><div class="row"><h2><svg aria-hidden="true" viewBox="0 0 20 20"><path d="'+icon+'"/></svg>'+(key==='yes'?'Accept':'Pass')+'</h2><span class="pick">'+tag+'</span></div><div class="caseNumbers">'+tokens.map((v,j)=>'<span>'+['Net cash','Time left','Career','Social'][j]+'<strong>'+v+'</strong></span>').join('')+'</div></article>'
 }).join('')
 const d=delta(r.no[step],r.yes[step]),score=utility(d,goal)
 const win=Math.abs(score)<1e-8?'Tied':(score>0?'Pass':'Accept')+' leads'
 $('verdict').innerHTML='<b>'+win+'</b> <span>with '+$('scoring').selectedOptions[0].text.toLowerCase()+'.</span><p>Passing means '+(d[0]?'$'+Math.abs(d[0]).toLocaleString('en-US')+(d[0]>0?' more':' less'):'the same cash')+', '+(d[1]?signed(d[1])+' h':'the same free time')+', '+signed(d[2])+' career and '+signed(d[3])+' social.</p>'
 $('paths').replaceChildren()
 for(let n=0;n<r.events.length;n++)for(const key of ['yes','no']){
    const el=document.createElement('button'),v=r[key][n],e=r.events[n]
    const on=v[0]==='Accepted'
    el.className=[on?'took':'',n>step?'future':'',step===n?'focus':''].join(' ')
    el.textContent=e[1]
    const note=document.createElement('span')
    note.textContent=on?(amount(e[2])+' · '+e[3]+'h'):e[1].startsWith('Canceled')?'Unavailable':v[0]
    el.append(note)
    el.onclick=()=>{$('inspectStep').value=n;showStep();$('paths').children[n*2+(key==='no'?1:0)].focus({preventScroll:true})}
    $('paths').append(el)
 }
}
$('choiceBtn').onclick=()=>openChoice()
$('return').onclick=()=>{
 const returnTo=lens.returnTo
 leaveChoice()
 if(returnTo){draw();returnTo.scrollIntoView({block:'center'})}
 else {switchMode(false,false,true);window.scrollTo(0,0)}
}
$('seeRule').onclick=()=>{leaveChoice();switchMode(false,false,true);$('cause').open=true;$('validation').scrollIntoView({block:'center'})}
$('rewindCase').onclick=()=>{$('inspectStep').value=0;showStep();$('nextStep').focus()}
$('prevStep').onclick=()=>{$('inspectStep').stepDown();showStep()}
$('nextStep').onclick=()=>{$('inspectStep').stepUp();showStep()}
$('inspectStep').oninput=showStep
$('casePick').onchange=()=>selectFork(+$('casePick').value)
$('order').onchange=$('scoring').onchange=calculateCase
$('pickNext').onclick=()=>selectFork(lens.cases[(lens.cases.findIndex(c=>c.i===lens.i)+1)%lens.cases.length].i)
$('blind').onclick=()=>{
 const viable=lens.cases.filter(c=>c.i!==lens.i&&c.i%7<6&&c.i+1<lens.limit)
 if(!viable.length)return
 selectFork(viable[Math.floor(Math.random()*viable.length)].i,true)
}
for(const btn of document.querySelectorAll('[data-guess]'))btn.onclick=()=>{
 lens.guess=btn.dataset.guess
 $('casePick').disabled=false
 $('blind').textContent='Try a blind round'
 $('guess').hidden=true;$('unfold').hidden=false
 calculateCase()
}
function attachForks(t,A){
 const b=B[A],start=Math.floor(t/7)*7
 const rows=$('events').rows
 const col=document.createElement('th');col.textContent='What if · '+b.name;rows[0].append(col)
 for(let j=start;j<=t;j++){
  const td=rows[j-start+1].insertCell()
  if(!toolsForDay.feasible(b,E,j)){td.textContent='—';continue}
  const btn=document.createElement('button')
  btn.textContent=b.trace[j][0]==='Accepted'?'Try passing':'Try accepting'
  btn.disabled=pending
  btn.onclick=()=>openChoice(b,E,t+1,j,$('events'))
  td.append(btn)
 }
}

const priorities={default:defaults,cash:[1,0,0,0],time:[0,1,0,0],career:[0,0,1,0],social:[0,0,0,1]}
$('futureGoal').innerHTML=$('scoring').innerHTML
function laterDay(){
 syncRange($('fee'));syncRange($('chance'))
 const fee=+$('fee').value,chance=+$('chance').value
 $('feeOut').textContent='$'+fee
 $('chanceOut').textContent=chance+'%'
 const original=toolsForDay.history(field.branches[0],field.events,99)
 const forecast=followupTest({decide,delta,utility},field,original,priorities[$('futureGoal').value],fee,chance/100)
 const {skip,won,lost,cashAt,cross,score,winScore,loseScore,expected}=forecast
 $('expected').innerHTML=expected.map((x,j)=>'<div><small>'+['Cash · USD','Free hours','Career','Social'][j]+'</small><strong>'+signed(x,2)+'</strong></div>').join('')
 const result=Math.abs(score)<1e-8?'Equal expected score.':(score>0?'Accept':'Pass')+' has the higher expected score.'
 const show=x=>x!==null&&x>=0&&x<=1
 const explain=show(cross)?'Score break-even at '+(cross*100).toFixed(1)+'%.':Math.abs(winScore-loseScore)<1e-8?'The score difference is constant.':'No score crossover from 0 to 100%.'
 $('crossing').textContent=result+' '+explain+' '+(show(cashAt)?'Cash breaks even at '+(cashAt*100).toFixed(2)+'%.':'The fee cannot offset the cash difference.')
 const color=n=>Math.abs(n)<1e-8?'#a6a7ac':n>0?'#1071d9':'#10866d'
 $('scoreTrack').style.background=show(cross)?'linear-gradient(to right,'+color(loseScore)+' '+cross*100+'%,'+color(winScore)+' '+cross*100+'%)':color(score)
 $('scoreTrack').innerHTML='<i style="left:'+chance+'%"></i>'
 $('branches17').innerHTML='<tr><th>Path</th><th>Day 16</th><th>Day 17</th><th>Cash on hand</th><th>Free hours to date</th><th>Career</th><th>Social</th></tr>'+[skip,lost,won].map((path,j)=>'<tr><td>'+['Pass','Pitch · no deal','Pitch · won'][j]+'</td><td>'+(j?'1h follow-up':'—')+'</td><td>'+(j===2?'2h job':'—')+'</td><td>$'+path.row[1]+'</td><td>'+path.row[2]+'</td><td>'+path.row[3]+'</td><td>'+path.row[4]+'</td></tr>').join('')
}
$('openLater').onclick=()=>{
 $('future').hidden=!$('future').hidden
 $('openLater').setAttribute('aria-expanded',String(!$('future').hidden))
 $('openLater').textContent=$('future').hidden?'Look two days ahead →':'Close follow-up'
 if(!$('future').hidden){$('futureGoal').value=$('scoring').value;laterDay();$('later').scrollIntoView({block:'center'})}
}
for(const id of ['fee','chance','futureGoal'])$(id).oninput=laterDay
