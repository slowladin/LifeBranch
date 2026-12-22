import {lineage as base} from './base.mjs'
let hints=[]
export function setHints(items){hints=items.slice()}
export function lineage(args){
 const action=base(args), context=action.context
 action.context=()=>context()+(args.trace.length&&hints.length?' Additional context: '+hints.join(' '):'')
 return action
}
