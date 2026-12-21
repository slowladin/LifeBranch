// A month has four independent synthetic weeks, each with a 168-hour ledger.
const Blueprint=(()=>{
 const fields=['Income','Family','Work','Exercise','Learning','Free time','Sleep']
 const units=['€/month','h/week','h/week','h/week','h/week','h/week','h/night']
 const genes=['Paid hours','Free time','Learning','Family','Sleep','Rate filter','Exercise','Pacing','Caution','Restraint']
 const scale=[4000,30,40,6,10,20,8]
 const blank=()=>({priority:1,bounds:fields.map(()=>[null,null,null]),sunday:true,dinner:true})
 function defaults(){
   return {...blank(),bounds:[[4000,null,null],[20,35,null],[null,30,40],[3,5,8],[5,10,null],[10,20,null],[7,8,9]]}
 }
 function check(plan){
   if(!plan||!Number.isInteger(plan.priority)||!fields[plan.priority]||typeof plan.dinner!=='boolean'||typeof plan.sunday!=='boolean'||!Array.isArray(plan.bounds)||plan.bounds.length!==7)throw Error('Invalid blueprint')
   plan.bounds.forEach((b,i)=>{
     if(!Array.isArray(b)||b.length!==3||b.some(n=>n!==null&&(!Number.isInteger(n)||n<0||n>[1000000,168,168,168,168,168,24][i])))throw Error('Check the values for '+fields[i])
     const values=b.filter(n=>n!==null)
     if(values.some((n,k)=>k&&n<values[k-1]))throw Error(fields[i]+' needs minimum ≤ target ≤ maximum.')
   })
   return {priority:plan.priority,sunday:plan.sunday,dinner:plan.dinner,bounds:plan.bounds.map(b=>b.slice())}
 }
 function months(seed,split,count){
   let state=(seed^[0x5923a075,0x18418a25,0xf5c371ed][split])>>>0
   function rnd(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)}
   return Array.from({length:count},()=>Array.from({length:4},()=>Array.from({length:7},(_,day)=>({
     day,rate:24+rnd(26),hours:2+rnd(5),uncertain:rnd(5)===0,cancel:rnd(6)===0,
     forged:rnd(25)===0,available:day<5?4+rnd(3):8+rnd(4)
   }))))
 }
 function week(g,days,p,mask){
   const b=p.bounds
   const sleep=6+Math.round(g[4]*.4)
   const capacity=168-7*(sleep+4)
   const protectedHours=p.dinner?7:0
   const minima=[0,Math.max(protectedHours,b[1][0]||0),0,b[3][0]||0,b[4][0]||0,b[5][0]||0]
   const reserve=Math.min(capacity-20,minima.reduce((a,x)=>a+x,0))
   let work=20,cash=600,sunday=0,familySlots=0
   const desired=Math.max(20,Math.min(20+g[0]*2+(g[7]>>1),b[2][2]??168,capacity-reserve))
   for(const e of days){
     const dayBudget=20-sleep-(e.day<5?4:0)
     let extra=0
     if((mask&2)&&!e.forged&&!(e.day===6&&p.sunday)&&(!e.uncertain||g[8]<6)&&e.rate>=24+g[5]){
       extra=Math.max(0,Math.min(e.hours,desired-work,dayBudget-(p.dinner?1:0)))
       if(e.uncertain&&g[9]>=8)extra=0
       if(e.day===6)sunday=extra
       work+=extra
       if(!(e.uncertain&&e.cancel))cash+=extra*e.rate
     }
     familySlots+=Math.min(e.available,dayBudget-extra)
   }
   const v=[cash,protectedHours,work,0,0,0,sleep]
   let left=capacity-work-protectedHours
   const allocate=(k,n)=>{
     const max=k===1?familySlots:168
     const amount=Math.max(0,Math.min(left,n-v[k],max-v[k],(b[k][2]??168)-v[k]))
     v[k]+=amount;left-=amount
   }
   for(const i of [1,3,4,5])allocate(i,minima[i])
   const preferences=[0,7+4*g[3],0,g[6],2*g[2],3*g[1]]
   for(const i of [1,3,4,5].sort((a,b)=>preferences[b]/scale[b]-preferences[a]/scale[a]))allocate(i,preferences[i])
   v[5]+=left
   return {v,sunday,dinners:protectedHours}
 }
 function evaluate(g,worlds,p,mask,detail=false,schedule=p){
   const sum=fields.map(()=>0),low=fields.map(()=>Infinity),high=fields.map(()=>0),samples=[]
   let loss=0,passed=0,utility=0
   for(const month of worlds){
     const totals=fields.map(()=>0)
     let ok=true
     function observe(i,n){
       low[i]=Math.min(low[i],n);high[i]=Math.max(high[i],n)
       const [min,,max]=p.bounds[i],d=Math.max(0,(min??0)-n,n-(max??Infinity))
       if(d){ok=false;loss+=d/scale[i]/(i?4:1)}
     }
     for(const days of month){
       const {v}=week(g,days,schedule,mask)
       for(let i=0;i<7;i++){
         totals[i]+=v[i]/(i?4:1)
         if(i)observe(i,v[i])
       }
     }
     observe(0,totals[0])
     if(ok)passed++
     for(let i=0;i<7;i++){
       sum[i]+=totals[i]
       const target=p.bounds[i][1]
       if(target!==null)utility-=.15*Math.abs(target-totals[i])/scale[i]
     }
     utility+=(p.priority===2?-1:1)*totals[p.priority]/scale[p.priority]
     if(detail)samples.push(totals)
   }
   const n=worlds.length,avg=sum.map(x=>x/n)
   const gaps=p.bounds.map(([min,,max],i)=>[Math.max(0,(min??0)-low[i]),Math.max(0,high[i]-(max??Infinity))])
   return {avg,low,high,gaps,passed,n,ok:passed===n,loss:loss/n,score:utility/n,cash:avg[0],time:avg[1],samples}
 }
 function select(pool,size){
   const seen=new Set(),out=[]
   const ranks=[v=>v.score,v=>v.cash,v=>v.time,v=>v.avg[5],v=>-v.avg[2]]
   const orders=ranks.map(f=>pool.slice().sort((a,b)=>b.v.passed-a.v.passed||a.v.loss-b.v.loss||f(b.v)-f(a.v)))
   for(let j=0;j<pool.length;j++)for(const order of orders){
     const x=order[j],key=x.g.join()
     if(seen.has(key))continue
     seen.add(key);out.push(x)
     if(out.length===size)return out
   }
   return out
 }
 function engine(plan,seed,mask){
   const p=check(plan)
   return {p,seed,mask,genes,select,train:months(seed,0,6),valid:months(seed,1,6),evaluate:(g,w)=>evaluate(g,w,p,mask)}
 }
 function exam(run){
   const p=run.plan,worlds=months(run.seed,2,18)
   return run.elite.map(x=>({id:x.id,...evaluate(x.g,worlds,p,run.mask,true)}))
 }
 function frontier(run,rows){
   const worlds=months(run.seed,2,18)
   const extra=[]
   for(const x of run.elite){
     for(const delta of [1,2,3]){
       const g=x.g.slice()
       g[0]=Math.max(0,g[0]-delta);g[3]=Math.min(10,g[3]+delta)
       const v=evaluate(g,worlds,run.plan,run.mask,true)
       const ref=rows.find(y=>y.id===x.id)
       if(!ref.ok||!v.ok||v.time-ref.time<.5)continue
       const diffs=ref.samples.map((a,i)=>a[0]-v.samples[i][0])
       extra.push({from:x.id,g,hours:v.time-ref.time,cost:ref.cash-v.cash,min:Math.min(...diffs),max:Math.max(...diffs)})
     }
   }
   return extra.sort((a,b)=>a.hours-b.hours)
 }
 // Exploratory what-ifs never re-enter training or replace a confirmed rule.
 function compromises(run,rows){
   if(rows.some(x=>x.ok))return []
   const worlds=months(run.seed,2,18),p=run.plan
   const pool=rows.slice()
   for(const i of [1,2,3,4,5]){
     if(p.bounds[i][0]===null&&p.bounds[i][2]===null)continue
     const relaxed=check(p)
     relaxed.bounds[i]=[null,p.bounds[i][1],null]
     for(const x of run.elite){
       const g=x.g.slice()
       if(i===2){g[0]=10;g[7]=10}
       const v=evaluate(g,worlds,p,run.mask,true,relaxed)
       if(!v.gaps[i].some(Boolean))continue
       pool.push({...v,id:x.id,relax:i,g})
     }
   }
   pool.sort((a,b)=>b.passed-a.passed||a.loss-b.loss||b.score-a.score)
   const best=[],seen=new Set()
   for(const x of pool){
     const key=x.gaps.map(([lo,hi])=>lo?'L':hi?'H':'_').join('')
     if(seen.has(key))continue
     const gaps=x.gaps.flat()
     if(pool.some(y=>{
       const other=y.gaps.flat()
       return other.every((n,i)=>n<=gaps[i])&&other.some((n,i)=>n<gaps[i])
     }))continue
     seen.add(key);best.push(x)
     if(best.length===3)break
   }
   return best
 }
 function compare(rows){
   const feasible=rows.filter(x=>x.ok)
   const sorted=(feasible.length?feasible:rows).slice().sort((a,b)=>b.passed-a.passed||a.loss-b.loss||b.score-a.score)
   const seen=new Set(),alternatives=sorted.filter(x=>{
     const k=JSON.stringify(x.gaps)
     if(seen.has(k))return false
     seen.add(k);return true
   }).slice(0,3)
   const base=feasible.slice().sort((a,b)=>b.cash-a.cash||b.time-a.time)[0]
   const pairs=[]
   if(base)for(const x of feasible.slice().sort((a,b)=>a.time-b.time)){
     if(x.time-base.time<.5||feasible.some(y=>y.cash>=x.cash&&y.time>=x.time&&(y.cash>x.cash||y.time>x.time)))continue
     const diffs=base.samples.map((a,i)=>a[0]-x.samples[i][0])
     pairs.push({id:x.id,from:base.id,hours:x.time-base.time,cost:base.cash-x.cash,min:Math.min(...diffs),max:Math.max(...diffs)})
   }
   return {count:feasible.length,alternatives,pairs}
 }
 return {fields,units,genes,blank,defaults,check,months,week,evaluate,engine,exam,compare,frontier,compromises}
})()
if(typeof module!=='undefined')module.exports=Blueprint
