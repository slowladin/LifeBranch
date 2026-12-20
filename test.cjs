const assert=require('node:assert/strict')
const experiment=require('./experiment.cjs')
const {diagnose,spawn,pairedStress,evaluate,record,policy6}=require('./evolution.js')
const fixture=require('./field.json')
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'LifeBranch.html'),'utf8')
const templates=JSON.parse(html.match(/const catalog=(.*)/)[1])
for(const b of fixture.branches.slice(7)){
 const p=fixture.branches.find(x=>x.name===b.parent)
 const stats=pairedStress(p,b,templates)
 assert.equal(stats.ahead+stats.ties+stats.behind,100)
 assert.deepEqual(stats,pairedStress(p,b,templates))
 console.log(b.name,stats)
}
for(let seed=1;seed<=100;seed++){
 const state=experiment(seed)
 const B=state.branches
 assert.equal(B.length,12)
 assert.equal(new Set(B.map(b=>policy6(b).join())).size,12)
 for(const b of B){
   assert.equal(b.trace.length,210)
   assert.ok(b.trace.every(r=>r[5]>=0))
   assert.equal(b.trace[51][0],'Blocked input')
   if(!b.born)continue
   const p=B.find(x=>x.name===b.parent)
   assert.deepEqual(b.trace.slice(0,b.born),p.trace.slice(0,b.born))
   assert.notEqual(b.trace[0],p.trace[0])
   assert.equal(evaluate(b,B,b.born),null)
   const result=evaluate(b,B,b.born+35)
   assert.equal(result.count,35)
   assert.deepEqual(result,evaluate(b,B,210))
 }
}
const state={events:[],branches:fixture.branches.slice(0,7).map(({name,policy})=>({name,policy,trace:[]}))}
for(const event of fixture.events.slice(0,35))record(state,event)
const review=diagnose(state,[0,0,0,0])
assert.deepEqual(review.payload.goal,[25,25,25,25])
const child=spawn(state,review,[0,0,0,0,0,'invalid'],'OpenClaw')
assert.ok(child.source.startsWith('Local search'))
assert.throws(()=>spawn(state,review,null))
console.log('PASS: 100 local-search months, 500 trials, prefix inheritance, guard checks and frozen test windows.')
