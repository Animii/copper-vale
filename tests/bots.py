"""Bots fight four matches among themselves: there is fighting, and every match gets decided."""

from pw import *

g = Game()
for sd in (1, 2, 3, 4):
    g.ev(
        f"(SET.plus={'true' if sd % 2 else 'false'},SET.players=1,UI.close(),demo=false,newGame('fight',{{players:1,plus:SET.plus,seed:{sd}}}),resize(),UI.build(),UI.modal='t',window.HL={{}},0)"
    )
    if sd == 1:
        g.ev(
            "(()=>{const h=hurt; hurt=function(c,n,by,why){ if(c.id==='CREW') HL[why]=(HL[why]||0)+Math.round(n); return h(c,n,by,why); }; })()"
        )
    out = []
    for m in range(8):
        g.ev("(()=>{for(let i=0;i<1070;i++) stepGame()})()")
        out.append(g.ev("G.lives.slice(0,3).join('/')+' b'+G.stats.blasts"))
        if m == 0 and sd == 1:
            g.ev("(UI.modal=null,0)")
            g.p.wait_for_timeout(300)
            g.shot("bots")
            g.ev("(UI.modal='t',0)")
    r = g.ev("[G.over||0,G.stats.blasts,Math.min(...G.lives.slice(0,3))]")
    ok(f"seed {sd}: they fight and somebody loses", r[0] and r[1] > 10 and r[2] == 0, r)
    print(
        "    ",
        out,
        "dmg",
        g.ev("HL"),
        g.ev(
            "objs.filter(c=>c.id==='CREW').map(c=>[c.name,c.act,Math.round(c.x),Math.round(c.y),Math.round(c.hp),c.kills||0,c.inv.length])"
        ),
    )
g.close()
