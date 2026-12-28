"""Look into a lorry, take things out, load it, empty it at the hut. Touch and keys."""

from pw import *

S = "({act:C.act,inv:C.inv.map(o=>o.id),bag:{...V.bag},hut:{...HH.bag},coins:G.wealth[0],menu:G.players[0].menu&&G.players[0].menu.title,item:document.querySelector('.act.item').classList.contains('off')?'':document.querySelector('.act.item').textContent})"
SET = """(()=>{window.C=O(G.players[0].cur); window.HH=objs.find(o=>o.id==='HUT'); window.V=objs.find(o=>o.id==='LORRY'); for(const o of objs) if(o.id==='CREW'&&o!==C) kill(o);
  V.x=%s; V.y=topY(V.x); V.bag={GOLD:3,ORE:2,WOOD:1}; C.x=V.x-14; C.y=topY(C.x); C.inv=[]; snapCam(G.players[0]); UI.refresh();})()"""
for name, w, h in (("land", 844, 390), ("port", 390, 844)):
    g = Game(w, h, True, 3)

    def tap(sel):
        x, y = g.ev("(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})(%r)" % sel)
        g.p.touchscreen.tap(x, y)
        g.p.wait_for_timeout(250)

    def cell(n):
        x, y = g.ev(
            "(n=>{const m=G.players[0].menu,i=m.items.findIndex(q=>q.n===n),e=document.querySelectorAll('.cell')[i];e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})(%r)"
            % n
        )
        g.p.touchscreen.tap(x, y)
        g.p.wait_for_timeout(250)

    st = lambda: g.ev(S)
    names = lambda: g.ev("G.players[0].menu.items.map(i=>i.n)")
    g.start("vale")
    g.ev(SET % "800")
    g.p.wait_for_timeout(500)
    ok(name + ": no Cargo button before grabbing", st()["item"] == "", st()["item"])
    tap(".act.use")
    s = st()
    ok(name + ": grab offers Cargo", s["act"] == "push" and s["item"] == "Cargo", s)
    g.shot(f"cargo_{name}_grab")
    tap(".act.item")
    ok(name + ": opens", st()["menu"] == "Lorry" and "Take gold nugget" in names() and "Unload everything" not in names(), names())
    g.shot(f"cargo_{name}")
    cell("Take gold nugget")
    cell("Take copper ore")
    s = st()
    ok(name + ": take", s["inv"] == ["GOLD", "ORE"] and s["bag"] == dict(GOLD=2, ORE=1, WOOD=1), s)
    cell("Load gold nugget")
    s = st()
    ok(name + ": load", s["inv"] == ["ORE"] and s["bag"]["GOLD"] == 3, s)
    cell("Take wood")
    cell("Take gold nugget")
    cell("Take gold nugget")
    s = st()
    ok(name + ": pack full", len(s["inv"]) == 3 and s["bag"] == dict(GOLD=2, ORE=1), s)
    tap(".win .x")
    s = st()
    ok(name + ": close, still holding it", s["menu"] is None and s["act"] == "push", s)
    tap(".act.item")
    g.ev("(C.tgt=0,setAct(C,'walk'),0)")
    g.p.wait_for_timeout(250)
    ok(name + ": closes when it gets away", st()["menu"] is None)
    # at the hut
    g.ev(SET % "HH.x+50")
    g.p.wait_for_timeout(300)
    tap(".act.use")
    a = st()
    tap(".act.item")
    g.shot(f"cargo_{name}_hut")
    n = names()
    cell("Unload everything")
    s = st()
    ok(
        name + ": unload at the hut",
        n[0] == "Unload everything"
        and s["bag"] == {}
        and s["coins"] == a["coins"] + 15
        and s["hut"].get("ORE", 0) == a["hut"].get("ORE", 0) + 2
        and s["hut"]["WOOD"] == a["hut"]["WOOD"] + 1,
        [n, a, s],
    )
    ok(name + ": empty message", names() == [] and "Nothing in it" in g.ev("document.querySelector('.win').textContent"))
    g.close()
g = Game()
k = g.p.keyboard
st = lambda: g.ev(S)
for plus in (True, False):
    g.start("vale", plus=plus)
    g.ev(SET % "800")
    g.p.wait_for_timeout(300)
    press = lambda q: (k.press(q, delay=50), g.p.wait_for_timeout(200))
    press("KeyF")
    press("KeyX")
    press("KeyQ")
    s = st()
    ok(f"keys, plus {plus}: F, X, Q takes the first", s["menu"] == "Lorry" and s["inv"] == ["GOLD"], s)
    press("KeyF")
    s = st()
    ok("F closes", s["menu"] is None and s["act"] == "push", s)
# passengers of the blimp and the mole
for id in ("BLIMP", "MOLE", "CATAPULT"):
    g.start("vale")
    g.ev(SET % "800")
    g.ev(
        "(()=>{kill(V); window.V=spawn('%s',800,topY(800)-(%d),{dir:1}); V.bag={ORE:2,COAL:1}; C.x=800; C.y=topY(800);})()"
        % (id, 14 if id == "BLIMP" else 0)
    )
    g.p.wait_for_timeout(400)
    press("KeyF")
    a = st()
    press("KeyX")
    press("KeyQ")
    s = st()
    ok("cargo of the " + id.lower(), a["item"].startswith("Cargo") and s["inv"] == ["ORE"], [a["act"], a["item"], s])
g.close()
