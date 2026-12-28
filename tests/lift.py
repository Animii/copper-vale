"""The lift on a phone: getting on, riding with a sloppy thumb, the open shaft, getting out again."""
from pw import *
import sys

g = Game(844, 390, True, 3)
cdp = g.c.new_cdp_session(g.p)
bad = []


def touch(t, pts):
    cdp.send("Input.dispatchTouchEvent", dict(type=t, touchPoints=[dict(x=x, y=y, id=i) for i, (x, y) in enumerate(pts)]))


SX, SY = 90, 290


def stick(dx, dy, ms):
    touch("touchStart", [(SX, SY)]); touch("touchMove", [(SX + dx, SY + dy)])
    g.p.wait_for_timeout(ms); touch("touchEnd", [])


def tap(b):
    x, y = g.ev("(()=>{const r=document.querySelector('.act.%s').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()" % b)
    g.p.touchscreen.tap(x, y); g.p.wait_for_timeout(150)


def lab(sid="first", mill=True):
    g.start(sid)
    g.ev("""(()=>{window.HL=[]; window.C=O(G.players[0].cur);
      const x=sidx=312, y=topY(x); levelGround(x,y,DEF.ELEVATOR.w/2); const s=spawn('ELEVATOR',x,y,{con:1,team:0,got:{...DEF.ELEVATOR.comp}}); s.con=100; finishBuilding(s); window.E=s; window.K=plats[0]; G.tut=11;
      if(!%s) for(const q of objs) if(q.id==='WINDMILL') kill(q);
      window.HP0=C.hp; C.x=280; C.y=topY(280); snapCam(G.players[0]);})()""".replace("const x=sidx=312", "const x=312") % str(mill).lower())
    g.p.wait_for_timeout(400)


def st():
    return g.ev("({x:Math.round(C.x-K.x),y:Math.round(C.y-E.y),cage:Math.round(K.y-E.y),act:C.act,hp:Math.round(C.hp),use:document.querySelector('.act.use').classList.contains('off')?'':document.querySelector('.act.use').textContent,msg:C.msg})")


def ff(n):
    g.ev(f"(()=>{{for(let i=0;i<{n};i++) stepGame();}})()"); g.p.wait_for_timeout(120)


def ok(n, v, info=""):
    print("PASS" if v else "FAIL", n, info)
    if not v: bad.append(n)


def on_cage():
    g.ev("(C.x=K.x,C.y=K.y,C.vx=C.vy=0,setAct(C,'walk'),0)"); g.p.wait_for_timeout(150)


# 1 walk in from the side while the cage is up
lab(); stick(45, 0, 420); s = st(); ok("walk onto the cage", abs(s["x"]) < 14 and s["y"] == 0 and s["use"] == "Drive lift", s); g.shot("lift_on")
g.ev("G.tut=11"); print("  tip:", g.ev("document.querySelector('.tip').textContent"))
# 2 thumb not quite straight
for a, b in ((0, 45), (12, 43), (20, 40), (-20, 40), (28, 35)):
    lab(); on_cage(); tap("use"); stick(a, b, 1500); s = st(); ok(f"ride down, stick {a},{b}", s["act"] == "push" and s["cage"] > 25, s)
# 3 off again on purpose
lab(); on_cage(); tap("use"); stick(45, 0, 500); s = st(); ok("push sideways gets off", s["act"] != "push", s)
# 4 the cage is down and somebody walks along the surface
for d in (60, 160):
    lab(); g.ev(f"(()=>{{for(let y=0;y<{d};y++) for(let x=-15;x<16;x++) setM(K.x+x,E.y+y,AIR); K.y=E.y+{d}; C.x=K.x-34; C.y=topY(C.x);}})()"); g.p.wait_for_timeout(200)
    print("  at the edge", st()); stick(45, 0, 700); g.shot(f"lift_open{d}"); s = st(); ok(f"walk towards an open shaft {d} deep", s["y"] < 8, s)
    g.p.wait_for_timeout(5000); print("   5 s later", st())
# 5 a rising cage and a miner jumping about on it
for mode in ("jump", "fall"):
    miss = 0
    for off in range(24):
        r = g.ev("""((mode,off)=>{ for(let y=0;y<150;y++) for(let x=-15;x<16;x++) setM(K.x+x,E.y+y,AIR); const c=C; c.tgt=0; c.in=blankIn(); c.x=K.x; c.hp=100;
          K.vy=-1.9; K.goal=E.y; K.y=E.y+140+off*0.37; if(mode==='fall'){c.y=E.y+20+off*0.9; c.vy=0; setAct(c,'jump');} else {c.y=K.y; setAct(c,'walk');}
          let low=0; for(let i=0;i<90;i++){ stepCase(K); c.in=blankIn(); if(mode==='jump'&&i===3+(off%%7)){c.in.jumpP=1;} stepCrew(c); low=Math.max(low,c.y-K.y);} K.goal=0; return [low,c.act,c.y-K.y]; })(%r,%d)""" % (mode, off))
        if r[0] > 4: miss += 1
    ok(f"cage catches a miner ({mode})", miss == 0, f"{miss}/24 fell through")
