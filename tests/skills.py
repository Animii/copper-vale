from pw import *
g=Game(); k=g.p.keyboard
ok=lambda n,v,x='': print(('PASS ' if v else 'FAIL ')+n, x)
C="O(G.players[0].cur)"
def lab():
    g.start("vale"); g.ev(f"""(()=>{{window.C={C}; for(const o of [...objs]) if(o!==C) kill(o); decos=[]; for(let x=300;x<1200;x++) for(let y=0;y<460;y++) setM(x,y,y>=268?EARTH:AIR,0); for(let y=150;y<420;y++) for(let x=300;x<306;x++) setM(x,y,GRANITE); C.x=600;C.y=268;C.act='walk';C.vx=0;G.rainT=G.rain=0;G.wind=0; C.inv=[]; for(const p of G.players) snapCam(p);}})()"""); g.p.wait_for_timeout(120)
st=lambda: g.ev("({x:C.x,y:C.y,a:C.act,inv:C.inv.map(o=>o.id),hp:C.hp})")
def hold(keys,ms):
    for q in keys: k.down(q)
    g.p.wait_for_timeout(ms)
    for q in reversed(keys): k.up(q)
lab(); g.ev("give(C,'ROCK')"); k.press("KeyQ",delay=40); g.p.wait_for_timeout(1500); a=g.ev("objs.find(o=>o.id==='ROCK').x-C.x")
lab(); g.ev("give(C,'ROCK')"); k.down("KeyQ"); g.p.wait_for_timeout(1300); g.shot("aim"); k.up("KeyQ"); g.p.wait_for_timeout(2200); b=g.ev("objs.find(o=>o.id==='ROCK').x-C.x"); ok("hold to throw farther", b>a*1.8, [round(a),round(b)])
lab(); g.ev("(()=>{for(let x=560;x<760;x++) for(let y=170;y<180;y++) setM(x,y,EARTH); give(C,'ROPE');})()"); k.down("KeyD"); g.p.wait_for_timeout(60); k.press("KeyX",delay=40); g.p.wait_for_timeout(500); s1=st(); g.shot("rope"); k.up("KeyD"); hold(["KeyW"],1200); s2=st(); ok("grapple hooks and reels", s1["a"]=="rope" and s2["y"]<s1["y"]-20,[s1,s2])
lab(); g.ev("(()=>{for(let x=620;x<680;x++) for(let y=268;y<330;y++) setM(x,y,AIR); give(C,'LOAM'); C.x=612;})()"); k.press("KeyX",delay=40); g.p.wait_for_timeout(200); k.press("KeyX",delay=40); g.p.wait_for_timeout(2600); s=st(); g.shot("bridge"); ok("loam bridge spans a gap", s["x"]>650 and abs(s["y"]-268)<8, s)
lab(); g.ev("(()=>{for(let x=560;x<760;x++) for(let y=232;y<246;y++) setM(x,y,GRANITE);})()"); k.press("Space",delay=60); g.p.wait_for_timeout(300); s1=st(); hold(["KeyD"],1500); s2=st(); g.shot("hangle"); hold(["KeyS"],500); s3=st(); ok("hang from the ceiling, move, let go", s1["a"]=="hangle" and s2["x"]>s1["x"]+25 and s3["a"]=="walk",[s1,s2,s3])
lab(); g.ev("(()=>{for(let x=640;x<800;x++) for(let y=268;y<360;y++) setM(x,y,WATER,0);})()"); hold(["KeyD"],2600); s1=st(); g.shot("swim"); hold(["KeyD","KeyW"],6000); s2=st(); ok("swim and climb out", s1["a"]=="swim" and s2["x"]>800,[s1,s2])
lab(); hold(["KeyD","KeyS","KeyE"],2500); s1=st(); hold(["KeyD","KeyW","KeyE"],4200); s2=st(); g.shot("digup"); ok("dig down then up again", s1["y"]>300 and s2["y"]<s1["y"]-20,[s1,s2])
lab(); hold(["KeyS","KeyE"],3000); s1=st(); hold(["KeyA"],5000); s2=st(); ok("climb out of an own shaft", s1["y"]>330 and s2["y"]<=269,[s1,s2])
lab(); g.ev("give(C,'DYNA')"); k.press("KeyX",delay=40); hold(["KeyA"],1500); g.p.wait_for_timeout(2600); ok("dynamite after a fuse", g.ev("G.stats.blasts")==1 and st()["hp"]==100, st())
lab(); g.ev("(()=>{G.lines=[]; window.M1=spawn('WINDMILL',520,268,{con:100,team:0,got:{}}); window.M2=spawn('ELEVATOR',900,268,{con:100,team:0,got:{}}); give(C,'LINE'); C.x=528;})()"); k.press("KeyX",delay=40); g.p.wait_for_timeout(150); m=g.ev("C.inv[0].a"); hold(["KeyD"],0); k.down("KeyD"); g.p.wait_for_function("C.x>892",timeout=20000); k.up("KeyD"); k.press("KeyX",delay=40); g.p.wait_for_timeout(200); ok("cable connects two machines", m and g.ev("G.lines.length")==1, [m,g.ev("G.lines"),st()])
# lorry on the lift
lab(); g.ev("(()=>{const e=spawn('ELEVATOR',700,268,{con:1,team:0,got:{WOOD:4,METAL:2}}); e.con=100; finishBuilding(e); spawn('WINDMILL',620,268,{con:100,team:0}); G.lines=[[e.u,objs.find(o=>o.id==='WINDMILL').u]]; window.L=spawn('LORRY',640,266,{}); put(L.bag,'GOLD',5); C.x=628;})()"); g.p.wait_for_timeout(150); k.press("KeyF",delay=40); k.down("KeyD"); g.p.wait_for_function("L.x>697",timeout=9000); k.up("KeyD"); s0=st(); k.press("KeyF",delay=40); g.p.wait_for_timeout(100); g.ev("(C.x=700,C.act='walk')"); g.p.wait_for_timeout(100); k.press("KeyF",delay=40); g.p.wait_for_timeout(80); g.shot("freight"); hold(["KeyS"],2500); y=g.ev("[L.y,plats[0].y,C.y,C.act]"); ok("lift carries lorry and miner", y[0]>300 and abs(y[0]-y[1])<4, [s0,y]); g.shot("freight2")
# win conditions through the real sale and counters
for sid,act in (("crag","sell"),("deep","pump"),("isles","isles"),("mops","mops"),("vale","vale"),("ember","ember")):
    g.start(sid); g.ev("(UI.modal='t',0)"); t=g.ev("G.goals.map(q=>q.t+' '+q.n)")
    g.ev("""(()=>{const h=objs.find(o=>o.id==='HUT'); for(const k of ['CRYS','GOLD','ORE']){put(h.bag,k,200); sell(h,k,200);} G.stats.pumped=1e6; G.stats.mops=99; G.stats.made={BLIMP:1,METAL:20}; for(const b of BUILDS) G.stats.built[b]=1; tick+=1200000/28|0; for(let i=0;i<40;i++) stepGame();})()"""); g.p.wait_for_timeout(1100); ok("winnable: "+sid, g.ev("G.over")==1, [t, g.ev("G.goals.map(q=>[q.done,q.f()])"), g.ev("UI.modal")])
print("errors",g.err[:3]); g.close()
