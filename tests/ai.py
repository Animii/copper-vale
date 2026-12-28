"""Watch crew orders work alone for ten minutes per seed and list where they get stuck."""

import collections
import os  # URLARG: compare with another build
import sys

import pw
from pw import *

if os.environ.get("BUILD"):
    pw.URL = pathlib.Path(os.environ["BUILD"]).resolve().as_uri()
g = Game()
job = sys.argv[1]
sid = sys.argv[2]
seeds = [int(x) for x in sys.argv[3].split(",")]
mins = int(sys.argv[4]) if len(sys.argv) > 4 else 8
g.ev("""(()=>{ window.STK=[]; window.HL=[]; const f=findPath; findPath=function(x0,y0,x1,y1,o){ const c=objs.find(q=>q.id==='CREW'&&q.x===x0&&q.y===y0); if(c&&c.wasStuck){ STK.push([tick,c.name,c.act,Math.round(x0),Math.round(y0),c.wasStuck]); c.wasStuck=null; } return f(x0,y0,x1,y1,o); };
 const gt=goTo; goTo=function(c,x,y,r,o){ if(c.stuckT>70&&c.path&&c.path[c.pi]) c.wasStuck=[c.path[c.pi], c.path.full, Math.round(x),Math.round(y)]; return gt(c,x,y,r,o); };
 const h=hurt; hurt=function(c,n,by,why){ if(c.id==='CREW') HL.push([tick,c.name,Math.round(n),why,c.act]); return h(c,n,by,why); }; })()""")
for sd in seeds:
    g.ev(
        f"(SET.plus=true,SET.players=1,UI.close(),demo=false,newGame('{sid}',{{players:1,plus:true,seed:{sd}}}),resize(),UI.build(),UI.modal='t',STK.length=0,HL.length=0,0)"
    )
    g.ev(f"objs.filter(c=>c.id==='CREW').forEach((c,i)=>{{ if(i) c.job='{job}'; }})")
    line = []
    for m in range(mins):
        g.ev("(()=>{for(let i=0;i<2143;i++) stepGame()})()")
        line.append(g.ev("G.stats.earned"))
    st = g.ev("STK")
    why = collections.Counter()
    for h in g.ev("HL"):
        why[h[3]] += h[2]
    print(
        f"{sid} seed {sd} {job}: earned/min {line} trees {g.ev('G.stats.trees')} got {g.ev('G.stats.got')} hut {g.ev('JSON.stringify(objs.find(o=>o.id===`HUT`).bag)')} stuck {len(st)} dmg {dict(why)} alive {g.ev('objs.filter(c=>c.id===`CREW`&&alive(c)).length')}"
    )
    for s in st[-6:]:
        print("     ", s)
    print(
        "     ",
        g.ev(
            "objs.filter(c=>c.id==='CREW').map(c=>[c.name,c.job,c.act,Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.inv.map(o=>o.id).join('+'),c.msg||''])"
        ),
    )
    if sd == seeds[0]:
        g.ev("(()=>{const c=objs.filter(c=>c.id==='CREW')[1]; if(c){G.players[0].cur=c.u;} UI.modal=null;})()")
        g.p.wait_for_timeout(400)
        g.shot("ai_" + job)
g.close()
