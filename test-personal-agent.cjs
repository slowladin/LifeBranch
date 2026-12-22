// Exercise the real prompt builder and dispatch with synthetic tools, without any file writes or model.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const text=fs.readFileSync(path.join(__dirname,'personal-agent.mjs'),'utf8')
const protocol=text.slice(text.indexOf('let done='),text.indexOf('const agent=new Agent'))
async function test(focus,blocked){
  const messages=[]
  let saved=null
  const fixture={
    task:{mode:'review',focus,blocked},
    read:name=>name==='family/plan.txt'?JSON.stringify({strategy:'Trial 9',weights:[3,7,9,6,6,2],familyMinutes:1200,
        monthlyIncome:4000,studyMinutes:240,workCapMinutes:2400}):
        JSON.stringify({accept:{familyMinutes:840,workMinutes:2220,income:4590,studyMinutes:240},
                        skip:{familyMinutes:1320,workMinutes:1740,income:4240,studyMinutes:240},branchAdvice:'pass'}),
    fs:{writeFileSync:(p,s)=>{assert.equal(p,'world/draft/proposal.txt');saved=JSON.parse(s)}},
    join:(root,n)=>root+'/'+n,world:'world',trace:[],calls:0,rejected:0,
    fetch:async(url,opt)=>{
      assert.equal(opt.redirect,'error')
      messages.push(JSON.parse(opt.body))
      return {ok:true,json:async()=>({message:{},prompt_eval_count:3,eval_count:1})}
    },
    createAssistantMessageEventStream:()=>({push(){},end(){}})
  }
  vm.runInNewContext(protocol+'\nthis.steps=tools; this.turn=()=>streamFn({id:"mock",cost:{}},{tools,systemPrompt},{})',fixture)
  for(const tool of fixture.steps){
    fixture.turn()
    const msg=messages.at(-1)
    assert.equal(msg.tools.length,1)
    assert.equal(msg.tools[0].function.name,tool.name)
    if(tool.name==='save_draft'){
      const prompt=msg.messages.at(-1).content
      for(const token of ['Trial 9','1200','[3,7,9,6,6,2]','4590','4240',focus])assert.ok(prompt.includes(token))
      assert.equal(msg.tools[0].function.parameters.properties.choice.enum.includes('accept'),!blocked)
    }
    await tool.execute('x',tool.name==='save_draft'?{choice:'pass',reason:'limit'}:{choice:'current'})
  }
  assert.equal(saved.choice,'pass')
}
;(async()=>{
 for(const focus of ['income','family','learning','rest'])for(const blocked of [true,false])await test(focus,blocked)
 console.log('PASS: all four priorities retained both outcomes through the final OpenClaw request')
})().catch(err=>{console.error(err);process.exitCode=1})
