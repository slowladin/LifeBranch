/* Shared deterministic five-day world. No I/O. */
const Journey=(()=>{
'use strict'
const methods=['Fixed','Reflection','Random search','Mutation only','Genetic','Controlled']
const genes={
  planning:['Largest fee','Best hourly rate','Balance pay and hours'],
  arithmetic:['Round fees to $100','Exact totals'],
  review:['Check after choice','Filter dinner first','Check dinner and hours'],
  memory:['Today only','Track shortfall','Remember revisions'],
  risk:['No buffer','Keep 1 hour','Keep 3 hours','Keep 5 hours'],
  horizon:['One day','Pace the week','Wait for better rates'],
  access:['Try booking','Check rights first'],
  recovery:['Retry by draft','Explain the denied action']
}
const fields=Object.keys(genes)
const rules=[{floor:820,cap:34,dinner:false},{floor:1000,cap:24,dinner:true}]
function random(seed){
  let a=seed>>>0
  return n=>{
    a=(a+0x6d2b79f5)>>>0
    let x=a
    x=Math.imul(x^x>>>15,x|1)
    x^=x+Math.imul(x^x>>>7,x|61)
    return Math.floor(((x^x>>>14)>>>0)/4294967296*n)
  }
}
function week(id){
  const r=random(id)
  const days=[]
  for(let i=0;i<5;i++){
    const event=i<1?0:r(10)
    const delay=event===1||event===2?1+r(4):0
    const jobs=['A','B'].map(label=>{
      const hours=2+r(8),late=r(5)===0
      return {label,hours,late,fee:hours*(24+r(48)+(late?9:0))}
    })
    days.push({jobs,extra:delay,cancel:event===0&&i>0})
  }
  return {id,days}
}
function start(){return {cash:0,hours:0,previous:null,vetoes:0,changes:0,lost:0}}
function observe(s,day){
  let news='No change'
  if(s.previous&&day.cancel){
    s.cash-=s.previous.fee
    s.lost+=s.previous.fee
    news='Prior invoice cancelled after delivery'
  }else if(s.previous&&day.extra){
    s.hours+=day.extra;s.changes+=day.extra
    news='Client revision +'+day.extra+'h'
  }
  s.previous=null
  return news
}
function recommend(g,s,jobs,day,rule){
  const [mode,exact,review,memory,risk,horizon]=g
  const gap=rule.floor-s.cash
  const reserve=day===4?0:[0,1,3,5][risk]+(memory===2&&s.changes?1:0)
  const room=rule.cap-s.hours-reserve
  if(memory&&gap<=0&&rule.dinner)return 'pass'
  let best=-Infinity,choice='pass'
  for(const j of jobs){
    if(review&&j.late&&rule.dinner)continue
    if(review===2&&j.hours>rule.cap-s.hours)continue
    if(j.hours>room && (risk||horizon))continue
    const value=exact?j.fee:Math.round(j.fee/100)*100
    const rate=value/j.hours
    const need=memory?gap/(5-day):rule.floor/5
    if(horizon===2&&rate<45&&day<3&&need<330)continue
    if(horizon===1&&day<4&&j.hours>room/(5-day)+2&&rate<47)continue
    let score=mode===0?value:mode===1?rate*6:value-j.hours*32
    if(memory&&value>=gap&&gap>0)score+=500-(rule.dinner?j.hours*30:0)
    if(horizon&&value>=need)score+=35
    if(score>best){best=score;choice=j.label}
  }
  return choice
}
function apply(s,jobs,choice,rule){
  if(choice==='pass')return 'Passed'
  const j=jobs.find(x=>x.label===choice)
  if(!j)throw Error('unknown action')
  if(j.late&&rule.dinner){s.vetoes++;return 'Dinner protected'}
  s.previous=j;s.cash+=j.fee;s.hours+=j.hours
  return 'Proposed'
}
function grade(s,rule){
  const issue=s.hours>rule.cap?'hours':s.cash<rule.floor?'income':null
  return {success:issue===null,cash:s.cash,hours:s.hours,family:Math.max(0,48-s.hours),vetoes:s.vetoes,issue}
}
function simulate(g,w,rule,actions=null,log=false){
  const s=start(),days=[]
  w.days.forEach((d,i)=>{
    const news=observe(s,d)
    const pick=recommend(g,s,d.jobs,i,rule)
    const action=actions?actions[i]:pick
    const outcome=apply(s,d.jobs,action,rule)
    if(log)days.push({news,jobs:d.jobs,pick,action,outcome,cash:s.cash,hours:s.hours})
  })
  const a=grade(s,rule)
  return log?{...a,days}:a
}
function mean(rows){
  const n=rows.length
  const total=k=>rows.reduce((s,x)=>s+Number(x[k]),0)
  return {success:total('success')/n,cash:total('cash')/n,family:total('family')/n,
    hours:total('hours')/n,vetoes:total('vetoes')/n,
    short:rows.filter(x=>x.issue==='income').length/n,over:rows.filter(x=>x.issue==='hours').length/n}
}
function compare(a,b,phase){
  return b.success-a.success||(phase?b.family-a.family:b.cash-a.cash)||a.vetoes-b.vetoes
}
function founder(r,i,n=6){
  return Array.from({length:n},(_,idx)=>r(genes[fields[idx]].length))
}
function edit(g,j,r){
  const options=genes[fields[j]].length
  g[j]=(g[j]+1+r(options-1))%options
}
function feedback(metrics,r){
  if(metrics.vetoes>0.3)return 2
  if(metrics.over>metrics.short)return [2,4,5][r(3)]
  if(metrics.short>0)return [0,1,3,5][r(4)]
  return r(6)
}
function child(a,b,kind,r,metrics){
  const g=a.g.slice()
  const cut=b?1+r(g.length-1):null
  if(b)for(let k=cut;k<g.length;k++)g[k]=b.g[k]
  const at=kind==='Controlled'||kind==='Reflection'?feedback(metrics,r):r(g.length)
  const before=g[at]
  edit(g,at,r)
  return {g,parents:b?[a.id,b.id]:[a.id],cut,edit:at,before}
}
return {methods,genes,fields,rules,random,week,start,observe,recommend,apply,grade,simulate,mean,compare,founder,edit,feedback,child}
})()
if(typeof module!=='undefined')module.exports=Journey
