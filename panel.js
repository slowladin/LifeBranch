const accessKey=''
const field=__FIELD__
const tests=new WeakMap()
let reviewMode=false,pending=false,selectedTrial=null
const signed=(v,n=0)=>(v>0?'+':'')+v.toFixed(n)
function outcome(b,n){
 const r=evaluate(b,B,n)
 if(!r)return 'Awaiting events'
 if(r.count<35)return r.count+' / 35 tested'
 return Math.abs(r.score)<1e-8?'Tie':r.score>0?'Ahead '+signed(r.score,3):'Behind '+signed(r.score,3)
}
function renderLab(n){
 $('lab').hidden=!live&&!reviewMode
 if($('lab').hidden)return
 const trials=B.filter(b=>b.born&&b.born<=n)
 const b=trials.find(x=>x.name===selectedTrial)||trials.at(-1)
 $('coach').textContent=reviewMode?'OpenClaw · Verified run':accessKey?'OpenClaw · Local Qwen3':'On device · Local search'
 $('advance').hidden=!live
 $('advance').disabled=pending||!!session?.pausedReview||E.length===210
 $('advance').textContent=pending?'Waiting for OpenClaw…':E.length===210?'Month complete':'Skip to day '+Math.min(30,5*(Math.floor(E.length/35)+1))+' →'
 $('rounds').innerHTML=checkpoints.map((c,i)=>{
   const trial=trials.find(x=>x.born===c)
   return '<button data-round="'+i+'" '+(trial?'':'disabled')+' aria-pressed="'+(!!trial&&trial===b)+'"><small>Day '+c/7+'</small> '+(trial?trial.name:'Upcoming')+'<span>'+(trial?outcome(trial,n):'Five-day trial')+'</span></button>'
 }).join('')
 $('analysis').hidden=!b
 $('learn').textContent=pending?'Evaluating the last five days. The stream waits for the proposal.':!b?'Every five days the leading policy gets a challenger. The next 35 events test it against its parent.':'Each trial inherits its parent’s history. Scores compare the next five days using priorities frozen at birth.'
 renderCouncil(b)
 if(!b)return
 const p=B.find(x=>x.name===b.parent),r=evaluate(b,B,n)
 const changed=b.policy.map((v,i)=>v===p.policy[i]?'':(labels[i]||'Reserve')+' '+p.policy[i]+' → '+v).filter(Boolean)
 if(JSON.stringify(p.guard||0)!==JSON.stringify(b.guard))changed.push(labelGuard(b))
 $('lineage').textContent=p.name+' → '+b.name+'  ·  Generation '+b.depth
 $('source').textContent=b.source+' · '+changed.join(' · ')
 const first=b.trace.findIndex((v,i)=>i>=b.born&&i<Math.min(n,b.born+35)&&(v[0]==='Accepted')!==(p.trace[i][0]==='Accepted'))
 $('reason').textContent='Prior 5 days: '+b.missed[0]+' skipped for time, '+b.missed[1]+' for cash, '+b.missed[2]+' for value. Backtest '+signed(b.training,3)+'.'
 $('difference').disabled=first<0
 $('difference').textContent=first<0?'No split in test window':'First split · day '+E[first][0]+' →'
 $('difference').onclick=()=>{
   stop();$('day').value=first+1;options(B.indexOf(b),B.indexOf(p));draw()
   $('events').scrollIntoView({block:'center'})
 }
 $('results').textContent=r?'vs parent: '+r.differences.map((v,i)=>signed(v)+[' USD',' h',' career',' social'][i]).join('  ·  '):'The next event begins the test.'
 $('validation').hidden=!r||r.count!==35
 if(r&&r.count===35){
   if(!tests.has(b))tests.set(b,pairedStress(p,b,catalog))
   const stats=tests.get(b)
   $('robust').textContent=stats.ahead+' ahead · '+stats.ties+' tied · '+stats.behind+' behind   /   Mean '+signed(stats.mean,3)+(stats.ties===100?' · No measured advantage in any sample.':'')
   ;[stats.ahead,stats.ties,stats.behind].forEach((v,j)=>$('bar').children[j].style.width=v+'%')
   $('stressLink').hidden=!reviewMode||isProtected||b.name!=='Trial 2'
   $('adopt').textContent='Try '+b.name+' in a new month →'
   $('adopt').disabled=pending
   $('adopt').onclick=()=>{
      if(pending)return
      stop();draw()
      if(session&&session.events.length>1&&!confirm('Replace the current live run? This copies only the policy into a new synthetic month.'))return
      switchMode(true,true)
      const imported={name:'Adopted',policy:b.policy.slice(),guard:b.guard,trace:[B[0].trace[0].slice()]}
      B.push(imported);options(B.length-1,0);draw()
   }
   $('trail').replaceChildren()
   for(let i=b.born;i<b.born+35;i++){
     if((b.trace[i][0]==='Accepted')===(p.trace[i][0]==='Accepted'))continue
     const el=document.createElement('button'),[day,name,cash,hours]=E[i]
     el.textContent='Day '+day+' · '+name+' ('+signed(cash)+' USD, '+hours+' h)  /  '+p.name+': '+p.trace[i][0]+' → '+b.name+': '+b.trace[i][0]
     el.onclick=()=>{if(pending)return;stop();$('day').value=i+1;options(B.indexOf(b),B.indexOf(p));draw();$('events').scrollIntoView({block:'center'})}
     $('trail').append(el)
   }
   if(!$('trail').children.length)$('trail').textContent='Both policies made the same choices.'
 }
 $('objective').textContent='Cash / time / career / social: '+b.goal.join(' / ')+'  ·  '+outcome(b,n)
}
$('rounds').onclick=e=>{
 const el=e.target.closest('button')
 if(el&&!el.disabled&&!pending){stop();selectedTrial='Trial '+(+el.dataset.round+1);const j=B.findIndex(b=>b.name===selectedTrial);options(j,B.findIndex(b=>b.name===B[j].parent));draw()}
}
function finishTrial(review,model,origin){
 const child=spawn(session,review,model,origin)
 selectedTrial=child.name
 options(B.indexOf(child),B.indexOf(review.parent))
}
async function requestTrial(review){
 const wasRunning=!!timer
 stop()
 pending=true
 seekEnd()
 const begin=Date.now()
 const label=()=>$('workStatus').textContent='Reviewing day '+review.n/7+' · OpenClaw and OpenShell · '+Math.floor((Date.now()-begin)/1000)+' s elapsed'
 label()
 const clock=setInterval(label,1000)
 try{
   const res=await fetch('/proposal',{method:'POST',headers:{'X-LifeBranch':accessKey,'X-Run':session.run,'Content-Type':'application/json'},body:JSON.stringify(memoryPacket(session,review)),signal:AbortSignal.timeout(450000)})
   if(!res.ok)throw Error('Missing approval')
   const child=admit(session,review,await res.json())
   selectedTrial=child.name
   options(B.indexOf(child),B.indexOf(review.parent))
   session.pausedReview=null
 }catch{session.pausedReview=review}
 finally{clearInterval(clock);pending=false}
 if(!session.pausedReview&&wasRunning&&!document.hidden)runLive()
 else seekEnd()
}
function stepCheckpoint(){
 if(pending||!live||session.pausedReview||E.length===210)return
 stop()
 const end=checkpoints.find(i=>i>E.length)||210
 while(E.length<end-1)record(session,nextEvent())
 arrive()
}
$('advance').onclick=stepCheckpoint
$('jump').onclick=stepCheckpoint
$('fieldBtn').onclick=()=>{if(!pending)switchMode(false,false,true)}
function toggleControls(){
 $('blockedReview').hidden=!live||pending||!session?.pausedReview
 $('workStatus').hidden=!pending
 for(const id of ['trustBtn','trustStart','meOpen','meStart','meAlex','homeBtn','securedBtn','saveRun','labBtn','choiceBtn','liveBtn','fieldBtn','replayBtn','day','fresh','merge','speed','diff','jump','step','run','play'])$(id).disabled=pending
 if(live){
   for(const id of ['step','run','jump'])$(id).disabled=pending||!!session?.pausedReview||E.length===210
   $('play').disabled=pending||+$('day').value===E.length
   $('jump').textContent=pending?'Thinking…':'Next review'
   for(const el of document.querySelectorAll('[data-offer]'))el.disabled=pending||!!session.pausedReview||E.length%7===0
 }
 $('merge').disabled=pending||reviewMode
 $('merge').hidden=reviewMode
}
