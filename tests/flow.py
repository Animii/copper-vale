from pw import *
# --- slow phone
for sid in ("vale","ember"):
    g=Game(844,390,True,3); cdp=g.c.new_cdp_session(g.p); g.start(sid); g.ev("objs.filter(c=>c.id==='CREW').forEach((c,i)=>{if(i)c.job='mine'})"); cdp.send("Emulation.setCPUThrottlingRate",dict(rate=6)); g.p.wait_for_timeout(1500)
    r=g.ev("""new Promise(r=>{const A=[]; let l=performance.now(),n=0; const t0=tick; (function f(){const t=performance.now(); A.push(t-l); l=t; if(++n<150) requestAnimationFrame(f); else {A.sort((a,b)=>a-b); r([A[75].toFixed(1),A[142].toFixed(1),A[149].toFixed(1),tick-t0,(A.reduce((a,b)=>a+b)/28).toFixed(0)])}})()})""")
    print(sid,"6x slower CPU: frame median/p95/max ms",r[:3],"ticks done/expected",r[3:]); g.close()
# --- menus by mouse
g=Game()
g.p.get_by_role("button",name="Copper Vale").first.click(); g.p.get_by_role("button",name="Classic").click(); g.shot("title2"); g.p.get_by_role("button",name="Start",exact=True).click(); g.p.wait_for_timeout(500)
print("classic", g.ev("[G.id,G.plus,slots(O(G.players[0].cur)),jobList().join(),document.body.innerText.includes('Map')]")); g.shot("classic")
g.p.locator(".who").click(); g.p.wait_for_timeout(150); g.shot("classic_crew"); g.p.get_by_role("button",name="Follow me").first.click(); g.p.wait_for_timeout(100); print("job", g.ev("objs.filter(c=>c.id==='CREW').map(c=>c.job)"))
g.p.locator(".win .x").click(); k=g.p.keyboard
k.down("KeyD"); g.p.wait_for_timeout(1500); k.up("KeyD"); g.p.wait_for_timeout(1500); print("follow", g.ev("objs.filter(c=>c.id==='CREW').map(c=>[c.name,Math.round(c.x)])"))
k.down("KeyA"); g.p.wait_for_function("O(G.players[0].cur).x<642"); k.up("KeyA"); k.press("KeyF"); g.p.wait_for_timeout(200)
g.p.locator(".win .tabs button",has_text="Crew").click(); g.p.wait_for_timeout(150); g.shot("hire"); g.p.locator(".win .cell").first.click(); g.p.wait_for_timeout(100); print("hire", g.ev("[objs.filter(c=>c.id==='CREW').length,G.wealth[0]]"))
g.p.locator(".win .tabs button",has_text="Buy").click(); g.p.locator(".win .cell").first.click(); g.p.locator(".win .cell").first.click(); print("buy 2 flints", g.ev("[G.wealth[0],O(G.players[0].cur).inv.map(o=>o.id)]"))
g.p.locator(".win .cell").nth(9).click(); g.p.wait_for_timeout(100); print("too expensive:", g.ev("document.querySelector('.inf').innerText"))
g.p.locator(".win .x").click(); k.press("Escape"); g.p.wait_for_timeout(200); g.shot("pause"); g.p.get_by_role("button",name="Save").click(); g.p.wait_for_timeout(100); t=g.ev("tick"); g.p.wait_for_timeout(300); print("paused stands still", g.ev("tick")==t)
g.p.get_by_role("button",name="Leave").click(); g.p.wait_for_timeout(300); g.p.get_by_role("button",name="Copper Vale").first.click(); g.shot("title3"); g.p.get_by_role("button",name="Continue").click(); g.p.wait_for_timeout(400); print("continued", g.ev("[demo,UI.modal,G.plus,G.wealth[0],objs.filter(c=>c.id==='CREW').length,O(G.players[0].cur).inv.map(o=>o.id)]"))
k.press("Escape"); g.p.wait_for_timeout(100); g.p.get_by_role("button",name="Controls").click(); g.p.wait_for_timeout(100); g.shot("controls"); g.p.get_by_role("button",name="Back").click(); g.p.get_by_role("button",name="Resume").click(); g.p.wait_for_timeout(200); t=g.ev("tick"); g.p.wait_for_timeout(300); print("resumed", g.ev("tick")>t, g.err[:3]); g.close()
