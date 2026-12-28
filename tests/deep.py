"""Haulers and a deep mine: they ride the lift, fill the lorry, bring it up and put it back, and leave the cage to the player."""

import sys

from pw import *

if len(sys.argv) > 1 and sys.argv[1].endswith("html"):
    import pw

    pw.URL = pathlib.Path(sys.argv[1]).resolve().as_uri()
g = Game(1280, 720)
g.ev("""(()=>{ window.DUG=0; const f=digCircle; digCircle=function(x,y,r,c){ const q=f(x,y,r,c); if(c&&c.id==='CREW'&&!G.isPlayer(c)) DUG+=q.n; return q; };
 // hut, lift with a steam engine, a straight shaft and side tunnels at the given depths
 window.mine=(o)=>{ SET.plus=true; SET.players=1; UI.close(); demo=false; newGame('vale',{players:1,plus:true,seed:o.seed||1}); resize(); UI.build(); UI.modal='t'; DUG=0;
  const H=objs.find(q=>q.id==='HUT'), X=window.X0=H.x+(o.dx||110); for(const q of objs) if((D(q).kind==='item'&&!q.cont)||D(q).kind==='animal'||q.id==='TREE'||D(q).kind==='vehicle'||(q.id==='WINDMILL'&&Math.abs(q.x-X)<60)) kill(q);
  const mk=(id,x)=>{const y=topY(x); levelGround(x,y,DEF[id].w/2); const s=spawn(id,x,y,{con:1,team:0,got:{...DEF[id].comp}}); s.con=100; finishBuilding(s); return s;};
  const deepest=Math.max(...o.levels)+4; window.E=mk('ELEVATOR',X); window.K=plats[0]; const Y=window.Y0=E.y; if(o.power!=='none'){ window.S=mk('STEAM',X+(o.dx<0?-1:1)*70); S.bag.COAL=o.coal??200; connect(S.u,E.u);} 
  const x0=X-240,x1=X+240; for(let y=Y+20;y<Y+deepest+40;y++) for(let x=x0;x<x1;x++) if(x>2&&x<W-3) setM(x,y,y%97<9?ROCK:EARTH);
  for(let y=Y-2;y<Y+deepest;y++) for(let x=-15;x<16;x++) setM(X+x,y,AIR);
  for(const d of o.levels) for(let y=Y+d-24;y<Y+d;y++) for(let x=X-(o.len||170);x<X+(o.len||170);x++) setM(x,y,AIR);
  window.CR=objs.filter(c=>c.id==='CREW'); window.C=CR[0]; CR.forEach((c,i)=>{ c.x=H.x+10*i; c.y=topY(c.x); if(i) c.job=o.job||'haul'; }); if(o.crew) for(const c of CR.slice(o.crew+1)) kill(c); CR=CR.filter(c=>!c.gone);
  G.players[0].cur=C.u; C.x=H.x-60; C.y=topY(C.x); G.stats.earned=0; window.HUT=H; window.LOW=0; };
 window.loot=(d,n,id='GOLD',side=1)=>{ for(let k=0;k<n;k++) spawn(id,X0+side*(60+k*7%100),Y0+d-1); };
 window.go=(n,f)=>{ for(let i=0;i<n;i++){ if(f&&f(i)) return i; stepGame(); for(const c of CR) LOW=Math.max(LOW,c.y-Y0); } return n; };
 window.left=()=>objs.filter(o=>['GOLD','ORE','CRYS'].includes(o.id)&&!o.gone&&!o.cont).length; window.st=()=>({left:left(),coins:G.stats.earned,dug:DUG,low:Math.round(LOW),crew:CR.map(c=>[Math.round(c.x-X0),Math.round(c.y-Y0),c.act,Math.round(c.hp),c.inv.length]),cage:Math.round(K.y-Y0),tick}); })()""")
V = "window.V=spawn('LORRY',X0+%d,Y0+%d); "


def T(js):
    return g.ev("(()=>{%s})()" % js)


MIN = 2143
# 1 by hand on the lift
for d in (150, 300, 430, 520):
    r = T(
        f"mine({{levels:[{d}]}}); loot({d},9); let rode=0; const t=go({MIN * 5},()=>{{ if(K.vy) rode++; return !left()&&CR.every(c=>G.isPlayer(c)||!c.inv.length); }}); return {{t,rode,...st()}};"
    )
    ok(
        f"level {d}: nine nuggets fetched with the lift",
        r["left"] == 0 and r["coins"] == 45 and not r["dug"] and all(c[3] > 90 for c in r["crew"]) and r["rode"] > 50,
        r,
    )
