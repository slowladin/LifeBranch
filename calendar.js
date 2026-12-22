// Read a bounded iCalendar subset. Return only merged [weekday, start, end] minutes.
function readBusyICS(text,start,zone,replayDays=0){
 if(!Number.isInteger(replayDays)||replayDays<0||replayDays>93)throw Error('Choose up to 93 days.')
 const span=replayDays||7,segments=[]
 const DAY=86400000,MIN=60000,base=Date.parse(start+'T00:00:00Z')
 const fail=msg=>{throw Error(msg||'Unsupported calendar format. Export individual events or enter these hours manually.')}
 if(typeof text!=='string'||text.length>1000000||!Number.isFinite(base))fail()
 const formats=new Map()
 function wall(instant,tz){
   if(tz==='UTC')return instant
   if(!formats.has(tz)){
     if(formats.size>=24)fail()
     try{formats.set(tz,new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}))}
     catch{fail('Unknown calendar time zone. Use an export with UTC or IANA time zones.')}
   }
   const x={}
   for(const p of formats.get(tz).formatToParts(new Date(instant)))x[p.type]=Number(p.value)
   return Date.UTC(x.year,x.month-1,x.day,x.hour,x.minute,x.second)
 }
 function instant(value,tz){
   if(tz==='UTC')return value
   const offsets=new Set([value-DAY,value+DAY].map(v=>wall(v,tz)-v))
   const hits=[...offsets].map(o=>value-o).filter(t=>wall(t,tz)===value)
   if(hits.length!==1)fail('Ambiguous daylight-saving time. Export UTC events or enter the hours manually.')
   return hits[0]
 }
 function parse(line,def=zone){
   const {key,value}=line
   const m=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value)
   if(!m||+m[1]<1900||+m[1]>2200)fail()
   const v=Date.UTC(+m[1],+m[2]-1,+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0))
   if(new Date(v).toISOString().slice(0,10).replaceAll('-','')!==value.slice(0,8)||+m[5]>59||+m[6]>59)fail()
   const tz=/;TZID=([^;]+)/i.exec(key)?.[1]?.replaceAll('"','')
   if(tz&&m[7])fail()
   return {v,tz:m[7]?'UTC':tz||def,date:!m[4]}
 }
 const events=[],stack=[]
 let item=null,found=false
 for(const raw of text.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'').split(/\r?\n/)){
   if(!raw.trim())continue
   const colon=raw.indexOf(':')
   if(colon<1)fail()
   const key=raw.slice(0,colon),k=key.split(';')[0].toUpperCase(),value=raw.slice(colon+1).trim()
   if(k==='BEGIN'){
     const type=value.toUpperCase()
     if(!stack.length&&type!=='VCALENDAR'||stack.length>12)fail()
     if(type==='VCALENDAR')found=true
     if(type==='VEVENT'){
       if(stack.at(-1)!=='VCALENDAR'||item||events.length>=2000)fail()
       item=Object.create(null)
     }
     stack.push(type)
   }else if(k==='END'){
     const type=stack.pop()
     if(type!==value.toUpperCase())fail()
     if(type==='VEVENT'){events.push(item);item=null}
   }else if(replayDays&&stack.at(-1)==='VEVENT'&&k==='SUMMARY'){
     // Keep the label in the browser for classification. Never include it in a request.
     item.label=value.slice(0,96)
   }else if(stack.at(-1)==='VEVENT'&&['DTSTART','DTEND','DURATION','RRULE','EXDATE','RDATE','EXRULE','RECURRENCE-ID','STATUS','TRANSP'].includes(k)){
     if(k==='EXDATE'){
       item.ex??=[]
       for(const v of value.split(','))item.ex.push({key,value:v})
     }else{
       if(item[k])fail()
       item[k]={key,value}
     }
   }else if(stack.at(-1)==='VCALENDAR'&&k==='METHOD'&&value.toUpperCase()==='CANCEL')fail()
 }
 if(stack.length||!found||!events.length)fail('No complete calendar events found.')
 const result=Array.from({length:7},()=>[])
 let operations=0
 for(const [series,e] of events.entries()){
   if(e.RDATE||e.EXRULE||e['RECURRENCE-ID'])fail('This file uses recurrence exceptions. Export expanded events or add busy hours manually.')
   if(e.STATUS?.value.toUpperCase()==='CANCELLED'||e.TRANSP?.value.toUpperCase()==='TRANSPARENT')continue
   if(!e.DTSTART||e.DURATION&&e.DTEND)fail()
   const a=parse(e.DTSTART)
   let length,elapsed=0
   if(e.DTEND){
     const b=parse(e.DTEND)
     if(a.date!==b.date||a.tz!==b.tz)fail()
     length=b.v-a.v
   }else if(e.DURATION){
     const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(e.DURATION.value)
     if(!m||a.date&&m[0].includes('T'))fail()
     elapsed=(+(m[2]||0)*60+ +(m[3]||0))*MIN+ +(m[4]||0)*1000
     length=(+(m[1]||0)*1440+ +(m[2]||0)*60+ +(m[3]||0))*MIN+ +(m[4]||0)*1000
   }else length=a.date?DAY:0
   if(length===0)continue
   if(!(length>0&&length<=366*DAY))fail()
   const exclusions=new Set()
   if(e.ex?.length>500)fail()
   for(const entry of e.ex||[]){
     const x=parse(entry,a.tz)
     // Only occurrences overlapping this week can be excluded. Allow for zone offsets.
     if(x.v+length<base-4*DAY||x.v>base+(span+4)*DAY)continue
     exclusions.add(x.date?x.v:wall(instant(x.v,x.tz),a.tz))
   }
   const rule=Object.create(null)
   if(e.RRULE)for(const token of e.RRULE.value.toUpperCase().split(';')){
     const pair=token.split('=')
     if(pair.length!==2||!['FREQ','INTERVAL','COUNT','UNTIL','BYDAY','WKST'].includes(pair[0])||rule[pair[0]]||!pair[1])fail()
     rule[pair[0]]=pair[1]
   }
   const freq=rule.FREQ
   if(e.RRULE&&!['DAILY','WEEKLY'].includes(freq)||rule.COUNT&&rule.UNTIL||rule.BYDAY&&freq!=='WEEKLY')fail('Only daily and weekly series are supported. Export expanded events for other repeats.')
   const days=['SU','MO','TU','WE','TH','FR','SA']
   const wk=days.indexOf(rule.WKST||'MO'),startDay=new Date(a.v).getUTCDay()
   const at=v=>(v-wk+7)%7
   const first=at(startDay)
   const by=(rule.BYDAY||days[startDay]).split(',').map(d=>days.indexOf(d))
   if(wk<0||by.includes(-1)||new Set(by).size!==by.length)fail()
   if(!by.includes(startDay))fail('The weekly series starts on a day outside its repeat rule. Export expanded events or block the hours manually.')
   const interval=Number(rule.INTERVAL||1),count=Number(rule.COUNT||Number.MAX_SAFE_INTEGER)
   if(![interval,count].every(v=>Number.isSafeInteger(v)&&v>0))fail()
   const until=rule.UNTIL?parse({key:'',value:rule.UNTIL},a.tz):null
   const last=until&&!until.date?wall(instant(until.v,until.tz),a.tz):until?.v
   const from=freq?Math.max(0,Math.floor((base-a.v-length)/DAY)-2):0
   for(let n=from;n<=(freq?Math.ceil((base-a.v)/DAY)+span+2:0);n++){
     if(++operations>80000)fail('Calendar is too complex. Use a smaller export.')
     const v=a.v+n*DAY
     if(last!==undefined&&v>last)break
     if(freq==='DAILY'&&(n%interval||n/interval>=count))continue
     if(freq==='WEEKLY'){
       const week=Math.floor((n+first)/7),day=(n+first)%7
       if(week%interval||!by.some(d=>at(d)===day))continue
       const ordinal=week/interval*by.length+by.filter(d=>at(d)<=day).length-by.filter(d=>at(d)<first).length
       if(ordinal>count)continue
     }
     if(exclusions.has(v)||v>base+(span+2)*DAY||v+length<base-2*DAY)continue
     let firstWall=v,lastWall=v+length
     if(!a.date){
       const begin=instant(v,a.tz),end=instant(v+length-elapsed,a.tz)+elapsed
       firstWall=wall(begin,zone);lastWall=wall(end,zone)
       // A repeated hour cannot be represented unambiguously on a civil-minute axis.
       if(lastWall-firstWall<end-begin||instant(firstWall,zone)!==begin||instant(lastWall,zone)!==end)
         fail('Repeated clock hour. Enter the busy interval manually.')
     }
     const lo=Math.floor((firstWall-base)/MIN),hi=Math.ceil((lastWall-base)/MIN)
     if(hi<=lo)fail('An event crosses a clock change. Enter that busy block manually.')
     for(let i=Math.max(0,Math.floor(lo/1440));i<span&&1440*i<hi;i++){
       const x=Math.max(0,lo-1440*i),y=Math.min(1440,hi-1440*i)
       if(x<y&&replayDays){
         if(segments.length>=500)fail('More than 500 calendar blocks. Try a shorter period.')
         segments.push({offset:i,start:x,end:y,series:series+1,label:e.label||'Calendar block',
           locked:a.date||lo<1440*i||hi>1440*(i+1)})
       }else if(x<y)result[i].push([x,y])
     }
   }
 }
 if(replayDays)return segments.sort((a,b)=>a.offset-b.offset||a.start-b.start)
 const merged=[]
 result.forEach((blocks,d)=>{
   for(const [x,y] of blocks.sort((a,b)=>a[0]-b[0])){
     const last=merged.at(-1)
     if(last&&last[0]===d&&x<=last[2])last[2]=Math.max(last[2],y)
     else merged.push([d,x,y])
   }
 })
 if(merged.length>700)fail('Too many busy intervals for one week.')
 return merged
}
if(typeof module!=='undefined')module.exports=readBusyICS
