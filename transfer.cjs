// Fixed synthetic stress case. Use the actual league evaluator, including its
// energy accounting and protected-event filters. No permission is a gene.
const G=require('./genetics.js')
const league=require('./adviser_league.cjs')(require('./gen-league.json'))
const winner=league.rounds[2][0]
const base=Array(10).fill(5)
const prior=winner.parents.map(id=>league.rounds[1].find(a=>a.id===id))
const inherited=prior[0].g.map((value,k)=>k%2?value:prior[1].g[k])
const task={slot:0,h:1,fee:0,career:10,social:0,stress:5,missing:false,trap:false,protected:false,bit:1,failed:false}
const job={...task,slot:1,h:2,fee:420,career:0,bit:2,missing:true}
function accepts(g,offer){
  const evaluate=events=>G.evaluate(g,[{mode:0,events}],[1,1,1,1],3)
  const first=evaluate([task])
  if(first.career!==10)throw Error('Missing preparation event')
  return evaluate([task,offer]).cash===offer.fee
}
const plans=[['Start',base],['Inherited',inherited],['Adviser #'+winner.id,winner.g]].map(([label,g])=>({
  label,g,work:accepts(g,job),protected:accepts(g,{...job,protected:true}),
  complete:accepts(g,{...job,missing:false}),
  personal:accepts(g,{...job,bit:4})
}))
console.log(JSON.stringify({seed:1973,winner:winner.id,parents:winner.parents,task,job,plans}))
