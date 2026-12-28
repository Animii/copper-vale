"""Only the Mine order digs. Everybody else uses the tunnels that are there."""

import sys

from pw import *

if len(sys.argv) > 1:
    import pw

    pw.URL = pathlib.Path(sys.argv[1]).resolve().as_uri()
g = Game()
g.ev("""(()=>{ window.DUG={}; const f=digCircle; digCircle=function(x,y,r,c){ const q=f(x,y,r,c); if(c&&c.id==='CREW'&&q.n){ const k=c.job||'stay'; DUG[k]=(DUG[k]||0)+q.n; } return q; };
  window.PTM=[0,0,0]; const p=findPath; findPath=function(...a){ const t=performance.now(), r=p(...a), d=performance.now()-t; PTM[0]++; PTM[1]+=d; PTM[2]=Math.max(PTM[2],d); return r; }; })()""")
run = lambda n: g.ev("(n=>{const t=performance.now(); for(let i=0;i<n;i++) stepGame(); return (performance.now()-t)/n;})(%d)" % n)


def start(seed=1, sid="vale"):
    g.ev(
        "(SET.plus=true,SET.players=1,UI.close(),demo=false,newGame('%s',{players:1,plus:true,seed:%d}),resize(),UI.build(),UI.modal='t',DUG={},PTM=[0,0,0],window.CR=objs.filter(c=>c.id==='CREW'),0)"
        % (sid, seed)
    )


# a mine built by hand: a shaft beside the camp, two galleries, ore lying at the far ends
MINE = """(()=>{ const x0=760, y0=topY(x0), box=(a,b,c,d)=>{for(let y=b;y<d;y++) for(let x=a;x<c;x++) setM(x,y,AIR);}, fill=(a,b,c,d)=>{for(let y=b;y<d;y++) for(let x=a;x<c;x++) setM(x,y,EARTH);};
  fill(520,y0+4,1000,y0+190); box(x0-12,y0-4,x0+12,y0+150); box(x0-190,y0+60,x0,y0+84); box(x0,y0+126,x0+190,y0+150); window.Y0=y0; window.X0=x0;
  for(const o of objs) if(D(o).kind==='item'&&!o.cont) kill(o); for(let k=0;k<8;k++){ spawn('ORE',x0-184+k*5,y0+82); spawn('GOLD',x0+150+k*5,y0+148); } window.EARTHN=()=>{let n=0; for(let y=y0+4;y<y0+190;y++) for(let x=520;x<1000;x++) if(mat[x+y*W]===EARTH) n++; return n;}; window.E0=EARTHN(); })()"""
for job in ("haul", "build", "follow", "chop"):
    start()
    g.ev(MINE)
    g.ev("CR.forEach((c,i)=>{if(i) c.job='%s';})" % job)
    if job == "follow":
        g.ev("(()=>{CR[0].x=X0+150; CR[0].y=Y0+150;})()")
    ms = run(2143 * 4)
    r = g.ev(
        "({dug:DUG,lost:E0-EARTHN(),left:objs.filter(o=>['ORE','GOLD'].includes(o.id)&&!o.cont&&!o.gone).length,coins:G.stats.earned,crew:CR.slice(1).map(c=>[Math.round(c.x-CR[0].x),Math.round(c.y-CR[0].y),c.act]),PTM})"
    )
    ok(f"{job}: digs nothing", not r["dug"], [r, round(ms, 3)])
    if job == "haul":
        ok("haul: brings everything home", r["left"] == 0 and r["coins"] >= 40, r["left"])
    if job == "follow":
        ok("follow: arrives below", all(abs(a) < 70 and abs(b) < 30 for a, b, _ in r["crew"]), r["crew"])
# the same mine under a lift, with the cage up or down
for deep in (0, 150):
    start()
    g.ev(MINE)
    g.ev(
        "(()=>{for(let y=-4;y<150;y++) for(let x=-15;x<16;x++) setM(X0+x,Y0+y,AIR); const s=spawn('ELEVATOR',X0,Y0,{con:1,team:0,got:{...DEF.ELEVATOR.comp}}); s.con=100; finishBuilding(s); plats[0].y=Y0+%d; E0=EARTHN(); CR.forEach((c,i)=>{if(i) c.job='haul';});})()"
        % deep
    )
    run(2143 * 5)
    r = g.ev(
        "({dug:DUG,lost:E0-EARTHN(),left:objs.filter(o=>['ORE','GOLD'].includes(o.id)&&!o.cont&&!o.gone).length,coins:G.stats.earned,hp:CR.map(c=>c.hp)})"
    )
    ok(f"lift mine, cage at {deep}: all home, nothing dug", not r["dug"] and r["left"] == 0 and r["lost"] == 0, r)
# next to a digging miner, on natural ground
for sd in (1, 2, 3):
    start(sd)
    g.ev("(CR[1].job='mine',CR[2].job='haul',0)")
    ms = run(2143 * 8)
    r = g.ev("({dug:DUG,coins:G.stats.earned,got:G.stats.got,alive:CR.filter(alive).length,PTM})")
    ok(f"seed {sd}: miner digs, hauler does not", r["dug"].get("mine", 0) > 0 and not r["dug"].get("haul"), [r, round(ms, 3)])
# walled in: dig out, but only then
start()
g.ev(MINE)
g.ev(
    "(()=>{const c=CR[1]; for(let y=0;y<24;y++) for(let x=0;x<40;x++) setM(840+x,Y0+80+y,AIR); c.x=860; c.y=Y0+104; c.job='haul'; for(const o of objs) if(D(o).kind==='item') kill(o); give(c,'ORE');})()"
)
run(2143 * 3)
r = g.ev("({dug:DUG,x:Math.round(CR[1].x),y:Math.round(CR[1].y-Y0),inv:CR[1].inv.length,hp:CR[1].hp})")
ok("walled in: gets out and home", r["inv"] == 0 and r["hp"] > 50 and r["y"] < 20, r)
g.close()
