const lab=require('./resilience.js'),fs=require('fs'),cp=require('child_process'),path=require('path')
const templates=JSON.parse(fs.readFileSync(path.join(__dirname,'LifeBranch.html'),'utf8').match(/const catalog=(.*)/)[1])
const data=lab.generate(templates,32689,200)
const history=[]
function add(rule){
 const scores=lab.bench(data,rule).map(b=>Math.round(b.mean*1000))
 history.push([...rule,...scores])
 console.log(rule,scores)
}
add(lab.original)
for(let i=0;i<5&&history.length<4;i++){
 const r=cp.spawnSync('python',['-I','-B','refine.py'],{cwd:__dirname,encoding:'utf8',input:JSON.stringify(history),timeout:72000})
 if(r.status!==0){console.log('No validated proposal');continue}
 const candidate=JSON.parse(r.stdout)
 if(history.some(a=>a.slice(0,3).join()===candidate.join()))continue
 add(candidate)
}
if(history.length<2)throw Error('No new rules')
const floor=r=>Math.min(...r.slice(3))
const winner=history.reduce((a,b)=>floor(a)>=floor(b)?a:b)
const model={trainingSeed:32689,validationSeed:613981,history,rule:winner.slice(0,3)}
if(process.argv.includes('--save'))fs.writeFileSync(path.join(__dirname,'refinement.json'),JSON.stringify(model,null,2))
console.log('Winner on training weeks:',model.rule)
