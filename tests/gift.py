"""The gold lesson never leaves you without a flint, and never hands out a pile of them."""
from pw import *
g = Game(); g.start("first"); g.ev("(UI.modal='t',0)")
r = g.ev("""(()=>{const c=O(G.players[0].cur), run=(n)=>{for(let i=0;i<n;i++) stepGame();}, n=()=>invCount(c,'FLINT'), out={}; G.tut=5; run(130);
  out.stuckLeft=objs.filter(o=>o.id==='FLINT'&&o.stuck).length; out.empty=n(); run(300); out.later=n();
  const f=c.inv.find(o=>o.id==='FLINT'); c.inv=c.inv.filter(o=>o!==f); release(f,c.x+40,c.y-2,0,0,c); f.safe=1; run(300); out.dropped=n(); kill(f); run(130); out.gone=n(); return out;})()""")
ok("one flint at a time, and always one", r["stuckLeft"] == 4 and (r["empty"], r["later"], r["dropped"], r["gone"]) == (1, 1, 0, 1), r); g.close()
