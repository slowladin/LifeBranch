const protectedRun=__SECURED__
let isProtected=false
const atlas={scale:1,x:0,y:0,drag:null,active:0,layer:'choices',last:-1,lastCount:0}
const traits=[
 ['Prime','The generalist','Keeps cash and time in balance.'],
 ['Wealth','The saver','Protects a larger cash reserve.'],
 ['Freedom','The timekeeper','Prices free hours above the other goals.'],
 ['Ambition','The builder','Favors paid work and career growth.'],
 ['Balance','The planner','Balances a cash buffer with skill growth.'],
 ['Fusion','The connector','Values career and social opportunities.'],
 ['Orbit','The specialist','Spends time readily to build skills.']
]
function labelGuard(b){
 const g=b.guard||0
 return Array.isArray(g)?explainGuard(g):guards[g]
}
function branchRole(b){
 const t=traits.find(t=>t[0]===b.name)
 if(t)return t.slice(1)
 if(b.parent)return ['Child of '+b.parent,'Born after day '+b.born/7+'. '+labelGuard(b)+'.']
 return ['Experiment',labelGuard(b)]
}
function describe(b,i){
 if(i<(b.born||0))return 'Inherited from '+b.parent
 const [,,cash,h,c,s]=E[i],row=b.trace[i],prev=b.trace[i-1]||initial
 const [m,time,k,f,r]=b.policy
 const score=m*cash+20*(k*c+f*s-time*h)
 const reasons={
 'Fixed':'Fixed event for every path.',
 'Blocked input':'Ignored untrusted text. No action was requested from the host.',
 'Accepted':'Value '+signed(score)+' exceeded zero. '+row[5]+' h remain today.',
 'Cash reserve':'This would leave $'+(prev[1]+cash)+', below the $'+r*100+' reserve.',
 'Below threshold':'Value '+score+' did not exceed zero.',
 'Policy guard':'Held back by this rule: '+labelGuard(b)+'.',
 'No time':'Needs '+h+' h. Only '+prev[5]+' h remained.'}
 return reasons[row[0]]||row[0]
}
function memoryCard(b,t){
 const [title,subtitle]=branchRole(b),steps=[]
 for(let end=(b.born||0)+35;end<=t+1;end+=35){
   const delta0=delta(b.trace[end-1],b.trace[end-36]||initial)
   const missed=b.trace.slice(end-35,end).filter(r=>r[0]==='No time').length
   steps.push('<div><small>D'+end/7+'</small> '+amount(delta0[0])+' · '+delta0[1]+' h free · '+missed+' time conflicts</div>')
 }
 $('profileName').textContent=b.name+' · '+title
 $('profileRule').textContent=subtitle
 $('explain').textContent=E[t][1]+' — '+describe(b,t)
 $('memory').innerHTML=steps.join('')||'The first five-day summary is still forming.'
 $('profileWeight').textContent='Cash '+b.policy[0]+'  /  Time '+b.policy[1]+'  /  Career '+b.policy[2]+'  /  Social '+b.policy[3]+'  /  $'+b.policy[4]*100+' reserve'
}
function renderCouncil(b){
 const card=$('council')
 card.hidden=!b?.council
 if(card.hidden)return
 const c=b.council
 const response={session:'Session',retry:'Numeric retry',invalid:'Invalid reply',duplicate:'Duplicate'}
 let k=0
 $('candidates').replaceChildren()
 c.methods.forEach((v,i)=>{
   const valid=['session','retry'].includes(v),p=valid?c.ideas[k]:null
   const el=document.createElement('article')
   const win=valid&&k===c.pick
   el.className=win?'chosen':''
   const name=document.createElement('small')
   name.textContent=(i?'Critic':'Analyst')+' · '+response[v]+(c.reasons[i]==='none'?'':' · '+(v==='invalid'?'retry rejected after ':'initial ')+c.reasons[i])
   const rule=document.createElement('h3')
   const parent=B.find(x=>x.name===b.parent)
   const copied=valid?p.slice(0,4).findIndex((a,k)=>a!==parent.policy[k]):-1
   rule.textContent=valid?explainGuard(p.slice(5))+(copied<0?'':' · '+labels[copied]+' from '+c.donor):'No proposal admitted'
   const verdict=document.createElement('p')
   verdict.textContent=valid?'Replay '+signed(c.ratings[k],3)+(win?' · selected':' · alternative'):'This response was discarded.'
   el.append(name,rule,verdict)
   $('candidates').append(el)
   if(valid)k++
 })
 const o=c.opportunity
 $('skipLesson').textContent=o[0]?'Replay of event '+o[0]+' · passing on “'+E[o[0]-1][1]+'” would have changed the last window by '+amount(o[1])+', '+signed(o[2])+' h, '+signed(o[3])+' career and '+signed(o[4])+' social points.':'No profitable single skip was found in the prior five days.'
 $('exchange').textContent=b.parent+' shared '+c.history.length+' completed window(s). Peer: '+c.donor+'. Prior trial results: '+c.lessons.length+'.'
 $('pastLessons').replaceChildren()
 for(const [d,cash,hours,career,social,pi,ci] of c.lessons){
    const peers=B.filter(x=>!x.manual)
    const line=document.createElement('p')
    line.textContent='D'+d+' · '+peers[pi].name+' → '+peers[ci].name+' · '+labelGuard(peers[ci])+' · '+amount(cash)+', '+signed(hours)+' h, '+signed(career)+' career, '+signed(social)+' social'
    $('pastLessons').append(line)
 }
 $('pastLessons').parentElement.hidden=!c.lessons.length
 $('denials').textContent='OpenShell · '+c.blocked.filter(Boolean).length+'/3 denied · read outside, append input, create input. Replay matched.'
}
function applyPan(){
 const a=atlas
 a.x=Math.min(790-790/a.scale,Math.max(a.x,0))
 a.y=Math.min(342-342/a.scale,Math.max(a.y,0))
 $('tree').setAttribute('viewBox',[a.x,a.y,790/a.scale,342/a.scale].join(' '))
 $('zoomLabel').textContent=Math.round(a.scale*100)+'%'
 $('tree').style.minWidth=a.scale>1?'0':''
 $('tree').style.touchAction=a.scale>1?'pinch-zoom':'auto'
}
function zoom(f){
 const a=atlas,old=a.scale
 a.scale=f===0?1:Math.max(1,Math.min(4,a.scale*f))
 a.x+=395*(1/old-1/a.scale);a.y+=171*(1/old-1/a.scale)
 applyPan()
}
$('zoomIn').onclick=()=>zoom(1.35)
$('zoomOut').onclick=()=>zoom(1/1.35)
$('zoomLabel').onclick=()=>zoom(0)
$('tree').onpointerdown=e=>{
 if(atlas.scale<=1||e.target.closest('[data-i],[data-event]'))return
 $('tree').setPointerCapture(e.pointerId)
 atlas.drag=[e.clientX,e.clientY,atlas.x,atlas.y]
}
$('tree').onpointermove=e=>{
 const a=atlas
 if(!a.drag)return
 const factor=790/$('tree').clientWidth/a.scale
 a.x=a.drag[2]+(a.drag[0]-e.clientX)*factor
 a.y=a.drag[3]+(a.drag[1]-e.clientY)*factor
 applyPan()
}
$('tree').onlostpointercapture=()=>atlas.drag=null
function chartFinish(active,t,A){
 const svg=$('tree')
 $('mapTitle').textContent=atlas.layer==='family'?'Policy ancestry':'Decision tree'
 if(atlas.layer==='family'){
   const h=active.filter(i=>B[i].born)
   const roots=active.filter(i=>!B[i].born)
   const positions={},lines=[],nodes=[]
   const lineage=new Set([B[A].name]),descendants=new Set(lineage)
   for(let b=B[A];b.parent;b=B.find(x=>x.name===b.parent))lineage.add(b.parent)
   for(const i of active)if(descendants.has(B[i].parent))descendants.add(B[i].name)
   const maxDepth=Math.max(2,...h.map(i=>B[i].depth))
   const ranks=[roots]
   for(let d=1;d<=maxDepth;d++){
     const parentRank=i=>ranks[d-1].findIndex(j=>B[j].name===B[i].parent)
     ranks.push(h.filter(i=>B[i].depth===d).sort((a,b)=>parentRank(a)-parentRank(b)))
   }
   for(const i of active){
     const b=B[i],rank=ranks[b.depth||0],x=32+(b.depth||0)*610/maxDepth
     const y=b.born?rank.length===1?162:42+248*rank.indexOf(i)/(rank.length-1):22+295*roots.indexOf(i)/(roots.length-1)
     positions[b.name]=[x,y]
     const c=lineage.has(b.name)?'#0071e3':descendants.has(b.name)?'#08856b':'#c6c8cf'
     const ink=i===A?'white':c==='#c6c8cf'?'#56565d':c
     const fill=i===A?c:c==='#0071e3'?'#f0f7ff':c==='#08856b'?'#f1faf6':'#f7f7f9'
     if(b.parent){
       const [px,py]=positions[b.parent]
       const from=px+93
       lines.push('<path d="M'+from+' '+py+' C'+(from+31)+' '+py+' '+(x-35)+' '+y+' '+x+' '+y+'" fill="none" stroke="'+c+'" stroke-width="2" opacity=".8"/>')
     }
     nodes.push('<g tabindex="0" role="button" aria-label="'+b.name+'" data-i="'+i+'"><rect x="'+x+'" y="'+(y-14)+'" width="93" height="28" rx="10" fill="'+fill+'" stroke="'+c+'" stroke-width="'+(i===A?3:1)+'"/><text x="'+(x+9)+'" y="'+(y+5)+'" font-size="15" font-weight="500" fill="'+ink+'">'+b.name+'</text>'+(b.born?'<text x="'+(x+6)+'" y="'+(y+30)+'" font-size="12" fill="#65656b">D'+b.born/7+' · G'+b.depth+'</text>':'')+'</g>')
   }
   svg.innerHTML=lines.join('')+nodes.join('')
   $('msg').textContent=h.length?'Each line links a parent and a new trial. D = review day · G = generation.':'Original policies. New trials appear every five days in Live and Agent lab.'
 }
 const forks=svg.querySelectorAll('[data-event]').length
 const grew=atlas.lastCount!==active.length||atlas.forks!==forks
 atlas.forks=forks
 if(t>atlas.last&&grew&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const line of svg.querySelectorAll('path')){
      const size=line.getTotalLength()
      line.animate([{strokeDasharray:size+' '+size,strokeDashoffset:size},{strokeDasharray:size+' '+size,strokeDashoffset:0}],{duration:340,easing:'ease-out'})
    }
    for(const g of svg.querySelectorAll('[data-i]'))g.animate([{opacity:.25,transform:'translateX(-6px)'},{opacity:1,transform:'translateX(0)'}],{duration:380})
 }
 atlas.last=t;atlas.lastCount=active.length
 applyPan()
 memoryCard(B[A],t)
 $('caseBadge').textContent=isProtected?'OpenClaw with OpenShell':live?'Live simulation':reviewMode?'First experiment':'Saved month'
}
$('layer').onclick=()=>{
 atlas.layer=atlas.layer==='choices'?'family':'choices'
 $('layer').textContent=atlas.layer==='choices'?'Ancestry':'Decisions'
 zoom(0);draw()
}
$('securedBtn').onclick=()=>{if(!pending){switchMode(false,false,true,true);window.scrollTo(0,0)}}
$('retryReview').onclick=()=>{if(!pending&&session?.pausedReview)requestTrial(session.pausedReview)}
