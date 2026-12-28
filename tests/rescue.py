"""Falling out of Skylands, keys for two, windows that close, and one player down in a game for two."""
from pw import *
import sys
g = Game(); bad = []; k = g.p.keyboard
def ok(n, v, i=""):
    print("PASS" if v else "FAIL", n, i, flush=True)
    if not v: bad.append(n)
def T(js): return g.ev("(()=>{const C=O(G.players[0].cur), run=(n)=>{for(let i=0;i<n;i++) stepGame();}; %s})()" % js)
wins = "document.querySelectorAll('.win').length"
# --- the void
for plus in (True, False):
    g.start("isles", plus); g.ev("(UI.modal='t',0)")
    r = T("const u=C.u; let n=0; while(alive(C)&&n++<600){ C.in=blankIn(); C.in.x=-1; stepGame(); } const why=C.why; run(250); const c=O(G.players[0].cur); return {why,gone:!O(u),next:c.u!==u&&alive(c)}")
    ok(f"walking off the edge is deadly, plus={plus}", r == dict(why="fall", gone=True, next=True), r)
r = T("const f=spawn('GOLD',40,300),l=spawn('LORRY',40,300); const p=spawn('PUMP',C.x,C.y); finishBuilding(p); const i=O(p.in); i.x=40;i.y=300;i.rest=false; let low=0; for(let q=0;q<400;q++){ stepGame(); low=Math.max(low,i.y);} setM(40,H-3,WATER); run(20); let wet=0; for(let x=0;x<W;x++) if(mat[x+(H-1)*W]===WATER) wet++; return {gold:!!f.gone,lorry:!!l.gone,hose:!i.gone&&i.y<H-100&&low>H-60,wet}")
ok("things fall out of the world, the pump hose comes back", r == dict(gold=True, lorry=True, hose=True, wet=0), r)
r = T("const m=new Uint8Array(400).fill(ROCK),foot=[]; for(let i=0;i<20;i++) foot.push([i,19]); const o=spawn('CHUNK',30,600,{cw:20,chh:20,m,spr:mkCanvas(20,20),foot,vy:0,wait:0}); run(300); let n=0; for(let y=H-60;y<H;y++) for(let x=20;x<60;x++) if(SOLID[mat[x+y*W]]) n++; return [!!o.gone,n]")
ok("falling ground leaves nothing behind", r == [True, 0], r)
g.start("vale"); g.ev("(UI.modal='t',0)")
r = T("const x=60; for(let y=topY(x);y<H-1;y++) for(let a=-15;a<16;a++) setM(x+a,y,AIR); C.x=x; C.y=H-30; C.vy=0; setAct(C,'jump'); run(60); return [C.act,C.y,C.hp]")
ok("other valleys still have a floor", r[0] != "dead" and r[2] > 90, r)
# --- windows
g.start("vale"); T("const b=baseOf(0); C.x=b.x; C.y=b.y; enter(C,b)"); a = g.ev(wins); k.press("Tab"); g.p.wait_for_timeout(150)
ok("next miner from inside the hut closes the window", a == 1 and g.ev(wins) == 0, a)
g.start("vale"); g.ev("(UI.modal='t',0)")
r = T(f"UI.crew(G.players[0]); const a={wins}; hurt(C,999); return [a,{wins}]"); ok("death closes the window", r == [1, 0], r)
# --- keys for two
g.start("vale", True, 2)
k.down("Enter"); k.down("KeyD"); k.down("ArrowLeft")
r = g.ev("[RAW[1].down.jump,RAW[0].down.right,RAW[1].down.left]"); ok("both players' keys work while player 2 jumps", r == [1, 1, 1], r)
for q in ("Enter", "KeyD", "ArrowLeft"): k.up(q)
# --- one player down
LAST = "for(const c of objs) if(c.id==='CREW'&&!G.isPlayer(c)) kill(c); const c2=O(G.players[1].cur); "
g.start("vale", True, 2); g.ev("(UI.modal='t',0)")
r = T(LAST + "const h=baseOf(0); const x=h.x,y=h.y; kill(h); hurt(C,999); run(300); const over=G.over||0, q=G.respawn.length; layBed(spawn('HUT',x,y)); run(100); return [over,q,G.over||0,alive(O(G.players[0].cur))]")
ok("no hut: the game goes on, and a new hut brings the player back", r == [0, 1, 0, True], r)
g.start("vale", False, 2); g.ev("(UI.modal='t',0)")
r = T(LAST + "G.wealth[0]=0; hurt(C,999); run(300); const over=G.over||0; G.wealth[0]=30; run(100); return [over,alive(O(G.players[0].cur)),G.wealth[0]]")
ok("classic without coins: waits for 25", r == [0, True, 5], r)
g.start("vale", True, 2); g.ev("(UI.modal='t',0)")
r = T(LAST + "kill(baseOf(0)); hurt(C,999); run(20); hurt(c2,999); run(300); return G.over||0"); ok("both down and no hut: over", r == 2, r)
print("failed", bad, g.err[:3]); g.close(); sys.exit(1 if bad or g.err else 0)
