// Generate a reproducible synthetic stream. Only completed five-day summaries go to the coach.
const fs=require('node:fs'),cp=require('node:child_process')
const {record,diagnose,spawn,checkpoints,evaluate}=require('./evolution.js')
const report=require('./month.json')
const pool=report.events.filter(e=>!e[6]&&e[1].indexOf('Untrusted')<0)
function experiment(seed,useAI=false){
 const state={events:[],branches:report.branches.map(({name,policy})=>({name,policy,trace:[]}))}
 function random(n){seed=seed*48271%2147483647;return seed%n}
 for(let i=0;i<210;i++){
   const day=Math.floor(i/7)+1
   const event=i%7===0||i===51?report.events[i]:[day,...pool[random(pool.length)].slice(1)]
   record(state,event)
   if(checkpoints.includes(i+1)){
     const review=diagnose(state,[30,30,20,20])
     let model=null
     if(useAI){
       const r=cp.spawnSync('python',['-I','-B','coach.py'],{cwd:__dirname,input:JSON.stringify(review.payload),encoding:'utf8',timeout:72000})
       if(r.status===0)model=JSON.parse(r.stdout)
       else console.warn('Model rejected',r.stderr?.split('\n').slice(-2)[0])
     }
     const b=spawn(state,review,model,useAI?(model?'OpenClaw':'Unavailable'):'Local search')
     if(useAI)console.log(b.name,b.parent,b.source,b.policy,b.guard)
   }
 }
 return state
}
module.exports=experiment
if(require.main===module){
 const state=experiment(91227,process.argv.includes('--coach'))
 for(const b of state.branches.filter(b=>b.born))console.log(b.name,evaluate(b,state.branches,210))
 if(process.argv.includes('--save'))fs.writeFileSync('field.json',JSON.stringify(state))
}
