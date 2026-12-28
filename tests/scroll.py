"""Every list scrolls under a finger, wherever the finger lands."""

from pw import *
import sys

for name, w, h in (("port", 360, 652), ("land", 740, 330)):
    g = Game(w, h, True, 3)
    cdp = g.c.new_cdp_session(g.p)

    def swipe(x, y, dy):
        cdp.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[dict(x=x, y=y)]))
        for i in range(1, 13):
            cdp.send("Input.dispatchTouchEvent", dict(type="touchMove", touchPoints=[dict(x=x, y=y + dy * i / 12)]))
            g.p.wait_for_timeout(16)
        cdp.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        g.p.wait_for_timeout(500)

    def info(sel):
        return g.ev(
            "(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {top:e.scrollTop,max:e.scrollHeight-e.clientHeight,x:r.x,y:r.y,w:r.width,h:r.height}})(%r)"
            % sel
        )

    def check(label, sel, fx=0.5):
        a = info(sel)
        if a["max"] < 2:
            print("  fits, nothing to scroll:", name, label, round(a["h"]))
            return
        swipe(a["x"] + a["w"] * fx, a["y"] + a["h"] * 0.8, -a["h"] * 0.6)
        b = info(sel)
        ok(f"{name} {label} at {fx}", b["top"] > 20 or b["top"] >= a["max"] - 2, [round(a["max"]), round(b["top"])])
        g.ev("document.querySelector(%r).scrollTop=0" % sel)

    def crew(n):
        g.ev(
            "(()=>{const c=O(G.players[0].cur); while(objs.filter(o=>o.id==='CREW'&&alive(o)).length<%d) newCrew(0,c.x+20,topY(c.x+20)); UI.closeMenu(G.players[0]); UI.crew(G.players[0]);})()"
            % n
        )
        g.p.wait_for_timeout(200)

    g.start("vale")
    g.p.wait_for_timeout(300)
    for n in (3, 4, 6, 8):
        crew(n)
        g.shot(f"scroll_{name}_crew{n}")
        for fx in (0.2, 0.9):
            check(f"crew of {n}", ".win .grid", fx)
    crew(8)
    g.ev("document.querySelector('.win .grid').scrollTop=9999")
    t0 = info(".win .grid")["top"]
    r = g.ev(
        "(()=>{const e=[...document.querySelectorAll('.cell.job')].slice(-5)[0].getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]})()"
    )
    g.p.touchscreen.tap(*r)
    g.p.wait_for_timeout(300)
    t1 = info(".win .grid")["top"]
    ok(name + " giving an order keeps the place", abs(t0 - t1) < 3, [t0, t1])
    g.ev("(UI.closeMenu(G.players[0]),UI.buildMenu(G.players[0],O(G.players[0].cur)),0)")
    g.p.wait_for_timeout(150)
    check("build", ".win .grid")
    for tab in ("Buy", "Stock"):
        g.ev(
            "(()=>{const p=G.players[0],c=O(p.cur),b=objs.find(o=>o.id==='HUT'); UI.closeMenu(p); c.inside=b.u; for(const k of BUY) if(k!=='LORRY') put(b.bag,k,2); UI.base(p,c,b,'%s');})()"
            % tab
        )
        g.p.wait_for_timeout(150)
        check("hut " + tab, ".win .grid")
    g.ev("(UI.closeMenu(G.players[0],true),UI.pause(),0)")
    g.p.wait_for_timeout(150)
    g.shot(f"scroll_{name}_pause")
    check("pause", ".card")
    g.ev("UI.help(()=>UI.resume())")
    g.p.wait_for_timeout(150)
    check("controls sheet", ".sheet .card")
    check("controls text", ".scroll")
    g.ev("UI.title()")
    g.p.wait_for_timeout(300)
    check("title list", ".scens")
    check("title sheet", ".sheet")
    g.shot(f"scroll_{name}_title")
    print(g.err)
    g.close()
# orders for your own miner start when you leave, and never tie your hands before that
g = Game()
g.start("vale")
g.ev("(()=>{const c=O(G.players[0].cur); window.A=c; window.B=objs.find(o=>o.id==='CREW'&&o!==c); UI.crew(G.players[0]);})()")
g.p.locator(".jobs").first.get_by_text("Fell trees").click()
g.p.wait_for_timeout(200)
a = g.ev("[A.job,A.act,Math.round(A.x)]")
g.p.wait_for_timeout(1500)
b = g.ev("[A.job,A.act,Math.round(A.x)]")
ok("own order waits", a[0] == "chop" and a == b, [a, b])
t = g.ev(
    "(()=>{UI.closeMenu(G.players[0]); const k=spawn('TRUNK',A.x+6,A.y-1,{}); return new Promise(r=>setTimeout(()=>r((ctxUse(A)||{}).t),300));})()"
)
ok("own hands stay free", t == "Grab", t)
g.ev("selectCrew(G.players[0],B)")
g.p.wait_for_timeout(5000)
c = g.ev("[A.job,A.act,Math.round(A.x)]")
ok("order starts after switching", c[1] == "chop" or abs(c[2] - b[2]) > 15, c)
g.close()
