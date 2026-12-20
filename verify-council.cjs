const assert=require('node:assert/strict')
const lab=require('./evolution.js'),input=require('./council-run.json'),field=require('./field.json')
const catalog=JSON.parse(require('node:fs').readFileSync(__dirname+'/LifeBranch.html','utf8').match(/const catalog=(.*)/)[1])
const state={events:[],branches:field.branches.slice(0,7).map(({name,policy})=>({name,policy,trace:[]}))}
assert.deepEqual(input.events,field.events)
for(const event of field.events){
 lab.record(state,event)
 const n=state.events.length
 if(!lab.checkpoints.includes(n))continue
 const b=input.branches[state.branches.length]
 const review=lab.diagnose(state,[30,30,20,20])
 const {donor,history,lessons,...proof}=b.council
 const facts=lab.memoryPacket(state,review)
 assert.deepEqual(facts.history,history)
 assert.deepEqual(facts.lessons,lessons)
 assert.equal(state.branches[facts.donor].name,donor)
 assert.equal(facts.offers.length,35)
 assert(!JSON.stringify(facts).includes('Alex'))
 const original=JSON.stringify(state)
 for(const edit of [
   p=>p.blocked[0]=false,p=>p.missed[0]++,p=>p.opportunity[0]++,
   p=>p.closing[0]++,p=>p.ratings[0]+=0.01,p=>p.methods=['invalid','invalid'],
   p=>p.pick=-1,p=>p.routes=[],p=>p.reasons=['?','?'],p=>p.ideas[0][4]++,
   p=>p.ideas[0][7]=109,p=>p.ideas[0][5]=0,p=>p.ideas.push(p.ideas[0])
 ]){
   const altered=structuredClone(proof)
   edit(altered)
   assert.throws(()=>lab.admit(state,review,altered))
   assert.equal(JSON.stringify(state),original)
 }
 const test=structuredClone(state)
 test.branches.push({name:'Test rule',manual:'test',policy:b.policy,guard:b.guard,trace:b.trace.slice(0,n)})
 lab.admit(test,lab.diagnose(test,review.payload.goal),proof)
 const child=lab.admit(state,review,proof)
 assert.deepEqual(child.trace,b.trace.slice(0,n))
 assert.throws(()=>lab.admit(state,review,proof))
}
assert.deepEqual(state,input)
for(const b of input.branches.slice(7)){
 const parent=input.branches.find(p=>p.name===b.parent)
 for(const idea of b.council.ideas){
   const stress=lab.pairedStress(parent,{...b,policy:idea.slice(0,5),guard:idea.slice(5)},catalog)
   assert(stress.ties<100,'No observed behavioral difference in 100 paired trials')
 }
}
const prev=['Start',400,5,0,0,5]
for(const [d,why] of [[-100,'Accepted'],[-101,'Cash reserve']]){
 assert.equal(lab.decide([1,1,10,5,3],prev,[1,'Example',d,1,3,0,false])[0],why)
}
console.log('PASS: replay, inheritance, 65 inconsistent verdicts, manual branches, cash boundary.')
