// Rows hold reason, cash, accumulated free hours, career, social, hours left today.
const guards=['Standard threshold','Save 2 hours until offer 4','Skip costs over $60','Skip unpaid blocks of 3h or more']
const initial=['Start',400,0,0,0,0]
const policy6=b=>[...b.policy,...[b.guard||0].flat()]
const checkpoints=[35,70,105,140,175]
function decide([m,t,k,f,r],previous,[day,,d,h,c,s,fixed],guard=0,index=0){
 let [,cash,free,career,social,left]=previous||initial
 if(fixed){left=[0,6].includes(day%7)?9:5;free+=left}
 const protectedTime=Array.isArray(guard)
  ? index%7<guard[1]&&h>0&&left-h<guard[0]&&!(guard[2]>0&&d>=guard[2])
  : guard===1&&index%7<4&&h>0&&left-h<2
 const veto=protectedTime||(guard===2&&d< -60)||(guard===3&&h>=3&&d<=0)
 const reason=fixed?'Fixed':!(d||h||c||s)?'Blocked input':h>left?'No time':
   d<0&&cash+d<r*100?'Cash reserve':m*d+20*(k*c+f*s-t*h)<=0?'Below threshold':
   veto?'Policy guard':'Accepted'
 if(fixed||reason==='Accepted'){left-=h;free-=h;cash+=d;career+=c;social+=s}
 return [reason,cash,free,career,social,left]
}
function record(state,event){
 const i=state.events.length
 state.events.push(event)
 for(const b of state.branches)b.trace.push(decide(b.policy,b.trace.at(-1),event,b.guard,i))
}
function delta(a,b){return a.slice(1,5).map((v,j)=>v-b[j+1])}
// An absolute scale keeps a trial independent of other branches added later.
function utility(change,w){
 const scale=[100,2,5,5]
 return change.reduce((sum,n,i)=>sum+n*w[i]/scale[i],0)/(w.reduce((a,b)=>a+b,0)||1)
}
function diagnose(state,weights){
 const n=state.events.length
 if(!checkpoints.includes(n)||state.branches.some(b=>b.born===n))throw Error('Not at a new checkpoint')
 const goal=weights.some(Boolean)?weights.slice():[25,25,25,25]
 const candidates=state.branches.filter(b=>!b.manual)
 const gain=b=>delta(b.trace[n-1],b.trace[n-36]||initial)
 const parent=candidates.reduce((a,b)=>utility(gain(b),goal)>utility(gain(a),goal)?b:a)
 const window=parent.trace.slice(n-35,n)
 const missed=['No time','Cash reserve','Below threshold'].map(reason=>window.filter(r=>r[0]===reason).length)
 return {n,parent,payload:{goal,parent:policy6(parent),result:gain(parent),missed}}
}
function spawn(state,review,model,origin='Local search'){
 const {n,parent,payload}=review
 if(n!==state.events.length||!state.branches.includes(parent)||state.branches.some(b=>b.born===n))throw Error('Stale proposal')
 const used=new Set(state.branches.filter(b=>!b.manual).map(b=>policy6(b).join()))
 const valid=p=>Array.isArray(p)&&[6,8].includes(p.length)&&p.every((v,i)=>Number.isInteger(v)&&v>=(p.length===8?[0,0,0,0,0,1,2,0][i]:0)&&v<=([10,10,10,10,10,p.length===6?3:4,6,240][i]))&&!used.has(p.join())
 const score=p=>{
   let row=parent.trace[n-36]||initial
   for(let j=n-35;j<n;j++)row=decide(p,row,state.events[j],p.length===8?p.slice(5):p[5],j)
   return utility(delta(row,parent.trace[n-1]),payload.goal)
 }
 // Compare local mutations on the completed window only. Trials begin after it.
 let best=null,training=-Infinity,source='Local search'
 const consider=p=>{
   if(!valid(p))return
   const value=score(p)
   if(value>training){best=p;training=value}
 }
 const base=payload.parent
 for(let g=0;g<4;g++)for(let axis=0;axis<5;axis++)for(const step of [-3,-1,1,3]){
   const p=base.slice(0,6);p[axis]+=step;p[5]=g;consider(p)
 }
 // A valid model proposal gets its own prospective trial even on a weak backtest.
 if(valid(model)){
   best=model.slice();training=score(best);source='OpenClaw'
 }else if(origin==='OpenClaw')source='Local search · duplicate or invalid model'
 else if(origin==='Unavailable')source='Local search · model unavailable'
 if(!best)throw Error('No unused policy')
 const child={name:'Trial '+n/35,policy:best.slice(0,5),guard:best.length===8?best.slice(5):best[5],born:n,
   parent:parent.name,depth:(parent.depth||0)+1,goal:payload.goal,source,training,
   missed:payload.missed,trace:parent.trace.slice(0,n).map(r=>r.slice())}
 state.branches.push(child)
 return child
}
function evaluate(child,branches,at){
 const parent=branches.find(b=>b.name===child.parent)
 const end=Math.min(at,child.born+35)
 if(end<=child.born)return null
 const differences=delta(child.trace[end-1],parent.trace[end-1])
 return {count:end-child.born,differences,score:utility(differences,child.goal)}
}
// A paired five-day test with the same starting ledger and offers in each pair.
// This catalogue is independent of the recorded trial's outcome.
function pairedStress(parent,b,templates,seed=21739,count=100){
 const random=n=>{seed=seed*48271%2147483647;return seed%n}
 let ahead=0,ties=0,behind=0,total=0
 const opening=parent.trace[b.born-1]
 for(let run=0;run<count;run++){
   let p=opening,child=opening
   for(let i=b.born;i<b.born+35;i++){
     const day=Math.floor(i/7)+1
     let event
     if(i%7===0){
       const charge=day===12?-180:day===21?-110:-14
       event=[day,'Fixed',charge,0,0,0,true]
     }else{
       let [name,cash,hours,career,social]=templates[random(templates.length)]
       if(cash>0)cash+=random(41)
       if(cash<0)cash+=Math.trunc(-cash*(random(81)-40)/100)
       if(hours>1)hours+=random(3)-1
       if(career)career=Math.max(1,career+random(5)-2)
       if(social)social=Math.max(1,social+random(5)-2)
       event=[day,name,cash,hours,career,social,false]
     }
     p=decide(parent.policy,p,event,parent.guard,i)
     child=decide(b.policy,child,event,b.guard,i)
   }
   const diff=utility(delta(child,p),b.goal)
   total+=diff
   if(Math.abs(diff)<1e-8)ties++
   else if(diff>0)ahead++
   else behind++
 }
 return {ahead,ties,behind,mean:total/count}
}
function memoryPacket(state,review){
 const {parent,n,payload}=review
 const group=state.branches.filter(b=>!b.manual)
 const memory=[],lessons=[]
 const add=(dest,start,a,b)=>dest.push([start,...delta(a,b)])
 for(let end=35;end<=n;end+=35){
   if(end>(parent.born||0))add(memory,end/7,parent.trace[end-1],parent.trace[end-36]||initial)
 }
 for(const b of group){
   if(b.born&&b.born+35<=n){
     const root=group.find(j=>j.name===b.parent)
     add(lessons,b.born/7,b.trace[b.born+34],root.trace[b.born+34])
     lessons.at(-1).push(group.indexOf(root),group.indexOf(b))
   }
 }
 const gain=b=>utility(delta(b.trace[n-1],b.trace[n-36]||initial),payload.goal)
 const donor=group.filter(b=>b!==parent).sort((a,b)=>gain(b)-gain(a))[0]
 return {n,start:(parent.trace[n-36]||initial).slice(1),offers:state.events.slice(n-35,n).map(e=>e.slice(2,6)),weights:payload.goal,
   policies:group.map(b=>[...b.policy,...[b.guard||0].flat()]),parent:group.indexOf(parent),donor:group.indexOf(donor),history:memory,lessons}
}

