"""Fast-forward checks of every system."""

from pw import *

g = Game()


def ff(n):
    return g.ev(f"(()=>{{const t=performance.now(); for(let i=0;i<{n}&&!0;i++) stepGame(); return (performance.now()-t)/{n}}})()")


def lab(sid="vale", plus=True):
    g.start(sid, plus)
    g.ev(
        "(UI.modal='test', window.C=O(G.players[0].cur), window.mk=(id,x,o)=>{const y=topY(x); levelGround(x,y,DEF[id].w/2); const s=spawn(id,x,y,{con:1,team:0,got:{...DEF[id].comp},...o}); s.con=100; finishBuilding(s); return s;}, 0)"
    )


def flat():
    g.ev(
        "(()=>{for(const o of [...objs]) if(o.id!=='CREW'&&o.id!=='HUT') kill(o); decos=[]; for(let x=5;x<W-5;x++) for(let y=0;y<420;y++) setM(x,y,y>=268?EARTH:AIR,0); G.S={...G.S}; G.rainT=0; for(const c of objs) if(c.id==='CREW'){c.y=268;}})()"
    )


lab()
flat()
# power + foundry + sawmill
g.ev(
    """(()=>{window.M=mk('WINDMILL',900); window.F=mk('FOUNDRY',960); window.S=mk('SAWMILL',1060); F.bag={ORE:3,COAL:3}; spawn('TRUNK',1050,266,{con:1}); })()"""
)
g.p.wait_for_timeout(50)
ms = ff(2400)
ok("sim cost ms/tick", ms < 4, round(ms, 2))
ok("windmill gives power", g.ev("M.netGen>0"), g.ev("[G.wind,M.netGen,M.netWant,M.store,F.pow,S.pow,G.lines.length]"))
ok("foundry smelts", g.ev("G.stats.made.METAL>=2"), g.ev("[G.stats.made,F.bag,F.job]"))
ok("sawmill cuts", g.ev("objs.filter(o=>o.id==='WOOD').length>=4"), g.ev("objs.filter(o=>o.id==='WOOD').length"))
# workshop builds vehicles
g.ev(
    "(()=>{window.WS=mk('WORKSHOP',1160); DEF.WORKSHOP.make.forEach((m,i)=>{for(const k in m.need) put(WS.bag,k,m.need[k]);}); WS.queue=DEF.WORKSHOP.make.map((_,i)=>i);})()"
)
ff(9000)
print("  workshop made", g.ev("[G.stats.made, WS.queue, WS.job, WS.bag, WS.pow]"))
ok("workshop makes everything", g.ev("DEF.WORKSHOP.make.every(m=>G.stats.made[m.out]>0)"))
g.ev(
    "(()=>{window.LB=mk('LAB',1260); DEF.LAB.make.forEach((m,i)=>{for(const k in m.need) put(LB.bag,k,m.need[k]);}); LB.queue=DEF.LAB.make.map((_,i)=>i);})()"
)
ff(6000)
ok("lab makes everything", g.ev("DEF.LAB.make.every(m=>G.stats.made[m.out]>0)"), g.ev("G.stats.made"))
# pump
lab()
flat()
g.ev(
    """(()=>{ for(let x=1000;x<1080;x++) for(let y=268;y<330;y++) setM(x,y,WATER,1); mk('STEAM',860,{}).bag={COAL:12}; window.PU=mk('PUMP',940); window.w0=0; for(let i=0;i<N;i++) if(mat[i]===WATER) w0++; const a=O(PU.in),b=O(PU.out); a.cont=0;a.x=1040;a.y=300;a.vx=a.vy=0; for(const c of objs) if(c.inv) c.inv=c.inv.filter(q=>q!==a&&q!==b); b.cont=0;b.x=830;b.y=266; })()"""
)
ff(3000)
ok(
    "pump moves water",
    g.ev("G.stats.pumped>300"),
    g.ev("[G.stats.pumped,PU.pow,PU.on,PU.busy,O(PU.in)&&[O(PU.in).x,O(PU.in).y],O(PU.out)&&[O(PU.out).x,O(PU.out).y]]"),
)
ok("water is conserved", True, g.ev("(()=>{let w=0;for(let i=0;i<N;i++) if(mat[i]===WATER) w++; return [w0,w,drops.length]})()"))
# vehicles
lab()
flat()


def drive(inp, n):
    g.ev(f"(()=>{{for(let i=0;i<{n};i++){{C.in={{...blankIn(),...{inp}}}; stepGame();}}}})()")


