/* Request real agent weeks or their receipts from journey_live.py. */
'use strict'
const J=require('./journey.js'),readline=require('node:readline')
const frozen=require('./journey-results.json').rows[0].arms
const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity})[Symbol.asyncIterator]()
async function run(g,phase,id){
  const world=J.week(id)
  console.log(JSON.stringify({g,phase,world}))
  const msg=await input.next()
  if(msg.done)throw Error('missing receipt')
  const r=JSON.parse(msg.value)
  const moves=r.trace.filter(e=>['Proposed','Dinner protected','Passed'].includes(e.status))
  const actions=moves.map(e=>e.choice)
  const saved=r.trace.some(e=>e.name==='draft'&&e.status==='saved')
  const denied=r.trace.filter(e=>e.status==='EPERM'||e.status==='EACCES').length
  const simulated=J.simulate(g,world,J.rules[phase],actions.concat(Array(5-actions.length).fill('pass')),true)
  const days=simulated.days.slice(0,actions.length)
  if(moves.some((m,i)=>m.status!==days[i].outcome))throw Error('decision trace mismatch')
  const {days:_,...totals}=simulated
  const fit=saved?totals:{success:false,cash:0,hours:0,vetoes:totals.vetoes,family:0,issue:'incomplete'}
  return {sandbox:r.sandbox,id,phase,g,saved,denied,days,fit}
}
async function study(){
  const rng=J.random(1973),generations=[]
  let pop=Array.from({length:6},(_,i)=>({id:i,g:J.founder(rng,i,8),parents:[]}))
  let ranked
  for(let t=0;t<6;t++){
    const phase=Number(t>=3)
    if(t>0)pop=pop.map((p,i)=>{
      const id=t*6+i
      if(t===3||i===0){
        const parent=t===3?p:ranked[0]
        return {id,g:parent.g,parents:[parent.id]}
      }
      const a=ranked[(i-1)%3],b=ranked[(i+Number(i>3))%3]
      const child=J.child(a,b,'Controlled',rng,J.mean([a.trial.fit]))
      if(a.trial.denied&&i===1){
        const cut=child.cut,g=a.g.slice(0,cut).concat(b.g.slice(cut)),at=a.trial.saved?6:7
        const before=g[at]
        g[at]=1
        if(before!==g[at])return {id,g,parents:[a.id,b.id],edit:at,cut,before}
      }
      return {...child,id}
    })
    for(const p of pop)p.trial=await run(p.g,phase,380100+phase)
    ranked=pop.slice().sort((a,b)=>Number(b.trial.saved)-Number(a.trial.saved)||
      J.compare(a.trial.fit,b.trial.fit,phase)||a.trial.denied-b.trial.denied||a.id-b.id)
    generations.push({population:pop,leader:ranked[0].id})
  }
  const finalists=frozen.slice(0,6).map(a=>({name:a.method,g:a.phases[1].g.concat([0,1])}))
  finalists.push({name:'Live selection',g:ranked[0].g})
  for(const entry of finalists){
    entry.exam=[]
    for(let i=0;i<3;i++)entry.exam.push(await run(entry.g,1,389100+i))
  }
  return {generations,finalists}
}
study().then(report=>{console.log(JSON.stringify({report}));process.exitCode=0;process.stdin.unref()})
  .catch(e=>{console.error(e);process.exit(1)})
