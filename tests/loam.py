"""Loam with a preview: walk to the edge, look, build. And the mole as a tunneller that leaves the ore alone."""

from pw import *

g = Game(390, 844, True, 3)
g.ev("""(()=>{ window.lab=(b)=>{const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;}; window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);};
 window.run=(n,x=0,y=0)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.box=(a,b,c,d,m=AIR)=>{for(let y=b;y<d;y++) for(let x=a;x<c;x++) setM(x,y,m);};
 window.scene=(plus=true)=>{ SET.plus=plus; SET.players=1; UI.close(); demo=false; newGame('vale',{players:1,plus,seed:5}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); window.PL=G.players[0]; G.time=0.35; for(const o of objs) if(o!==C&&D(o).kind!=='building') kill(o);
  box(700,430,1500,800,EARTH); box(760,480,1000,545); C.x=960; C.y=545; C.dir=1; C.vx=0; C.inv=[]; C.sel=0; setAct(C,'walk'); };
 window.tip=()=>{UI.hud(true); return document.querySelector('.tip').textContent;}; window.loam=()=>invCount(C,'LOAM'); window.give2=(n)=>{for(let i=0;i<n;i++) give(C,'LOAM');}; })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


# walk to the gap with the preview open: never falls in, ends up on the other side, uses what it said
for plus in ("true", "false"):
    for gap, n in ((20, 1), (40, 1), (75, 2), (110, 3 if plus == "true" else 0)):
        if not n:
            continue
        r = T(
            f"scene({plus}); box(1000,480,{1000 + gap},700); box({1000 + gap},480,1400,545); give2({n if plus == 'true' else 2}); const n0=loam(); UI.hud(true); const b=lab('item'); tapB('item'); run(80,1); const x=C.x-1000,y=C.y-545,t=tip(),b2=lab('item'),c2=lab('dig'); tapB('item'); run(260); const used=n0-loam(); run(120,1); return {{b,b2,c2,x:Math.round(x),y,t,used,over:Math.round(C.x-1000),level:C.y-545}};"
        )
        ok(
            f"gap {gap}, plus {plus}",
            r["b"] == "Bridge"
            and r["b2"] == "Build"
            and r["c2"] == "Cancel"
            and r["y"] == 0
            and r["x"] < 0
            and "other side" in r["t"]
            and f"Uses {r['used']}" in r["t"]
            and r["over"] > gap
            and r["level"] == 0,
            r,
        )
# out of a pit: the angle is found for you
for h in (14, 25, 35, 48, 60):
    for d in (30, 45, 70):
        r = T(
            f"scene(); box(860,432,1000,545); box(1000,432,1400,545-{h}); give2(3); C.x=1000-{d}; tapB('item'); const t=tip(), p=spanPlan(C,PL.span.t); tapB('item'); run(300); const used=3-loam(); run(90,1); return {{t,dy:p.dy,end:p.end,used,x:Math.round(C.x-1000),y:C.y-545}};"
        )
        steep = h + 3 > d
        ok(
            f"ledge {h} high, {d} away",
            (r["y"] == -h and r["x"] > 0 and f"Uses {r['used']}" in r["t"]) if not steep else r["end"] != "land" or r["y"] == -h,
            r,
        )
# down into a pit, and the stick overrules the suggestion
r = T(
    "scene(); box(1000,480,1200,575); give2(2); C.x=993; run(2); tapB('item'); const a=tip(); run(2,0,1); const b=tip(); run(2); run(2,0,-1); const l=tip(); run(2); run(2,0,-1); const u=tip(); return {a,b,l,u,used:2-loam(),x:Math.round(C.x-1000)};"
)
ok("up and down tilt it: ground, level, up", "ground" in r["b"] and "bridge" in r["l"] and "ramp" in r["u"] and r["used"] == 0, r)
r = T(
    "scene(); box(1000,480,1200,575); give2(1); C.x=996; run(2); tapB('item'); run(2,0,1); tapB('item'); run(150); run(60,1); return {y:C.y-545,hp:C.hp,x:Math.round(C.x-1000)};"
)
ok("ramp down into the pit", r["y"] == 30 and r["hp"] == 100 and r["x"] > 20, r)
r = T(
    "scene(); box(1000,480,1200,700); give2(2); C.x=993; run(2); tapB('item'); const x=C.x; tapB('dig'); const s=PL.span; run(2); UI.hud(true); return {s,left:loam(),b:lab('item'),d:lab('dig'),act:C.act};"
)
ok("cancel costs nothing", r["s"] is None and r["left"] == 2 and r["b"] == "Bridge", r)
r = T("scene(); give2(1); C.x=880; tapB('item'); const t=tip(), b=lab('item'); tapB('item'); run(30); return {t,b,left:loam(),act:C.act};")
ok("flat ground: nothing wasted", r["b"] == "" and r["left"] == 1 and "edge" in r["t"], r)
r = T(
    "scene(); box(1000,480,1300,700); give2(1); C.x=993; run(2); tapB('item'); const t=tip(); tapB('item'); run(200); return {t,left:loam(),x:Math.round(C.x-1000),y:C.y-545};"
)
ok("too far: says so before", "in the air" in r["t"] and r["left"] == 0 and r["x"] > 35 and r["y"] == 0, r)
r = T(
    "scene(); box(1000,480,1040,700); box(1040,480,1400,545); give2(1); C.x=993; run(2); tapB('item'); tapB('item'); run(150); const v=spawn('LORRY',900,545); put(v.bag,'GOLD',40); C.x=890; C.y=545; C.tgt=v.u; setAct(C,'push'); run(400,1); return {lorry:Math.round(v.x-1000),y:v.y-545};"
)
ok("a full lorry crosses", r["lorry"] > 60 and r["y"] == 0, r)
r = T(
    "scene(); box(1000,480,1300,700); give2(1); C.x=993; run(2); tapB('item'); const a=!!PL.span; UI.modal=null; UI.escape(); UI.modal='t'; const b=PL.span; tapB('item'); C.inv=[]; run(2); return {a,b,c:PL.span,modal:UI.modal};"
)
ok("escape and an empty hand close it", r["a"] and not r["b"] and not r["c"], r)
g.ev(
    "(()=>{ scene(); box(1000,480,1060,640); box(1060,480,1400,545); give2(2); C.x=993; run(2); tapB('item'); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
)
g.p.wait_for_timeout(500)
g.shot("loam1")
x, y = g.ev("(()=>{const r=document.querySelector('.act.item').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
g.p.touchscreen.tap(x, y)
g.p.wait_for_timeout(3600)
g.shot("loam2")
r = g.ev("[PL.span,loam(),Math.round(C.x-1000)]")
ok("finger on Build", r[0] is None and r[1] < 2 and r[2] > 20, r)
g.ev(
    "(()=>{ scene(); box(1000,480,1400,505); give2(2); C.x=945; tapB('item'); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
)
g.p.wait_for_timeout(500)
g.shot("loam3")
# ---- the mole
MOLE = "scene(); const M=spawn('MOLE',900,545,{dir:1}); put(M.bag,'COAL',5); C.x=900; C.tgt=M.u; C.seat=0; setAct(C,'ride'); const steer=(n,x,y)=>{const a=[M.x,M.y]; run(n,x,y); return [Math.round(M.x-a[0]),Math.round(M.y-a[1])];}; "
r = T(MOLE + "steer(100,1,0); return steer(250,1,0);")
ok("mole: straight is straight", r[1] == 0 and r[0] > 200, r)
r = T(MOLE + "steer(100,1,0); return [steer(120,1,1),steer(120,1,-1),steer(60,1,0)];")
ok("mole: down, up, level", r[0][1] > 80 and r[1][1] < -80 and abs(r[2][1]) < 3, r)
r = T(
    MOLE
    + "box(1040,430,1200,800,GOLD); const a=steer(400,1,0); return {a,x:Math.round(M.x-1040),bag:M.bag,msg:C.msg,gold:objs.filter(o=>o.id==='GOLD').length};"
)
ok("mole: gold stops it, no nuggets", r["x"] < 0 and not r["bag"].get("GOLD") and r["gold"] == 0 and "Blast" in (r["msg"] or ""), r)
r = T(MOLE + "box(1020,430,1300,800,ROCK); const a=steer(100,1,0); const b=steer(200,1,0); return {a,b,bag:M.bag};")
ok("mole: rock is slow but goes", 40 < r["b"][0] < 120 and r["b"][1] == 0, r)
r = T(
    MOLE
    + "steer(90,1,0); steer(200,1,1); steer(60,1,0); C.tgt=0; kill(M); const v=spawn('LORRY',900,545); put(v.bag,'GOLD',12); C.x=890; C.y=545; C.tgt=v.u; setAct(C,'push'); run(900,1); const d=[Math.round(v.x-900),Math.round(v.y-545)]; run(1300,-1); return {d,up:[Math.round(v.x-900),Math.round(v.y-545)]};"
)
ok("mole: a lorry fits its tunnel, down and up again", r["d"][1] > 150 and r["up"][1] == 0, r)
g.close()
