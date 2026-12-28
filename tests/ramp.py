"""Which slopes a lorry climbs, and the way home from a sunken lift by touch: loam ramp and a slope dug by hand."""

import pathlib
import sys

import pw
from pw import *

if len(sys.argv) > 1:
    pw.URL = pathlib.Path(sys.argv[1]).resolve().as_uri()
g = pw.Game(844, 390, True, 1)
g.start("vale")
g.ev(
    "(()=>{window.C=O(G.players[0].cur); for(const o of objs) if((o.id==='CREW'&&o!==C)||D(o).kind==='tree'||D(o).kind==='item'||D(o).kind==='animal') kill(o); window.V=objs.find(o=>o.id==='LORRY');})()"
)
r = g.ev("""(()=>{ const out={}; const y0=200;
 for(const load of [0,50]) for(const s of [-1,1]) for(const sl of [0.3,0.45,0.55,0.62,0.7,0.8,0.9,1,1.15,1.3]){
  for(let x=500;x<760;x++) for(let y=y0-160;y<y0+60;y++) setM(x,y,AIR);
  const f=(x)=>{const d=s<0?630-x:x-630; return y0-Math.round(Math.max(0,Math.min(30,d*sl)));};
  for(let x=500;x<760;x++) for(let y=f(x);y<y0+60;y++) setM(x,y,EARTH);
  V.gone=0;V.bag=load?{ORE:load}:{};V.vx=V.vy=0;V.ang=0;V.x=630-s*30;V.y=y0;C.x=V.x-s*12;C.y=y0;C.dir=s;C.tgt=V.u;setAct(C,'push');C.hp=100; let n=0;
  for(;n<700&&V.y>y0-29;n++){C.in=blankIn();C.in.x=s;stepGame();}
  (out[(s<0?'left':'right')+' load '+load]||=[]).push(sl+':'+(V.y<=y0-29?'up '+n:'stuck '+Math.round(y0-V.y)+'px '+C.act));
 } return out;})()""")
for k, v in r.items():
    ok(
        k + ": up to 45 degrees, not much steeper",
        all(("up" in q) == (float(q.split(":")[0]) <= 1) for q in v if not q.startswith("1.15")),
        v,
    )  # 1.15 is 49 degrees: just past the limit, either way is fine
# steps
st = g.ev("""(()=>{ const out=[]; const y0=200; for(const h of [3,5,6,7,8,9,10,12]){ for(let x=500;x<760;x++) for(let y=y0-160;y<y0+60;y++) setM(x,y,y>=(x>640?y0-h:y0)?EARTH:AIR);
 V.vx=V.vy=0;V.ang=0;V.x=610;V.y=y0;C.x=598;C.y=y0;C.tgt=V.u;setAct(C,'push'); for(let n=0;n<200;n++){C.in=blankIn();C.in.x=1;stepGame();} out.push(h+':'+(V.x>655?'over':'stuck'));} return out;})()""")
ok("steps up to 6 px, no higher", st[:3] == ["3:over", "5:over", "6:over"] and not any("over" in q for q in st[3:]), st)
g.close()
g = Game(360, 780, True, 2)
cdp = g.c.new_cdp_session(g.p)


def T(t, pts):
    cdp.send("Input.dispatchTouchEvent", dict(type=t, touchPoints=[dict(x=x, y=y, id=i) for i, (x, y) in enumerate(pts)]))


def center(b):
    return g.ev("(()=>{const r=document.querySelector('%s').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()" % b)


def lab(loam):
    g.start("vale")
    g.ev(
        """(()=>{window.C=O(G.players[0].cur); for(const o of objs) if((o.id==='CREW'&&o!==C)||D(o).kind==='tree'||D(o).kind==='animal') kill(o); window.HH=objs.find(o=>o.id==='HUT'); const x=HH.x+130,y=HH.y; window.Y0=y; for(let q=HH.x-60;q<x+70;q++){for(let j=1;j<60;j++)setM(q,y-j,AIR);for(let j=0;j<90;j++)if(matAt(q,y+j)!==GRANITE)setM(q,y+j,EARTH);}
     const s=spawn('ELEVATOR',x,y+20,{con:1,team:0,got:{}}); window.E=s; for(let q=x-60;q<x+16;q++)for(let j=0;j<20;j++)setM(q,y+j,AIR); s.con=100; finishBuilding(s); window.K=O(s.case); window.V=objs.find(o=>o.id==='LORRY'); V.x=K.x;V.y=K.y;V.vx=0;V.bag={ORE:30}; C.inv=[]; if(%d){give(C,'LOAM');} C.sel=0; C.x=x-24;C.y=y+20;C.dir=-1;C.vx=0;setAct(C,'walk'); snapCam(G.players[0]);})()"""
        % loam
    )
    g.p.wait_for_timeout(500)


def lbl():
    return g.ev("['use','item'].map(q=>{const e=document.querySelector('.act.'+q);return e.classList.contains('off')?'':e.textContent})")


def push(what):
    g.ev("(C.x=V.x+8,C.y=V.y,C.vx=0,C.dir=-1,setAct(C,'walk'),0)")
    g.p.wait_for_timeout(250)
    a = lbl()
    g.p.touchscreen.tap(*center(".act.use"))
    g.p.wait_for_timeout(250)
    b = lbl()
    g.shot("found_touch_grab")
    g.p.touchscreen.tap(*center(".act.item"))
    g.p.wait_for_timeout(250)
    c = lbl()
    T("touchStart", [(80, 650)])
    T("touchMove", [(35, 650)])
    for _ in range(60):
        g.p.wait_for_timeout(200)
        if g.ev("V.x<HH.x+40"):
            break
    T("touchEnd", [])
    r = g.ev("({toHut:Math.round(V.x-HH.x),up:Math.round(V.y-Y0),act:C.act,unload:!!dockAt(V,C.team)})")
    ok(
        what + ": grab on the cage, push home",
        a == ["Drive lift", "Grab"] and b == ["Let go", "Grab"] and c == ["Let go", "Cargo"] and r["unload"],
        [a, b, c, r],
    )


lab(1)
print("button:", g.ev("document.querySelector('.act.item').textContent"))
b = center(".act.item")
T("touchStart", [(80, 650)])
T("touchMove", [(80, 605)])
g.p.wait_for_timeout(60)
T("touchStart", [(80, 605), tuple(b)])
g.p.wait_for_timeout(120)
T("touchEnd", [])
g.p.wait_for_timeout(200)
g.shot("found_touch_ramp_look")
g.p.touchscreen.tap(*center(".act.item"))
g.p.wait_for_timeout(2800)
print("ramp:", g.ev("[C.act,Math.round(C.x-E.x),Math.round(C.y-Y0)]"))
g.shot("found_touch_ramp")
push("loam ramp")
g.shot("found_touch_ramp_home")
# a slope dug by hand
lab(0)
g.ev("(C.x=E.x-52,0)")
g.p.wait_for_timeout(200)
d = center(".act.dig")
T("touchStart", [(80, 650)])
T("touchMove", [(48, 618)])
g.p.wait_for_timeout(60)
T("touchStart", [(48, 618), tuple(d)])
g.p.wait_for_timeout(3800)
T("touchEnd", [])
print("dug:", g.ev("[C.act,Math.round(C.x-E.x),Math.round(C.y-Y0)]"))
g.shot("found_touch_dug")
push("dug slope")
g.shot("found_touch_dug_home")
g.close()
