// Order experiments keep each day's offers identical for every competing policy.
// Timing and availability assumptions are synthetic and deliberately extreme.
function makeLab({decide,delta,utility}){
 const environments=['Mixed order','Paid offers first','Paid offers last','Quiet afternoons','Urgent clients']
 const baseline=[8,7,6,5,3], goal=[30,30,20,20], start=['Start',1700,0,0,0,0]
 const original=[2,4,0]
 function generate(templates,seed,count){
   const rand=n=>{seed=seed*48271%2147483647;return seed%n}
   const runs=[]
   for(let r=0;r<count;r++){
     const days=[]
     for(let day=1;day<=5;day++){
       const offers=[]
       for(let j=0;j<6;j++){
         let [name,cost,h,c,s]=templates[rand(templates.length)]
         if(cost>0)cost+=rand(41)
         if(cost<0)cost+=Math.trunc((-cost)*(rand(81)-40)/100)
         if(h>1)h+=rand(3)-1
         if(c)c=Math.max(1,c+rand(5)-2)
         if(s)s=Math.max(1,s+rand(5)-2)
         offers.push([day,name,cost,h,c,s,false])
       }
       days.push(offers)
     }
     runs.push(days)
   }
   return runs
 }
 function play(days,env,rule,record=false){
   let row=start
   const rows=[],events=[]
   for(const offers of days){
     const day=offers[0][0]
     const pay=offers.filter(o=>o[2]>0),other=offers.filter(o=>o[2]<=0)
     const sorted=env===1?pay.concat(other):env===2?other.concat(pay):offers
     for(let slot=0;slot<7;slot++){
       const event=!slot?[day,'Essentials',-14,0,0,0,true]:env===4&&slot===1?[day,'Urgent client project',240,4,2,0,false]:env===3&&slot>3?[day,'Unavailable',0,0,0,0,false]:sorted[slot-1]
       row=decide(baseline,row,event,rule,(day-1)*7+slot)
       if(record){rows.push(row);events.push(event)}
     }
   }
   return record?{rows,events}:row
 }
 function bench(runs,rule,weights=goal){
   return environments.map((name,i)=>{
     let wins=0,losses=0,worst=Infinity,best=-Infinity,mean=0,bad=0,good=0
     const change=[0,0,0,0],sample=[]
     runs.forEach((days,j)=>{
       const diff=delta(play(days,i,rule),play(days,i,0)),score=utility(diff,weights)
       if(score>1e-8)wins++
       if(score< -1e-8)losses++
       if(score<worst){worst=score;bad=j}
       if(score>best){best=score;good=j}
       diff.forEach((n,k)=>change[k]+=n/runs.length)
       mean+=score/runs.length
       sample.push(score)
     })
     sample.sort((a,b)=>a-b)
     return {name,wins,losses,ties:runs.length-wins-losses,mean,change,bad,good,worst,best,p10:sample[Math.floor(.1*runs.length)]}
   })
 }
 function floor(stats){return Math.min(...stats.map(row=>row.mean))}
 return {environments,baseline,original,goal,generate,play,bench,floor}
}
if(typeof module!=='undefined')module.exports=makeLab(require('./evolution.js'))
