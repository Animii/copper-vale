"""Measure movement with real key presses and compare it with the original's numbers."""

from pw import *

g = Game()
near = lambda v, want, by: abs(v - want) <= by
for plus in (False, True):
    g.start("vale", plus)
    # A clean lab: flat ground, a 90 px wall, and an overhang.
    g.ev("""(()=>{ for(const o of objs) if(o.id!=='CREW') kill(o); for(const c of objs) if(c.id==='CREW'&&c.u!==G.players[0].cur) kill(c);
      for(let x=300;x<900;x++) for(let y=0;y<420;y++) setM(x,y, y>=300?EARTH:AIR, 0);
      for(let x=600;x<700;x++) for(let y=210;y<300;y++) setM(x,y,GRANITE);
      window.C=O(G.players[0].cur); C.x=400;C.y=300;C.act='walk';C.vx=C.vy=0; G.players[0].menu=null; window.T=[]; const s=stepCrew; window.REC=(o)=>T.push([tick,o.x,o.y,o.act,o.vx,o.vy]); })()""")
    g.ev(
        "(()=>{ const f=GAME.isPlayer; const old=stepCam; window.recOn=1; const iv=setInterval(()=>{ if(window.lastT!==tick){window.lastT=tick;REC(C);} },4); })()"
    )
    k = g.p.keyboard

    def run(keys, ms, reset=None):
        if reset:
            g.ev(f"(()=>{{C.x={reset[0]};C.y={reset[1]};C.act='walk';C.vx=C.vy=0;C.inv=[];C.in=blankIn();}})()")
            g.p.wait_for_timeout(120)
        g.ev("(T.length=0)")
        for q in keys:
            k.down(q)
        g.p.wait_for_timeout(ms)
        for q in keys:
            k.up(q)
        return g.ev("T")

    t = run(["KeyD"], 900, (320, 300))
    tag = "Plus:" if plus else "Classic:"
    v = max(abs(q[4]) for q in t)
    ok(f"{tag} walking speed, the original has 1.96 px a tick", near(v, 1.96, 0.02), v)
    k.down("KeyD")
    g.p.wait_for_timeout(350)
    k.press("Space", delay=60)
    g.ev("(T.length=0)")
    g.p.wait_for_timeout(1300)
    k.up("KeyD")
    t = [q for q in g.ev("T") if q[3] == "jump"]
    j = [round(300 - min(q[2] for q in t), 1), round(t[-1][1] - t[0][1], 1), t[-1][0] - t[0][0]] if t else [0, 0, 0]
    ok(f"{tag} jump, the original is 40 high, 78 long, 40 ticks", near(j[0], 40, 4) and near(j[1], 78, 12) and near(j[2], 40, 6), j)
    t = run(["KeyD"], 4200, (560, 300))
    s = [q for q in t if q[3] == "scale"]
    ok(f"{tag} walking into a wall climbs it to the top", len(s) > 60 and t[-1][2] == 210 and t[-1][3] == "walk", [len(s), t[-1][1:4]])
    t = run(["KeyD", "KeyE"], 2500, (420, 300))
    d = [q for q in t if q[3] == "dig"]
    ok(
        f"{tag} digging sideways on open ground stays level",
        bool(d) and d[-1][1] > 440 and near(d[-1][2], 300, 1),
        d[-1][1:4] if d else t[-1],
    )
    g.ev("(()=>{for(let x=440;x<560;x++) for(let y=250;y<300;y++) setM(x,y,EARTH);})()")
    t = run(["KeyD", "KeyE"], 3000, (425, 300))
    d = [q for q in t if q[3] == "dig"]
    v = round((d[-1][1] - d[0][1]) / (d[-1][0] - d[0][0]), 2) if len(d) > 1 else 0
    ok(f"{tag} digs through a bank at a steady pace and level", near(v, 0.74 if plus else 0.55, 0.06) and near(d[-1][2], 300, 1), v)
    g.shot(f"dig_{'plus' if plus else 'classic'}")
    t = run(["KeyS", "KeyE"], 2500, (350, 300))
    d = [q for q in t if q[3] == "dig"]
    v = round((d[-1][2] - d[0][2]) / (d[-1][0] - d[0][0]), 2) if len(d) > 1 else 0
    ok(f"{tag} digs down at the same pace", near(v, 0.74 if plus else 0.55, 0.06), v)
g.close()
