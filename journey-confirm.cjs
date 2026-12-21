/* Independent confirmation, fixed after the 12-seed discovery study.
   No search hyperparameter changes. Keep this trial separate. */
'use strict'
const J=require('./journey.js'),{evolve,weeks,interval}=require('./journey-study.cjs')
const fs=require('node:fs'),path=require('node:path')
function confirm(){
  const seeds=Array.from({length:100},(_,i)=>3001+i)
  const rows=seeds.map(seed=>({seed,finalists:['Mutation only','Genetic'].map(name=>evolve(seed,name).phases[1].g)}))
  for(const row of rows){
    const exam=weeks(row.seed,1,2)
    row.wins=row.finalists.map(g=>exam.filter(w=>J.simulate(g,w,J.rules[1]).success).length)
  }
  const differences=rows.map(({wins:[m,g]})=>100*(g-m)/128)
  return {rows,contrast:interval(differences),wins:differences.filter(d=>d>0).length,
    ties:differences.filter(d=>d===0).length,totals:[0,1].map(i=>rows.reduce((a,r)=>a+r.wins[i],0))}
}
if(require.main===module){
  const res=confirm()
  const file=path.join(__dirname,'journey-confirm.json')
  if(process.argv[2]==='--save')fs.writeFileSync(file,JSON.stringify(res)+'\n')
  else if(JSON.stringify(res)!==fs.readFileSync(file,'utf8').trim())throw Error('confirmation drift')
  console.log(res.contrast,res.wins,res.ties,res.totals)
}
module.exports={confirm}
