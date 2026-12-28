"""A slow phone, then a Classic game played through the menus by mouse."""
from pw import *
# --- slow phone
for sid in ("vale","ember"):
    g=Game(844,390,True,3); cdp=g.c.new_cdp_session(g.p); g.start(sid); g.ev("objs.filter(c=>c.id==='CREW').forEach((c,i)=>{if(i)c.job='mine'})"); cdp.send("Emulation.setCPUThrottlingRate",dict(rate=6)); g.p.wait_for_timeout(1500)
    r=g.ev("""new Promise(r=>{const A=[]; let l=performance.now(),n=0; const t0=tick; (function f(){const t=performance.now(); A.push(t-l); l=t; if(++n<150) requestAnimationFrame(f); else {A.sort((a,b)=>a-b); r([A[75].toFixed(1),A[142].toFixed(1),A[149].toFixed(1),tick-t0,(A.reduce((a,b)=>a+b)/28).toFixed(0)])}})()})""")
    ok(f"{sid}: game time keeps up on a phone six times slower", r[3]>=0.9*float(r[4]), r); g.close()
# --- menus by mouse
g=Game()
g.p.get_by_role("button",name="Copper Vale").first.click(); g.p.get_by_role("button",name="Classic").click(); g.shot("title2"); g.p.get_by_role("button",name="Start",exact=True).click(); g.p.wait_for_timeout(500)
r=g.ev("[G.id,G.plus,slots(O(G.players[0].cur)),jobList().join(),document.body.innerText.includes('Map')]"); ok("Classic: two items, two orders, no map", r==["vale",False,2,"stay,follow",False], r); g.shot("classic")
g.p.locator(".who").click(); g.p.wait_for_timeout(150); g.shot("classic_crew"); g.p.get_by_role("button",name="Follow").nth(1).click(); g.p.wait_for_timeout(100); r=g.ev("objs.filter(c=>c.id==='CREW').map(c=>c.job)"); ok("one miner is told to follow", r==["","follow",""], r); x0=g.ev("objs.filter(c=>c.id==='CREW').map(c=>c.x)")
g.p.locator(".win .x").click(); k=g.p.keyboard
k.down("KeyD"); g.p.wait_for_timeout(1500); k.up("KeyD"); g.p.wait_for_timeout(1500); x1=g.ev("objs.filter(c=>c.id==='CREW').map(c=>c.x)"); ok("he does, and stops close by", x1[0]-x0[0]>50 and abs(x1[1]-x1[0])<70, [x0,x1])
k.down("KeyA"); g.p.wait_for_function("O(G.players[0].cur).x<642"); k.up("KeyA"); k.press("KeyF"); g.p.wait_for_timeout(200)
g.p.locator(".win .tabs button",has_text="Crew").click(); g.p.wait_for_timeout(150); g.shot("hire"); g.p.locator(".win .cell").first.click(); g.p.wait_for_timeout(100); r=g.ev("[objs.filter(c=>c.id==='CREW').length,G.wealth[0]]"); ok("hiring costs 25", r==[4,25], r)
g.p.locator(".win .tabs button",has_text="Buy").click(); g.p.locator(".win .cell").first.click(); g.p.locator(".win .cell").first.click(); r=g.ev("[G.wealth[0],O(G.players[0].cur).inv.map(o=>o.id)]"); ok("two flints go into the pack", r==[15,["FLINT","FLINT"]], r)
g.p.locator(".win .cell").nth(g.ev("G.players[0].menu.items.findIndex(i=>i.n===DEF.LORRY.name)")).click(); g.p.wait_for_timeout(100); r=g.ev("[document.querySelector('.inf').innerText,G.wealth[0]]"); ok("what is too expensive is not sold", "Not enough coins" in r[0] and r[1]==15, r)
g.p.locator(".win .x").click(); k.press("Escape"); g.p.wait_for_timeout(200); g.shot("pause"); w=g.ev("G.wealth[0]"); g.p.get_by_role("button",name="Save").click(); g.p.wait_for_timeout(100); t=g.ev("tick"); g.p.wait_for_timeout(300); ok("paused stands still", g.ev("tick")==t)
g.p.get_by_role("button",name="Leave").click(); g.p.wait_for_timeout(300); g.p.get_by_role("button",name="Copper Vale").first.click(); g.shot("title3"); g.p.get_by_role("button",name="Continue").click(); g.p.wait_for_timeout(400); r=g.ev("[demo,UI.modal,G.plus,G.wealth[0],objs.filter(c=>c.id==='CREW').length,O(G.players[0].cur).inv.map(o=>o.id)]"); ok("Continue brings the same game back", r==[False,None,False,w,4,["FLINT","FLINT"]], [r,w])
k.press("Escape"); g.p.wait_for_timeout(100); g.p.get_by_role("button",name="Controls").click(); g.p.wait_for_timeout(100); g.shot("controls"); g.p.get_by_role("button",name="Back").click(); g.p.get_by_role("button",name="Resume").click(); g.p.wait_for_timeout(200); t=g.ev("tick"); g.p.wait_for_timeout(300); ok("resumed", g.ev("tick")>t); g.close()
