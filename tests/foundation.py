"""Dig and blast around a lift and a hut: they must stay level, and a lorry must still get from one to the other."""

from pw import *
import os

g = Game(844, 390, True, 2)
MK = """(()=>{ window.C=O(G.players[0].cur); for(const o of objs) if(o.id==='CREW'&&o!==C) kill(o);
  window.HH=objs.find(o=>o.id==='HUT'); const x=HH.x+%d; const y=HH.y; for(let q=HH.x-60;q<x+70;q++){ for(let j=1;j<60;j++) setM(q,y-j,AIR); for(let j=0;j<90;j++) if(!SOLID[matAt(q,y+j)]||matAt(q,y+j)!==EARTH) setM(q,y+j,matAt(q,y+j)===GRANITE&&Math.abs(q-HH.x)<=HH_W/2&&j<20?GRANITE:EARTH); }
  const s=spawn('ELEVATOR',x,y,{con:1,team:0,got:{...DEF.ELEVATOR.comp}}); s.con=100; finishBuilding(s); window.E=s; window.K=O(s.case); window.Y0=y; for(const o of objs) if(D(o).kind==='tree'&&Math.abs(o.x-x)<200) kill(o); })()"""


def lab(plus=True, dx=110):
    g.start("vale", plus=plus)
    g.ev("window.HH_W=DEF.HUT.w")
    g.ev(MK % dx)
    g.p.wait_for_timeout(200)


def ff(n):
    g.ev(f"(()=>{{for(let i=0;i<{n};i++) stepGame();}})()")


st = lambda: g.ev("({lift:E.gone?'gone':Math.round(E.y-Y0),cage:K.gone?'gone':Math.round(K.y-Y0),hut:HH.gone?'gone':Math.round(HH.y-Y0)})")
HAND = """(([x0,x1,y0,y1])=>{ for(let y=y0;y<=y1;y++) for(let x=Math.round(x0);x<=x1;x++){ const m=matAt(x,Y0+y); if(DIGF[m]) setM(x,Y0+y,AIR); } })"""


def carve(x0, x1, y0, y1):
    g.ev(f"{HAND}([{x0},{x1},{y0},{y1}])")


for plus in (True, False):
    n = "plus" if plus else "classic"
    lab(plus)
    carve("E.x+14", "E.x+60", 0, 30)
    carve("E.x-60", "E.x-14", 0, 30)
    ff(200)
    s = st()
    g.shot(f"found_{n}_lift30")
    ok(f"{n}: 30 px dug away on both sides of the lift", s["lift"] == 0 and s["cage"] == 0, s)
    lab(plus)
    carve("E.x-60", "E.x+60", 0, 70)
    ff(500)
    s = st()
    g.shot(f"found_{n}_lift70")
    ok(f"{n}: 70 px dug away right under the lift", s["lift"] == 0, s)
    lab(plus)
    carve("HH.x-50", "HH.x+50", 0, 70)
    ff(500)
    s = st()
    g.shot(f"found_{n}_hut70")
    ok(f"{n}: 70 px dug away right under the hut", s["hut"] == 0, s)
# the same by hand, with the keys: dig down beside the lift and then under it
hold = lambda ks, n: g.ev("(([ks,n])=>{ for(let i=0;i<n;i++){ C.in=blankIn(); Object.assign(C.in,ks); stepGame(); } })([%s,%d])" % (ks, n))
lab()
g.ev("(C.x=E.x+40,C.y=Y0,setAct(C,'walk'),0)")
K0 = g.ev("matAt(E.x+20,Y0+3)")
# blasts
for plus in (True, False):
    n = "plus" if plus else "classic"
    lab(plus)
    for dx in (-30, 30, -24, 24, 0):
        g.ev(f"(explode(E.x+{dx},Y0+22,26),0)")
        ff(60)
    s = st()
    left = g.ev(
        "(()=>{let n=0;for(let x=16;x<=24;x++)for(let y=0;y<8;y++)n+=(matAt(E.x+x,Y0+y)===GRANITE)+(matAt(E.x-x,Y0+y)===GRANITE);return n})()"
    )
    g.shot(f"found_{n}_blast")
    ok(f"{n}: five big blasts under the lift", s["lift"] in (0, "gone") and (s["lift"] == "gone" or left == 144), [s, left, g.ev("E.hp")])


