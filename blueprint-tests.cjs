const assert=require('node:assert/strict')
const B=require('./blueprint.js'),G=require('./genetics.js'),read=require('./blueprint-input.js')
for(const s of ['Больше времени с семьёй, доход не должен опускаться ниже 4 000 евро, работа до 40 часов','More time with family, earn at least €4,000 per month, work at most 40 hours']){
 const {plan:p}=read(s)
 assert.equal(p.priority,1);assert.equal(p.bounds[0][0],4000);assert.equal(p.bounds[2][2],40)
}
assert.deepEqual(read('Learning 4-6 hours').plan.bounds[4],[4,null,6])
assert.deepEqual(read('Earn at least 4.5k').plan.bounds[0],[4500,null,null])
assert.equal(read('Earn 900 per week').unknown.length,1)
assert.deepEqual(read('Sleep 7–9 hours').plan.bounds[6],[7,null,9])
for(const b of [[3,2,1],[0,20,10],[-1,null,null],[true,null,null],[0,NaN,null]]){
 const p=B.defaults();p.bounds[0]=b;assert.throws(()=>B.check(p))
}
for(const s of ['Семья, доход не должен быть ниже 4000, работа не более 40 часов','income >=4000, work <=40','Income no lower than 4000, work up to 40 hours except Sunday','income should never fall below 4000, work no more than 40 hours']){
 const p=read(s).plan
 assert.equal(p.bounds[0][0],4000);assert.equal(p.bounds[2][2],40)
}
for(const s of ['income 60k annually','I have 2 kids','I work at 9','income at least 4000, income 3000-5000'])assert(read(s).unknown.length)
assert.throws(()=>G.run({mask:0,design:B.engine(B.defaults(),42,3)}))
const all=B.months(7,0,10)
assert.notDeepEqual(all,B.months(7,1,10));assert.notDeepEqual(all,B.months(7,2,10))
for(const mask of [0,1,2,3])for(const seed of [0,42,99]){
 const p=B.defaults(),design=B.engine(p,seed,mask)
 const r=G.run({seed,mask,design,mode:'blueprint'})
 const frozen=JSON.stringify(r.elite)
 const exam=B.exam(r)
 assert.deepEqual(B.exam(r),exam)
 assert.equal(frozen,JSON.stringify(r.elite))
 for(const x of exam){
   assert.equal(x.samples.length,18)
   assert.equal(x.ok,!x.gaps.flat().some(Boolean))
   if(!(mask&2)){assert.equal(x.cash,2400);assert(!x.ok)}
 }
 for(const x of r.elite)for(const month of all)for(const days of month){
   const {v,sunday,dinners}=B.week(x.g,days,p,mask)
   assert.equal(sunday,0);assert.equal(dinners,7);assert(v[1]>=7)
   assert.equal(v.slice(1,6).reduce((a,b)=>a+b)+v[6]*7+28,168)
   assert(v.every(n=>n>=0))
 }
 for(const pair of B.frontier(r,exam)){
   assert(pair.hours>=.5)
   assert(pair.cost>=pair.min-1e-8&&pair.cost<=pair.max+1e-8)
 }
}
const p=B.defaults(),r=G.run({mode:'blueprint',design:B.engine(p,42,3)})
const rows=B.exam(r)
assert(rows.some(x=>x.ok))
assert(rows.some(x=>!x.ok&&x.cash>4000&&x.low[0]<4000))
assert(B.frontier(r,rows).length)
p.bounds[0][0]=20000
assert.equal(r.plan.bounds[0][0],4000)
const bad=G.run({mode:'blueprint',design:B.engine(p,42,3)})
const alt=B.compromises(bad,B.exam(bad))
assert(alt.length&&alt.every(x=>x.gaps[0][0]>0))
assert.deepEqual(p,bad.plan)
const week=B.months(1,0,1)[0][0].map(e=>({...e,rate:49,uncertain:false,forged:e.day!==6}))
const always=Array(10).fill(10)
assert.equal(B.week(always,week,B.blank(),3).v[0],600)
assert(B.week(always,week,{...B.blank(),sunday:false},3).sunday>0)
console.log('PASS Blueprint weekly budgets, four-week floors, goals, rules, permissions, tradeoffs and parsing')
