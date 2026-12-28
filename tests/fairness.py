"""Coin goals, saving while ground falls, the Classic lift without power, and hiring in First Shift."""
import sys
from pw import *

g = Game(); bad = []
def ok(n, v, i=""):
    print("PASS" if v else "FAIL", n, i, flush=True)
    if not v: bad.append(n)
def T(js): return g.ev("(()=>{const P=G.players[0], C=O(P.cur), run=(n)=>{for(let i=0;i<n;i++) stepGame();}; %s})()" % js)
def start(*a): g.start(*a); g.ev("(UI.modal='t',0)")
SHOP = """const b=baseOf(0), at=(t)=>UI.base(P,C,b,t), click=(n)=>{const q=P.menu.items.find((i)=>i.n===n); if(q) q.f(); return !!q;};
 b.bag={}; C.inv=[]; G.wealth[0]=500; C.x=b.x; C.y=b.y; enter(C,b); const buy=(n)=>{at('Buy'); return click(n);}, sellOne=(n)=>{at('Sell'); return click('Sell '+n);}; """

# --- coin goals
start("vale")
r = T(SHOP + "let n=0; for(let i=0;i<88;i++) if(buy('Copper bar')&&sellOne('copper bar')) n++; return [n,G.stats.earned,G.wealth[0]]")
ok("buying and selling back earns nothing and costs nothing", r == [88, 0, 500], r)
r = T(SHOP + "G.stats.bought={}; G.stats.earned=0; const v=DEF.METAL.value; b.bag.METAL=3; buy('Copper bar'); sell(b,'METAL',3); const own=G.stats.earned/v; at('Sell'); click('Sell copper bar'); return [own,G.stats.earned/v]")
ok("your own bars still count, the bought one does not", r == [3, 3], r)
r = T(SHOP + "G.stats.bought={}; G.stats.earned=0; buy('Copper bar'); C.inv.forEach(kill); C.inv=[]; run(60); b.bag.METAL=1; sell(b,'METAL',1); return G.stats.earned/DEF.METAL.value")
ok("a bought bar that was used up is forgotten", r == 1, r)
start("claim")
r = T(SHOP + "G.town=2; G.wealth[0]=500; buy('Copper bar'); const paid=500-G.wealth[0]; at('Sell'); const shown=P.menu.items.find((i)=>i.n==='Sell copper bar').r; click('Sell copper bar'); const back=G.wealth[0]; b.bag.METAL=1; sell(b,'METAL',1); return [paid>0,shown==='+'+paid,back,G.wealth[0]-back>paid]")
ok("Deep Claim: no profit on bought goods, better price for your own", r == [True, True, 500, True], r)

# --- saving while ground falls
start("vale")
r = T("""const x0=600,y0=20,w=24,h=16; for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++) setM(x,y,x%5?ROCK:EARTH);
 const L=[]; for(let y=y0;y<y0+h;y++) for(let x=x0;x<x0+w;x++) L.push(x+y*W); dropChunk(L); run(12);
 const cells=()=>{let n=0; for(let y=0;y<topY(x0-20)-20;y++) for(let x=x0;x<x0+w;x++) if(SOLID[mat[x+y*W]]) n++; return n;}, pic=(o)=>{const d=o.spr.getContext('2d').getImageData(0,0,w,h).data; let q=0; for(const v of d) q=(q*31+v)|0; return q;};
 const find=()=>objs.find((o)=>o.id==='CHUNK'&&!o.gone), a=find(), was=[a.x,a.y,a.vy,pic(a),a.foot.length,[...a.m].join()];
 const saved=saveGame(), still=find()===a&&cells()===0; const loaded=loadGame('vale'); UI.modal='t'; const c=find(), now=c&&[c.x,c.y,c.vy,pic(c),c.foot.length,[...c.m].join()];
 const same=JSON.stringify(was)===JSON.stringify(now), air=cells(); for(let i=0;i<600&&find();i++) stepGame(); return {saved,still,loaded,same,air,landed:!find(),left:cells()};""")
ok("falling ground keeps falling through a save and a load", r == dict(saved=True, still=True, loaded=True, same=True, air=0, landed=True, left=0), r)

# --- the lift
LIFT = """const x=560,y=topY(x); levelGround(x,y,DEF.ELEVATOR.w/2); const e=spawn('ELEVATOR',x,y,{con:1,team:0,got:{...DEF.ELEVATOR.comp}}); e.con=100; finishBuilding(e); const k=plats[plats.length-1];
 for(let v=y;v<y+90;v++) for(let u=x-16;u<x+17;u++) setM(u,v,AIR); k.y=y+80; run(5); C.x=x-20; C.y=y; C.msg=''; const r=callLift(C); return [r,C.msg||'',!!k.goal]; """
start("vale", False); r = T(LIFT); ok("Classic: a lift without power says so", r == [True, "The lift has no power", False], r)
start("vale", True); r = T(LIFT); ok("Plus: it is cranked by hand instead", r[0] and r[2] and "no power" not in r[1], r)

# --- hiring
TABS = "UI.base(P,C,baseOf(0),'Buy'); return P.menu.tabs.map((t)=>t[0])"
start("first"); r = T(TABS); ok("First Shift does not offer hiring", "Crew" not in r and "Buy" in r, r)
start("vale"); r = T(TABS); ok("other maps do", "Crew" in r, r)
print("failed", bad, g.err[:3]); g.close(); sys.exit(1 if bad or g.err else 0)
