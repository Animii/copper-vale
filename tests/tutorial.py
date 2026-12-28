"""Play First Shift from start to end with nothing but key presses."""

import time

from pw import *

g = Game()
g.start("first")
g.ev(
    "(()=>{window.HL=[]; const h=hurt; hurt=function(c,n,by,why){ if(n>=1) HL.push([tick,Math.round(n),why,Math.round(c.x),Math.round(c.y),c.act]); return h(c,n,by,why); }; })()"
)
k = g.p.keyboard
down = set()


def keys(*want):
    for q in list(down):
        if q not in want:
            k.up(q)
            down.discard(q)
    for q in want:
        if q not in down:
            k.down(q)
            down.add(q)


def tap(q, ms=50):
    k.press(q, delay=ms)


def st():
    return g.ev(
        """(()=>{const c=O(G.players[0].cur);return {x:c.x,y:c.y,act:c.act,dir:c.dir,inv:c.inv.map(o=>o.id),sel:c.sel,inside:c.inside,tut:G.tut,tick,hp:c.hp,menu:!!G.players[0].menu,place:G.players[0].place,coins:G.wealth[0]}})()"""
    )


def until(f, keyset, limit=20, each=None):
    t = time.time()
    keys(*keyset)
    while time.time() - t < limit:
        s = st()
        if f(s):
            keys()
            return s
        if each:
            each(s)
        g.p.wait_for_timeout(40)
    keys()
    s = st()
    g.shot("tut_stuck")
    ok("the tutorial can be finished", False, f"stuck in lesson {s['tut']}: {s} {g.err[:3]}")
    raise SystemExit(1)


def lesson(n):
    s = st()
    print(f"lesson {n} done, now {s['tut']} at tick {s['tick']} pos {round(s['x'])},{round(s['y'])} inv {s['inv']} hp {round(s['hp'])}")
    g.shot(f"tut_{n:02d}")


until(lambda s: s["tut"] >= 1, ["KeyD"])
lesson(0)
until(lambda s: s["x"] > 334, ["KeyD"])
until(lambda s: s["tut"] >= 2, ["KeyE"])
lesson(1)
g.p.wait_for_timeout(1500)
g.shot("tree_fall")
until(lambda s: s["tut"] >= 3, ["KeyD"])
lesson(2)
until(lambda s: s["x"] > 622, ["KeyD"])
until(lambda s: s["tut"] >= 4, ["KeyD", "KeyS", "KeyE"], 25)
lesson(3)


def steer(s):
    keys("KeyE", "KeyD", *(["KeyS"] if s["y"] < 262 else []))


until(lambda s: s["tut"] >= 5, ["KeyD", "KeyE"], 30, steer)
lesson(4)
g.p.wait_for_timeout(500)
keys("KeyA")
g.p.wait_for_timeout(650)
keys()
tap("KeyD")
g.p.wait_for_timeout(200)
for i in range(9):
    s = st()
    if "FLINT" not in s["inv"]:
        g.p.wait_for_timeout(2200)
        s = st()
        print("  given back", s["inv"])
    g.ev(f"(O(G.players[0].cur).sel={s['inv'].index('FLINT')})")
    tap("KeyQ")
    g.p.wait_for_timeout(260)
    g.shot(f"boom{i}")
    g.p.wait_for_timeout(1300)
    if st()["tut"] >= 6:
        break
until(lambda s: s["tut"] >= 6, [], 5)
lesson(5)


def sweep(s):
    keys("KeyD", "KeyE") if int(s["tick"] / 90) % 2 else keys("KeyD")


until(lambda s: s["tut"] >= 7, ["KeyD"], 20, sweep)
lesson(6)
last = [0, 0]


def home(s):
    # climb out: walk left, dig if a wall is in the way and not scaling
    if s["inside"]:
        keys()
        return  # a second press would leave again
    if s["x"] < 158 and s["x"] > 140:
        keys()
        tap("KeyF")
        g.p.wait_for_timeout(200)
        return
    keys("KeyA") if s["x"] > 150 else keys("KeyD")


until(lambda s: s["tut"] >= 8, ["KeyA"], 60, home)
lesson(7)
g.shot("hut_menu")
print("menu", g.ev("G.players[0].menu.items.map(i=>i.n+' '+i.r)"))
# Stock tab, take kit, wood, bars with the keyboard
tap("KeyD")


