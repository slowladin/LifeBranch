'use strict'
const J=require('./journey.js')
const {report,receipts}=require('./journey-live.json'),controls=require('./journey-advice.json')
const records=new Map(Object.values(receipts).map(x=>[x.record.sandbox,x.record]))
const pairs=new Map(report.finalists.flatMap(f=>f.exam.map(t=>[t.sandbox,t])))
function score(label,mode){
  const tally={label,n:pairs.size,days:0,success:0,first:0,agreed:0,drafts:0}
  for(const [id,t] of pairs){
    const r=mode?controls[mode][id].record:records.get(id)
    const valid=r.trace.filter(e=>['Proposed','Dinner protected','Passed'].includes(e.status))
    const actions=valid.map(e=>e.choice)
    const sim=J.simulate(t.g,J.week(t.id),J.rules[1],actions.concat(Array(5-actions.length).fill('pass')),true)
    valid.forEach((v,i)=>{
      if(sim.days[i].outcome!==v.status)throw Error('wrong tool result')
      tally.days++
      if(v.choice==='A')tally.first++
      if(v.choice===sim.days[i].pick)tally.agreed++
    })
    if(r.trace.some(e=>e.status==='saved')){
      tally.drafts++
      tally.success+=Number(sim.success)
    }
  }
  return tally
}
console.log(JSON.stringify([score('Explicit',null),score('Advice','advice'),score('Blind','blind')]))
