from pw import *
for name,w,h,d in (("port",390,844,3),("land",844,390,3)):
    g=Game(w,h,True,d); g.p.wait_for_timeout(600); g.shot(f"m_{name}_title")
    g.start("vale"); g.p.wait_for_timeout(600); g.shot(f"m_{name}_play")
    # hold the stick right, then press Dig with a second finger
    cdp=g.c.new_cdp_session(g.p)
    def touch(t,pts): cdp.send("Input.dispatchTouchEvent",dict(type=t,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(pts)]))
    x0=g.ev("O(G.players[0].cur).x")
    sx,sy=80,h-90; touch("touchStart",[(sx,sy)]); touch("touchMove",[(sx+45,sy)]); g.p.wait_for_timeout(700); g.shot(f"m_{name}_walk")
    x1=g.ev("O(G.players[0].cur).x"); b=g.ev("(()=>{const r=document.querySelector('.act.dig').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]})()")
    touch("touchMove",[(sx+30,sy+36)]); touch("touchStart",[(sx+30,sy+36),(b[0],b[1])]); g.p.wait_for_timeout(1200); g.shot(f"m_{name}_dig"); s=g.ev("[O(G.players[0].cur).act,O(G.players[0].cur).x,O(G.players[0].cur).y,G.stats.dug]")
    touch("touchEnd",[]); g.p.wait_for_timeout(200)
    print(name,"walk",x0,"->",x1,"dig",s,"after",g.ev("[O(G.players[0].cur).act,JSON.stringify(RAW[0].touch),RAW[0].tx,RAW[0].ty]"),g.err[:2])
    dug=g.ev("G.stats.dug"); g.p.touchscreen.tap(w*0.6,h*0.35); g.p.touchscreen.tap(w*0.55,h*0.45); g.p.wait_for_timeout(400); print("  tap on land digs?", g.ev("G.stats.dug")-dug)
    g.start("vale"); g.p.wait_for_timeout(300); g.ev("(()=>{const c=O(G.players[0].cur),h=objs.find(o=>o.id==='HUT'); c.x=h.x+D(h).door; c.y=h.y;})()"); g.p.wait_for_timeout(200); u=g.ev("(()=>{const r=document.querySelector('.act.use').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,document.querySelector('.act.use').textContent]})()"); print("  use label",u); g.p.touchscreen.tap(u[0],u[1]); g.p.wait_for_timeout(400); g.shot(f"m_{name}_hut")
    g.ev("(UI.closeMenu(G.players[0],true),UI.crew(G.players[0]),0)"); g.p.wait_for_timeout(200); g.shot(f"m_{name}_crew"); g.ev("(UI.closeMenu(G.players[0]),UI.pause(),0)"); g.p.wait_for_timeout(200); g.shot(f"m_{name}_pause"); print(g.err[:2]); g.close()
