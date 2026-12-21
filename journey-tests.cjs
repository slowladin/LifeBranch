'use strict'
const assert=require('node:assert/strict')
const J=require('./journey.js'),D=require('./journey-study.cjs')
const saved=require('./journey-results.json'),repeat=require('./journey-confirm.json')
const job=(hours,fee,late=false)=>({label:'A',fee,hours,late})
const ledger=J.start(),owner=J.rules[1]
assert.equal(J.apply(ledger,[job(8,400,true)],'A',owner),'Dinner protected')
assert.equal(ledger.hours,0)
J.apply(ledger,[job(8,400)],'A',owner)
J.observe(ledger,{cancel:true,extra:3})
assert.equal(ledger.hours,8)
assert.equal(ledger.cash,0)
J.apply(ledger,[job(8,400)],'A',owner)
J.observe(ledger,{extra:3})
assert.equal(ledger.hours,19)
assert.equal(ledger.cash,400)
assert(J.grade({hours:24,cash:1000},owner).success)
assert(!J.grade({hours:25,cash:1000},owner).success)
assert(!J.grade({hours:24,cash:999},owner).success)
const train=new Set(),val=new Set(),exam=new Set()
for(const seed of [...saved.seeds,...repeat.rows.map(r=>r.seed)]){
 for(const phase of [0,1]){
  for(const [k,set] of [train,val,exam].entries())for(const w of D.weeks(seed,phase,k)){
    assert(!train.has(w.id)&&!val.has(w.id)&&!exam.has(w.id))
    set.add(w.id)
  }
 }
}
const one=J.week(123),alt=J.week(123)
alt.days[4]=J.week(999).days[3]
for(let i=0;i<100;i++){
 const g=J.founder(J.random(i),i)
 const run=w=>J.simulate(g,w,owner,null,true).days.slice(0,4)
 assert.deepEqual(run(one),run(alt))
}
let requests=0,distinct=0
for(const row of saved.rows){
 let initial
 for(const arm of row.arms.slice(0,6)){
  const result=D.evolve(row.seed,arm.method,(t,agents)=>{
    assert.equal(agents.length,32)
    if(t===0){
      const ids=agents.map(a=>a.g.join(''))
      if(!initial)initial=ids
      assert.deepEqual(ids,initial)
    }
    for(const a of agents){
      for(const [k,v] of a.g.entries())assert(v>=0&&v<J.genes[J.fields[k]].length)
      assert(a.parents.every(p=>p<t*32))
      if(arm.method==='Mutation only')assert(a.parents.length<=1)
      if(arm.method==='Random search'&&a.id%32&&t!==15)assert(!a.parents.length)
    }
  })
  assert.deepEqual(result.timeline,arm.timeline)
  for(const [phase,x] of arm.phases.entries()){
    assert.equal(x.stats.requests,480)
    assert.equal(x.validation.requests,32)
    requests+=x.stats.requests;distinct+=x.stats.distinct
    for(let i=1;i<15;i++)assert(arm.timeline[i+phase*15].rate>=arm.timeline[i-1+phase*15].rate)
    assert.deepEqual(x.test,J.mean(D.weeks(row.seed,phase,2).map(w=>J.simulate(x.g,w,J.rules[phase]))))
  }
 }
}
for(const a of saved.rows[0].arms.slice(0,6)){
 for(const item of a.lineage.filter(x=>x.parents.length===2)){
   const [m,f]=item.parents.map(id=>a.lineage[id])
   const g=m.g.slice(0,item.cut).concat(f.g.slice(item.cut))
   assert.equal(g[item.edit],item.before)
   assert.notEqual(g[item.edit],item.g[item.edit])
   g[item.edit]=item.g[item.edit]
   assert.deepEqual(g,item.g)
 }
}
assert.deepEqual(D.interval(Array(12).fill(0)),{lo:0,hi:0,mean:0})
assert.equal(repeat.rows.length,100)
console.log('PASS paired initialization, temporal isolation, owner vetoes, ancestry, budget, retention and unseen scores.',{requests,distinct})
