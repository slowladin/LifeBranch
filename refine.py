"""One bounded proposal from the previously observed synthetic scores."""
import json,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.resolve()))
from coach import vector,_local
if __name__=='__main__':
    history=json.load(sys.stdin)
    if type(history)!=list or not 1<=len(history)<=5: raise ValueError('history')
    notes=[]
    for row in history:
        v=vector(row,[(1,4),(2,6),(0,300)]+[(-100000,100000)]*5)
        notes.append(f"Keep {v[0]} hours until offer {v[1]}, waive for payments of at least {v[2]} dollars (0 means never). Scores: {v[3:]}")
    prompt="""Improve a time-management rule in a fictional simulation. Five hours available each day. There are six offers per day. Protect time early, but allow exceptions for lucrative paid jobs. The five scores correspond to mixed orders, paid jobs first, paid jobs last, quiet afternoons and urgent paid projects. In urgent weeks the first job pays 240 dollars and takes 4 hours. Maximize the worst score, higher is better. Past tests:
"""+'\n'.join(notes)+"""
Propose ONE new rule different from all listed. Output exactly a JSON array with three integers: hours kept (1 to 4), offer number releasing hours (2 to 6), payment in dollars that overrides protection (1 to 240). No explanation."""
    raw=_local(prompt)
    arrays=re.findall(r'\[\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\]',raw)
    if len(arrays)!=1: raise ValueError('ambiguous proposal')
    print(json.dumps(vector(json.loads(arrays[0]),[(1,4),(2,6),(1,240)])))
