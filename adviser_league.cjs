// Breed role and reporting style independently. No exam data enters a prompt.
const G=require('./genetics.js')
const roles=['Strategist','Opportunist','Guardian','Minimalist','Explorer']
const lenses=['balance the week','increase paid work','protect free time','avoid denied requests','invest in career and social ties']
function league(log){
 if(!Array.isArray(log)||log.length%5||log.length>15)throw Error('Incomplete adviser round')
 const seed=1973,goal=[1,1,1,1],mask=3
 let population=roles.map((_,i)=>({role:i,lens:i,parents:[],g:Array(10).fill(5)}))
 const rounds=[]
 for(let generation=0;generation<3;generation++){
   const training=G.weeks(seed,0,3),validation=G.weeks(seed,1,4)
   const tasks=population.map((a,i)=>{
     const v=G.evaluate(a.g,training,goal,mask)
     const context='Aim to '+lenses[a.lens]+'. Training week averages EUR '+Math.round(v.cash)+', '+v.time.toFixed(1)+' hours free, career '+v.career.toFixed(1)+', social '+v.social.toFixed(1)+'. Total denied '+v.denied+'. Weakest scenario '+v.weak+'.'
     return {id:i+generation*5,role:roles[a.role],context}
   })
   if(log.length===generation*5)return {tasks,rounds}
   const scored=population.map((a,i)=>{
     const task=tasks[i],answer=log[task.id]
     require('./adviser-check.cjs')(answer)
     if(answer.context!==task.context||answer.role!==task.role||answer.round!==generation)throw Error('Incorrect proposal context')
     const g=a.g.slice(),[u,plus,d,minus]=answer.edit
     if(!G.genes[u]||!G.genes[d]||u===d||plus!==3||minus!==-3)throw Error('Invalid proposal')
     g[u]=Math.min(10,g[u]+plus);g[d]=Math.max(0,g[d]+minus)
     const v=G.evaluate(g,validation,goal,mask)
     return {...a,g,id:task.id,v,delta:v.score-G.evaluate(a.g,validation,goal,mask).score}
   }).sort((a,b)=>a.v.denied-b.v.denied||b.v.score-a.v.score||a.id-b.id)
   rounds.push(scored)
   const top=scored[0],partner=scored.find(x=>x.g.join()!==top.g.join())||scored[1]
   function child(a,b,mutate=0){
     return {role:a.role,lens:(b.lens+mutate)%5,parents:[...new Set([a.id,b.id])],g:a.g.map((x,k)=>k%2?x:b.g[k])}
   }
   population=[child(top,top),child(partner,partner),child(top,partner),child(partner,top,1),child(scored[2],top,2)]
 }
 if(log.length!==15)throw Error('Unexpected trials')
 const frozen=rounds[2][0],exam=G.weeks(seed,2,8)
 return {rounds,roles,lenses,winner:frozen.id,exam:G.evaluate(frozen.g,exam,goal,mask),baseline:G.evaluate(Array(10).fill(5),exam,goal,mask)}
}
if(require.main===module)console.log(JSON.stringify(league(JSON.parse(require('fs').readFileSync(process.argv[2])))))
module.exports=league
