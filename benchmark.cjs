const lab=require('./resilience.js'),fs=require('fs'),assert=require('assert/strict')
const model=require('./refinement.json')
const templates=JSON.parse(fs.readFileSync(__dirname+'/LifeBranch.html','utf8').match(/const catalog=(.*)/)[1])
const train=lab.generate(templates,model.trainingSeed,200)
const floor=r=>Math.min(...r.slice(3))
for(const row of model.history){
 assert.deepEqual(lab.bench(train,row.slice(0,3)).map(b=>Math.round(b.mean*1000)),row.slice(3))
}
assert.deepEqual(model.history.reduce((a,b)=>floor(a)>=floor(b)?a:b).slice(0,3),model.rule)
const grid=[1,...Array.from({length:24},(_,i)=>(i+1)*10)].map(k=>{
 const rule=[model.rule[0],model.rule[1],k]
 return {rule,floor:lab.floor(lab.bench(train,rule))}
})
const tuned=grid.reduce((a,b)=>a.floor>=b.floor?a:b).rule
// Separate seed and 1,000 five-day windows per regime. Freeze training choices first.
const validation=lab.generate(templates,model.validationSeed,1000)
const policies=[lab.original,model.rule,tuned]
const scores=policies.map(rule=>lab.bench(validation,rule))
const summary={count:validation.length,grid,policies,scores}
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/bench.json',JSON.stringify(summary,null,2))
else assert.deepEqual(summary,require('./bench.json'))
for(const [i,p] of policies.entries()) console.log(p,scores[i].map(r=>[r.name,r.mean.toFixed(3),r.wins,r.ties,r.losses]))
