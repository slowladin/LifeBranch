const robust=makeLab({decide,delta,utility})
const validationData=__BENCH__
const tunedModel=__TUNED__
const variants=['Original','OpenClaw','Tuned']
const descriptions=[
 'The six opportunities arrive in random order each day.',
 'The same paid offers move to the front of the queue, preserving the order within each group.',
 'Paid offers move to the end of the queue. Holding time can help.',
 'Only the first three offers arrive. Nothing follows in the afternoon.',
 'Every first offer becomes a $240 four-hour project. The next five offers keep their original order.'
]
let pickedRule=2,environment=4
function explainGuard(g){
 if(!Array.isArray(g))return guards[g||0]
 return 'Keep '+g[0]+'h until offer '+g[1]+(g[2]===0?'':g[2]===1?' unless paid':' unless paid $'+g[2]+'+')
}
function enterConditions(){
 if(pending)return
 if(lens)leaveChoice()
 stop();draw()
 $('dashboard').hidden=true
 $('conditions').hidden=false
 for(const el of document.querySelectorAll('#mode button'))el.setAttribute('aria-pressed',String(el.id==='labBtn'))
 paintMatrix()
 window.scrollTo(0,0)
}
function hideConditions(){
 $('conditions').hidden=true
 $('labBtn').setAttribute('aria-pressed','false')
 $('dashboard').hidden=false
}
function paintMatrix(){
 const {policies,scores,count}=validationData
 $('holdLabel').textContent=count.toLocaleString('en-US')+' five-day windows per condition'
 $('ruleKeys').innerHTML=policies.map((p,j)=>'<article class="'+(pickedRule===j?'chosen':'')+'"><small>'+variants[j]+'</small><strong>'+explainGuard(p)+'</strong><p>Lowest mean: '+signed(robust.floor(scores[j]),3)+'</p></article>').join('')
 $('matrix').innerHTML='<span></span>'+variants.map(s=>'<small>'+s+'</small>').join('')
 robust.environments.forEach((name,i)=>{
    const label=document.createElement('span')
    label.className='axis'
    label.textContent=name
    $('matrix').append(label)
    variants.forEach((v,j)=>{
      const x=scores[j][i].mean
      const el=document.createElement('button')
      el.textContent=signed(x,3)
      el.setAttribute('aria-label',name+' · '+v+' '+el.textContent)
      el.setAttribute('aria-pressed',String(i===environment&&j===pickedRule))
      el.style.background=(x<0?'rgba(242,101,83,':'rgba(49,186,141,')+(.055+.28*Math.min(1,Math.abs(x)/.27))+')'
      el.onclick=()=>{pickedRule=j;environment=i;paintMatrix();$('matrix').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
      $('matrix').append(el)
    })
 })
 const row=scores[pickedRule][environment]
 $('conditionTitle').textContent=robust.environments[environment]+' · '+variants[pickedRule]
 $('scenarioDescription').textContent=descriptions[environment]
 const parts=[row.wins,row.ties,row.losses]
 $('winBar').innerHTML=parts.map((n,j)=>'<span style="background:'+['#148466','#bcc1ca','#df6255'][j]+';width:'+n/count*100+'%"></span>').join('')
 $('winCount').innerHTML=parts.map((n,j)=>'<span>'+n+[' wins',' ties',' losses'][j]+'</span>').join('')
 $('consequences').innerHTML=row.change.map((x,j)=>'<div><small>'+['Cash · USD','Free hours','Career','Social'][j]+' / avg</small><strong>'+signed(x,2)+'</strong></div>').join('')
 $('tailRisk').textContent='10th percentile '+signed(row.p10,3)+' · worst '+signed(row.worst,3)+' · best '+signed(row.best,3)
 $('evidence').hidden=true
 $('counterexample').textContent='Show a loss →'
 $('counterexample').disabled=!row.losses
 $('trainingTable').innerHTML='<tr><th>Rule</th>'+robust.environments.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+tunedModel.history.map(h=>'<tr><td>'+explainGuard(h.slice(0,3))+'</td>'+h.slice(3).map(n=>'<td>'+signed(n/1000,3)+'</td>').join('')+'</tr>').join('')
}
$('counterexample').onclick=()=>{
 const el=$('evidence')
 if(!el.hidden){el.hidden=true;$('counterexample').textContent='Show a loss →';return}
 const row=validationData.scores[pickedRule][environment]
 const sample=robust.generate(catalog,tunedModel.validationSeed,row.bad+1).at(-1)
 const p=robust.play(sample,environment,0,true),b=robust.play(sample,environment,validationData.policies[pickedRule],true)
 let html='<p>Worst recorded pair · sample '+(row.bad+1)+'. Only decisions that changed are shown.</p><div class="list"><table><tr><th>Day</th><th>Offer</th><th>Cash</th><th>Hours</th><th>Prime</th><th>'+variants[pickedRule]+'</th></tr>'
 p.rows.forEach((r,j)=>{
    if((r[0]==='Accepted')===(b.rows[j][0]==='Accepted'))return
    const [day,name,d,h]=p.events[j]
    html+='<tr><td>'+day+'</td><td>'+name+'</td><td>'+amount(d)+'</td><td>'+h+'</td><td>'+r[0]+'</td><td>'+b.rows[j][0]+'</td></tr>'
 })
 el.innerHTML=html+'</table></div>'
 el.hidden=false
 $('counterexample').textContent='Close example'
 el.scrollIntoView({block:'nearest'})
}
$('useRule').onclick=()=>{
 if(session&&session.events.length>1&&!confirm('Replace the live history with a fresh synthetic month?'))return
 switchMode(true,true)
 const rule=validationData.policies[pickedRule].slice()
 B.push({name:'Test rule',policy:robust.baseline.slice(),guard:rule,manual:'test',trace:[B[0].trace[0].slice()]})
 options(B.length-1,0);draw()
 window.scrollTo(0,0)
}
$('labBtn').onclick=enterConditions
$('stressLink').onclick=enterConditions
$('ruleBack').onclick=()=>{switchMode(false,false,true);window.scrollTo(0,0)}