# 6 the cases around it
def shaft(d, side=-34):
    g.ev(f"(()=>{{for(let y=0;y<{d};y++) for(let x=-15;x<16;x++) setM(K.x+x,E.y+y,AIR); K.y=E.y+{d}; C.x=K.x+({side}); C.y=topY(C.x); C.vx=0;}})()"); g.p.wait_for_timeout(200)
lab(); shaft(160); g.ev("(window.LOW=0,setInterval(()=>LOW=Math.max(LOW,C.y-E.y),20),0)"); stick(45, 0, 5200); s = st(); ok("keep pushing: wait, then cross on the cage", s["x"] > 16 and g.ev("LOW") < 6, [s, g.ev("LOW")])
lab(); shaft(160, 40); stick(-45, 0, 700); s = st(); ok("same from the right", s["y"] < 8 and s["x"] > 14, s)
lab(); shaft(160); stick(30, 32, 1500); s = st(); ok("stick down goes in on purpose", s["y"] > 20, s)
lab("first", False); shaft(120); stick(45, 0, 700); s = st(); g.p.wait_for_timeout(8000); r = st(); ok("no power: stop, the cage creeps up", s["y"] < 8 and r["cage"] == 0 and r["y"] == 0, [s, r])
# fell in: ride up again, with and without power, and climb out by hand
for mill in (True, False):
    lab("first", mill); shaft(202, 0); g.ev("(C.y=E.y+4,setAct(C,'jump'),0)"); g.p.wait_for_timeout(2600); a = st(); tap("use"); b = st(); stick(0, -45, 5200 if mill else 14500); s = st()
    ok(f"fell in, ride back up (power {mill})", a["use"] == "Drive lift" and b["act"] == "push" and s["cage"] == 0, [a, s])
lab("first", False); shaft(120, 0); g.ev("(C.y=E.y+4,setAct(C,'jump'),0)"); g.p.wait_for_timeout(2000); stick(45, 0, 6500); s = st(); ok("fell in, climb the wall", s["y"] <= 0 and s["x"] > 14, s)
# classic keeps the button
g.ev("(SET.plus=false,0)"); g.start("vale", plus=False)
g.ev("""(()=>{window.C=O(G.players[0].cur); const mk=(id,x)=>{const y=topY(x); levelGround(x,y,DEF[id].w/2); const s=spawn(id,x,y,{con:1,team:0,got:{...DEF[id].comp}}); s.con=100; finishBuilding(s); return s;}; window.E=mk('ELEVATOR',760); window.K=plats[0]; const w=mk('WINDMILL',840); connect(E.u,w.u);})()""")
shaft(60); stick(45, 0, 700); s = st(); ok("classic: stop, button offered, cage stays", s["y"] < 8 and s["use"] == "Call lift" and s["cage"] == 60, s)
tap("use"); g.p.wait_for_timeout(3000); s = st(); ok("classic: call works", s["cage"] == 0, s)
# Every way of walking onto a waiting cage, half a pixel at a time: at the top and in a gallery, from both sides, on foot and with a lorry.
r = g.ev("""(()=>{ SET.plus=true; UI.close(); demo=false; newGame('vale',{players:1,plus:true,seed:5}); resize(); UI.build(); UI.modal='t'; const C=O(G.players[0].cur), h=baseOf(0), y0=Math.floor(h.y), X=h.x+150;
 const run=(n,x=0)=>{ RAW[0].tx=x; for(let i=0;i<n;i++){ for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=0; }, box=(a,b,c,d,m)=>{ for(let y=b;y<d;y++) for(let x=Math.floor(a);x<c;x++) setM(x,y,m); };
 for(const o of objs) if(o!==C&&D(o).kind!=='building') kill(o); box(X-120,y0-70,X+120,y0,AIR); box(X-120,y0,X+120,y0+330,ROCK); const E=spawn('ELEVATOR',X,y0,{con:100}); finishBuilding(E); const K=O(E.case); box(X-15,y0,X+16,y0+300,AIR); box(X-90,y0+160,X+90,y0+200,AIR); run(3);
 const L={}; for(const [nm,y] of [['top',y0],['gallery',y0+200]]) for(const lorry of [0,1]){ let bad=0; for(const s of [-1,1]) for(let q=0;q<20;q++){ C.x=X+s*(60+q*0.1); C.y=y; C.vx=C.vy=0; C.hp=100; C.tgt=0; setAct(C,'walk'); K.y=y; K.goal=0; K.vy=0; let v=null; if(lorry){ v=spawn('LORRY',C.x-s*12,y,{}); grab(C,v); } run(lorry?70:44,-s); if(C.y>y+2||(v&&v.y>y+3)) bad++; if(v) kill(v); } L[nm+(lorry?' lorry':'')]=bad; } return L; })()""")
ok("walking onto a waiting cage never drops you beside it", not any(r.values()), r)
print("errors", g.err[:3], "failed", bad)
g.close()
