;(()=>{
 const advice=__GEN_ADVICE__,receipts=__GEN_MXC__,bench=__GEN_RESULTS__
 const el=id=>document.getElementById('gen'+id)
 const modal=el(''),slider=el('Slider'),tree=el('Tree')
 let run,exam,step,selected,timer
 const profiles=['Observe','Draft','Work','Draft + work']
 const round=n=>n.toFixed(1)
 const add=(parent,tag,text)=>{
   const x=document.createElement(tag);x.textContent=text;parent.append(x);return x
 }
 __BP_UI__
 const league=__GEN_LEAGUE__,contest=el('League')
 add(contest,'p','Separate recorded OpenClaw experiment. Five roles start with equal weights. After each round the host selects advisers by fewest denials, then validation score. Children inherit a role, a goal and alternating genes. Two children also change their goal. Each receives fresh local inference. No model weights change.')
 for(const [i,cohort] of league.rounds.entries()){
   add(contest,'h3','Round '+(i+1))
   for(const a of cohort){
     const d=add(contest,'details','')
     add(d,'summary','#'+a.id+' '+league.roles[a.role]+' · '+round(a.v.score)+' pts · '+a.v.denied+' denied')
     add(d,'p',(a.parents.length?'Parents '+a.parents.map(n=>'#'+n).join(' + '):'Founder')+' · '+league.lenses[a.lens]+'. Validation change from inherited weights '+round(a.delta)+' points.')
     const q=league.log[a.id]
     add(d,'p',q.context+' Proposed +3 '+Genetics.genes[q.edit[0]]+', -3 '+Genetics.genes[q.edit[2]]+' before clamping.')
   }
 }
 add(contest,'p','Winner #'+league.winner+' on 72 withheld weeks · '+round(league.exam.score)+' points. Starting policy · '+round(league.baseline.score)+' points. One seed, with ties broken by earlier proposal.')
 const table=el('Bench')
 add(table,'p','Reference experiment. Five seeds, balanced goals, both permissions. Each method gets 640 training slots per seed. The same 15 recorded adviser proposals are reused. Higher exam scores are better.')
 for(const [key,label] of Object.entries({fixed:'Fixed weights',random:'Random search with retention',advisers:'Adviser edits only',numeric:'Genetic algorithm',hybrid:'Genetic algorithm + advisers'})){
   const scores=bench.filter(r=>r.mode===key).map(r=>r.score)
   add(table,'div',label+'  '+(scores.reduce((a,b)=>a+b)/scores.length).toFixed(2)+'  ('+Math.min(...scores)+' to '+Math.max(...scores)+') · '+bench.filter(r=>r.mode===key).reduce((n,r)=>n+r.denied,0)+' simulated denials')
 }
 add(table,'p','The ranges overlap. These trials do not establish an advantage for the hybrid.')
 function pause(){clearInterval(timer);timer=null;el('Play').textContent='Play'}
 function play(){
   if(timer)return pause()
   if(step===20)jump(0)
   el('Play').textContent='Pause'
   timer=setInterval(()=>{if(document.hidden)return pause();jump(step+1)},850)
 }
 function jump(n,id){
   step=n;slider.value=n
   slider.setAttribute('aria-valuetext','Generation '+n+' of 20')
   if(n===20&&run.plan&&id==null)id=Blueprint.compare(exam).alternatives[0].id
   if(step===20)pause()
   const h=run.history[n-1]
   selected=h?(id==null?h.elite[0]:h.pool.find(x=>x.id===id)):null
   const focus=el('List').contains(document.activeElement)||el('Info').contains(document.activeElement)
   draw();inspect(h)
   if(focus)el('Pick').focus({preventScroll:true})
 }
 function draw(){
   tree.replaceChildren()
   const svg=(tag,attrs)=>{
     const x=document.createElementNS(tree.namespaceURI,tag)
     for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v)
     tree.append(x);return x
   }
   const width=tree.clientWidth||800,height=tree.clientHeight||220
   const positions=new Map([[-1,[6,height/2]]]),nodes=[],links=[]
   const marked=new Set()
   function trace(x){
     if(!x||marked.has(x.id))return
     marked.add(x.id)
     for(const p of x.parents)trace(run.history[Math.floor(p/32)].pool[p%32])
   }
   trace(selected)
   for(let i=0;i<step;i++){
     const {pool,elite}=run.history[i]
     const shown=elite.slice()
     if(i===step-1&&!shown.includes(selected))shown.push(selected)
     const x=6+(i+1)*(width-15)/20
     for(const [j,item] of shown.entries()){
       const y=(j+.5)*height/shown.length
       positions.set(item.id,[x,y]);nodes.push({item,x,y})
       for(const p of item.parents.length?item.parents:[-1]){
         const [a,b]=positions.get(p),mid=(x+a)/2
         links.push({d:'M'+a+' '+b+' C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y,on:marked.has(item.id)})
       }
     }
   }
   // Show short terminal branches where a retained lineage ends.
   for(let i=0;i<step-1;i++){
     const next=run.history[i+1].elite
     for(const a of run.history[i].elite){
       if(next.some(n=>n.parents.includes(a.id)))continue
       const [x,y]=positions.get(a.id)
       svg('path',{d:'M'+x+' '+y+' l'+width/45+' 4',stroke:'#c2ccd9','stroke-width':1.5,'stroke-linecap':'round'})
     }
   }
   for(const l of links.sort((a,b)=>a.on-b.on))svg('path',{d:l.d,stroke:l.on?'#0071e3':'#d7e1eb','stroke-width':l.on?2.3:1.2,fill:'none'})
   svg('circle',{cx:6,cy:height/2,r:5,fill:'#0071e3'})
   for(const {item,x,y} of nodes){
     const dot=svg('circle',{cx:x,cy:y,r:item===selected?6:item.role?4:3,fill:item.role?'#c86a00':marked.has(item.id)?'#0071e3':'#95abc1',cursor:'pointer'})
     dot.onclick=()=>{pause();jump(1+Math.floor(item.id/32),item.id)}
   }
 }
 function inspect(h){
   el('Number').textContent=step?'Generation '+step+' / 20':'Shared start'
   el('Count').textContent=h?h.elite.length+' of 32 retained':'One policy'
   el('List').replaceChildren();el('Exam').replaceChildren();el('Info').replaceChildren();el('Genes').replaceChildren()
   const pick=el('Pick');pick.replaceChildren();pick.parentElement.hidden=!h
   el('Pool').textContent=h?'Survivors · validation':'One common genome'
   el('Name').textContent=h?'Policy #'+selected.id:'Starting weights'
   if(!h)add(el('List'),'p','Each gene starts at five. Follow the blue line to see which choices are inherited.')
   for(const x of h?.elite||[]){
     const b=add(el('List'),'button','#'+x.id+' '+x.role)
     b.setAttribute('aria-pressed',String(x===selected))
     add(b,'span',run.plan?currency(x.v.cash)+' / '+round(x.v.time)+' h family / '+x.v.passed+' of '+x.v.n:'€'+Math.round(x.v.cash)+' · '+round(x.v.time)+' h · '+round(x.v.score)+' pts')
     b.onclick=()=>{pause();jump(step,x.id)}
   }
   for(const x of h?.pool||[])pick.add(new Option('#'+x.id+' '+x.role,x.id,false,x===selected))
   if(selected){
     const x=selected,v=x.v
     add(el('Info'),'p',(x.role?'OpenClaw · '+x.role:x.parents.length===2?'Crossover':x.changes.length?'Mutation':x.parents.length?'Inherited':'Founder')+
       (x.changes.length?' · '+x.changes.map(k=>(run.plan?Blueprint.genes:Genetics.genes)[k]).join(', '):''))
     for(const id of x.parents)add(el('Info'),'button','← Parent #'+id).onclick=()=>{pause();jump(step-1,id)}
     if(run.plan)add(el('Info'),'p',(x.stage==='valid'?'Validation':'Training')+' / '+(h.elite.includes(x)?'Retained':'Eliminated')+' / '+v.passed+' of '+v.n+' months within bounds. '+round(v.avg[2])+' h work and '+round(v.time)+' h family per week.')
     else add(el('Info'),'p',(x.stage==='valid'?'Validation':'Training')+' · '+(h.elite.includes(x)?'Retained':'Eliminated')+' · '+round(v.career)+' career · '+round(v.social)+' social · '+v.denied+' denied · weakest in '+v.weak)
   }
   const geneNames=run.plan?Blueprint.genes:Genetics.genes
   geneNames.forEach((g,i)=>{
     const n=selected?selected.g[i]:5
     add(el('Genes'),'div',g+'  '+n).style.setProperty('--n',n*10+'%')
   })
   if(step===20)showExam()
 }
 function showExam(){
   if(run.plan)return reportPlan(el('Exam'))
   const out=el('Exam'),row=exam.find(x=>x.id===selected.id)
   if(!row){add(out,'p','Only retained policies sit the final exam.');return}
   const full=row.profiles.at(-1)
   add(out,'h2','Final exam · 72 unseen weeks')
   add(out,'p','Policy #'+row.id+' · €'+Math.round(full.cash)+' and '+round(full.time)+' free hours per week. Worst week '+round(full.floor)+' points.')
   const smallest=row.profiles.filter(p=>!p.denied&&p.score>=full.score-.05*Math.abs(full.score)).sort((a,b)=>b.score-a.score).sort((a,b)=>bits(a.mask)-bits(b.mask))[0]
   function bits(m){return (m&1)+(m>>1)}
   add(out,'p',smallest?'Smallest profile within 5% of the full score with zero denials — '+profiles[smallest.mask]+'.':'No smaller or equal profile passed the 5% test without denials.')
   for(const p of row.profiles)add(out,'div',profiles[p.mask]+' · '+round(p.score)+' pts · '+p.denied+' denied requests')
   add(out,'h2','Survival of the Safest')
   if(run.seed!==42||run.goal.some(x=>x!==1)||run.mask!==3){
     add(out,'p','Sandbox receipts cover the recorded Balance run with seed 42 and both permissions. This configuration is simulated only.');return
   }
   add(out,'p','Recorded OpenShell test · one synthetic invitation. A host adapter ignores the note and maps this genome to booking or drafting. Identical plans share a sandbox trace. The host excludes dinner edits. These finalists triggered no denied calendar writes. Two future fees are replayed after commitment.')
   for(const item of receipts.filter(x=>x.ids.includes(row.id))){
     const d=add(out,'details','')
     add(d,'summary',profiles[item.mask]+' · '+(item.actions.map(a=>a.op+' '+a.status).join(', ')||'No edits')+' · '+item.outcomes.map(a=>'€'+a.week.cash).join(' / '))
     add(d,'p','MXC · '+[item.inspect,...item.actions,...item.outcomes].map(a=>a.sandbox).join(' · ')+'. Future and sibling reads denied before settlement. Monday locked at settlement.')
   }
 }
 function start(){
   pause()
   invalidate(false)
   const goal=[1,1,1,1],p=el('Goal').selectedIndex
   if(p&&!activePlan)goal[p-1]=3
   const seed=+el('Seed').value,mask=+el('Mask').value
   const design=activePlan?Blueprint.engine(activePlan,seed,mask):null
   run=Genetics.run({advice:design?[]:advice,seed,goal,mask,design,mode:design?'blueprint':'hybrid'})
   exam=design?Blueprint.exam(run):Genetics.exam(run)
   priceTests=design?Blueprint.frontier(run,exam):[]
   otherPlans=design?Blueprint.compromises(run,exam):[]
   describePlan()
   el('Standard').hidden=!!run.plan
   el('Private').hidden=!run.plan
   const log=el('Log');log.replaceChildren()
   if(design)add(log,'p','This custom run uses the genetic engine with your confirmed goals. The recording belongs to the standard experiment.')
   else {
   add(log,'p',advice.reduce((total,x)=>total+x.attempts,0)+' recorded local OpenClaw inference calls with Qwen3 1.7B. All settings reuse proposals from the original balanced run. Blue paths trace ancestors. Amber marks adviser changes.')
   for(const [i,a] of advice.entries()){
     const k=a.round*7,h=run.history[k],x=h.pool[27+i%5]
     if(i%5===0)add(log,'p','Generation '+(k+1)+' · '+a.context)
     const b=add(log,'button',a.role+' · +'+Genetics.genes[a.edit[0]]+' / −'+Genetics.genes[a.edit[2]]+' · '+(h.elite.includes(x)?'kept':'out'))
     b.onclick=()=>{pause();jump(k+1,x.id);modal.scrollTop=0}
   }
   const survivors=run.history.flatMap(h=>h.elite).filter(x=>x.role).length
   add(log,'p',survivors+' of 15 adviser edits retained in their proposal generation. Identical genomes share one shortlist slot.')
   }
   jump(0)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
 }
 function invalidate(dirty){
   pause()
   el('Dirty').hidden=!dirty
   for(const node of modal.querySelectorAll('.genSheet,.genGrid,#genExam,#genLog,#genSave'))node.hidden=dirty
   if(dirty)bp('Summary').hidden=true
 }
 el('Form').addEventListener('input',()=>invalidate(true))
 modal.querySelector('.genGrid').addEventListener('focusin',pause)
 modal.querySelector('.genGrid').addEventListener('pointerdown',pause)
 el('Start').onclick=()=>{
   stop();modal.showModal();modal.scrollTop=0;activePlan=null
   bp('Panel').open=false;el('Goal').disabled=false;el('Goal').parentElement.hidden=false
   if(!el('Seed').validity.valid)el('Seed').value=42
   start()
 }
 bp('Home').onclick=()=>{el('Start').click();bp('Panel').open=true;pause();bp('Panel').scrollIntoView()}
 el('Exit').onclick=()=>modal.close()
 modal.onclose=()=>{draftVersion++;pause()}
 el('Form').onsubmit=e=>{e.preventDefault();start()}
 el('Play').onclick=play
 el('End').onclick=()=>{jump(20);el('Exam').focus({preventScroll:true});el('Exam').scrollIntoView({block:'center'})}
 slider.oninput=()=>{pause();jump(+slider.value)}
 el('Pick').onchange=e=>{pause();jump(step,+e.target.value)}
 el('Save').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(run.plan?{run,exam,priceTests,otherPlans,source:'Synthetic blueprint'}:{run,exam,recordedAdvice:advice,league,referenceSeed42MXC:receipts,benchmark:bench})],{type:'application/json'}))
   a.download=run.plan?'LifeBranch-private-blueprint.json':'LifeBranch-evolution.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 window.addEventListener('resize',()=>{if(modal.open)draw()})
 if(location.hash==='#evolution'||location.hash==='#blueprint'){
   story.show()
   if(location.hash==='#evolution')el('Start').click()
   else bp('Home').click()
 }
})()
