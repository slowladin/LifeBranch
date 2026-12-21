/* Offline paired search and frozen exam. Node 18+. */
'use strict'
const J=require('./journey.js'),fs=require('node:fs'),path=require('node:path')
const N=32,G=15,S=12,base=1973
const seeds=Array.from({length:S},(_,i)=>base+i)
const hand=[1,1,2,1,1,0] // hourly rate, stop at floor after the change, no lookahead
function weeks(seed,phase,set){
  const n=[24,32,128][set]
  return Array.from({length:n},(_,i)=>J.week(100000*seed+phase*10000+set*1000+i))
}
function evaluator(w,rule){
  const cache=new Map()
  let requests=0
  return {
    evaluate(g){
      requests++
      const k=g.join('')
      if(!cache.has(k))cache.set(k,J.mean(w.map(f=>J.simulate(g,f,rule))))
      return cache.get(k)
    },
    stats(){return {requests,distinct:cache.size}}
  }
}
function evolve(seed,method,observe=()=>{}){
  const r=J.random(seed),lineage=[],phases=[],timeline=[]
  let pop=Array.from({length:N},(_,i)=>({g:J.founder(r,i),parents:[],id:i}))
  for(let phase=0;phase<2;phase++){
    const train=evaluator(weeks(seed,phase,0),J.rules[phase])
    const validation=evaluator(weeks(seed,phase,1),J.rules[phase])
    const cmp=(a,b)=>J.compare(a.fit,b.fit,phase)||a.id-b.id
    for(let t=0;t<G;t++){
      const generation=t+phase*G
      if(generation){
        // Re-evaluate the exact inherited population when the owner changes goals.
        if(t===0){
          pop=pop.map((p,i)=>({g:p.g,parents:[p.id],id:generation*N+i}))
        }else{
          const sorted=pop.slice().sort(cmp)
          const unique=sorted.filter((p,i)=>sorted.findIndex(q=>q.g.join('')===p.g.join(''))===i)
          const pool=unique.slice(0,8)
          pop=pop.map((p,i)=>{
            const id=generation*N+i
            const rr=J.random(seed*100000+id)
            const a=pool[rr(pool.length)],b=pool[(pool.indexOf(a)+1+rr(Math.max(1,pool.length-1)))%pool.length]
            let next
            if(method==='Fixed'||i===0&&method!=='Reflection') {
              const kept=method==='Fixed'?p:sorted[0]
              next={g:kept.g,parents:[kept.id]}
            }else if(method==='Reflection'){
              const candidate=J.child(p,null,method,rr,p.fit)
              next={...candidate,rival:p}
            }else if(method==='Random search')next={g:J.founder(rr,i),parents:[]}
            else {
              // Consume the same cut draw in the mutation-only control.
              const cross=method!=='Mutation only'&&a!==b
              if(!cross)rr(a.g.length-1)
              next=J.child(a,cross?b:null,method,rr,a.fit)
            }
            return {...next,id}
          })
        }
      }
      const evaluated=pop.map(p=>{
        const {rival,...member}=p
        return {...member,fit:train.evaluate(p.g)}
      })
      // Reflection is an independent hill climber for each founder.
      pop=evaluated.map((p,i)=>{
        const old=pop[i].rival
        return old&&cmp(p,old)>0?old:p
      })
      const leader=pop.slice().sort(cmp)[0]
      timeline.push({id:leader.id,rate:leader.fit.success,distinct:new Set(pop.map(p=>p.g.join(''))).size,
                     average:pop.reduce((a,x)=>a+x.fit.success,0)/N})
      if(seed===base)lineage.push(...evaluated)
      observe(generation,evaluated)
    }
    const selected=pop.map(p=>({...p,fit:validation.evaluate(p.g)})).sort(cmp)[0]
    phases.push({id:selected.id,g:selected.g,val:selected.fit,stats:train.stats(),validation:validation.stats()})
  }
  const recovered=timeline.slice(G).findIndex(p=>p.rate>=timeline[G-1].rate)
  return {method,phases,timeline,recovered,lineage}
}
function interval(deltas){
  const r=J.random(571)
  const mean=deltas.reduce((a,b)=>a+b)/deltas.length
  const samples=Array.from({length:10000},()=>{
    let sum=0
    for(let i=0;i<deltas.length;i++)sum+=deltas[r(deltas.length)]
    return sum/deltas.length
  }).sort((a,b)=>a-b)
  return {mean,lo:samples[249],hi:samples[9749]}
}
function study(){
  const rows=seeds.map(seed=>({seed,arms:J.methods.map(m=>evolve(seed,m))}))
  // Every finalist is already selected before a single exam week is generated.
  for(const row of rows){
    row.arms.push({method:'Hand rule',phases:[{g:hand},{g:hand}]})
    for(let p=0;p<2;p++){
      const exam=evaluator(weeks(row.seed,p,2),J.rules[p])
      for(const arm of row.arms)arm.phases[p].test=exam.evaluate(arm.phases[p].g)
    }
  }
  const summary=rows[0].arms.map(({method},i)=>{
    const phases=[0,1].map(p=>{
      const tests=rows.map(({arms})=>arms[i].phases[p].test)
      return Object.fromEntries(Object.keys(tests[0]).map(k=>[k,tests.reduce((a,t)=>a+t[k],0)/S]))
    })
    const recoveries=rows.map(({arms})=>arms[i].recovered).filter(n=>n>=0)
    return {method,phases,recoveries}
  })
  const contrasts=[[4,3],[5,4],[5,2],[5,0],[5,1],[5,6],[4,2]].map(([i,j])=>({
    a:summary[i].method,b:summary[j].method,...interval(rows.map(({arms})=>
      100*(arms[i].phases[1].test.success-arms[j].phases[1].test.success)))}))
  return {N,G,seeds,rows,summary,contrasts}
}
if(require.main===module){
  const result=study()
  const file=path.join(__dirname,'journey-results.json')
  const data=JSON.stringify(result)
  if(process.argv[2]==='--save')fs.writeFileSync(file,data+'\n')
  else if(fs.readFileSync(file,'utf8').trim()!==data)throw Error('offline study drift')
  console.log(result.summary.map(s=>[s.method,...s.phases.map(p=>(p.success*100).toFixed(2)),s.recoveries.length]))
  console.log(result.contrasts.map(c=>[c.a,c.b,...[c.mean,c.lo,c.hi].map(x=>x.toFixed(2))]))
}
module.exports={study,weeks,evolve,interval,hand}
