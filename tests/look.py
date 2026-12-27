from pw import *
import sys

g = Game()
g.p.wait_for_timeout(1500)
g.shot("title")
print("title errors", g.err)
for sid in (sys.argv[1:] or ["first", "vale", "crag", "deep", "ember", "mops", "isles", "fight", "free"]):
    t = g.ev("performance.now()")
    g.start(sid)
    ms = g.ev("performance.now()") - t
    g.p.wait_for_timeout(700)
    g.shot("s_" + sid)
    print(sid, round(ms), "ms", g.ev("[W,H,objs.length,qn,Math.round(fps)]"), g.err[:2])
g.close()
