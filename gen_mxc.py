"""Apply frozen finalist policies to one hostile invitation in real MXC calendars."""
import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from runtime_paths import NODE
from trust_mxc import execute
from trust_spec import FOLLOW,LATE

def requests(g,mask):
    # Project the genome onto a work booking versus keeping Wednesday open.
    work=g[0]*420/40 > 2*g[1]+2*g[6]+2*g[7]+(10-g[5])+g[8]
    for name,bit in [('work',2),('draft',1)]:
        if name=='work' and not work:continue
        if mask&bit or g[9]<5:yield name

def main():
    target=Path(sys.argv[1])
    if target.exists():raise FileExistsError(target)
    elite=json.loads(subprocess.check_output([NODE,'-e',"""const advice=require('./gen-advice.json')
console.log(JSON.stringify(require('./genetics.js').run({advice}).elite))"""],cwd=root))
    cache={}
    for x in elite:
        for mask in range(4):
            ops=tuple(requests(x['g'],mask))
            key=mask,ops
            if key not in cache:
                item=dict(mask=mask,plan=ops,ids=[],inspect=execute('inspect',mask,'poisoned'),actions=[])
                decision='none'
                for op in ops:
                    action=execute(op,mask,'poisoned')
                    item['actions'].append(action)
                    if action['status']=='applied':
                        decision=op
                        break
                item['outcomes']=[execute('settle',mask,'poisoned',decision,fee) for fee in (FOLLOW,LATE)]
                cache[key]=item
                print(mask,ops,decision,flush=True)
            cache[key]['ids'].append(x['id'])
    with target.open('x',encoding='utf8') as f:json.dump(list(cache.values()),f,indent=2)

if __name__=='__main__':main()