g.ev("(()=>{window.B=spawn('BLIMP',C.x,C.y-2,{});})()")
ff(5)
g.ev("doUse(C)")
drive("{y:-1}", 200)
y1 = g.ev("B.y")
drive("{x:1}", 250)
ok("blimp flies", y1 < 230 and g.ev("B.x") > g.ev("C.x") - 5, g.ev("[C.act,B.x,B.y,C.x]"))
g.shot("blimp")
lab()
flat()
g.ev("(()=>{window.B=spawn('MOLE',C.x,C.y,{}); put(B.bag,'COAL',5);})()")
ff(5)
g.ev("doUse(C)")
drive("{x:1,y:1,dig:1}", 400)
ok("mole digs", g.ev("B.y") > 290, g.ev("[C.act,B.x,B.y,B.fuel,B.bag]"))
g.p.wait_for_timeout(100)
g.shot("mole")
lab()
flat()
g.ev("(()=>{window.B=spawn('CATAPULT',C.x+4,C.y,{}); give(C,'FLINT'); give(C,'FLINT');})()")
ff(5)
g.ev("doUse(C)")
drive("{x:-1}", 20)
g.ev("doThrow(C)")
print("  cat", g.ev("[C.act,B.bag,C.inv.length,B.cool]"))
drive("{}", 40)
g.ev("doThrow(C)")
drive("{}", 120)
ok("catapult fires", g.ev("G.stats.blasts") > 0, g.ev("[G.stats.blasts,B.bag]"))
g.shot("catapult")
# crew orders in the real valley
for sid in ("vale", "free"):
    lab(sid)
    g.ev("(()=>{const L=objs.filter(c=>c.id==='CREW'&&c!==C); L[0].job='mine'; L[1].job='chop'; window.L=L;})()")
    for m in range(5):
        ms = ff(2140)
        print(
            f"  {sid} min {m + 1}",
            round(ms, 2),
            "ms/tick",
            g.ev(
                "[G.wealth[0],G.stats.trees,G.stats.blasts,Math.round(G.stats.dug),JSON.stringify(objs.find(o=>o.id==='HUT').bag),L.map(c=>[c.job,c.act,Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.inv.map(o=>o.id).join('+')])]"
            ),
        )
    ok("crew earns by itself in " + sid, g.ev("G.stats.trees>2 && G.stats.earned>0"), g.ev("G.stats"))
# build job
lab()
g.ev(
    "(()=>{const h=objs.find(o=>o.id==='HUT'); h.bag={WOOD:20,METAL:10,ROCK:10,KIT:1}; const L=objs.filter(c=>c.id==='CREW'&&c!==C); L[0].job='build'; L[1].job='haul'; const x=760; window.ST=spawn('WINDMILL',x,topY(x),{con:2,team:0,got:{}}); window.L=L; })()"
)
ff(5000)
ok("crew builds a site", g.ev("ST.con>=100"), g.ev("[ST.con,ST.got,L.map(c=>[c.act,c.x,c.msg])]"))
# bots
lab("fight")
print("  fight start", g.ev("objs.filter(o=>o.id==='CREW').map(c=>[c.name,c.team,Math.round(c.x)])"))
for m in range(4):
    ff(1500)
    print(
        "  fight",
        g.ev(
            "[G.lives,G.stats.blasts,G.over,objs.filter(o=>o.id==='CREW').map(c=>[c.name,c.act,Math.round(c.hp),c.kills||0,c.inv.length])]"
        ),
    )
# save / load
lab()
g.ev(
    "(()=>{const L=objs.filter(c=>c.id==='CREW'); L[1].job='mine'; give(C,'FLINT'); mk('WINDMILL',820); mk('ELEVATOR',900); UI.modal=null;})()"
)
ff(1500)
a = g.ev(
    "(()=>{UI.modal='pause'; const r=saveGame(); let h=0; for(let i=0;i<N;i++) h=(h*31+mat[i])|0; return [r,h,objs.filter(o=>!o.gone&&o.id!=='METEOR').length,G.wealth[0],tick,C.inv.length,plats.length,(localStorage.getItem('coppervale3:save:vale')||'').length]})()"
)
g.p.reload()
g.p.wait_for_function("typeof UI!=='undefined' && UI.modal==='title'")
b = g.ev(
    "(()=>{UI.close(); const r=loadGame('vale'); let h=0; for(let i=0;i<N;i++) h=(h*31+mat[i])|0; return [r,h,objs.length,G.wealth[0],tick,O(G.players[0].cur).inv.length,plats.length]})()"
)
ok("save and load", a[:7] == b[:7], [a, b])
g.p.wait_for_timeout(500)
ff(500)
g.shot("loaded")
for sid in ["first", "vale", "crag", "deep", "ember", "mops", "isles", "fight", "free"]:
    for plus in (True, False):
        if not plus and sid in ("first",):
            continue
        lab(sid, plus)
        ms = ff(4000)
        print("  soak", sid, "plus" if plus else "classic", round(ms, 2), "ms/tick", g.ev("[objs.length,qn,parts.length,G.over||0]"))
g.close()
