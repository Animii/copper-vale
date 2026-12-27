from pw import *
g=Game()
def adv(n): g.ev(f"(()=>{{for(let i=0;i<{n};i++) stepGame()}})()")
g.start("vale",True,2); g.p.wait_for_timeout(400)
k=g.p.keyboard; k.down("KeyD"); k.down("ArrowLeft"); g.p.wait_for_timeout(700); k.up("KeyD"); k.up("ArrowLeft"); print("coop", g.ev("G.players.map(p=>[O(p.cur).name,O(p.cur).x])")); g.shot("coop")
# a grown base, built by hand here only for looks
g.start("vale"); g.ev("""(()=>{const mk=(id,x)=>{const y=topY(x); levelGround(x,y,DEF[id].w/2); const s=spawn(id,x,y,{con:1,team:0,got:{...DEF[id].comp}}); s.con=100; finishBuilding(s); return s;}; for(const t of objs) if(t.id==='TREE'&&t.x>690&&t.x<1000) kill(t);
 mk('WINDMILL',560); mk('ELEVATOR',745); const f=mk('FOUNDRY',815); f.bag={ORE:6,COAL:6}; mk('WORKSHOP',895); const s=mk('SAWMILL',480); spawn('TRUNK',470,topY(470)-1,{con:1}); spawn('BLIMP',700,170,{}); objs.filter(c=>c.id==='CREW').forEach((c,i)=>{if(i)c.job=i>1?'chop':'mine'}); const L=objs.find(o=>o.id==='LORRY'); put(L.bag,'ORE',6);put(L.bag,'GOLD',5);put(L.bag,'COAL',7); O(G.players[0].cur).x=700;})()""")
adv(900); g.p.wait_for_timeout(400); g.shot("base"); g.ev("UI.toggleMap()"); g.p.wait_for_timeout(200); g.shot("map"); g.ev("UI.toggleMap()")
g.ev("(()=>{G.time=0.85})()"); g.p.wait_for_timeout(300); g.shot("night")
g.ev("(()=>{G.time=0.3; G.rain=1; G.rainT=1; lightning(O(G.players[0].cur).x+60)})()"); g.p.wait_for_timeout(60); g.shot("storm")
g.start("ember"); g.ev("(()=>{const c=O(G.players[0].cur); c.x=790; c.y=topY(790); G.erupt={x:960,t:900};})()"); g.p.wait_for_timeout(200); g.ev("snapCam(G.players[0])"); adv(260); g.p.wait_for_timeout(300); g.shot("volcano")
g.start("mops"); adv(2200); g.ev("(()=>{const m=objs.filter(o=>o.id==='MOP').sort((a,b)=>b.y-a.y)[2]; const c=O(G.players[0].cur); c.x=m.x;c.y=m.y; snapCam(G.players[0]);})()"); g.p.wait_for_timeout(500); g.shot("mops")
g.start("fight"); adv(700); g.p.wait_for_timeout(300); g.ev("(()=>{const c=objs.find(o=>o.id==='CREW'&&o.team===1); G.players[0].cur=c.u; snapCam(G.players[0]);})()"); g.p.wait_for_timeout(500); g.shot("fight")
print(g.err[:3]); g.close()
