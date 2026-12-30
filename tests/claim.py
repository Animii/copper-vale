"""Deep Claim: layers, unlocks, the blasting box, roofs and props, chutes, rails, the train, orders and the town."""

import sys

from pw import *

only = sys.argv[1:]
g = Game(390, 844, True, 3)
g.ev("""(()=>{ window.lab=(b)=>{UI.hud(true); const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;}; window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);};
 window.run=(n,x=0,y=0,f)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ if(f&&f(i)) break; for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.box=(a,b,c,d,m=AIR)=>{for(let y=b;y<d;y++) for(let x=a;x<c;x++) setM(x,y,m);};
 window.scene=(id='claim',seed=5)=>{ SET.plus=true; SET.players=1; UI.close(); demo=false; newGame(id,{players:1,plus:true,seed}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); window.PL=G.players[0]; window.HT=baseOf(0); G.time=0.35; for(const o of objs) if(o!==C&&D(o).kind!=='building') kill(o); objs=objs.filter(o=>!o.gone); };
 // a room of its own at any depth: floor at y, m all around
 window.room=(y,m=ROCK,w=200,h=60)=>{ const X=900; box(X-w-160,y-h-140,X+w+160,y+140,m); box(X-w,y-h,X+w,y); C.x=X; C.y=y; C.vx=C.vy=0; C.dir=1; C.inv=[]; C.sel=0; C.hp=100; setAct(C,'walk'); };
 window.tip=()=>{UI.hud(true); const e=document.querySelector('.tip'); return e.style.display==='none'?'':e.textContent;}; window.n=(id)=>objs.filter(o=>o.id===id&&!o.gone&&!o.cont).length;
 window.cells=()=>PL.menu.items.map(e=>e.n+(e.off?' [off]':'')); window.tab=(t)=>{[...document.querySelectorAll('.win .tabs button')].find(e=>e.textContent===t).click();}; window.hit=(t)=>{const k=PL.menu.items.findIndex(e=>e.n.includes(t)); if(k<0) return null; document.querySelectorAll('.win .cell')[k].click(); const f=document.querySelector('.win .inf'); return f?f.textContent:'';};
 window.home=()=>{ C.x=HT.x; C.y=HT.y; C.vx=0; setAct(C,'walk'); run(2); tapB('use'); }; window.out=()=>{ UI.closeMenu(PL,true); run(3); }; })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


def part(n):
    return not only or n in only


if part("map"):
    r = T(
        "const L=[]; for(const s of [1,2,3,4,5,6]){ scene('claim',s); const c={}; for(let i=0;i<N;i++) c[mat[i]]=(c[mat[i]]||0)+1; const lava=(()=>{let n=0; for(let x=0;x<W;x++) for(let y=1700;y<1830;y++) if(mat[x+y*W]===LAVA) n++; return n;})(); const all=(m)=>(c[m]||0)+(c[MIXOF[m]]||0)/2; L.push({iron:all(IRON),lode:c[LODE]||0,ore:all(ORE),crys:c[CRYS]||0,gas:c[GAS]||0,water:c[WATER]||0,lava,hut:!!HT,level:Math.abs(topY(500)-0)}); } return L;"
    )
    ok(
        "six maps: every layer has its ore and its obstacle",
        all(
            q["iron"] > 26000
            and q["lode"] > 20000
            and q["ore"] > 22000
            and q["crys"] > 9000
            and q["gas"] > 2500
            and q["water"] > 2500
            and q["lava"] > 8000
            and q["hut"]
            for q in r
        ),
        r,
    )
    r = T(
        "const S=[]; for(const id of ORDER.slice(0,-1)){ newGame(id,{players:1,plus:true,seed:id==='free'?7:0}); let h=0; for(let i=0;i<N;i+=7) h=(h*31+mat[i])|0; S.push(id+':'+G.seed+':'+h); } return S;"
    )
    print("   maps", r)
    r = T(
        "scene(); const L=[]; for(const y of [400,700,1000,1400,1700]){ C.x=900; C.y=y; box(880,y-30,920,y); run(22); L.push([G.deepest,tip().slice(0,24),document.querySelector('.who b').textContent]); } return L;"
    )
    ok(
        "a banner on every new layer, and the depth",
        [q[0] for q in r] == [0, 1, 2, 3, 4] and "Copper belt" in r[1][1] and "heat" in r[4][1] and "m deep" in r[4][2],
        r,
    )

if part("locks"):
    r = T(
        "scene(); give(C,'KIT'); UI.buildMenu(PL,C); const a=cells(); const m=hit('Foundry'); UI.closeMenu(PL); give(C,'ORE'); home(); tab('Stock'); hit('Put away copper'); const b=G.banner&&G.banner.t; out(); UI.buildMenu(PL,C); const c=cells(); UI.closeMenu(PL); return {a,m,b,c};"
    )
    ok(
        "the foundry waits for the first copper ore",
        any("Foundry" in q and "[off]" in q for q in r["a"])
        and "copper ore" in r["m"]
        and "foundry" in (r["b"] or "")
        and any("Foundry" in q and "[off]" not in q for q in r["c"])
        and not any("Tavern" in q for q in r["c"]),
        r,
    )
    r = T(
        "scene(); G.wealth[0]=200; home(); tab('Buy'); const a=cells(); const m=hit('Rails'); const w=G.wealth[0]; G.home.IRON=1; tab('Buy'); hit('Rails'); return {a,m,same:w,left:G.wealth[0],inv:C.inv.map(o=>o.id)};"
    )
    ok(
        "rails wait for iron, coal is not for sale yet",
        any("Rails" in q and "[off]" in q for q in r["a"])
        and not any(q.startswith("Coal") for q in r["a"])
        and len(r["a"]) > 15
        and "iron" in r["m"]
        and r["same"] == 200
        and r["left"] == 196
        and "RAIL" in r["inv"],
        r,
    )
    r = T(
        "scene('vale'); G.wealth[0]=200; home(); tab('Buy'); const a=cells(), t=[...document.querySelectorAll('.win .tabs button')].map(e=>e.textContent), h=document.querySelector('.win .hd b').textContent; out(); C.inv=[]; give(C,'KIT'); UI.buildMenu(PL,C); return {a,t,h,b:cells()};"
    )
    ok(
        "Copper Vale: no locks, no orders, but box and chute",
        not any("[off]" in q for q in r["a"] + r["b"])
        and "Orders" not in r["t"]
        and r["h"] == "Hut"
        and any("Blasting box" in q for q in r["a"])
        and any("chute" in q for q in r["a"])
        and not any("Rails" in q or "prop" in q for q in r["a"]),
        r,
    )
    r = T(
        "SET.plus=false; UI.close(); newGame('vale',{players:1,plus:false,seed:5}); resize(); UI.build(); UI.modal='t'; C=O(G.players[0].cur); PL=G.players[0]; HT=baseOf(0); G.wealth[0]=200; home(); tab('Buy'); return cells();"
    )
    ok("Classic: neither box nor chute", not any("Blasting" in q or "chute" in q or "Rails" in q for q in r), r)

if part("blast"):
    for m, name, out in (("ORE", "copper", "ORE"), ("GOLD", "gold", "GOLD")):
        r = T(
            """scene('vale'); room(640,%s,120,40); give(C,'PLUNGER'); const a=lab('item'); C.x=850; tapB('item'); run(12); const b=n('BOX'), L=[a]; const drill=(x,d,id)=>{ C.x=x; C.dir=d; C.inv=[]; C.sel=0; give(C,id); run(2); L.push(lab('item')); tapB('item'); run(60); };
          drill(1012,1,'FLINT'); drill(960,1,'FLINT'); drill(930,1,'TFLINT'); const t=(()=>{give(C,'FLINT'); const q=tip(); C.inv=[]; return q;})(); run(600); const wait=G.stats.blasts, w=objs.filter(o=>o.wire).length; C.x=gear.find(o=>o.id==='BOX').x; run(2); const u=lab('use'); const before=n('%s'); tapB('use'); run(90); const first=G.stats.blasts; run(160); return {L,b,t,wait,w,u,first,blasts:G.stats.blasts,got:n('%s')-before,hp:C.hp,msg:parts.filter(p=>p.k===4).map(p=>p.t),wave:G.stats.wave,big:G.wave,box:n('BOX')};"""
            % (m, out, out)
        )
        ok(
            f"three charges in {name}, one press",
            r["b"] == 1
            and r["wait"] == 0
            and r["w"] == 3
            and r["u"] == "Blast 3"
            and r["blasts"] == 3
            and r["got"] > 12
            and r["wave"] == 3
            and r["hp"] > 60,
            r,
        )
    r = T(
        """const one=(id,w)=>{ let s=0; for(let k=0;k<6;k++){ scene('vale',k+1); room(640,ORE,120,40); if(w){ C.x=800; give(C,'PLUNGER'); tapB('item'); run(12); C.inv=[]; } const L=w?[1012,1012,1012]:[1012]; [0,1,2].forEach((q)=>{ C.x=q===0?1012:q===1?900:960; C.y=640; setAct(C,'walk'); C.dir=1; C.inv=[]; give(C,id); run(2); tapB('item'); run(60); if(!w){ C.x=790; C.y=640; run(140); } }); if(w){ C.x=gear[0].x; C.y=640; run(2); tapB('use'); run(200);} s+=n('ORE'); } return s/6; }; return [one('FLINT',0),one('FLINT',1)];"""
    )
    ok("three at once bring more than one after the other", r[1] > r[0] * 1.15, r)
    r = T(
        "const L=[]; for(const w of [0,1]) for(const id of ['FLINT','TFLINT','DYNA']){ scene('vale'); room(640,ORE,120,40); if(w){ C.x=800; give(C,'PLUNGER'); tapB('item'); run(12); } C.x=900; C.inv=[]; give(C,id); run(2); tapB('item'); run(50); L.push([w,id,C.y,Math.round(C.hp),C.inv.length]); } return L;"
    )
    ok("drilling into the floor: you stay on top of it", all(q[2] == 640 and q[3] == 100 and q[4] == 0 for q in r), r)
    r = T(
        "scene('vale'); room(640,ORE,120,40); give(C,'PLUNGER'); tapB('item'); run(12); const a=lab('use'); C.x=gear[0].x; run(1); tapB('use'); return {a,box:n('BOX'),inv:C.inv.map(o=>o.id)};"
    )
    ok("an empty box comes along again", r["a"] == "Pick up box" and r["box"] == 0 and r["inv"] == ["PLUNGER"], r)
    r = T(
        "scene('vale'); room(640,ORE,120,40); give(C,'PLUNGER'); tapB('item'); run(12); give(C,'FLINT'); C.x=1012; run(2); tapB('item'); run(60); const w=objs.filter(o=>o.wire).length; const q=newCrew(0,1000,640); q.job='haul'; run(900); const w2=objs.filter(o=>o.wire&&!o.gone).length; saveGame(); loadGame('vale'); C=O(G.players[0].cur); UI.modal='t'; return {w,w2,w3:objs.filter(o=>o.wire).length,gear:gear.length};"
    )
    ok("nobody walks off with a wired charge, and it survives a save", r["w"] == r["w2"] == r["w3"] == 1 and r["gear"] == 1, r)
    r = T(
        "scene('vale'); room(640,ORE,120,40); const M=[930,960,1000].map(x=>{const q=newCrew(0,x,640); q.job='haul'; return q;}); C.x=850; give(C,'PLUNGER'); tapB('item'); run(12); C.inv=[]; for(const x of [1012,980,950]){ C.x=x; C.dir=1; give(C,'FLINT'); run(1); tapB('item'); run(50); } for(const q of M){q.x=1000;q.y=640;q.path=null;setAct(q,'walk');} C.x=gear[0].x; run(1); tapB('use'); run(200); return M.map(q=>[Math.round(q.hp),q.act]);"
    )
    ok("the crew runs from the wave", all(q[0] > 40 for q in r), r)
    g.ev(
        "(()=>{ scene('vale'); room(640,GOLD,120,46); C.x=880; give(C,'PLUNGER'); tapB('item'); run(12); C.inv=[]; for(const x of [1012,975,935]){ C.x=x; C.dir=1; give(C,'FLINT'); run(1); tapB('item'); run(50); } C.x=930; give(C,'FLINT'); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
    )
    g.p.wait_for_timeout(400)
    g.shot("claim_box")

if part("roof"):
    ROOM = "scene(); box(600,860,1200,1240,ROCK); box(850,1000,1000,1050); box(700,1020,850,1050); C.x=760; C.y=1050; setAct(C,'walk'); C.inv=[]; "
    r = T(
        ROOM
        + "roomBlasted(925,1030); const s=roofSpan(925,1030); let warn=0,fell=0; run(1700,0,0,(i)=>{ if(G.roofs[0]&&G.roofs[0].warn&&!warn) warn=i; if(!fell&&n('CHUNK')) fell=i; }); return {span:s,warn,fell,msg:G.stats.cracks,left:G.roofs.length};"
    )
    ok(
        "a wide room comes down, after a warning",
        r["span"]["w"] > 100 and r["warn"] > 300 and r["fell"] > r["warn"] + 400 and r["left"] == 0,
        r,
    )
    r = T(
        ROOM
        + "roomBlasted(925,1030); for(const x of [895,945]){ C.x=x; C.dir=1; C.inv=[]; give(C,'PROP'); run(2); window.b1=lab('item'); tapB('item'); run(14); } const p=n('POST'), s=roofSpan(925,1030); let fell=0; run(1700,0,0,()=>{ if(n('CHUNK')) fell=1; }); return {b:b1,p,s,fell,left:G.roofs.length,posts:n('POST')};"
    )
    ok(
        "two props hold it",
        r["b"] == "Set up" and r["p"] == 2 and r["s"]["w"] < 66 and not r["fell"] and r["left"] == 0 and r["posts"] == 2,
        r,
    )
    r = T(ROOM + "roomBlasted(775,1035); let fell=0; run(1700,0,0,()=>{ if(n('CHUNK')) fell=1; }); return {fell,left:G.roofs.length};")
    ok("a tunnel of normal height stays up", not r["fell"], r)
    r = T("scene(); box(600,560,1200,900,EARTH); box(850,700,1000,750); C.x=870; C.y=750; roomBlasted(925,730); return G.roofs.length;")
    ok("no falling roofs above the hard rock", r == 0, r)
    r = T(
        ROOM
        + "C.x=895; give(C,'PROP'); run(2); tapB('item'); run(14); const a=n('POST'); explode(905,1040,20); run(3); const b=n('POST'); return {a,b};"
    )
    ok("a blast takes the prop out", r["a"] == 1 and r["b"] == 0, r)
    r = T(
        ROOM
        + "C.x=895; give(C,'PROP'); run(2); tapB('item'); run(14); box(880,1050,930,1080); run(30); return {posts:n('POST'),props:n('PROP')};"
    )
    ok("no floor, no prop: it can be picked up again", r["posts"] == 0 and r["props"] == 1, r)
    g.ev(
        "(()=>{"
        + ROOM
        + " roomBlasted(925,1030); C.x=880; for(const x of [880]){ give(C,'PROP'); run(2); tapB('item'); run(14); } G.roofs[0].at=tick+500; C.x=915; give(C,'PROP'); run(40); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
    )
    g.p.wait_for_timeout(500)
    g.shot("claim_roof")

if part("chute"):
    CH = "scene('vale'); room(640,EARTH,200,40); box(900,600,1100,740); C.x=893; C.y=640; "
    r = T(
        CH
        + "for(let i=0;i<3;i++) give(C,'CHUTE'); run(2); const a=lab('item'); tapB('item'); const t=tip(), b=lab('item'); tapB('item'); run(14); const s=gear.find(o=>o.id==='SLIDE'); const v=spawn('LORRY',s.x2+6,740); for(let k=0;k<8;k++) spawn('ORE',860+k*4,638,{}); const used=3-invCount(C,'CHUTE'); C.x=790; run(700); return {a,t,b,used,s:[s.x,s.y,s.x2,s.y2],bag:v.bag,left:n('ORE')};"
    )
    ok(
        "ore slides from the upper floor into the lorry",
        r["a"] == "Lay" and r["b"] == "Build" and "lorry fits" in r["t"] and f"Uses {r['used']}" in r["t"] and r["bag"].get("ORE", 0) >= 7,
        r,
    )
    r = T(
        CH
        + "give(C,'CHUTE'); C.x=800; run(2); tapB('item'); const t=tip(), b=lab('item'); tapB('item'); tapB('dig'); return {t,b,left:invCount(C,'CHUTE'),s:PL.span};"
    )
    ok("no edge, no chute, nothing lost", "edge" in r["t"] and r["b"] == "" and r["left"] == 1 and r["s"] is None, r)
    g.ev(
        "(()=>{"
        + CH
        + " for(let i=0;i<3;i++) give(C,'CHUTE'); run(2); tapB('item'); tapB('item'); run(14); const s=gear[0]; spawn('LORRY',s.x2+6,740); for(let k=0;k<8;k++) spawn('ORE',860+k*4,638,{}); C.inv=[]; run(45); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
    )
    g.p.wait_for_timeout(300)
    g.shot("claim_chute")

if part("train"):
    # hut at 700, lift at 860, one deep floor to the right of the shaft
    TR = """scene(); G.home.IRON=1; box(560,HT.y-90,1250,HT.y,AIR); box(560,HT.y,1250,HT.y+30,EARTH); HT.y=HT.y; const E=spawn('ELEVATOR',860,HT.y,{con:100}); finishBuilding(E); box(844,HT.y,877,1000); window.K=O(E.case); const W2=spawn('WINDMILL',930,HT.y,{con:100}); G.wind=60; W2.store=900; connect(E.u,W2.u); run(3); G.wind=60;
      box(600,880,1300,1060,ROCK); box(844,850,877,1000); box(874,960,1200,1000); C.inv=[]; for(let i=0;i<8;i++) give(C,'RAIL'); C.x=742; C.y=HT.y; C.dir=1; setAct(C,'walk'); run(2); const log=[]; const lay=()=>{ log.push(lab('item')); tapB('item'); log.push(tip()); tapB('item'); run(12); }; lay(); const top=G.rails.length; C.x=884; C.y=1000; C.dir=1; setAct(C,'walk'); run(2); lay(); const all=G.rails.length; C.inv=[]; """
    r = T(TR + "return {log,top,all,k:[K.x,K.y],pow:E.pow};")
    ok(
        "rails: hut to lift, and along the deep floor",
        "lift" in r["log"][1] and "wall" in r["log"][3] and r["top"] > 12 and r["all"] > r["top"] + 45,
        r,
    )
    r = T(
        TR
        + """for(let k=0;k<14;k++) spawn(k%3?'IRON':'GOLD',1000+k*12,998,{}); const v=spawn('TRAIN',770,HT.y); C.x=758; C.y=HT.y; setAct(C,'walk'); run(2); const u=lab('use'); tapB('use'); const d=lab('dig'); tapB('dig'); const msg=C.msg; const seen={}; let at=0,deep=0; run(9000,0,0,(i)=>{ G.wind=60; const s=v.run?v.run.go:'stop'; seen[s]=(seen[s]||0)+1; if(v.y>900) deep=1; if(!at&&(G.home.IRON||0)>4) {at=i; return true;} }); return {u,d,msg,run:v.run,seen,at,deep,home:G.home,x:Math.round(v.x),y:Math.round(v.y),bag:v.bag,k:[K.y,K.goal],log:G.log.map(l=>l.t),stopb:(()=>{C.x=v.x;C.y=v.y;return lab('use');})()};"""
    )
    ok(
        "the train goes down, sweeps the floor, comes home and unloads",
        r["u"] == "Grab"
        and r["d"] == "Send off"
        and r["at"] > 0
        and r["deep"] == 1
        and r["home"]["IRON"] > 4
        and r["stopb"] == "Stop train",
        r,
    )
    r = T(
        TR
        + """const v=spawn('TRAIN',770,HT.y); C.x=758; C.y=HT.y; setAct(C,'walk'); run(2); tapB('use'); tapB('dig'); C.x=640; C.y=HT.y; let t=0; const m=newCrew(0,1100,1000); m.job='haul'; let trips=0; run(26000,0,0,(i)=>{ G.wind=60; if(i%900===0&&i<18000) for(let k=0;k<5;k++) spawn('IRON',1010+k*30,996,{}); }); return {home:G.home,run:v.run,trips:G.stats.hauled,left:n('IRON'),hauler:[Math.round(m.x),Math.round(m.y),m.inv.length],log:G.log.map(l=>l.t),x:v.x,y:v.y};"""
    )
    ok("it keeps going on its own, ten minutes long", r["run"] and r["home"]["IRON"] > 60, r)
    r = T(
        TR
        + "const v=spawn('TRAIN',560+30,HT.y); C.x=600-20; C.y=HT.y; setAct(C,'walk'); run(2); tapB('use'); tapB('dig'); const a=C.msg, r0=v.run; return {a,r0};"
    )
    ok("no rails: it says so", "rails" in (r["a"] or "") and not r["r0"], r)
    r = T(
        TR
        + """const v=spawn('TRAIN',770,HT.y); C.x=758; C.y=HT.y; run(2); tapB('use'); tapB('dig'); run(3000,0,0,()=>{G.wind=60; return v.run&&v.run.go==='idle';}); const a=[v.x,v.y,v.run&&v.run.go]; saveGame(); const okk=loadGame('claim'); C=O(G.players[0].cur); UI.modal='t'; const q=objs.find(o=>o.id==='TRAIN'); spawn('IRON',1000,996,{}); const r0=G.rails.length; run(5000,0,0,()=>{G.wind=60; return G.home.IRON>1;}); return {a,okk,rails:r0,home:G.home,go:q.run&&q.run.go};"""
    )
    ok("saved and loaded on the way: it goes on", r["okk"] and r["rails"] > 50 and r["home"]["IRON"] > 1, r)
    r = T(TR + "const n0=G.rails.length; box(1000,1000,1060,1020); run(40); const a=G.rails.length; return {n0,a};")
    ok("no ground, no rails", r["a"] <= r["n0"] - 8, r)
    g.ev(
        "(()=>{"
        + TR
        + " const v=spawn('TRAIN',1010,1000,{dir:1}); put(v.bag,'IRON',9); put(v.bag,'GOLD',6); for(let k=0;k<6;k++) spawn('IRON',1060+k*9,998,{}); C.x=960; C.y=1000; give(C,'RAIL'); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
    )
    g.p.wait_for_timeout(300)
    g.shot("claim_train")

if part("town"):
    r = T(
        "scene(); home(); const t=[...document.querySelectorAll('.win .tabs button')].map(e=>e.textContent), h=document.querySelector('.win .hd b').textContent, a=cells(); const o=G.orders.find(q=>!q.far), nm=DEF[o.id].name.toLowerCase(); put(HT.bag,o.id,2-(HT.bag[o.id]||0)); tab('Orders'); hit(o.n+' '+nm); const part=o.got; put(HT.bag,o.id,o.n); const w=G.wealth[0]; tab('Orders'); hit(o.n+' '+nm); const paid=G.wealth[0]-w; return {t,h,a,part,paid,pay:o.pay,deals:G.deals,town:G.town,orders:G.orders.length,houses:n('COTTAGE'),crew:n('CREW'),h2:document.querySelector('.win .hd b').textContent};"
    )
    ok(
        "an order in two goes, then a cottage and a miner",
        "Orders" in r["t"]
        and r["h"] == "Camp"
        and r["part"] == 2
        and r["paid"] == r["pay"]
        and r["town"] == 1
        and r["orders"] == 3
        and r["houses"] == 1
        and r["crew"] == 2
        and r["h2"] == "Hamlet",
        r,
    )
    r = T(
        "scene(); const L=[]; for(const k of ['COAL','ORE','SULF','IRON','CRYS','SUNG']) G.home[k]=5; const w0=G.wealth[0]; for(let i=0;i<10;i++){ const o=G.orders[0]; put(HT.bag,o.id,o.n); deliver(HT,o); L.push([G.town,G.orders.length]); } const H1=objs.filter(o=>D(o).town).map(o=>[o.id,Math.round(o.x),Math.round(o.y-HT.y)]); HT.bag={ORE:10}; const w=G.wealth[0]; sell(HT,'ORE',10); run(60); return {L,H1,price:G.wealth[0]-w,earned:G.wealth[0]-w0,goal:G.goals.map(g=>[g.t,g.f(),g.n])};"
    )
    ok("ten orders make a town", r["L"][-1] == [4, 3] and len(r["H1"]) == 4 and r["price"] == 40, r)
    g.p.wait_for_timeout(1300)  # the end screen of the run above
    g.ev(
        "(()=>{ scene(); G.goals=[]; for(const k of ['COAL','ORE','SULF','IRON','CRYS','SUNG']) G.home[k]=5; for(let i=0;i<10;i++){ const o=G.orders[0]; put(HT.bag,o.id,o.n); deliver(HT,o); } run(80); C.x=HT.x+60; run(2); snapCam(PL); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); UI.hud(true); })()"
    )
    g.p.wait_for_timeout(500)
    g.shot("claim_town")
    g.ev("(()=>{ scene(); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); home(); tab('Orders'); })()")
    g.p.wait_for_timeout(300)
    g.shot("claim_orders")
    g.ev("(()=>{ out(); G.deepest=2; UI.toggleMap(); })()")
    g.p.wait_for_timeout(300)
    g.shot("claim_map")
    g.ev("UI.toggleMap()")

if part("lift"):
    LF = "scene(); G.home.IRON=G.home.CRYS=50; const E=spawn('ELEVATOR',860,HT.y,{con:100}); finishBuilding(E); const K=O(E.case), W2=spawn('WINDMILL',960,HT.y,{con:100}); connect(E.u,W2.u); box(700,HT.y+20,1100,1960,ROCK); box(844,HT.y,877,1800); const on=PW=>{ W2.store=PW?900:0; if(!PW){ E.pow=0; G.lines=[]; } }; run(3); C.x=860; C.y=K.y; run(2); tapB('use'); let v=0; "
    r = T(
        LF
        + "const t0=tick; run(900,0,1,()=>{ on(1); v=Math.max(v,K.vy); return K.y>1780; }); const down=tick-t0, y=Math.round(K.y), off=Math.abs(C.y-K.y); run(20); const t1=tick; run(1200,0,-1,()=>{on(1); return K.y<=E.y+0.5;}); return {down,v,y,off,up:tick-t1,ey:Math.round(K.y-E.y),act:C.act,hp:C.hp,cy:C.y-K.y};"
    )
    ok(
        "1,500 down in the fast lift, and back up",
        r["down"] < 520 and r["v"] > 4 and r["off"] < 3 and r["up"] < 520 and r["ey"] == 0 and r["hp"] == 100 and abs(r["cy"]) < 3,
        r,
    )
    r = T(LF + "const t0=tick; run(2000,0,1,()=>{ on(0); return K.y>1780; }); return {down:tick-t0,pow:E.pow,msg:C.msg};")
    ok("without power it still gets there, by hand", r["down"] < 1400 and "crank" in (r["msg"] or ""), r)
    r = T(
        LF
        + "C.tgt=0; setAct(C,'walk'); C.x=HT.x; C.y=HT.y; K.goal=1650; run(700,0,0,()=>{on(1); return !K.goal;}); return {y:K.y,goal:K.goal};"
    )
    ok("called down to 1,650 it stops there", abs(r["y"] - 1650) < 1, r)
    r = T(
        "const L=[]; for(const [id,pw] of [['claim',0],['claim',1],['vale',0],['vale',1]]){ scene(id); G.home={}; const E=spawn('ELEVATOR',820,topY(820),{con:100}); finishBuilding(E); const K=O(E.case), W2=spawn('WINDMILL',910,topY(910),{con:100}); if(pw) connect(E.u,W2.u); else G.lines=[]; box(790,E.y+1,850,E.y+160,EARTH); layBed(E); run(3); C.x=820; C.y=K.y; run(2); tapB('use'); run(500,0,1,()=>{W2.store=pw?900:0; return K.y>E.y+130;}); let left=0; for(let y=Math.ceil(E.y);y<K.y;y++) for(let x=-14;x<15;x++) if(solid(820+x,y)) left++; L.push([id,pw,Math.round(K.y-E.y),left,C.msg]); } return L;"
    )
    r2 = T(
        "scene(); G.gaps=null; G.goals=G.S.goals(); const E=spawn('ELEVATOR',860,HT.y,{con:100}); finishBuilding(E); const K=O(E.case), W2=spawn('WINDMILL',960,HT.y,{con:100}); connect(E.u,W2.u); box(844,HT.y,877,1900); const L=[]; run(3); C.x=860; C.y=K.y; run(2); tapB('use'); const go=()=>{ run(900,0,1,()=>{W2.store=900; return false;}); L.push([Math.round(K.y),C.msg,G.banner&&G.banner.t]); }; go(); homeGot(HT,'IRON',9); go(); homeGot(HT,'IRON',1); L.push(G.banner.t); go(); homeGot(HT,'CRYS',8); L.push(G.banner.t); go(); return L;"
    )
    ok(
        "a claim from before the gaps: the cable ends where it should, and gets longer",
        r2[0][0] in (1009, 1010)
        and "iron" in r2[0][1]
        and r2[1][0] < 1011
        and "(9)" in r2[1][1]
        and "longer cable" in r2[2]
        and 1348 < r2[3][0] < 1351
        and "crystal" in r2[3][1]
        and "bottom" in r2[4]
        and r2[5][0] > 1880,
        r2,
    )
    ok(
        "the cage leaves an open shaft, by hand too",
        all(q[3] == 0 for q in r) and r[0][2] > 100 and r[1][2] > 120 and r[2][2] < 3 and "not dig" in (r[2][4] or "") and r[3][2] > 120,
        r,
    )
if part("call"):
    CL = "scene(); const E=spawn('ELEVATOR',860,HT.y,{con:100}); finishBuilding(E); const K=O(E.case), W2=spawn('WINDMILL',960,HT.y,{con:100}); connect(E.u,W2.u); const pw=()=>{W2.store=900;}, F=700; box(700,HT.y+20,1100,F+90,ROCK); box(844,HT.y,877,F-6); box(740,F-40,850,F); box(845,F-6,876,F,EARTH); run(3,0,0,pw); C.x=838; C.y=F; C.vx=0; C.inv=[]; setAct(C,'walk'); run(4,0,0,pw); const L=[lab('use')]; "
    r = T(
        CL
        + "tapB('use'); run(900,0,0,()=>{pw(); return K.y>HT.y+20&&!K.goal;}); L.push(K.y-F); run(50,1,0,()=>{pw(); return Math.abs(C.x-K.x)<4;}); run(4,0,0,pw); L.push(C.y-K.y,lab('use')); return L;"
    )
    ok(
        "a cage called to a gallery a bit lower digs the last bit and can be boarded",
        r[0] == "Call lift" and abs(r[1]) < 1.6 and abs(r[2]) < 1 and r[3] == "Drive lift",
        r,
    )
    r = T(
        CL
        + "box(845,F-6,876,F,ORE); tapB('use'); run(900,0,0,()=>{pw(); return K.y>HT.y+20&&!K.goal;}); L.push(K.y-F,parts.filter(q=>q.k===4).map(q=>q.t).join()); run(50,1,0,()=>{pw(); return Math.abs(C.x-K.x)<4;}); run(4,0,0,pw); L.push(C.y-K.y,lab('use')); return L;"
    )
    ok(
        "ore there: it stops above it, says why, and one step up is enough",
        -8 < r[1] < -4 and "in the way" in r[2] and abs(r[3]) < 1 and r[4] == "Drive lift",
        r,
    )
    r = T(
        CL
        + "box(845,F-40,876,F,ROCK); box(845,F-40,850,F); tapB('use'); L.push(C.msg); run(900,0,0,()=>{pw(); return K.y>HT.y+20&&!K.goal;}); L.push(K.y-F); C.x=822; run(60,0,0,pw); L.push(lab('use'),!!K.tail); return L;"
    )
    ok("shaft ends 40 px up: the cage comes that far, and the miner says so", "as far as" in r[1] and -44 < r[2] < -36 and r[4], r)
    r = T(
        CL
        + "C.x=K.x; C.y=K.y=F-6; box(845,F-6,876,F+40,EARTH); box(872,F-6,876,F+40,GOLD); give(C,'TFLINT'); run(3,0,0,pw); L.push(lab('item')); run(3,0,1,pw); L.push(lab('item')); const g=()=>{let n=0; for(let y=F-6;y<F+40;y++) for(let x=872;x<876;x++) if(matAt(x,y)===GOLD) n++; return n;}, a=g(); RAW[0].hit.item=1; run(1,0,1,pw); run(60,0,0,pw); K.y=HT.y; C.y=HT.y; run(160,0,0,pw); L.push(a,g()); return L;"
    )
    ok("gold at the edge under the cage can be drilled from the middle", r[2] == "Drill in" and r[4] < r[3] - 60, r)
    rb = T(
        "scene('vale'); room(640,ORE,120,40); give(C,'PLUNGER'); C.x=850; tapB('item'); run(12); C.x=785; C.dir=-1; give(C,'FLINT'); give(C,'FLINT'); C.sel=0; run(2); tapB('item'); run(60); const b=gear.find(o=>o.id==='BOX'), L=[Math.round(b.x),wired(b).length]; C.x=b.x; C.inv=[]; run(2); L.push(lab('use'),tip()); return L;"
    )
    r2 = T(
        "scene('vale'); room(640,ORE,120,40); give(C,'PLUNGER'); C.x=800; C.dir=-1; tapB('item'); run(12); C.x=785; C.dir=-1; give(C,'FLINT'); C.sel=0; run(2); tapB('item'); run(60); const b=gear.find(o=>o.id==='BOX'), L=[wired(b).length]; C.x=b.x; C.inv=[]; run(2); L.push(lab('use'),tip()); run(2,0,1); L.push(lab('use')); RAW[0].hit.use=1; run(1,0,1); run(2); L.push(n('BOX'),C.inv.map(o=>o.id).join()); C.x=960; run(2); tapB('item'); run(12); const b2=gear.find(o=>o.id==='BOX'); L.push(C.msg,wired(b2).length); C.x=b2.x; run(2); L.push(lab('use'),tip()); const hp=C.hp; tapB('use'); run(200); L.push(C.hp===hp,objs.filter(o=>o.id==='ORE').length); return L;"
    )
    RP = (
        CL
        + "box(700,F-60,1100,F+90,ROCK); box(844,HT.y,877,F-39); box(835,F-39,890,F); box(873,F-40,890,F-36,ROCK); C.x=880; C.y=F; run(3,0,0,pw); const M=()=>[C.act,Math.round(C.x-K.x),Math.round(C.y-K.y)]; L.length=0; L.push(lab('use')); C.x=868; run(2,0,0,pw); tapB('use'); run(900,0,0,()=>{pw(); return K.y>HT.y+20&&!K.goal;}); run(14,0,0,pw); L.push(Math.round(K.y-F),lab('use'),!!K.tail); "
    )
    r = T(
        RP
        + "tapB('use'); run(8,0,0,pw); L.push(C.act,lab('use')); run(200,0,0,()=>{pw(); return C.act==='walk';}); L.push(M(),lab('use')); tapB('use'); const y=C.y; run(120,0,-1,pw); L.push(C.y<y-60); return L;"
    )
    ok(
        "a rope hangs from the cage: up out of the pit and home",
        -45 < r[1] < -38
        and r[2] == "Climb rope"
        and r[4] == "winch"
        and r[5] == "Let go"
        and r[6][0] == "walk"
        and r[6][2] == 0
        and r[7] == "Drive lift"
        and r[8],
        r,
    )
    r = T(
        CL
        + "box(700,F-60,1100,F+190,ROCK); box(844,HT.y,877,F-39); box(866,F-75,1000,F+100); for(let i=0;i<40;i++) box(866,F+20+i,876+i*2,F+21+i,ROCK); K.y=F-40; C.x=894; C.y=F+28; setAct(C,'walk'); run(20,0,0,pw); L.length=0; L.push(K.tail,[C.x-K.x,C.y-F],lab('use')); const hp=C.hp; tapB('use'); run(260,0,0,()=>{pw(); return C.act==='walk';}); L.push([C.act,C.x-K.x,C.y-K.y],hp-C.hp); return L;"
    )
    ok(
        "a rope over a slope: it can be grabbed from the side, over the edge of the shaft",
        r[0] and r[2] == "Climb rope" and r[3][0] == "walk" and abs(r[3][2]) < 1 and r[4] == 0,
        r,
    )
    BN = (
        CL
        + "box(700,F-60,1100,F+190,ROCK); box(844,HT.y,877,F-39); box(866,F-75,905,F+10); box(866,F-14,960,F+10); box(935,F-14,960,F+90); box(935,F+60,1010,F+90); K.y=HT.y; "
    )
    r = T(
        BN
        + "C.x=940; C.y=F+90; setAct(C,'walk'); run(4,0,0,pw); L.length=0; L.push(lab('use')); tapB('use'); run(900,0,0,()=>{pw(); return K.y>HT.y+20&&!K.goal;}); run(26,0,0,pw); L.push(Math.round(K.y-F),lab('use'),K.tail.p.length,ropeLen(K.tail.p)); const hp=C.hp; tapB('use'); let bad=0; run(500,0,0,()=>{pw(); if(C.act==='winch'&&!bodyFree(C.x,C.y)) bad++; return C.act==='walk';}); L.push(C.act,C.y-K.y,hp-C.hp,bad); return L;"
    )
    ok(
        "called from a pit round the corner: the rope bends over the edges and he climbs out",
        r[0] == "Call lift" and r[2] == "Climb rope" and r[3] > 3 and r[5] == "walk" and abs(r[6]) < 1 and r[7] == 0 and r[8] < 8,
        r,
    )
    r = T(
        BN
        + "C.x=962; C.y=F+90; setAct(C,'walk'); run(4,0,0,pw); L.length=0; K.y=F-40; run(40,0,0,pw); L.push(K.tail.p.length,lab('use')); box(925,F-20,965,F+20,ROCK); run(40,0,0,pw); L.push(K.tail&&K.tail.p.length,lab('use')); return L;"
    )
    ok("no way through: no rope there", r[0] > 3 and r[1] == "Climb rope" and r[2] < 3 and r[3] != "Climb rope", r)
    r = T(
        BN
        + "box(935,F+40,1010,F+90,WATER); C.x=945; C.y=F+60; setAct(C,'swim'); const rec=()=>{pw(); C.air=100;}; run(30,0,0,rec); L.length=0; L.push(C.act,lab('use')); tapB('use'); run(900,0,0,()=>{rec(); return lab('use')==='Climb rope';}); L.push(lab('use'),Math.round(K.y-F)); tapB('use'); run(500,0,0,()=>{pw(); return C.act==='walk';}); L.push(C.act,C.y-K.y); return L;"
    )
    ok("called and climbed out of the water, too", r[:3] == ["swim", "Call lift", "Climb rope"] and r[4] == "walk" and abs(r[5]) < 1, r)
    r = T(
        RP
        + "tapB('use'); run(10,0,0,pw); tapB('use'); run(30,0,0,pw); L.push(M()); const J=JSON.stringify(K.tail); UI.modal=null; saveGame(); loadGame(); UI.modal='t'; C=O(G.players[0].cur); PL=G.players[0]; const k2=objs.find(o=>o.id==='CASE'); run(14); L.push(!!k2.tail); k2.goal=k2.y-80; run(3); L.push(!!k2.tail); run(200); L.push(!!k2.tail); return L;"
    )
    ok("let go, saved and loaded, gone when the cage leaves", r[4][0] == "walk" and r[4][2] > 38 and r[5:] == [True, False, False], r)
    r3 = T(
        "scene('vale'); room(640,ORE,120,40); give(C,'PLUNGER'); C.x=850; tapB('item'); run(12); box(785,700,900,740); C.x=790; C.y=740; C.dir=-1; C.inv=[]; give(C,'FLINT'); run(2); L=[lab('item')]; tapB('item'); run(50); const o=objs.find(o=>o.id==='FLINT'); L.push(!!o&&!o.wire&&o.fuse>0); return L;".replace(
            "L=[", "const L=["
        )
    )
    ok("a box one level up does not hold back a charge down here", r3 == ["Drill in", True], r3)
    ok(
        "box too close: a warning, it can be moved, the charges stay wired",
        "very close" not in rb[3]
        and r2[0] == 1
        and r2[1] == "Blast 1"
        and "very close" in r2[2]
        and r2[3] == "Pick up box"
        and r2[4] == 0
        and r2[5] == "PLUNGER"
        and "wired again" in r2[6]
        and r2[7] == 1
        and r2[8] == "Blast 1"
        and r2[9] == ""
        and r2[10]
        and r2[11] > 3,
        [rb, r2],
    )
g.close()
