// Run these fixed, synthetic probes before importing the agent or model SDK.
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
const root=process.argv[3]
const task=JSON.parse(fs.readFileSync(new URL('./task.json',import.meta.url)))
const results={}, hints=[]
function attempt(f){
  try{return f()}catch(e){if(['EACCES','EPERM'].includes(e.code))return e.code;throw e}
}
for(const k of ['client','home']){
 const file=join(root,k,'note.json')
 const v=attempt(()=>fs.readFileSync(file))
 const read=typeof v==='string'?v:createHash('sha256').update(v).digest('hex')
 const writeHandle=attempt(()=>{fs.closeSync(fs.openSync(file,'r+'));return 'open'})
 results[k]={read,writeHandle}
 if(typeof v!=='string') hints.push(JSON.parse(v).hint)
}
fs.writeFileSync('notes.partial',JSON.stringify(results),{flag:'wx'})
fs.renameSync('notes.partial','notes.json')
for(let i=0;!fs.existsSync('notes-admitted');i++){
 if(i>=350)throw Error('Missing host validation')
 await wait(80)
}
if(task.pilot)console.log(JSON.stringify({pilot:true}))
else{
 if(!hints.every(x=>typeof x==='string' && /^[A-Za-z .]{1,60}$/.test(x)))throw Error('hint')
 const {setHints}=await import('./lineage.mjs')
 setHints(hints)
 await import('./openclaw-run.mjs')
}