# 2 with a lorry
for d, x in ((300, 100), (520, 60), (520, -110), (520, 0)):
    r = T(
        f"mine({{levels:[{d}]}}); "
        + V % (x, d)
        + f"loot({d},16); loot({d},8,'ORE',-1); let up=0,mx=0; const t=go({MIN * 8},()=>{{ mx=Math.max(mx,bagN(V.bag)); if(V.y<Y0+20) up=1; return !left()&&!V.trip&&!bagN(V.bag)&&CR.every(c=>G.isPlayer(c)||!c.inv.length); }}); return {{t,up,mx,lorry:[Math.round(V.x-X0),Math.round(V.y-Y0),bagN(V.bag)],ore:HUT.bag.ORE,...st()}};"
    )
    ok(
        f"level {d}, lorry at {x}: filled, taken up, put back",
        r["left"] == 0
        and r["coins"] == 80
        and r["ore"] == 8
        and r["up"]
        and abs(r["lorry"][0] - x) < 9
        and abs(r["lorry"][1] - d) < 5
        and not r["dug"],
        r,
    )
# 3 several levels, hut on the other side
for dx in (110, -120):
    r = T(
        f"mine({{levels:[160,340,520],dx:{dx}}}); "
        + V % (80, 520)
        + f"loot(160,6); loot(340,7,'ORE',-1); loot(520,20); const t=go({MIN * 9},()=>!left()&&!bagN(V.bag)&&!V.trip&&CR.every(c=>G.isPlayer(c)||!c.inv.length)); return {{t,lorry:[Math.round(V.x-X0),Math.round(V.y-Y0),bagN(V.bag)],...st()}};"
    )
    ok(f"three levels, hut {-dx} away", r["left"] == 0 and r["coins"] == 130 and not r["dug"] and r["lorry"][2] == 0, r)
# 4 supplies stay in the lorry
r = T(
    "mine({levels:[400]}); "
    + V % (80, 400)
    + f"put(V.bag,'TFLINT',5); put(V.bag,'LOAM',3); loot(400,12); go({MIN * 6},()=>!left()&&!V.trip&&!rawIn(V)&&CR.every(c=>G.isPlayer(c)||!c.inv.length)); return {{bag:V.bag,hut:HUT.bag.TFLINT,...st()}};"
)
ok("flints and loam in the lorry stay there", r["bag"].get("TFLINT") == 5 and r["bag"].get("LOAM") == 3 and r["coins"] == 60, r)
# 5 the player comes first
DEEP = "mine({levels:[200,420]}); loot(420,14); "
r = T(
    DEEP
    + f"C.x=K.x; C.y=K.y; setAct(C,'walk'); let mv=0,hp=100; go({MIN * 6},()=>{{ mv=Math.max(mv,Math.abs(K.y-Y0)); hp=Math.min(hp,...CR.map(c=>c.hp)); return !left()&&CR.every(c=>G.isPlayer(c)||!c.inv.length); }}); return {{mv,hp,...st()}};"
)
ok("player standing on the cage: it stays, haulers climb", r["mv"] == 0 and r["left"] == 0 and r["hp"] > 90, r)
r = T(
    DEEP
    + "go(260); C.x=X0; C.y=K.y; setAct(C,'walk'); grab(C,K); let far=0,y=0; go(900,(i)=>{ C.in=blankIn(); if(K.y<Y0+100) C.in.y=1; else if(!y) y=K.y; else far=Math.max(far,Math.abs(K.y-y)); }); return {far,y:Math.round(y-Y0),on:C.act,...st()};"
)
ok("player at the lever and stopped: nobody drives off with him", r["far"] < 6 and r["on"] == "push", r)
for t0 in (150, 330, 500, 700, 900):
    r = T(
        DEEP
        + f"go({t0}); C.x=X0+22; C.y=Y0+200; setAct(C,'walk'); C.hp=100; callLift(C); let at=0,stay=0; go(900,()=>{{ const h=Math.abs(K.y-Y0-200)<1; if(h){{ at=at||tick; stay++; }} else if(at) return true; }}); return {{at:at-{t0},stay,...st()}};"
    )
    ok(f"player calls at {t0}: cage comes and waits", 0 < r["at"] < 420 and r["stay"] >= 145, [r["at"], r["stay"]])
