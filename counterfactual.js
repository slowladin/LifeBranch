// Both paths use the same event sequence, ledger and policy. Override ONE decision.
function decisionTools({decide,delta,utility}){
 const names=['cash','time','career','social']
 function feasible(b,events,i){
   if(!Number.isInteger(i)||i<Math.max(1,b.born||0)||i>=events.length)return false
   const row=b.trace[i],e=events[i]
   return row&&!e[6]&&['Accepted','Below threshold','Policy guard'].includes(row[0])
 }
 function pair(b,events,i,tail){
   if(!feasible(b,events,i)||tail.length>6-i%7)throw Error('Not a feasible one-day fork')
   const before=b.trace[i-1],e=events[i]
   const [day,,cost,h,c,s]=e
   if(h>before[5]||cost<0&&before[1]+cost<b.policy[4]*100)throw Error('Budget violation')
   const yes=[['Accepted',before[1]+cost,before[2]-h,before[3]+c,before[4]+s,before[5]-h]]
   const no=[['Passed',...before.slice(1)]]
   for(let j=0;j<tail.length;j++){
     const offer=tail[j]
     if(offer[0]!==day||offer[6])throw Error('Unexpected event')
     for(const rows of [yes,no])rows.push(decide(b.policy,rows.at(-1),offer,b.guard,i+j+1))
   }
   return {yes,no,events:[e,...tail],before,
           difference:delta(no.at(-1),yes.at(-1)),actual:b.trace[i][0]==='Accepted'?'yes':'no'}
 }
 function history(b,events,i,limit=events.length){
   if(i>=limit)throw Error('This event has not happened yet')
   return pair(b,events,i,events.slice(i+1,Math.min(limit,i+7-i%7)))
 }
 function rank(b,events,limit,goal){
   const list=[]
   for(let i=0;i<Math.min(limit,events.length);i++){
     if(!feasible(b,events,i))continue
     const r=history(b,events,i,limit)
     const score=utility(r.difference,goal)*(r.actual==='yes'?1:-1)
     const changed=r.yes.filter((v,j)=>j&&(v[0]==='Accepted')!==(r.no[j][0]==='Accepted')).length
     list.push({i,score,changed})
   }
   return list.sort((a,b)=>b.score-a.score||b.changed-a.changed||a.i-b.i)
 }
 function enumerate(b,events,i,limit,goal){
   const rest=history(b,events,i,limit).events.slice(1),outcomes=[]
   function visit(left,ordered){
     if(!left.length){
       const r=pair(b,events,i,ordered)
       outcomes.push({ordered,score:utility(r.difference,goal),diff:r.difference})
       return
     }
     left.forEach((v,j)=>visit(left.filter((_,k)=>k!==j),ordered.concat([v])))
   }
   visit(rest,[])
   return outcomes
 }
 function summarize(outcomes){
   let ahead=0,tie=0,behind=0,sum=0,low=Infinity,high=-Infinity
   for(const {score} of outcomes){
     if(Math.abs(score)<1e-8)tie++
     else if(score>0)ahead++
     else behind++
     sum+=score
     low=Math.min(low,score);high=Math.max(high,score)
   }
   return {ahead,tie,behind,mean:sum/outcomes.length,low,high,n:outcomes.length}
 }
 // No actual future rows used. A forecast only knows the remaining number of slots.
 function simulate(b,events,i,goal,templates,count=500,seed=8539){
   const outcomes=[]
   const rand=n=>{seed=seed*48271%2147483647;return seed%n}
   for(let run=0;run<count;run++){
     const tail=[]
     for(let j=i%7+1;j<=6;j++){
       let [name,cost,h,c,s]=templates[rand(templates.length)]
       if(cost>0)cost+=rand(41)
       else if(cost<0)cost+=Math.trunc((-cost)*(rand(81)-40)/100)
       if(h>1)h+=rand(3)-1
       if(c)c=Math.max(1,c+rand(5)-2)
       if(s)s=Math.max(1,s+rand(5)-2)
       tail.push([events[i][0],name,cost,h,c,s,false])
     }
     const r=pair(b,events,i,tail)
     outcomes.push({score:utility(r.difference,goal),diff:r.difference})
   }
   return summarize(outcomes)
 }
 return {names,pair,feasible,history,rank,enumerate,summarize,simulate}
}
if(typeof module!=='undefined')module.exports=decisionTools(require('./evolution.js'))
