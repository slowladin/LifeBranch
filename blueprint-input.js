// English and Russian goal phrases stay in this tab. The model sees only numeric fields.
function readBlueprint(text){
 const BP=typeof module!=='undefined'?require('./blueprint.js'):Blueprint
 const plan=BP.blank(),mentions=Array(7).fill(0),unknown=[]
 const words=[/income|\bearn|salary|money|€|\beur\b|доход|зарплат|зараб|евро/,/family|kids|children|семь|семе[йь]|детьм|детям/,/\bwork(?!out)|(?:^|\s)работ/,/sport|gym|exercise|workout|fitness|спорт|тренир/,/learn|study|education|career|обуч|уч[её]б|самообраз|учить|карьер/,/free time|leisure|свободн|отдых/,/sleep|сон|сна|спать/]
 let first,aspiration
 const clean=text.toLowerCase().replace(/(\d)[ ,.\u00a0\u202f](?=\d{3}(?!\d))/g,'$1').replace(/(\d)\s+(?:and|и)\s+(?=\d)/g,'$1-').replace(/(\d+(?:[.,]\d+)?)\s*(?:k\b|тыс(?:яч\w*)?)/g,(_,n)=>String(Number(n.replace(',','.'))*1000)).replace(/(\d)[.,](?=\d)/g,'$1~')
 for(const phrase of clean.split(/[,;.!?\n]|\s+(?:and|but|и|но|при этом|а)\s+/).map(s=>s.trim()).filter(Boolean)){
   if(/sunday|воскресен|dinner|ужин/.test(phrase)&&!/\d/.test(phrase)){
     if(!/except|protect|keep|never|\bno\b|без |не |сохран/.test(phrase))unknown.push(phrase)
     continue
   }
   const indices=words.map((re,i)=>re.test(phrase)?i:-1).filter(i=>i>=0)
   if(indices.length!==1){unknown.push(phrase);continue}
   const i=indices[0],b=plan.bounds[i]
   mentions[i]=1;first??=i
   const numbers=(phrase.match(/\d+/g)||[]).map(Number)
   if(/maximi|more time|less work|больше времени|меньше работ|максими/.test(phrase)||!numbers.length)aspiration??=i
   if(!numbers.length)continue
   if(/~|annua|year|годов|в год|[$£]|percent|%|dinner|ужин/.test(phrase)||(i===0?/week|day|daily|hour|недел|день|час/:i===6?/week|month|недел|месяц/:/per day|a day|daily|month|в день|месяц/).test(phrase)){unknown.push(phrase);continue}
   if(numbers.length===2&&/\d\s*(?:[–—-]|to|до)\s*\d/.test(phrase)){
     if(b[0]!==null||b[2]!==null)unknown.push(phrase)
     else {b[0]=numbers[0];b[2]=numbers[1]}
     continue
   }
   if(numbers.length!==1){unknown.push(phrase);continue}
   const lower=/at least|minimum|no (?:less|lower)|(?:never|not|n't) (?:be |fall |drop |go )?below|floor|не (?:должен )?(?:быть |падать |опускаться )?(?:ниже|меньше|менее)|минимум|(?:^| )от |≥|>=|\+/.test(phrase)
   const upper=/at most|maximum|no more|up to|(?:never|not) (?:go |be )?(?:above|over|exceed)|limit|не (?:должна? )?(?:быть |превышать )?(?:больше|более|выше)|не превышать|максимум|(?:^| )до |≤|<=/.test(phrase)
   if(lower&&upper||!lower&&!upper&&(/[<>]|below|above|under|over |less|more than|lower|higher|ниже|выше|более|менее|долж|меньше|больше \d|at \d/.test(phrase)||i===1&&!/hours?|hrs?|\dh|час|\d ч/.test(phrase))){unknown.push(phrase);continue}
   const k=lower?0:upper?2:1
   if(b[k]!==null)unknown.push(phrase)
   else b[k]=numbers[0]
 }
 plan.priority=aspiration??first??1
 return {plan,mentions,unknown}
}
if(typeof module!=='undefined')module.exports=readBlueprint
