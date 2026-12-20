// Split only on a real difference in acceptance. An unborn child has its
// parent's prefix, so it cannot produce an early split or an early label.
function storyFrames(recording){
 const {branches,events}=recording
 let serial=0
 const make=(ids,parent=null)=>({id:serial++,ids,parent})
 const root=make(branches.map((_,i)=>i))
 let leaves=[root]
 const frames=[{i:0,leaves}]
 for(let i=0;i<events.length;i++){
   for(const node of leaves){
     const take=[],pass=[]
     for(const j of node.ids)(branches[j].trace[i][0]==='Accepted'?take:pass).push(j)
     if(!take.length||!pass.length)continue
     const yes=make(take,node),no=make(pass,node)
     leaves=leaves.flatMap(n=>n===node?[yes,no]:[n])
     frames.push({i,leaves,node,yes,no})
   }
 }
 frames.push({i:events.length-1,leaves})
 return frames
}
function setupStory(recording){
 const {branches,events}=recording,frames=storyFrames(recording)
 const box=$('story'),svg=$('storyTree'),range=$('storyRange'),toggle=$('storyToggle')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const last=frames.length-1
 const ns='http://www.w3.org/2000/svg'
 let step=0,running=false,clock=0,paint=0
 range.max=last
 function element(type,attrs,parent=svg){
   const el=document.createElementNS(ns,type)
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
   parent.append(el)
   return el
 }
 const active=(group,f)=>group.ids.filter(j=>(branches[j].born||0)<=f.i+1)
 function draw(animate=false){
   cancelAnimationFrame(paint)
   const f=frames[step],prior=frames[Math.max(step-1,0)]
   const w=svg.clientWidth,h=svg.clientHeight
   if(!w||!h)return
   const compact=w<530,start=compact?10:48,end=w-(compact?77:126)
   const focused=svg.contains(document.activeElement)?document.activeElement.dataset.split:null
   const count=Math.min(step,last-1)
   const layout=(frame,n)=>{
     const points=new Map(),len=frame.leaves.length
     const space=Math.min(118,(h-42)/Math.max(1,len-1))
     frame.leaves.forEach((g,j)=>points.set(g,{x:end,y:h/2+(j-(len-1)/2)*space}))
     for(let k=n;k>0;k--){
       const {node,yes,no}=frames[k]
       const a=points.get(yes),b=points.get(no)
       points.set(node,{x:start+(end-start)*k/(n+1),y:(a.y+b.y)/2})
     }
     return points
   }
   const after=layout(f,count)
   const before=animate&&f.node?layout(prior,count-1):after
   svg.replaceChildren()
   const lines=element('g',{'fill':'none','stroke-linecap':'round'})
   const joints=element('g',{}),tips=element('g',{})
   const tweens=[]
   const mix=(a,b,t)=>a+(b-a)*t
   const at=(g,t)=>{
     if(!g)return {x:start,y:h/2}
     const b=after.get(g),a=before.get(g)||before.get(g.parent)
     return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)}
   }
   const colors=['#0474df','#087b6a','#6462ca','#138599','#2668b9','#278346']
   const tint=g=>g.parent?colors[(g.id-1)%colors.length]:'#0071e3'
   element('circle',{cx:start,cy:h/2,r:6,fill:'#1d1d1f'},joints)
   const name=element('text',{x:start,y:h/2+(compact?24:-16),'text-anchor':compact?'start':'middle',fill:'#1d1d1f'},joints)
   name.textContent='Alex'
   for(const [g] of after){
     const line=element('path',{stroke:tint(g),'stroke-width':compact?2:g.parent?3:4},lines)
     const leaf=f.leaves.includes(g)
     let dot,label,hit
     if(leaf){
       dot=element('circle',{r:compact?4:5,fill:tint(g)},tips)
       label=element('text',{x:end+(compact?10:15),fill:tint(g),'dominant-baseline':'central'},tips)
       const ids=active(g,f)
       label.textContent=ids.length===1?branches[ids[0]].name:ids.length+' policies'
     }else{
       const k=frames.findIndex(x=>x.node===g)
       const [day,offer]=events[frames[k].i]
       hit=element('g',{tabindex:0,role:'button','data-split':k,'aria-label':'Day '+day+', '+offer+'. Revisit split.'},joints)
       element('circle',{r:compact?9:13,fill:'transparent'},hit)
       if(k===step)element('circle',{r:compact?8:12,fill:'#0071e324'},hit)
       element('circle',{class:'junction',r:compact?3.5:5,fill:'white',stroke:tint(g),'stroke-width':2},hit)
       hit.onclick=()=>go(k)
       hit.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go(k)}}
     }
     tweens.push(t=>{
       const a=at(g.parent,t),b=at(g,t),dx=b.x-a.x
       const bend=Math.min(dx*.5,Math.max(22,(end-start)/(count+1)*.52))
       line.setAttribute('d','M'+a.x+' '+a.y+' C'+(a.x+bend)+' '+a.y+' '+(a.x+bend)+' '+b.y+' '+(a.x+bend*2)+' '+b.y+' H'+b.x)
       if(leaf){
         dot.setAttribute('cx',b.x);dot.setAttribute('cy',b.y)
         label.setAttribute('y',b.y)
         if(!before.has(g))label.setAttribute('opacity',Math.max(0,2*t-1))
       }else hit.setAttribute('transform','translate('+b.x+' '+b.y+')')
     })
   }
   if(focused)svg.querySelector('[data-split="'+focused+'"]')?.focus({preventScroll:true})
   const started=performance.now()
   function move(now){
     const t=before===after?1:Math.min(1,Math.max(0,(now-started)/740))
     const smooth=t*t*(3-2*t)
     for(const update of tweens)update(smooth)
     if(t<1)paint=requestAnimationFrame(move)
   }
   move(started)
 }
 function update(animate=false){
   const f=frames[step],[day,offer]=events[f.i]
   const count=f.leaves.length
   $('storyDay').textContent='Day '+day+' of 30'
   $('storyCount').textContent=count===1?'1 shared path':count+' paths'
   const show=g=>active(g,f).map(j=>branches[j].name)
   const group=names=>names.length<3?names.join(' and '):names.length+' policies'
   $('storyOffer').textContent=!step?'Everyone starts together':step===last?'One month, '+count+' different histories':offer
   $('storyResult').textContent=!step?'Alex has $400 and five free hours. The first split comes on day '+events[frames[1].i][0]+'.':step===last?'Seven original rules and five OpenClaw proposals faced the same 210 events.':group(show(f.yes))+' accepted. '+group(show(f.no))+' passed.'
   $('storyTry').textContent=f.node?'Try this choice →':'Explore day 15 →'
   $('storyPrev').disabled=step===0
   $('storyNext').disabled=step===last
   range.value=step
   range.setAttribute('aria-valuetext',$('storyDay').textContent+', '+$('storyCount').textContent+', '+$('storyOffer').textContent)
   syncRange(range)
   draw(animate&&!reduced.matches)
 }
 function setPlaying(next){
   clearTimeout(clock)
   running=next
   const label=running?'Pause':step===last?'Replay':'Play'
   toggle.setAttribute('aria-label',label)
   toggle.title=label
   toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(running?'<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>':step===last?'<path fill="none" stroke-width="2.2" d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>':'<path d="M7 4v16l12-8z"/>')+'</svg>'
   if(running)clock=setTimeout(()=>{
     if(document.hidden||box.hidden){setPlaying(false);return}
     step++
     update(true)
     setPlaying(step<last)
   },step===0?1050:step===last-1?2150:1750)
 }
 function go(k){
   setPlaying(false)
   const advance=k===step+1
   step=k
   update(advance)
 }
 $('storyPrev').onclick=()=>go(step-1)
 $('storyNext').onclick=()=>go(step+1)
 range.oninput=()=>go(+range.value)
 toggle.onclick=()=>{
   if(step===last)go(0)
   if(running)draw()
   setPlaying(!running)
 }
 $('storyTry').onclick=()=>{
   const f=frames[step]
   if(!f.node){openChoice();return}
   const policy=branches[active(f.yes,f)[0]]
   openChoice(policy,events,events.length,f.i)
 }
 $('storyLab').onclick=()=>$(accessKey?'liveBtn':'securedBtn').click()
 if(accessKey)$('storyLab').textContent='Open live simulation →'
 const hide=()=>{setPlaying(false);cancelAnimationFrame(paint);box.hidden=true}
 function show(){
   if(pending)return
   openChoice()
   box.hidden=false
   $('choiceBtn').setAttribute('aria-pressed','false')
   step=0;update()
   setPlaying(!reduced.matches&&!document.hidden)
   window.scrollTo(0,0)
 }
 $('homeBtn').onclick=show
 document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false)})
 reduced.addEventListener('change',()=>{if(reduced.matches){setPlaying(false);draw()}})
 new ResizeObserver(()=>{if(!box.hidden)draw()}).observe(box)
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&running)setPlaying(false)}).observe(box)
 return {show,hide}
}
const story=setupStory(field)
