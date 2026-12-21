const G=require('./genetics.js'),fs=require('fs')
const advice=require.main===module?JSON.parse(fs.readFileSync(process.argv[3]||__dirname+'/gen-advice.json')):null
function feedback(advice){
 const r=G.run({advice,limit:advice.length/5*7})
 const {g,v}=r.elite[0]
 return ('Validation leader on synthetic weeks. Genes '+g.join(',')+'. Average EUR '+v.cash.toFixed(0)+', free hours '+v.time.toFixed(1)+', career '+v.career.toFixed(1)+', social '+v.social.toFixed(1)+', denied '+v.denied+'. Weakest environment '+v.weak+'. Improve the weakest tradeoff.')
}
function validate(tape){
 if(tape.length!==15)throw Error('Incomplete advice')
 for(let i=0;i<15;i+=5){
   const context=i?feedback(tape.slice(0,i)):'Start with all genes at 5 on a 0 to 10 scale. Keep dinner protected and balance cash and time.'
   for(const a of tape.slice(i,i+5)){
     require('./adviser-check.cjs')(a)
     if(a.context!==context)throw Error('Invalid context')
   }
 }
}
module.exports=validate
if(require.main===module&&process.argv[2]==='feedback')console.log(feedback(advice))
else if(require.main===module){
 validate(advice)
 const assert=require('node:assert/strict')
 const results=[]
 for(const seed of [42,73,841,1024,8831])for(const mode of ['fixed','random','advisers','numeric','hybrid']){
   const start=performance.now(),r=G.run({advice,seed,mode})
   assert.equal(r.history.length,20)
   for(const [i,h] of r.history.entries()){
     assert.equal(h.pool.length,32)
     for(const x of h.pool){
       assert(x.parents.every(id=>Math.floor(id/32)===i-1))
       assert(x.g.every(n=>n>=0&&n<=10))
     }
     assert.deepEqual(G.front(h.elite),h.elite)
   }
   const final=G.exam(r)[0].profiles.at(-1)
   const ms=Math.round(performance.now()-start)
   assert.deepEqual(G.exam(G.run({advice,seed,mode})),G.exam(r))
   results.push({seed,mode,score:+final.score.toFixed(2),floor:+final.floor.toFixed(2),denied:final.denied,ms})
 }
 console.table(results)
 if(process.argv[2]==='benchmark')fs.writeFileSync('gen-results.json',JSON.stringify(results,null,2))
}
