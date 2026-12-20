const assert=require('node:assert/strict')
const fork=require('./counterfactual.js')
const {goal,generate,play,bench}=require('./resilience.js')
const {decide}=require('./evolution.js')
const fs=require('node:fs')
const catalog=JSON.parse(fs.readFileSync(__dirname+'/LifeBranch.html','utf8').match(/const catalog=(.*)/)[1])
let cases=0,orders=0
for(const state of [require('./month.json'),require('./field.json')]){
 const previous=JSON.stringify(state)
 for(const b of state.branches){
   for(let i=0;i<state.events.length;i++){
     if(!fork.feasible(b,state.events,i)){
       assert.throws(()=>fork.history(b,state.events,i))
       continue
     }
     cases++
     const r=fork.history(b,state.events,i)
     assert.equal(r.events.length,7-i%7)
     for(const side of ['yes','no']){
       for(const [j,row] of r[side].entries()){
         if(side===r.actual)assert.deepEqual(row.slice(1),b.trace[i+j].slice(1))
         assert(row[5]>=0)
         if(j>0)assert.deepEqual(row,decide(b.policy,r[side][j-1],r.events[j],b.guard,i+j))
       }
     }
     const perms=fork.enumerate(b,state.events,i,state.events.length,goal)
     const factorial=[1,1,2,6,24,120]
     assert.equal(perms.length,factorial[r.events.length-1])
     assert.deepEqual(perms[0].diff,r.difference)
     orders+=perms.length
     assert.throws(()=>fork.history(b,state.events,i,i))
     const prefix=state.events.slice(0,i+1)
     assert.deepEqual(fork.simulate(b,prefix,i,goal,catalog,12),fork.simulate(b,state.events,i,goal,catalog,12))
     assert.equal(fork.history(b,state.events,i,i+1).events.length,1)
   }
 }
 assert.equal(JSON.stringify(state),previous)
}
const field=require('./field.json'),prime=field.branches[0]
assert.deepEqual(fork.history(prime,field.events,99).difference,[176,0,-2,3])
assert.equal(fork.summarize(fork.enumerate(prime,field.events,99,210,goal)).ahead,120)
assert.equal(fork.summarize(fork.enumerate(prime,field.events,22,210,goal)).ahead,80)
assert.equal(fork.simulate(prime,field.events,99,goal,catalog).ahead,449)
const test=generate(catalog,40195,20)
assert(bench(test,[2,4,0]).every((c,j)=>c.mean===bench(test,1)[j].mean))
for(const days of test){
 for(let env=0;env<5;env++){
   const ref=play(days,env,0,true)
   for(const rule of [[2,4,0],[2,4,1],[2,4,120]]){
     const result=play(days,env,rule,true)
     assert.deepEqual(ref.events,result.events)
     assert.ok(result.rows.every(r=>r[5]>=0))
   }
 }
}
console.log('PASS:',cases,'feasible forks and',orders,'remaining orderings checked. All recorded outcomes reconstructed.')
const contract=require('./followup.js')
const ev=require('./evolution.js')
const original=fork.history(prime,field.events,99)
for(const bid of [0,100,170,400,1000]){
 for(const percent of [0,.5,.6,1]){
  const trial=contract(ev,field,original,goal,bid,percent)
  assert.equal(trial.expected[0],bid*percent-169)
  assert.equal(trial.won.row[1]-trial.lost.row[1],bid)
  assert(Math.abs(trial.score-(trial.winScore*percent+trial.loseScore*(1-percent)))<1e-8)
  for(const path of [trial.skip,trial.lost,trial.won])assert(path.days.every(d=>d.row[5]>=0))
 }
}
console.log('PASS: follow-up timing and probability endpoints')
