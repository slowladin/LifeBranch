const menu=[[0,3,1,-3],[1,3,0,-3],[2,3,5,-3],[3,3,6,-3],[4,3,5,-3],[5,3,8,-3],[6,3,1,-3],[7,3,0,-3],[8,3,5,-3],[9,3,5,-3]]
function verify(a){
 if(!menu.some(edit=>JSON.stringify(edit)===JSON.stringify(a.edit))||a.route!=='infer'||
   !Number.isInteger(a.attempts)||a.attempts<1||a.attempts>4||
   !Number.isFinite(a.seconds)||a.seconds<=0)throw Error('Invalid adviser proposal')
}
module.exports=verify
