"""Colony: the plan with a finger, halls and tunnels, scaffolds, needs, food, newcomers, the stock and the trader."""

import re
import sys
import time

from pw import *

sys.stdout.reconfigure(encoding="utf-8")
only = sys.argv[1:]
g = Game(390, 844, True, 3)
g.ev("""(()=>{ window.run=(n)=>{ for(let i=0;i<n;i++){ for(const p of G.players) feed(p); stepGame(); } };
 window.scene=(seed=5)=>{ SET.plus=true; SET.players=1; UI.close(); demo=false; newGame('colony',{players:1,plus:true,seed}); resize(); UI.build(); window.PL=G.players[0]; window.C=O(PL.cur); window.HT=baseOf(0); G.time=.35; };
 // the ghost of an area, moved to where it is wanted, and what the plan says about it
 window.ghost=(k,x0,y0,x1,y1)=>{ if(!PLAN.on) openPlan(); newGhost(k); Object.assign(PLAN.ghost,{x0,y0,x1,y1}); settleGhost(); return ghostProblem(); };
 window.marks=[]; window.mark=(...a)=>{ const p=ghost(...a); if(p) PLAN.ghost=null; else { marks.push({...PLAN.ghost}); if(PLAN.way) marks.push({...PLAN.way}); confirmGhost(); } closePlan(); return p; };
 window.put1=(id,h=G.halls[0])=>{ openPlan(); PLAN.x=(h.x0+h.x1)/2; PLAN.y=h.y1-20; newPut(id); const p=ghostProblem(); if(!p) confirmGhost(); PLAN.ghost=null; closePlan(); return p; };
 window.finish=()=>{ for(const s of objs) if(D(s).kind==='building'&&s.con<100){ s.got={...D(s).comp}; s.con=100; finishBuilding(s); } };
 // a finished hall in no time
 window.room=(w=300)=>{ const h={u:uidN++,hall:1,st:'dig',got:0,x0:HT.x-w/2,x1:HT.x+w/2,y0:330,y1:400}; for(let y=330;y<400;y++) for(let x=h.x0;x<h.x1;x++) if(inArea(h,x,y)) setM(x,y,AIR); for(let y=topY(h.x1)-4;y<400;y++) for(let x=h.x1-22;x<h.x1+6;x++) setM(x,y,AIR); G.halls.push(h); hallDug(h); hallDone(h); G.banner=null; return h; };
 window.beyond=(M0)=>{ let n=0; for(let y=250;y<H;y++) for(let x=0;x<W;x++){ const i=x+y*W; if(SOLID[M0[i]]&&!SOLID[mat[i]]&&!marks.some(a=>x>=a.x0-1&&x<=a.x1&&y>=a.y0-1&&y<=a.y1)) n++; } return n; };
 window.others=()=>folk().filter(c=>!G.isPlayer(c)); window.tap=(b)=>{RAW[0].hit[b]=1; run(1);}; })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


def part(n):
    return not only or n in only


def tap(text):
    """Tap a button the way a finger does."""
    r = g.p.locator("button", has_text=re.compile("^" + re.escape(text))).first.bounding_box()
    g.p.touchscreen.tap(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)
    g.p.wait_for_timeout(80)


touch = g.c.new_cdp_session(g.p)


def drag(a, b, n=8):
    def send(kind, p=None):
        touch.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=[dict(x=p[0], y=p[1])] if p else []))

    send("touchStart", a)
    for k in range(1, n + 1):
        send("touchMove", (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
        g.p.wait_for_timeout(16)
    send("touchEnd")
    g.p.wait_for_timeout(60)


MID = "(()=>{const a=PLAN.ghost; return toScreen((a.x0+a.x1)/2,(a.y0+a.y1)/2)})()"

if part("plan"):
    T("scene();")
    r = T("""const q=(s)=>document.querySelector(s).getBoundingClientRect(), a=q('.planb'), t=q('.tip'), m=q('.sys');
      return {free: t.top>=a.bottom, row: m.right<=innerWidth, big: a.height>=30};""")
    ok("the banner that names the Plan button leaves it free", all(r.values()), r)
    tap("Plan")
    t0 = g.ev("tick")
    g.p.wait_for_timeout(200)
    ok("time stands still in the plan", g.ev("PLAN.on") and g.ev("tick") == t0)
    tap("Hall")
    a = g.ev("({...PLAN.ghost})")
    m = g.ev(MID)
    drag(m, (m[0] + 20, m[1] + 45))
    b = g.ev("({...PLAN.ghost})")
    ok("a finger on the ghost moves it", b["x0"] > a["x0"] and b["y0"] > a["y0"] and b["x1"] - b["x0"] == a["x1"] - a["x0"], [a, b])
    k = g.ev("knobs(PLAN.ghost).map(q=>[q.X,q.Y])")
    ok("the knobs are on the screen", all(0 < x < 390 and 0 < y < 844 for x, y in k), k)
    drag(k[1], (k[1][0] - 40, k[1][1] - 20))
    c = g.ev("({...PLAN.ghost})")
    ok("a knob makes it smaller or higher", c["x1"] < b["x1"] and c["y0"] < b["y0"] and c["x0"] == b["x0"] and c["y1"] == b["y1"], [b, c])
    tap("Mark it")
    ok("the hall is marked, and a way in comes with it", g.ev("[G.halls.length,G.digs.length]") == [1, 1])
    x = g.ev("PLAN.x")
    drag((60, 640), (140, 620))
    ok("a finger beside it moves the view", g.ev("PLAN.x") < x)
    c = T("const h=G.halls[0]; PLAN.x=(h.x0+h.x1)/2; PLAN.y=h.y1-20; planCam(); return toScreen(PLAN.x-20,h.y1-15);")
    g.p.touchscreen.tap(*c)
    g.p.wait_for_timeout(80)
    ok("a tap on the hall tells about it", "% dug" in g.ev("PLAN.say.textContent"), g.ev("PLAN.say.textContent"))
    tap("Remove")
    ok("removed, with its way in", g.ev("[G.halls.length,G.digs.length]") == [0, 0])
    tap("Done")
    ok("and the game goes on", g.ev("!PLAN.on&&UI.modal===null&&getComputedStyle(document.querySelector('#ui')).visibility==='visible'"))
    # browsers drop the click of a tap that closely follows a drag, so these buttons listen to the finger itself
    tap("Plan")
    T("newGhost('hall')")
    hits = 0
    for k in range(6):
        b, up = g.p.locator("button", has_text="Mark it").first.bounding_box(), k % 2
        p = dict(x=b["x"] + b["width"] / 2, y=b["y"] + b["height"] / 2)
        touch.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[dict(x=30, y=330 if up else 210)]))
        for q in range(1, 7):
            touch.send("Input.dispatchTouchEvent", dict(type="touchMove", touchPoints=[dict(x=30, y=330 - q * 20 if up else 210 + q * 20)]))
            time.sleep(0.012)
        touch.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        touch.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[p]))
        touch.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        g.p.wait_for_timeout(400)
        hits += T("const n=G.halls.length; G.halls.length=G.digs.length=0; newGhost('hall'); return n;")
    ok("a tap right after a drag counts, once", hits == 6, hits)
    T("PLAN.ghost=null; closePlan();")
    r = T(
        "const L=[ghost('hall',HT.x-100,245,HT.x+100,300),ghost('hall',HT.x-100,H-60,HT.x+100,H-10),ghost('dig',HT.x+100,150,HT.x+160,190)]; PLAN.ghost=null; closePlan(); return L;"
    )
    ok("bad places are refused, with the reason", "surface" in r[0] and "edge" in r[1] and "nothing to dig" in r[2], r)

if part("dig"):
    r = T("""scene(); marks=[]; const M0=mat.slice(), m0=have('METAL'), said=mark('hall',HT.x-130,330,HT.x+130,390); put1('BED'); put1('LANTERN'); const planned=G.puts.length;
      let t=0; for(;t<260&&G.halls[0].st!=='done';t++) run(40);
      const bars=m0-have('METAL')-carried('METAL',null); run(1500);
      return {said,planned,min:t*40/2143,bars,want:barsFor(G.halls[0]),beyond:beyond(M0),ladders:G.ladders.length,beds:bedsN(),lamp:furniture('LANTERN').length,alive:folk().length,floor:matAt(HT.x,392)===ROCK};""")
    ok("a hall is dug out, gets its arches, and takes a few minutes", 1 < r["min"] < 4.5 and r["bars"] == r["want"] and r["floor"], r)
    ok("a ladder in the shaft", r["ladders"] == 1, r)
    ok("nothing beyond the marks is touched", r["beyond"] < 40, r["beyond"])
    ok("furniture planned before the hall gets built after it", r["planned"] == 2 and r["beds"] == 1 and r["lamp"] == 1, r)
    r = T("""const out=[]; for(const seed of [1,7]){ scene(seed); marks=[]; const M0=mat.slice(); put(HT.bag,'METAL',60); put(HT.bag,'BREAD',60); C.x=60; C.y=topY(60);
      const said=[mark('hall',HT.x-130,320,HT.x+130,380),mark('dig',HT.x-20,370,HT.x+10,560),mark('dig',HT.x-150,540,HT.x+40,580),mark('dig',HT.x+30,440,HT.x+60,545)].filter(Boolean);
      let t=0; for(;t<30&&(digging().length||G.halls.some(h=>h.st!=='done'));t++) run(1071); out.push({seed,said,min:t/2,left:digging().length,beyond:beyond(M0),alive:folk().length}); } return out;""")
    ok(
        "shafts and tunnels below, one of them from underneath: all finished, nobody lost",
        all(q["left"] == 0 and q["alive"] == 6 and q["beyond"] < 100 for q in r),
        r,
    )
    r = T("""scene(1); room(); G.digs.push({u:uidN++,x0:HT.x-20,x1:HT.x+20,y0:290,y1:334}); let high=0, t=0; for(;t<4000&&digging().length;t++){ run(1); for(const c of folk()) if(c.scaf) high=Math.max(high,c.scaf-c.y); }
      run(200); return {t,high,left:digging().length,up:folk().filter(c=>c.scaf).length,alive:folk().length};""")
    ok("a scaffold for what is out of reach from the floor, and down again", r["high"] > 40 and r["left"] == 0 and r["up"] == 0, r)
    r = T(
        """scene(); G.prio.dig=0; mark('dig',HT.x+100,300,HT.x+160,330); run(1500); const a=dugShare(G.digs[0]); G.prio.dig=2; run(1500); return [a,G.digs.length?dugShare(G.digs[0]):1,colonyHint()];"""
    )
    ok("nobody digs when the player says never", r[0] == 0 and r[1] > 0, r)

if part("live"):
    r = T("""scene(); room(440); for(const id of ['BED','BED','LANTERN','KITCHEN','FARM']) put1(id); finish(); const c=others()[0]; settle(c); c.rested=10; c.fed=90;
      let bed=0; for(let i=0;i<4000&&!c.sleptIn;i++){ run(1); if(c.nap&&D(O(c.inside)).id==='BED') bed=1; } run(200); return {bed,rested:c.rested,slept:c.sleptIn,feel:mainFeeling(c),beds:bedsN()};""")
    ok("a tired person sleeps in a bed, and likes the light", r["bed"] == 1 and r["slept"] == "lit" and "light" in r["feel"], r)
    r = T(
        """const k=furniture('KITCHEN')[0], f=furniture('FARM')[0]; f.ripe=100; run(1600); const stews=mealsAt(k), c=others()[1]; c.fed=20; run(900); return {stews,fed:c.fed,ate:c.ate,ripe:f.ripe,mush:have('MUSH')};"""
    )
    ok(
        "mushrooms are picked and cooked, a hungry person has a stew",
        r["stews"] >= 3 and r["fed"] > 60 and r["ate"] == "STEW" and r["ripe"] < 60,
        r,
    )
    r = T(
        """for(let k=0;k<6;k++) put1('BED'); finish(); for(const c of folk()) c.mood=70; const n=folk().length, b=bedsN(); run(6000); return [n,b,folk().length,colonyHint()];"""
    )
    ok("free beds bring newcomers, one bed each", r[0] == 6 and r[1] == 8 and r[2] == 8, r)
    r = T(
        """scene(); room(); const c=others()[0]; settle(c); c.sleptIn='floor'; const a=mainFeeling(c); for(let k=0;k<6;k++) put1('BED'); finish(); return [a,bedsN(),mainFeeling(c)];"""
    )
    ok("a bed for everybody lifts the mood at once", "floor" in r[0] and r[1] == 6 and "forward" in r[2], r)
    r = T(
        """scene(); room(); const c=others()[0]; settle(c); c.fed=5; c.rested=90; for(const id of ['BREAD','MUSH']) delete HT.bag[id]; const m=c.mood; run(1200); const low=c.mood; put(HT.bag,'BREAD',5); run(900); return {m,low,fed:c.fed,here:folk().includes(c)};"""
    )
    ok("without food the mood falls, nobody dies of it", r["low"] < r["m"] - 8 and r["fed"] > 40 and r["here"], r)
    # a ridge of earth at the lip of the shaft held everybody up there for good, with the copper bars in their hands
    r = T("""const out=[]; for(const sid of ['claim','colony']){ newGame(sid,{players:1,plus:true,seed:5}); resize(); UI.build(); UI.modal=null; let late=0, n=0; const c=objs.find(o=>o.id==='CREW'&&!G.isPlayer(o));
      for(let X=700;X<708;X++) for(const top of [228,231,234]){ for(let y=150;y<420;y++) for(let x=X-220;x<X+120;x++) setM(x,y,y<top||(y<400&&y>=330&&x<X)||(y<400&&x>=X-28&&x<X)?AIR:EARTH);
        [2,3,5,7,14].forEach((w,k)=>{ for(let x=X;x<X+w;x++) setM(x,top-5+k,EARTH); });
        for(const at of [2,20]){ let y=top-12; while(!gnd(X+at,y+1)) y++; n++; Object.assign(c,{x:X+at+.5,y:y+.86,vx:0,vy:0,path:null,lost:0,fails:0,inside:0,act:'walk',fed:90,rested:90,sT:tick,gT:tick}); let q=''; for(let t=0;t<900&&q!=='there'&&q!=='fail';t++){ tick++; pathBudget=9; c.in=blankIn(); c.guide=0; q=goTo(c,X-128,399,8); stepCrew(c); } if(q!=='there') late++; } }
      out.push({sid,n,late}); } return out;""")
    ok("over a ridge at the lip, down the shaft and into the hall", all(q["n"] == 48 and q["late"] == 0 for q in r), r)
    r = T(
        """scene(); room(); const c=others()[0]; settle(c); for(let y=600;y<640;y++) for(let x=300;x<340;x++) setM(x,y,AIR); c.x=320; c.y=640; c.fed=30; c.rested=90; c.task=null; const M0=mat.slice(); marks=[]; run(2500); return {y:c.y,beyond:beyond(M0),alive:folk().includes(c)};"""
    )
    ok("somebody walled in is pulled out, without a hole in the plan", r["alive"] and r["y"] < 420 and r["beyond"] == 0, r)
    r = T(
        """scene(); room(); put1('BED'); finish(); const c=others()[0]; settle(c); c.rested=5; run(900); const nap=c.nap; UI.people(PL); const n=PL.menu.items.length, i=PL.menu.items.findIndex(e=>e.n.startsWith(c.name)); document.querySelectorAll('.win .cell')[i].click(); if(PL.menu) document.querySelectorAll('.win .cell')[i].click(); run(3); return {nap,n,mine:G.isPlayer(c),awake:!c.nap&&!c.inside,x:c.x};"""
    )
    ok("somebody asleep can be taken over from the list", r["nap"] == 1 and r["n"] == 6 and r["mine"] and r["awake"], r)

if part("stock"):
    r = T("""scene(); room(); put(HT.bag,'WOOD',10); mark('dig',HT.x+165,290,HT.x+300,322); openPlan(); PLAN.x=HT.x-180; PLAN.y=220; newPut('FOUNDRY'); const p=ghostProblem(); if(!p) confirmGhost(); PLAN.ghost=null; closePlan(); put(HT.bag,'COAL',10);
      const m0=have('METAL'); let t=0; for(;t<20&&!(G.stats.made.METAL>=6);t++) run(1071); return {p,min:t/2,ore:G.stats.got.ORE,made:G.stats.made.METAL,m0,m1:have('METAL'),coins:G.wealth[0]};""")
    ok(
        "copper from a tunnel goes through the foundry into the stock, no coins",
        r["made"] >= 6 and r["m1"] > r["m0"] and r["coins"] == 0,
        r,
    )
    r = T(
        """scene(); room(); openPlan(); PLAN.x=HT.x-180; PLAN.y=220; newPut('FOUNDRY'); confirmGhost(); PLAN.ghost=null; closePlan(); finish(); delete HT.bag.COAL; put(HT.bag,'ORE',6); G.banner=null; run(130); const a=G.banner&&G.banner.t, h=colonyHint(); G.banner=null; run(1500); return {a,h,again:G.banner&&G.banner.t};"""
    )
    ok(
        "what runs out is named once, with the ways to get more",
        "No coal left" in r["a"] and "trader" in r["a"] and "coal" in r["h"] and not r["again"],
        r,
    )
    r = T(
        """const h=G.halls[0]; h.st='arch'; h.got=1; delete HT.bag.METAL; for(const c of folk()) for(const o of c.inv.slice()) invUse(c,o.id); const a=colonyHint(); put(HT.bag,'COAL',2); return [a,colonyHint()];"""
    )
    ok("arches that wait for coal say so", "no coal" in r[0] and "no copper bars" in r[1], r)
    r = T(
        """scene(); room(); mark('dig',HT.x+100,290,HT.x+300,322); G.digs[0].still=5000; const busy=folk().filter(c=>!G.isPlayer(c)); for(const c of busy) c.task={k:'carry'}; const a=missing(); busy[0].task=null; return [a,missing()];"""
    )
    ok("no alarm about a mark while everybody is busy with something else", r[0] == "" and "Nobody" in r[1], r)
    r = T("""scene(); put(HT.bag,'GOLD',4); C.x=HT.x+D(HT).door; C.y=HT.y; run(2); tap('use'); const tabs=[...document.querySelectorAll('.win .tabs button')].map(e=>e.textContent); [...document.querySelectorAll('.win .tabs button')].find(e=>e.textContent==='Trader').click();
      const i=PL.menu.items.findIndex(e=>e.ic==='METAL'), b=have('METAL'); PL.menu.items[i].f(); const a=have('METAL'); PL.menu.items[i].f&&PL.menu.items[i].off; return {tabs,got:a-b,gold:have('GOLD'),off:PL.menu.items[i].off}; """)
    ok("the trader takes gold nuggets, and says what is missing", r["got"] == 2 and r["gold"] == 1 and "takes 3" in r["off"], r)
    r = T(
        """scene(); room(); for(let x=HT.x-40;x<HT.x+40;x++) for(let y=396;y<400;y++) setM(x,y,WATER); run(600); let n=0; for(let i=0;i<N;i++) if(mat[i]===WATER&&bg[i]) n++; return n;"""
    )
    ok("water does not stay in the halls", r == 0, r)

if part("save"):
    r = T(
        """scene(); mark('hall',HT.x-130,330,HT.x+130,390); put1('BED'); run(2300); const S=()=>JSON.stringify([G.halls,G.digs,G.puts,G.ladders,G.prio,folk().map(c=>[c.name,Math.round(c.x),Math.round(c.fed)])]), a=S(); const ok1=saveGame(); loadGame('colony'); resize(); UI.build(); UI.modal=null; const b=S(); window.HT=baseOf(0); window.PL=G.players[0]; run(9000); return {ok1,same:a===b,st:G.halls[0].st,alive:folk().length};"""
    )
    ok("saved and loaded in the middle of the digging", r["ok1"] and r["same"] and r["st"] == "done" and r["alive"] == 6, r)
    r = T(
        """newGame('claim',{players:1,plus:true,seed:5}); resize(); UI.build(); UI.modal=null; return {colony:colony(),deep:deepMode(),plan:!!document.querySelector('.planb'),coin:document.querySelector('.coin').tagName};"""
    )
    ok("the Deep Claim knows nothing of all this", not r["colony"] and r["deep"] and not r["plan"] and r["coin"] == "SPAN", r)

g.close()
