// Optional counterfactual on day 15 only, with explicit assumptions outside the recorded run.
function followupTest({decide,delta,utility},state,pair,goal,fee,chance){
 if(!Number.isInteger(fee)||fee<0||fee>1000||chance<0||chance>1||!Number.isFinite(chance))throw Error('Invalid scenario')
 if(pair.events[0][0]!==15||pair.events.length!==6)throw Error('Day 15 required')
 const policy=state.branches[0].policy
 function advance(opening,pitched,hired){
   let row=opening
   const days=[]
   for(const day of [16,17]){
     const start=(day-1)*7
     row=decide(policy,row,state.events[start],0,start)
     const booked=pitched&&day===16?1:hired&&day===17?2:0
     if(booked){
       row=row.slice()
       row[1]+=day===17?fee:0
       row[2]-=booked
       row[5]-=booked
     }
     const reasons=[]
     for(let j=start+1;j<start+7;j++){
       row=decide(policy,row,state.events[j],0,j)
       reasons.push(row[0])
     }
     days.push({day,booked,reasons,row})
   }
   return {row,days}
 }
 const skip=advance(pair.no.at(-1),false,false)
 const lost=advance(pair.yes.at(-1),true,false)
 const won=advance(pair.yes.at(-1),true,true)
 const loseDelta=delta(lost.row,skip.row),winDelta=delta(won.row,skip.row)
 const expected=loseDelta.map((n,j)=>n+chance*(winDelta[j]-n))
 const cashAt=winDelta[0]>loseDelta[0]?-loseDelta[0]/(winDelta[0]-loseDelta[0]):null
 const loseScore=utility(loseDelta,goal),winScore=utility(winDelta,goal)
 const cross=Math.abs(winScore-loseScore)<1e-8?null:-loseScore/(winScore-loseScore)
 return {skip,lost,won,expected,winDelta,loseDelta,cashAt,cross,winScore,loseScore,score:utility(expected,goal)}
}
if(typeof module!=='undefined')module.exports=followupTest