r = T(
    "mine({levels:[420]}); "
    + V % (0, 420)
    + "K.y=Y0+420; V.usedT=0; loot(420,14); C.x=X0+90; C.y=Y0+420; setAct(C,'walk'); CR.slice(1).forEach(c=>{c.x=X0+120;c.y=Y0+420;}); let mv=0; go(2500,()=>{mv=Math.max(mv,Math.abs(K.y-Y0-420));}); return {mv,bag:V.bag,...st()};"
)
ok("lorry on the cage, player beside it: filled, but the cage stays", r["mv"] == 0 and r["bag"].get("GOLD", 0) >= 9, r)
r = T(
    "mine({levels:[420]}); "
    + V % (100, 420)
    + "loot(420,14); go(4000,()=>V.trip&&V.trip.go==='top'&&V.y<Y0+300); const a=V.trip&&V.trip.go; go(400,()=>V.y<Y0+2&&Math.abs(V.x-X0)>25); C.x=V.x-10; C.y=topY(C.x); C.tgt=V.u; setAct(C,'push'); C.in=blankIn(); go(60,()=>{C.in=blankIn();}); const b=V.trip, x0=V.x; C.tgt=0; setAct(C,'walk'); go(300); return {a,b,moved:Math.round(V.x-x0),bag:V.bag,crew:CR.map(c=>c.act),...st()};"
)
ok("player takes the lorry off a hauler: it stays with him", r["a"] == "top" and not r["b"] and abs(r["moved"]) < 4, r)
# 6 without power they climb, and nobody is hurt
r = T(
    f"mine({{levels:[300],power:'none'}}); loot(300,9); go({MIN * 7},()=>!left()&&CR.every(c=>G.isPlayer(c)||!c.inv.length)); return st();"
)
ok("no power: on foot as before", r["left"] == 0 and r["cage"] == 0 and all(c[3] > 90 for c in r["crew"]), r)
r = T(
    f"mine({{levels:[420],coal:2}}); loot(420,30); let hp=100; go({MIN * 9},()=>{{hp=Math.min(hp,...CR.map(c=>c.hp)); return !left()&&CR.every(c=>G.isPlayer(c)||!c.inv.length);}}); return {{hp,...st()}};"
)
ok("coal runs out half way", r["left"] == 0 and r["hp"] > 70, r)
# 7 a whole crew, much loot, two lorries
r = T(
    "mine({levels:[250,500]}); for(let i=0;i<3;i++){ const c=newCrew(0,HUT.x+i*8,HUT.y); c.job='haul'; CR.push(c);} "
    + V % (90, 500)
    + f"spawn('LORRY',X0-90,Y0+250); loot(500,40); loot(250,24,'ORE',-1); let hp=100; const t=go({MIN * 10},()=>{{hp=Math.min(hp,...CR.map(c=>c.hp)); return !left()&&!objs.some(o=>o.id==='LORRY'&&(rawIn(o)||o.trip))&&CR.every(c=>G.isPlayer(c)||!c.inv.length);}}); return {{t,hp,ore:HUT.bag.ORE,...st()}};"
)
ok("five haulers, two lorries, 64 pieces", r["left"] == 0 and r["coins"] == 200 and r["ore"] == 24 and r["hp"] > 90 and not r["dug"], r)
# 8 saved in the middle of it
for t0 in (300, 700, 1000, 1250, 1500):
    r = T(
        "mine({levels:[420]}); "
        + V % (100, 420)
        + f"loot(420,20); go({t0}); const before=V.trip?V.trip.at+V.trip.go:CR.slice(1).map(c=>c.act+Math.round(c.y-Y0)).join(); saveGame(); if(!loadGame('vale')) return 'no'; UI.modal='t'; window.K=plats[0]; window.E=O(K.of); window.V=objs.find(o=>o.id==='LORRY'); window.HUT=objs.find(o=>o.id==='HUT'); window.CR=objs.filter(c=>c.id==='CREW'); window.C=CR[0]; DUG=0; go({MIN * 7},()=>!left()&&!V.trip&&!rawIn(V)&&CR.every(c=>G.isPlayer(c)||!c.inv.length)); return {{before,lorry:[Math.round(V.x-X0),Math.round(V.y-Y0)],...st()}};"
    )
    ok(f"saved and loaded at {t0}", r != "no" and r["left"] == 0 and r["coins"] == 100 and not r["dug"], r)
g.close()
