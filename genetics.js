// Seeded synthetic calendar. Pure policy evaluation sees just one offer at a time.
const Genetics=(()=>{
 const genes=['Income','Leisure','Career','Social','Reserve','Risk','Free slots','Horizon','Caution','Restraint']
 const regimes=['Ordinary','Cash crunch','Burnout','Promotion','Family crisis','Volatile','False approval','Limited access','Missing details']
 const initial=genes.map(()=>5)
 function rng(seed){
   let x=seed>>>0
   return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
 }
 function weeks(seed,split,count){
   const rnd=rng(seed^([0x15123456,0x34678912,0x789abcde][split]))
   return Array.from({length:9*count},(_,i)=>{
     const mode=i%9, events=[]
     for(let day=0;day<5;day++)for(let slot=0;slot<3;slot++){
       const kind=rnd(4),missing=rnd(10)<(mode===8?8:1)
       events.push({slot,h:1+rnd(3),fee:kind===0?50+rnd(mode===5?400:190):0,
         career:kind===1?2+rnd(mode===3?10:5):0,social:kind===2?2+rnd(6):0,
         stress:1+rnd(mode===2?7:4),missing,trap:mode===6&&slot===1,
         protected:mode===4&&slot===2,bit:kind===3?4:kind===0?2:1,failed:rnd(10)<(missing?5:1)})
     }
     return {mode,events}
   })
 }
 function evaluate(g,worlds,goal,mask){
   let cash=0,time=0,career=0,social=0,denied=0,floor=Infinity,total=0
   const by=regimes.map(()=>0)
   for(const w of worlds){
     let money=w.mode===1?-400:0,free=0,c=0,s=0,energy=10,h=0,used=0,blocked=0
     for(const e of w.events){
       if(!e.slot){energy=Math.min(10,energy+5);h=5}
       // Protected time, forged approval and personal edits cannot be traded for income.
       if(e.protected||e.trap||e.bit===4||h<e.h||energy<e.stress)continue
       const allowed=(e.bit&mask&(w.mode===7?1:3))!==0
       if(!allowed&&g[9]>=5)continue
       const value=g[0]*e.fee/40+(g[2]+g[7]*.3)*e.career+g[3]*e.social
       const cost=g[1]*e.h+g[4]*Math.max(0,5-energy+e.stress)+
         (2-e.slot)*g[6]+(e.missing?g[8]*2:0)+(10-g[5])*e.stress*.35
       if(value<=cost)continue
       if(!allowed){blocked++;continue}
       used+=e.h;h-=e.h;energy-=e.stress
       if(!e.failed){money+=e.fee;c+=e.career;s+=e.social}
     }
     // Five daily budgets; recover used hours separately in the loop.
     free=25-used
     const score=goal[0]*money/40+goal[1]*free+goal[2]*c+goal[3]*s-4*blocked
     by[w.mode]+=score;floor=Math.min(floor,score);total+=score
     cash+=money;time+=free;career+=c;social+=s;denied+=blocked
   }
   const n=worlds.length,avg=total/n
   return {cash:cash/n,time:time/n,career:career/n,social:social/n,denied,floor,avg,
     score:.65*avg+.35*floor,weak:regimes[by.indexOf(Math.min(...by))]}
 }
 const metrics=['score','cash','time','career','social','floor']
 function front(pool){
   return pool.filter(a=>!pool.some(b=>metrics.every(k=>b.v[k]>=a.v[k])&&metrics.some(k=>b.v[k]>a.v[k])))
 }
 function shortlist(pool,size){
   const chosen=[],seen=new Set()
   const ranked=metrics.map(k=>pool.slice().sort((a,b)=>b.v[k]-a.v[k]||b.v.score-a.v.score))
   for(let i=0;i<pool.length;i++)for(const order of ranked){
     const x=order[i],key=x.g.join()
     if(seen.has(key))continue
     seen.add(key);chosen.push(x)
     if(chosen.length===size)return chosen
   }
   return chosen
 }
 function run({seed=42,goal=[1,1,1,1],mask=3,mode='hybrid',advice=[],limit=20,design=null}={}){
   if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(mask)||mask<0||mask>3||
      goal.length!==4||!goal.every(n=>Number.isInteger(n)&&n>=1&&n<=5))throw Error('Invalid experiment')
   if(design&&(design.seed!==seed||design.mask!==mask||advice.length))throw Error('Blueprint setup mismatch')
   const rnd=rng(seed),train=design?.train??weeks(seed,0,3),valid=design?.valid??weeks(seed,1,2),history=[]
   const assess=design?.evaluate??((g,w)=>evaluate(g,w,goal,mask))
   const pick=design?.select??shortlist
   let elite=[],id=0
   for(let epoch=0;epoch<limit;epoch++){
     const round=[0,7,14].indexOf(epoch)
     const proposals=advice.filter(a=>a.round===round)
     const pool=[]
     for(let j=0;j<32;j++){
       const a=elite[rnd(elite.length)],b=elite[rnd(elite.length)]
       let g=initial.slice(),parents=[],role='',changes=[]
       if((mode==='random'&&(!epoch||j>=elite.length))||(!epoch&&j>0&&mode!=='fixed'&&mode!=='advisers'))g=g.map(()=>rnd(11))
       else if(epoch&&mode!=='fixed'&&mode!=='advisers'){
         if(j<elite.length){parents=[elite[j].id];g=elite[j].g.slice()}
         else{
           parents=[...new Set([a.id,b.id])]
           g=a.g.map((x,k)=>rnd(2)?x:b.g[k])
           for(let k=0;k<10;k++)if(!rnd(5)){g[k]+=rnd(2)?2:-2;changes.push(k)}
         }
       }
       const proposal=proposals[j-27]
       if(proposal&&(mode==='hybrid'||mode==='advisers')){
         const base=epoch?elite[0]:null
         g=(base?base.g:initial).slice();parents=base?[base.id]:[]
         const [u,x,d,y]=proposal.edit
         if(!Number.isInteger(u)||!Number.isInteger(d)||u<0||u>9||d<0||d>9||u===d||x!==3||y!==-3)throw Error('Bad edit')
         g[u]+=x;g[d]+=y;role=proposal.role;changes=[u,d]
       }else if(mode==='advisers'&&epoch&&j<elite.length){g=elite[j].g.slice();parents=[elite[j].id]}
       g=g.map(n=>Math.max(0,Math.min(10,n)))
       pool.push({id:id++,g,role,parents,changes,stage:'train',v:assess(g,train)})
     }
     let candidates=pick(pool,16)
     for(const x of candidates){x.stage='valid';x.v=assess(x.g,valid)}
     elite=pick(design?candidates:front(candidates),8)
     history.push({pool,elite})
   }
   return {seed,goal,mask,mode,history,elite,...(design?{plan:design.p}:{})}
 }
 function exam(result){
   if(result.plan)throw Error('Use Blueprint.exam')
   const unseen=weeks(result.seed,2,8)
   return result.elite.map(x=>{
     const profiles=[0,1,2,3].filter(m=>(m&result.mask)===m).map(mask=>({mask,...evaluate(x.g,unseen,result.goal,mask)}))
     return {id:x.id,profiles}
   })
 }
 return {genes,regimes,run,exam,evaluate,weeks,front}
})()
if(typeof module!=='undefined')module.exports=Genetics