# the lorry, full, from the cage to the hut
def lorry(gap=0, sink=0, loam=False, plus=True, load=40, pit=30):
    lab(plus, 130)
    g.ev(
        "(()=>{window.V=objs.find(o=>o.id==='LORRY')||spawn('LORRY',0,0); V.gone=0; V.bag={ORE:%d}; V.vx=V.vy=0; V.x=K.x; V.y=K.y; C.x=K.x+12; C.y=K.y; C.vx=0; setAct(C,'walk'); C.inv=[]; })()"
        % load
    )
    if sink:
        g.ev(
            f"(E.y+={sink},K.y+={sink},V.y=C.y=K.y,(()=>{{for(let x=E.x-{pit};x<E.x+16;x++)for(let y=0;y<{sink};y++)setM(x,Y0+y,AIR);}})(),0)"
        )
    if gap:
        carve(f"E.x-{25 + gap}", "E.x-25", 0, 40)
    if loam:
        g.ev(
            "(()=>{ C.x=E.x-%d; C.y=E.y; C.dir=-1; give(C,'LOAM'); C.sel=0; C.in=blankIn(); C.in.y=%d; doItem(C); })()"
            % (22, -1 if sink else 0)
        )
        hold("{y:%d}" % (-1 if sink else 0), 260)
    g.ev("(C.x=V.x+12,C.y=V.y,C.vx=0,C.dir=-1,C.tgt=V.u,setAct(C,'push'),0)")
    g.ev("(()=>{ for(let i=0;i<900&&!(V.x<HH.x+30);i++){ C.in=blankIn(); C.in.x=-1; stepGame(); } })()")
    r = g.ev("({toHut:Math.round(V.x-HH.x),up:Math.round(V.y-Y0),act:C.act,unload:!!dockAt(V,C.team)})")
    return r


HOME = (
    dict(),
    dict(gap=8),
    dict(gap=40, loam=True),
    dict(gap=36, loam=True, plus=False),
    dict(sink=12, pit=44, loam=True),
    dict(sink=20, pit=60, loam=True),
    dict(sink=32, pit=80, loam=True),
    dict(sink=20, pit=60, loam=True, plus=False),
)
for a in HOME:
    r = lorry(**a)
    g.shot("found_lorry_" + "_".join(f"{k}{v}" for k, v in a.items()))
    ok(f"full lorry from the lift to the hut {a}", r["unload"] and r["toHut"] <= 30, r)
    # and back again
    g.ev(
        "(()=>{ C.x=V.x-12; C.y=V.y; C.dir=1; C.tgt=V.u; setAct(C,'push'); V.bag={}; for(let i=0;i<900&&V.x<K.x-2;i++){ C.in=blankIn(); C.in.x=1; stepGame(); } })()"
    )
    r = g.ev("({x:Math.round(V.x-K.x),y:Math.round(V.y-K.y),act:C.act})")
    ok("   and back onto the cage", abs(r["x"]) < 6 and abs(r["y"]) < 4, r)
# a hut that is blown up leaves rubble, not granite
lab()
g.ev("(razeBuilding(HH),0)")
ok("ruin leaves rock", g.ev("matAt(HH.x,Y0+3)===ROCK"))
# nobody gets walled in, buried things come up
lab()
r = g.ev(
    """(()=>{ for(let x=-20;x<21;x++) for(let y=0;y<24;y++) setM(HH.x+x,Y0+y,AIR); C.x=HH.x; C.y=Y0+22; setAct(C,'walk'); const f=spawn('GOLD',HH.x+26,Y0+5,{stuck:1}); layBed(HH); for(let i=0;i<60;i++) stepGame(); return [bodyFree(C.x,C.y),Math.round(f.y-Y0),f.stuck||0]; })()"""
)
ok("a miner under the house stays free, buried gold comes up", r[0] and r[1] <= 0, r)
# the cage still sinks its shaft, and nothing is left hanging after a load
lab()
g.ev(
    "(()=>{G.wind=90; const m=spawn('WINDMILL',E.x+90,Y0); m.con=100; layBed(m); connect(E.u,m.u); C.x=K.x; C.y=K.y; C.tgt=K.u; setAct(C,'push'); })()"
)
hold("{y:1}", 400)
r = g.ev("[Math.round(K.y-Y0),E.y-Y0,C.act]")
ok("cage digs down through the foundation gap", r[0] > 60 and r[1] == 0, r)
r = g.ev(
    "(()=>{ const n=()=>{let q=0;for(let i=0;i<N;i++)q+=mat[i]===GRANITE;return q}; const a=n(); saveGame(); loadGame(G.id); return [a,n()]; })()"
)
ok("save and load change nothing", r[0] == r[1], r)
g.close()
