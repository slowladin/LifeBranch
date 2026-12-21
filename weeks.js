// Civil-minute scheduling. Offers arrive in entry order, independently of their deadlines.
function weeklyModel(){
 const names=['Reality','Wealth','Freedom','Ambition','Health','Balance','My rule']
 const axes=['Cash','Free time','Career','Social','Health']
 const rules=[[10,2,2,1,1],[4,10,2,2,2],[5,3,10,2,2],[3,4,1,3,10],[5,5,5,5,5]]
 const need=(val,message='Invalid or unsupported week file.')=>{if(!val)throw Error(message)}
 const number=(x,min,max)=>need(Number.isSafeInteger(x)&&x>=min&&x<=max)
 function exact(o,keys){
   need(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(o,k)))
 }
 const empty=(guide=-1)=>({busy:[],blocks:[],offers:[],guide})
 const plus=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
 const weekday=date=>new Date(date+'T00:00:00Z').getUTCDay()
 const span=(p,i)=>p.windows[[0,6].includes(weekday(plus(p.start,i)))?1:0]
 function intervals(list,max){
   need(Array.isArray(list)&&list.length<=max)
   for(const a of list){
     need(Array.isArray(a)&&a.length===3)
     number(a[0],0,6);number(a[1],0,1439);number(a[2],a[1]+1,1440)
   }
 }
 function validate(s){
   exact(s,'version profile weeks')
   need(s.version===1&&Array.isArray(s.weeks)&&s.weeks.length>=1&&s.weeks.length<=52)
   const p=s.profile
   exact(p,'start zone currency balance income costs reserve rate windows weights')
   need(typeof p.start==='string'&&/^20\d\d-\d\d-\d\d$/.test(p.start)&&plus(p.start,0)===p.start)
   need(typeof p.zone==='string'&&/^[a-zA-Z0-9_+./-]{1,70}$/.test(p.zone))
   new Intl.DateTimeFormat('en',{timeZone:p.zone})
   need(['USD','EUR','CZK','GBP','PLN','CAD','AUD','JPY','INR','CHF'].includes(p.currency))
   for(const v of [p.balance,p.income,p.costs,p.reserve])number(v,0,100000000)
   number(p.rate,1,1000000)
   need(Array.isArray(p.windows)&&p.windows.length===2)
   for(const pair of p.windows){
     need(Array.isArray(pair)&&pair.length===2)
     number(pair[0],0,1439);number(pair[1],pair[0]+1,1439)
   }
   need(Array.isArray(p.weights)&&p.weights.length===5&&p.weights.some(Boolean),'Choose at least one priority.')
   p.weights.forEach(w=>number(w,0,10))
   for(const w of s.weeks){
     exact(w,'busy blocks offers guide');number(w.guide,-1,4)
     intervals(w.busy,700);intervals(w.blocks,100)
     need(Array.isArray(w.offers)&&w.offers.length<=80,'A week can have up to 80 choices.')
     for(const a of w.offers){
       exact(a,'title day start end length cash career social health chosen')
       need(typeof a.title==='string'&&a.title.length<=60&&a.title.trim()&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(a.title))
       number(a.day,0,6);number(a.start,0,1439);number(a.end,a.start+1,1439)
       number(a.length,1,a.end-a.start);number(a.cash,-1000000,1000000)
       for(const k of ['career','social','health'])number(a[k],0,10)
       need(typeof a.chosen==='boolean')
     }
   }
   return s
 }
 function subtract(free,lo,hi){
   return free.flatMap(([a,b])=>b<=lo||a>=hi?[[a,b]]:[[a,lo],[hi,b]].filter(([x,y])=>x<y))
 }
 function openWeek(p,w,idx){
   const slots=Array.from({length:7},(_,i)=>[span(p,idx*7+i)])
   for(const [d,a,b] of w.busy.concat(w.blocks))slots[d]=subtract(slots[d],a,b)
   return slots
 }
 const total=slots=>slots.flat().reduce((s,[a,b])=>s+b-a,0)
 const change=(a,b)=>a.map((v,i)=>v-b[i])
 const worth=(v,p,weights=p.weights)=>[60*v[0],v[1]*p.rate,...v.slice(2).map(x=>x*12*p.rate)].reduce((s,x,i)=>s+x*weights[i],0)
 function schedule(p,w,idx,opening,branch,slots,flip=-1){
   const free=slots.slice()
   const weights=branch===6?p.weights.map((v,i)=>w.guide<0?v:v*2+rules[w.guide][i]):rules[branch-1]
   const values=[opening+p.income-p.costs,total(slots),0,0,0]
   const rows=w.offers.map((o,i)=>{
     const delta=[o.cash,-o.length,o.career,o.social,o.health]
     const requested=branch===0?(i===flip?!o.chosen:o.chosen):worth(delta,p,weights)>0
     if(!requested)return {reason:branch===0?'Passed':'Below threshold'}
     if(branch!==0&&o.cash<0&&values[0]+o.cash<p.reserve)return {reason:'Reserve'}
     const possible=free[o.day].find(([a,b])=>Math.min(b,o.end)-Math.max(a,o.start)>=o.length)
     if(!possible)return {reason:'No continuous slot',conflict:branch===0}
     const start=Math.max(possible[0],o.start),end=start+o.length
     free[o.day]=subtract(free[o.day],start,end)
     delta.forEach((v,j)=>values[j]+=v)
     return {reason:'Accepted',start,end}
   })
   return {rows,free,values,weights}
 }
 function simulate(s,index=s.weeks.length-1){
   validate(s)
   number(index,0,s.weeks.length-1)
   const p=s.profile,balances=names.map(()=>p.balance)
   let result
   for(let i=0;i<=index;i++){
     const w=s.weeks[i],slots=openWeek(p,w,i)
     const runs=names.map((_,j)=>schedule(p,w,i,balances[j],j,slots))
     const conflict=runs[0].rows.findIndex(r=>r.conflict)
     need(conflict<0,'Reality conflict in week '+(i+1)+', offer '+(conflict+1)+'. No continuous slot fits. Change the hours, remove a block or mark it passed.')
     for(const [j,r] of runs.entries()){
       r.week=r.values.slice()
       r.week[0]-=balances[j]
       balances[j]=r.values[0]
       r.score=worth(r.week,p)
     }
     if(i!==index)continue
     const best=runs.reduce((a,b)=>a.score>=b.score?a:b)
     let insight=null
     for(let j=0;j<w.offers.length;j++){
       const alt=schedule(p,w,i,runs[0].values[0]-runs[0].week[0],0,slots,j)
       if(!w.offers[j].chosen&&alt.rows[j].start===undefined)continue
       const delta=change(alt.values,runs[0].values)
       const score=worth(delta,p)
       if(score>0&&(!insight||score>insight.score))insight={j,delta,score,displaced:alt.rows.flatMap((r,k)=>k!==j&&r.conflict?[k]:[])}
     }
     result={runs,slots,leader:runs.indexOf(best),insight}
   }
   return result
 }
 // No dates, labels, amounts, times, or calendar records leave the browser.
 function packet(s){
   const {runs}=simulate(s)
   return {weights:s.profile.weights,signals:runs.slice(1,6).map(r=>change(r.week,runs[0].week).map(Math.sign))}
 }
 function ranking(x){
   return x.signals.map(row=>row.reduce((sum,n,i)=>sum+n*x.weights[i],0))
 }
 function sample(profile){
   const w=empty()
   const day=Array.from({length:7},(_,i)=>i).find(i=>span(profile,i)[1]-span(profile,i)[0]>=240)
   need(day!==undefined,'Use a window of at least four hours for the sample.')
   const start=span(profile,day)[0]
   w.blocks=[[day,start+90,start+120]]
   for(const [title,offset,minutes,cash,career,social,health,chosen] of [
     ['Design challenge',0,120,0,8,0,0,true],['Client project',0,120,profile.rate*4,2,0,0,false],
     ['Walk with a friend',0,60,0,0,4,5,true],['Language class',1,60,-profile.rate,7,3,0,false],
     ['Morning run',2,45,0,0,0,6,false],['Paid review',3,90,profile.rate*2,2,0,0,false]
   ]){
     const d=(day+offset)%7
     const [lo,hi]=span(profile,d)
     if(hi-lo<minutes)continue
     w.offers.push({title,day:d,start:lo,end:offset?hi:start+240,length:minutes,cash:Math.min(cash,1000000),career,social,health,chosen})
   }
   return w
 }
 return {need,number,validate,plus,empty,span,names,rules,axes,openWeek,change,total,schedule,simulate,sample,packet,ranking}
}
if(typeof module!=='undefined')module.exports=weeklyModel()
