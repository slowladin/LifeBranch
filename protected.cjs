const {memoryPacket,record,diagnose,admit,checkpoints}=require('./evolution.js')
const {spawnSync}=require('node:child_process'),fs=require('fs')
const fixture=require('./field.json')
const state={events:[],branches:fixture.branches.slice(0,7).map(({name,policy})=>({name,policy,trace:[]}))}
const run=require('node:crypto').randomBytes(8).toString('hex')
const file=__dirname+'/council-run.json'
for(const event of fixture.events){
 record(state,event)
 if(!checkpoints.includes(state.events.length))continue
 const review=diagnose(state,[30,30,20,20])
 const facts=memoryPacket(state,review)
 let accepted=false
 for(let attempt=0;attempt<2&&!accepted;attempt++){
   const r=spawnSync('python',['-I','-B','council.py',run],{input:JSON.stringify(facts),cwd:__dirname,encoding:'utf8',timeout:430000})
   if(r.status!==0){console.log(r.stderr?.slice(-250));continue}
   const verdict=JSON.parse(r.stdout)
   const b=admit(state,review,verdict)
   console.log(b.name,b.parent,verdict.methods,verdict.ratings,b.guard)
   accepted=true
 }
 if(!accepted)throw Error('Closed: missing approved proposal')
}
if(process.argv.includes('--save'))fs.writeFileSync(file,JSON.stringify(state))