def cell(name):
    for _ in range(12):
        L = g.ev("G.players[0].menu.items.map(i=>i.n)")
        i = g.ev("G.players[0].menu.sel")
        if name not in L:
            return False
        j = L.index(name)
        if i == j:
            tap("KeyQ")
            g.p.wait_for_timeout(120)
            return True
        tap("KeyD" if j > i else "KeyA")
        g.p.wait_for_timeout(90)


print("tabs", g.ev("G.players[0].menu.tabs.map(t=>t[0]+t[2])"))
tap("KeyW")
g.p.wait_for_timeout(120)
print("tabs", g.ev("G.players[0].menu.tabs.map(t=>t[0]+t[2])"), g.ev("G.players[0].menu.items.map(i=>i.n)"))
for n in ["Construction kit", "Wood", "Wood"]:
    print("take", n, cell(n))
g.shot("hut_stock")
lesson(8)
s = st()
print(s)
tap("KeyF")
g.p.wait_for_timeout(200)
until(lambda s: s["x"] > 305, ["KeyD"])
s = st()
g.ev(f"(O(G.players[0].cur).sel={s['inv'].index('KIT')})")
tap("KeyX")
g.p.wait_for_timeout(200)
g.shot("build_menu")
print(g.ev("G.players[0].menu.items.map(i=>i.n)"))
for _ in range(12):
    if g.ev("G.players[0].menu.items[G.players[0].menu.sel].n") == "Lift":
        break
    tap("KeyS")
    g.p.wait_for_timeout(90)
tap("KeyQ")
g.p.wait_for_timeout(200)
g.shot("placing")
print("place", st()["place"], g.ev("placeProblem('ELEVATOR',round(O(G.players[0].cur).x),floor(O(G.players[0].cur).y))"))
tap("KeyQ")
g.p.wait_for_timeout(200)
lesson(9)
trips = 0
while st()["tut"] < 11 and trips < 8:
    trips += 1
    keys("KeyE")
    g.p.wait_for_timeout(5200)
    keys()
    if st()["tut"] >= 11:
        break
    print("  site", g.ev("(()=>{const s=objs.find(o=>o.id==='ELEVATOR');return [s.con,s.got]})()"), st()["inv"])
    g.shot("site")
    until(lambda s: abs(s["x"] - 150) < 5, ["KeyA"])
    tap("KeyF")
    g.p.wait_for_timeout(250)
    tap("KeyW")
    g.p.wait_for_timeout(120)
    for t in range(3):
        if g.ev("G.players[0].menu.tabs[1][2]"):
            break
        tap("KeyW")
        g.p.wait_for_timeout(120)
    for n in ["Wood", "Copper bar", "Copper bar", "Wood"]:
        if len(st()["inv"]) < 3:
            cell(n)
    tap("KeyF")
    g.p.wait_for_timeout(200)
    until(lambda s: s["x"] > 305, ["KeyD"])
until(lambda s: s["tut"] >= 11, ["KeyE"], 20)
lesson(10)
g.p.wait_for_timeout(600)
print("cage", g.ev("plats.map(p=>[p.x,p.y])"), st())
until(lambda s: abs(s["x"] - g.ev("plats[0].x")) < 6, ["KeyD"] if st()["x"] < g.ev("plats[0].x") else ["KeyA"], 6)
tap("KeyF")
g.p.wait_for_timeout(200)
print(st())
until(lambda s: s["tut"] >= 12, ["KeyS"], 60)
lesson(11)
until(lambda s: s["y"] > 398, ["KeyS"], 6) if False else None
keys("KeyS")
g.p.wait_for_timeout(2500)
keys()
tap("KeyF")
g.p.wait_for_timeout(200)


def crys(s):
    f = [i for i, q in enumerate(s["inv"]) if q in ("WOOD", "FLINT", "METAL", "KIT")]
    if len(s["inv"]) >= 3 and f:
        g.ev(f"(O(G.players[0].cur).sel={f[0]})")
        keys("KeyS")
        tap("KeyQ")
    c = g.ev(
        "(()=>{const c=O(G.players[0].cur);const o=objs.filter(o=>o.id==='CRYS'&&!o.cont).sort((a,b)=>Math.abs(a.x-c.x)-Math.abs(b.x-c.x))[0];return o?o.x-c.x:0})()"
    )
    keys("KeyD") if c > 0 else keys("KeyA")


until(lambda s: s["tut"] >= 13, [], 25, crys)
lesson(12)
g.p.wait_for_timeout(1500)
g.shot("tut_end")
print("damage", g.ev("HL"))
ok("the tutorial can be finished", st()["tut"] >= 13, g.ev("UI.modal"))
g.close()
