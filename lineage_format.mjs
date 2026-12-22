// Constrain the local model to a tool NAME, never a preferred answer.
// OpenClaw still validates arguments, dispatches tools and observes results.
export function constrain(body,available){
  const reflect=available.length===1 && available[0].name==='propose_lesson'
  const properties=reflect?available[0].parameters.properties:{
    consideration:{type:'string',enum:['preserve family time','earn income','resolve uncertainty','check permissions','avoid risk','reschedule']},
    action:{type:'string',enum:available.map(t=>t.name)}}
  const guidance=reflect?'Select a trigger and an action.':
    available.map(t=>t.name+' = '+t.description).join('\n')
  delete body.tools
  body.format={type:'object',properties,required:Object.keys(properties),additionalProperties:false}
  body.messages[1].content+='\n'+guidance+'\nReturn JSON only. /no_think'
  return msg=>{
    const value=JSON.parse(msg.content)
    const name=reflect?'propose_lesson':value.action
    if(!available.some(t=>t.name===name))throw Error('tool unavailable')
    return {tool_calls:[{function:{name,arguments:reflect?value:{choice:'current'}}}]}
  }
}
