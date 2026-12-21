const assert=require('node:assert/strict')
const G=require('./genetics.js'),advice=require('./gen-advice.json')
const league=require('./adviser_league.cjs'),log=require('./gen-league.json')
const reference=league(log)
for(const bad of [{edit:[9,3,7,-3]},{edit:['0',3,5,-3]},{attempts:5},{seconds:-1},{context:'wrong'}]){
 const corrupt=a=>a.map((x,i)=>i===14?{...x,...bad}:x)
 assert.throws(()=>league(corrupt(log)))
 assert.throws(()=>require('./genetics.cjs')(corrupt(advice)))
}
assert.equal(reference.rounds.length,3)
for(const [i,cohort] of reference.rounds.entries()){
 assert(cohort.every(x=>x.parents.every(id=>Math.floor(id/5)===i-1)))
 assert.equal(league(log.slice(0,i*5)).tasks[0].context,log[i*5].context)
}
assert.throws(()=>league(log.map((x,i)=>i?x:{...x,context:'bad'})))
for(const seed of [0,42,1973,4294967295]){
 const samples=[0,1,2].flatMap(split=>G.weeks(seed,split,8).map(x=>JSON.stringify(x)))
 assert.equal(new Set(samples).size,samples.length)
 for(const mask of [0,1,2,3]){
   const r=G.run({seed,mask,advice})
   for(const h of r.history){
     assert.equal(new Set(h.elite.map(x=>x.g.join())).size,h.elite.length)
     for(const x of h.elite)assert.equal(x.stage,'valid')
   }
   const before=JSON.stringify(r.elite)
   for(const x of G.exam(r)){
     assert(x.profiles.every(p=>(mask&p.mask)===p.mask))
     for(const p of x.profiles){
       assert(p.time>=0&&p.time<=25&&Number.isFinite(p.score))
       if(!p.mask)assert.equal(p.time,25)
     }
   }
   assert.equal(before,JSON.stringify(r.elite))
 }
}
for(const mask of [-1,4,7,'3'])assert.throws(()=>G.run({mask}))
const g=Array(10).fill(10)
for(const blocked of [{trap:true},{protected:true},{bit:4}]){
 const event={slot:0,fee:900,h:1,stress:1,career:0,social:0,bit:2,...blocked}
 const v=G.evaluate(g,[{mode:0,events:[event]}],[1,1,1,1],3)
 assert.equal(v.cash,0);assert.equal(v.time,25)
}
const rows=require('./gen-results.json')
for(const x of rows){
 const r=G.run({seed:x.seed,mode:x.mode,advice})
 const p=G.exam(r)[0].profiles.at(-1)
 assert.equal(+p.score.toFixed(2),x.score)
 assert.equal(+p.floor.toFixed(2),x.floor)
 assert.equal(p.denied,x.denied)
}
console.log('PASS genetics, sealed exam, permissions, hard limits, league and benchmarks')
