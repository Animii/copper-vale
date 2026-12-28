"""The pack on a phone: every slot can be tapped, also under the thumb that steers. Optional: address of another build."""

import sys

import pw

if len(sys.argv) > 1:
    pw.URL = sys.argv[1]
ok = pw.ok
ME = "O(G.players[0].cur)"
for w, h in ((360, 740), (390, 844), (480, 900), (844, 390), (740, 360)):
    for n in (3, 5):
        g = pw.Game(w, h, True, 2)
        g.start("vale")
        g.p.wait_for_timeout(300)
        cdp = g.c.new_cdp_session(g.p)
        tag = f"{w}x{h}, {n} items:"

        def touch(t, *pts):
            cdp.send("Input.dispatchTouchEvent", dict(type=t, touchPoints=[dict(x=x, y=y, id=i) for i, x, y in pts]))
            g.p.wait_for_timeout(40)

        def pack(sel):
            g.ev(
                f"(()=>{{const c={ME};c.inv=[];for(const k of ['FLINT','WOOD','ROCK','LOAM','GOLD'].slice(0,{n}))give(c,k);c.sel={sel};UI.refresh()}})()"
            )
            g.p.wait_for_timeout(120)

        def slot(k):
            return g.ev(
                f"(()=>{{const r=document.querySelectorAll('.slot')[{k}].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()"
            )

        sel = lambda: g.ev(ME + ".sel")
        x = lambda: g.ev(ME + ".x")
        got = []
        for k in range(n):
            pack((k + 1) % n)
            a, b = slot(k)
            touch("touchStart", (0, a, b))
            touch("touchEnd")
            g.p.wait_for_timeout(120)
            got.append(sel())
        ok(f"{tag} a tap picks each slot", got == list(range(n)), got)
        pack(n - 1)
        a, b = slot(0)
        sx, sy = 82, h - 84
        x0 = x()
        touch("touchStart", (0, sx, sy))
        touch("touchMove", (0, sx + 36, sy))
        g.p.wait_for_timeout(250)
        touch("touchStart", (0, sx + 36, sy), (1, a, b))
        touch("touchEnd", (1, a, b))
        s, x1 = sel(), x()
        g.p.wait_for_timeout(400)
        x2 = x()
        tx = g.ev("RAW[0].tx")
        ok(f"{tag} a tap on the left slot while walking", s == 0 and x1 > x0 and x2 > x1 and tx == 1, [s, round(x0), round(x1), round(x2)])
        touch("touchEnd")
        ok(f"{tag} he stops when the thumb lifts", g.ev("RAW[0].tx") == 0)
        q = g.ev("(()=>{const r=document.querySelector('.zone').getBoundingClientRect();return r.right})()")
        if a < q:
            pack(n - 1)
            a, b = slot(0)
            x0 = x()
            touch("touchStart", (0, a, b))
            for d in (8, 20, 38):
                touch("touchMove", (0, a + d, b))
            g.p.wait_for_timeout(400)
            r = [g.ev("RAW[0].tx"), sel(), round(x() - x0)]
            touch("touchEnd")
            g.p.wait_for_timeout(80)
            ok(
                f"{tag} a thumb that slides off the slot steers",
                r[0] == 1 and r[1] == n - 1 and r[2] > 0 and sel() == n - 1 and g.ev("RAW[0].tx") == 0,
                r,
            )
        hit = g.ev(
            "(()=>{const s=document.querySelector('.stick').getBoundingClientRect();return [...document.querySelectorAll('.slot')].filter(b=>{const r=b.getBoundingClientRect();return r.x<s.right&&r.right>s.x&&r.y<s.bottom&&r.bottom>s.y}).length})()"
        )
        ok(f"{tag} the stick rests clear of the pack", hit == 0, hit)
        if n == 5:
            pack(0)
            g.shot(f"slots_{w}")
        g.close()