function menuPolicies(facts,admitted){
 const {policies,parent,donor}=facts,base=policies[parent],peer=policies[donor]
 const axes=[0,1,2,3].filter(i=>base[i]!==peer[i])
 const menu=[],guards=[[2,4,0],[3,5,75],[1,3,40],[4,6,110],[2,5,90],[3,4,55],[2,6,120],[1,4,65],[4,5,90],[3,6,100]]
 for(let i=0;i<20&&menu.length<4;i++){
    const p=[...base.slice(0,5),...guards[i%10]]
    if(axes.length&&Boolean(i%2)!==(i>=10)){
       const j=axes[i%axes.length];p[j]=peer[j]
    }
    if(![...policies,...admitted,...menu].some(x=>x.join()===p.join()))menu.push(p)
 }
 return menu
}
function admit(state,review,proof){
 const facts=memoryPacket(state,review),p=review.parent,choices=proof.ideas
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 const history=p.trace.slice(review.n-35,review.n)
 let best=0,skip=[0,0,0,0,0]
 for(let i=review.n-35;i<review.n;i++){
   if(p.trace[i][0]!=='Accepted')continue
   let end=p.trace[i-1]
   for(let j=i+1;j<review.n;j++)end=decide(p.policy,end,state.events[j],p.guard,j)
   const change=delta(end,p.trace[review.n-1]),score=utility(change,facts.weights)
   if(score>best+1e-8){best=score;skip=[i+1,...change]}
 }
 if(!eq(proof.opportunity,skip)||!eq(proof.missed,[...review.payload.missed,history.filter(r=>r[0]==='Policy guard').length]))throw Error('Incorrect lesson')
 if(!Array.isArray(proof.routes)||!Array.isArray(proof.reasons)||proof.routes.length!==2||proof.reasons.length!==2||
    !proof.routes.every((v,i)=>['session','retry','invalid'].includes(v)&&[v,'duplicate','invalid'].includes(proof.methods[i])&&
       (v==='session'?proof.reasons[i]==='none':['format','runtime','timeout'].includes(proof.reasons[i]))))throw Error('Invalid origin')
 if(!Array.isArray(choices)||new Set(choices.map(c=>JSON.stringify(c))).size!==choices.length||
    proof.methods.filter(x=>['session','retry'].includes(x)).length!==choices.length||choices.length<1||choices.length>2||!Number.isInteger(proof.pick)||
    !choices[proof.pick]||proof.blocked?.length!==3||!proof.blocked.every(v=>v===true)||
    proof.ratings?.length!==choices.length||proof.methods?.length!==2||
    !proof.methods.every(x=>['session','retry','duplicate','invalid'].includes(x))||
    JSON.stringify(proof.closing)!==JSON.stringify(p.trace[review.n-1].slice(1))||
    proof.pick!==proof.ratings.indexOf(Math.max(...proof.ratings)))throw Error('Missing or inconsistent verdict')
 for(const [i,choice] of choices.entries()){
    if(!menuPolicies(facts,choices.slice(0,i)).some(x=>eq(x,choice)))throw Error('Rule outside menu')
    const diff=choice.slice(0,5).map((w,j)=>w===p.policy[j]?-1:j).filter(j=>j!==-1)
    if(diff.length>1||diff.some(j=>j===4||choice[j]!==facts.policies[facts.donor][j]))throw Error('Invalid donor')
    if(choice.length!==8||!Number.isFinite(proof.ratings[i]))throw Error('Invalid candidate')
    const mock={events:state.events,branches:state.branches.slice()}
    const trial=spawn(mock,review,choice,'OpenClaw')
    if(trial.source!=='OpenClaw'||Math.abs(trial.training-proof.ratings[i])>1e-6)throw Error('Rejected proposal')
 }
 const b=spawn(state,review,choices[proof.pick],'OpenClaw')
 b.council={...proof,donor:state.branches.filter(a=>!a.manual)[facts.donor].name,history:facts.history,lessons:facts.lessons}
 return b
}
if(typeof module!=='undefined')module.exports={admit,memoryPacket,delta,utility,record,diagnose,spawn,checkpoints,evaluate,decide,policy6,pairedStress}
