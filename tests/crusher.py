"""Rubble and gravel: rock with metal in it, the crusher and everything that feeds it, holes filled and ramps poured."""

import sys

from pw import *

sys.stdout.reconfigure(encoding="utf-8")
only = sys.argv[1:]
g = Game(390, 844, True, 3)
g.ev("""(()=>{ window.run=(n,x=0,y=0,f)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ if(f&&f(i)) break; for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.box=(a,b,c,d,m=AIR)=>{ for(let y=b;y<d;y++) for(let x=a;x<c;x++) setM(x,y,m); };
 window.lab=(b)=>{UI.hud(true); const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;}; window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);};
 window.scene=(id='claim',seed=5,plus=true)=>{ SET.plus=plus; SET.players=1; UI.close(); demo=false; newGame(id,{players:1,plus,seed}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); window.PL=G.players[0]; window.HT=baseOf(0); G.time=.35; window.CR=objs.filter(c=>c.id==='CREW'&&c!==C); CR.forEach(c=>c.job='none'); };
 window.at=(x,y)=>{C.x=x;C.y=y;C.vx=C.vy=0;C.tgt=0;C.inside=0;C.inv=[];C.sel=0;C.hp=100;C.dir=1;setAct(C,'walk');};
 // a hall in solid rock with its floor at FL, and a crusher in the middle of it
 window.FL=1000; window.X0=900;
 window.hall=(o={})=>{ scene(); for(const q of objs) if(q!==C&&D(q).kind!=='building'&&!CR.includes(q)) kill(q); box(X0-420,FL-200,X0+420,FL+120,ROCK); box(X0-330,FL-110,X0+330,FL); at(X0-90,FL); window.K=spawn('CRUSHER',X0,FL,{con:100}); if(o.pow!==false){ const w=spawn('STEAM',X0+280,FL,{con:100}); w.bag={COAL:40}; connect(w.u,K.u); } run(3); };
 window.count=(m)=>{ let n=0; for(let i=0;i<N;i++) if(mat[i]===m) n++; return n; };
 window.loose=(id)=>objs.filter(o=>o.id===id&&!o.gone&&!o.cont).length;
 window.cells=()=>PL.menu.items.map(e=>e.n+(e.off?' [off]':'')); window.hit=(t)=>{ const k=PL.menu.items.findIndex(e=>e.n.includes(t)); if(k<0) return false; document.querySelectorAll('.win .cell')[k].click(); return true; };
 window.foot=()=>PL.menu.foot(); })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


def part(n):
    return not only or n in only


if part("map"):
    for seed in range(1, 7):
        r = T(f"""scene('claim',{seed}); const heart=G.lodes.filter(l=>l.mix).map(l=>{{ let p=0,q=0; for(let y=l.y-l.ry*2;y<l.y+l.ry*2;y++) for(let x=l.x-l.rx*2;x<l.x+l.rx*2;x++) {{ const m=matAt(x,y); if(m===l.m) p++; else if(m===MIXOF[l.m]) q++; }} return [MATNAME[l.m],p,q,l.n]; }});
          let high=0, shaft=0, gaps=0, start=0; for(let y=0;y<H;y++) for(let x=0;x<W;x++) {{ const m=mat[x+y*W]; if(PURE[m]) {{ if(y<545) high++; if(Math.abs(x-809)<16&&y<880) shaft++; if(G.gaps.some(q=>Math.abs(x-q.x)<17&&y>q.y-60&&y<q.y+300)) gaps++; }} if((m===ORE||m===GOLD)&&Math.abs(x-809)<200&&y<880) start++; }}
          return {{heart,high,shaft,gaps,start}}""")
        ok(
            f"map {seed}: a wide ring of mixed rock around a pure heart",
            len(r["heart"]) == 6 and all(p > 1500 and q > p * 2 and n > 60 for _, p, q, n in r["heart"]),
            r["heart"],
        )
        ok(
            f"map {seed}: none of it in the topsoil, the first shaft or below a gap, and clean ore close by",
            r["high"] == r["shaft"] == r["gaps"] == 0 and r["start"] > 1500,
            r,
        )
    r = T(
        "const L=[]; for(const id of ORDER.filter(q=>q!=='claim')) { scene(id,3,true); L.push([id,MIXED.reduce((n,m)=>n+count(m),0)+count(GRAVEL),!!G.mix,offered('CRUSHER')]); } return L;"
    )
    ok("every other map stays as it was", len(r) > 6 and all(q[1:] == [0, False, False] for q in r), r)

if part("rock"):
    r = T(
        "hall(); box(X0-330,FL-110,X0+330,FL,MIXI); kill(K); const a=digCircle(X0,FL-50,10,C).stop, before=count(MIXI); explode(X0,FL-50,26); return {pick:a===MIXI,cells:before-count(MIXI),rub:loose('RUBI'),iron:loose('IRON'),rock:loose('ROCK')};"
    )
    ok(
        "a pick does not get into mixed rock, a blast makes rubble of it",
        r["pick"] and abs(r["rub"] - r["cells"] / 90) <= 1.5 and r["iron"] == r["rock"] == 0,
        r,
    )
    r = T(
        "scene(); at(809,topY(809)); give(C,'KIT'); PL.place='ELEVATOR'; UI.place(PL,C); const e=objs[objs.length-1]; e.got={...D(e).comp}; finishBuilding(e); const k=O(e.case); box(780,e.y+30,840,e.y+60,MIXC); const w=spawn('STEAM',620,topY(620)); w.bag={COAL:40}; connect(w.u,e.u); const note1=shaftNote(809,e.y); at(809,k.y); run(2); tapB('use'); for(let i=0;i<4;i++) { run(300,0,1); if(C.act!=='push') { run(40); tapB('use'); } } return [round(k.y-e.y),note1];"
    )
    ok("a lift grinds through mixed rock as it does through rock", r[0] > 70 and "Copper rock" not in r[1], r)
    r = T(
        "return Object.keys(RUBBLE).map(k=>[k,2*DEF[k].value,DEF[RUBBLE[k]].value,2*round(DEF[k].value*1.2),round(DEF[RUBBLE[k]].value*1.2)]);"
    )
    ok("crushing always pays better than selling the rubble", all(a < b and c < d for _, a, b, c, d in r), r)

if part("crusher"):
    r = T(
        "hall(); at(K.x+D(K).door,FL); for(let i=0;i<3;i++) give(C,'RUBC'); run(2); const t=lab('throw'); tapB('throw'); const one=K.bag.RUBC; run(2); tapB('use'); run(3); const f=foot(), none=C.inv.length; run(400); const ore=loose('ORE'); return {t,one,none,f,ore,gravel:K.bag.GRAVEL,left:rubbleIn(K.bag),n:G.stats.crushed,rows:cells()};"
    )
    ok(
        "by hand: put one in at the door, go in with the rest. Three lumps make two ore and one gravel",
        r["t"] == "Put in"
        and r["one"] == 1
        and r["none"] == 0
        and "rubble inside" in r["f"]
        and r["ore"] == 2
        and r["gravel"] == 1
        and r["left"] == 0
        and r["n"] == 3,
        r,
    )
    r = T("hall({pow:false}); K.bag.RUBI=6; at(K.x+D(K).door,FL); tapB('use'); run(300); return [foot(),K.bag.RUBI,loose('IRON'),K.busy];")
    ok("without power it says so and waits", "No power" in r[0] and r[1] == 6 and r[2] == 0 and r[3] == 1, r)
    r = T(
        "hall(); spawn('SLIDE',X0-160,FL-100,{x2:X0-14,y2:FL-72}); sortGear(); for(let i=0;i<6;i++) spawn('RUBG',X0-165-i*4,FL-101); box(X0-200,FL-99,X0-158,FL-95,ROCK); run(700); return [G.stats.crushed,loose('RUBG'),loose('GOLD')];"
    )
    ok("a chute drops rubble in from above", r[0] == 6 and r[1] == 0 and r[2] >= 3, r)
    r = T(
        "hall(); for(let i=0;i<4;i++) spawn('RUBC',X0-20+i*8,FL-90); run(200); const a=G.stats.crushed; hall(); window.V=spawn('LORRY',X0+60,FL); V.bag={RUBI:20,COAL:3}; run(1100); return [a,G.stats.crushed,V.bag,K.bag.GRAVEL,loose('IRON')];"
    )
    ok(
        "thrown in from above, or taken from a lorry beside it, which keeps the rest",
        r[0] == 4 and r[1] == 20 and r[2] == {"COAL": 3} and r[3] == 10 and r[4] >= 10,
        r,
    )
    r = T(
        "hall(); window.DP=spawn('DEPOT',X0-100,FL,{con:100}); DP.bag={RUBI:30,CRYS:2}; const ids=[sendsUp(DP).includes('RUBI'),sendsUp(DP).includes('IRON')]; run(1300); const inDepot={...DP.bag}; kill(DP); const h=spawn('HUT',X0-100,FL,{con:100}); h.bag={RUBG:10}; const e0=G.stats.sold.GOLD||0; run(500); return [ids,inDepot,(G.stats.sold.GOLD||0)-e0,h.bag,loose('IRON')+loose('GOLD')];"
    )
    ok(
        "a depot or a hut close by hands over its rubble and gets the ore",
        r[0] == [False, True]
        and r[1].get("IRON") == 15
        and r[1]["CRYS"] == 2
        and "RUBI" not in r[1]
        and r[2] >= 5
        and "RUBG" not in r[3]
        and r[4] == 0,
        r,
    )
    r = T(
        "hall(); K.bag.RUBC=60; spawn('RUBC',X0,FL-90); run(4); const full=rubbleIn(K.bag); K.bag.GRAVEL=HEAPS; run(3000); return [full,K.bag.GRAVEL,HEAPS,rubbleIn(K.bag)];"
    )
    ok("full is full, and too much gravel does not stop it", r[0] == 60 and r[1] == r[2] and r[3] == 0, r)
    r = T(
        "hall(); let gold=0; for(let i=0;i<4000;i++) { breakLump(K,'RUBC'); K.bag.GRAVEL=0; } gold=loose('GOLD'); const ore=loose('ORE'); for(const o of objs) if(o.id==='ORE'||o.id==='GOLD') kill(o); return [gold,ore];"
    )
    ok("half of the rubble is metal, with a nugget now and then", 70 < r[0] < 180 and r[1] == 2000, r)

if part("gravel"):
    r = T(
        "hall(); kill(K); at(X0-60,FL); give(C,'GRAVEL'); run(2); const t=lab('item'); tapB('item'); run(150); const n=count(GRAVEL); let h=0,w=0; for(let x=X0-200;x<X0+100;x++) { let k=0; while(matAt(x,FL-1-k)===GRAVEL) k++; if(k) w++; h=Math.max(h,k); } return {t,n,h,w,inv:C.inv.length};"
    )
    ok(
        "poured out by hand it makes a flat heap",
        r["t"] == "Pour" and r["n"] == 150 and r["inv"] == 0 and r["w"] > r["h"] * 3,
        r,
    )
    r = T(
        "hall(); kill(K); at(X0-300,FL); for(let i=0;i<30;i++) { run(300,0,0,()=>!solid(X0,FL-50)); pour(X0,FL-52,0); run(12); } run(600); const n=count(GRAVEL), top=[]; for(let x=X0-200;x<X0+200;x++) { let k=0; while(matAt(x,FL-1-k)===GRAVEL) k++; top.push(k); } let steep=0; for(let i=8;i<top.length;i++) steep=Math.max(steep,Math.abs(top[i]-top[i-8])/8); const V=spawn('LORRY',X0-190,FL); at(X0-190,FL); run(5); grab(C,V); const h=Math.max(...top); let hi=0; run(900,1,0,()=>{ hi=Math.max(hi,FL-V.y); return V.x>X0+170; }); return {n,h,steep,x:round(V.x-X0),hi:round(hi)};"
    )
    ok(
        "a big heap settles on a slope a lorry climbs, and comes down again on the far side",
        r["n"] > 4400 and r["h"] > 40 and r["steep"] <= 0.63 and r["x"] > 170 and r["hi"] > r["h"] - 8,
        r,
    )
    r = T(
        "hall(); kill(K); box(X0-20,FL,X0+30,FL+40); const V=spawn('LORRY',X0-45,FL); V.bag={GRAVEL:20,ORE:2}; at(V.x-6,FL); run(5); grab(C,V); run(1); tapB('item'); const L=cells(); const did=hit('Tip out'); run(900); let floor=0; for(let x=X0-18;x<X0+28;x++) if(solid(x,FL+3)) floor++; const left={...V.bag}; let x=0; run(900,1,0,()=>{ if(C.act==='walk'&&abs(C.x-V.x)>20) at(V.x-8,V.y-4); if(C.act==='walk'&&V.y-C.y<14) grab(C,V); return V.x>X0+60; }); return {L,did,floor,left,x:round(V.x-X0),y:round(V.y-FL),tip:V.tip,n:count(GRAVEL)};"
    )
    ok(
        "a lorry tips its gravel into a pit and drives over it",
        "Tip out the gravel" in r["L"] and r["did"] and r["floor"] >= 42 and r["x"] > 60 and r["left"].get("ORE") == 2,
        r,
    )
    for roof in (20, 28):
        r = T(
            f"hall(); kill(K); box(X0-330,FL-110,X0+330,FL-{roof},ROCK); at(X0-320,FL); const V=spawn('LORRY',X0,FL); V.bag={{GRAVEL:30}}; startTip(V,1,0); let hang=0; const look=()=>{{ let n=0; for(let x=X0-330;x<X0+330;x++) for(let y=FL-{roof};y<FL-8;y++) if(matAt(x,y)===GRAVEL&&[1,2,3,4,5,6].every(k=>matAt(x,y+k)===AIR)) n++; hang=max(hang,n); }}; run(1500,0,0,look); for(let i=0;i<4;i++) pour(X0-150,FL-12,0); run(600,0,0,look); return [count(GRAVEL),(34-(V.bag.GRAVEL||0))*150,drops.length,hang];"
        )
        ok(f"under a roof {roof} pixels high the heap grows to the sides and no gravel is lost", r[0] == r[1] > 1000 and r[2] == 0, r)
        ok("and none of it hangs in the air, but for the lump that falls off the lorry", r[3] < 20, r[3])
    r = T(
        "hall(); kill(K); box(X0-20,FL,X0+16,FL+40); const V=spawn('LORRY',X0-36,FL); V.bag={GRAVEL:40}; at(V.x-6,FL); run(5); grab(C,V); run(1); tapB('item'); const L=cells(); hit('Fill the hole'); run(900); const left=V.bag.GRAVEL, tip=V.tip; let bump=0; for(let x=X0-20;x<X0+60;x++) bump=Math.max(bump,FL-topY(x,FL-60)); C.dir=1; if(C.act!=='push') { at(V.x-6,V.y); grab(C,V); } tapB('item'); return {L,left,tip,bump,again:cells()};"
    )
    ok(
        "filling a hole stops by itself when the floor is level",
        "Fill the hole to the right" in r["L"]
        and r["tip"] == 0
        and 24 <= r["left"] <= 33
        and r["bump"] <= 9
        and not any("Fill" in q for q in r["again"]),
        r,
    )
    r = T(
        "hall(); kill(K); const e=spawn('ELEVATOR',X0,FL,{con:100}); finishBuilding(e); const k=O(e.case); box(X0-15,FL,X0+16,FL+90); k.y=FL+80; const V=spawn('LORRY',X0-40,FL); return [!!holeAhead(V,1),e.gone||false];"
    )
    ok("nobody is offered to fill in a lift shaft", r == [False, False], r)
    r = T(
        "hall(); K.bag.GRAVEL=30; const V=spawn('LORRY',X0+50,FL); at(V.x+4,FL); run(5); grab(C,V); run(1); tapB('item'); const a=hit('Load gravel'), b={...V.bag}, left=K.bag.GRAVEL||0; UI.closeMenu(PL); C.tgt=0; K.bag.GRAVEL=6; at(K.x+D(K).door,FL); run(2); tapB('use'); run(2); const L=cells(); hit('Take gravel'); return {a,b,left,L,inv:C.inv.map(o=>o.id),k:K.bag.GRAVEL};"
    )
    ok(
        "gravel is loaded at the crusher, onto the lorry or into the pack",
        r["a"] and r["b"] == {"GRAVEL": 30} and r["left"] == 0 and r["inv"] == ["GRAVEL"] and r["k"] == 5 and len(r["L"]) == 2,
        r,
    )
    r = T(
        "hall(); kill(K); spawn('GRAVEL',X0,FL-60,{vx:1}); run(200); const heap=count(GRAVEL), lump=loose('GRAVEL'); at(X0-30,FL); C.in.dig=1; for(let i=0;i<200;i++){ RAW[0].down.dig=1; run(1,1,0); } RAW[0].down.dig=0; const dug=count(GRAVEL); box(X0-20,FL-30,X0+20,FL,WATER); pour(X0,FL-60,0); run(200); let deep=0; for(let x=X0-60;x<X0+60;x++) if(matAt(x,FL-1)===GRAVEL) deep++; return [heap,lump,dug,deep];"
    )
    ok("a dropped lump becomes a heap, a pick clears it away, and in water it sinks", r[0] == 150 and r[1] == 0 and r[3] > 5, r)

if part("crew"):
    r = T(
        "hall(); for(let i=0;i<8;i++) spawn('RUBI',X0-220-i*9,FL-1); const c=CR[0]; c.x=X0-200; c.y=FL; c.job='haul'; c.inv=[]; setAct(c,'walk'); const t0=tick; run(4000,0,0,()=>{ for(const o of objs) if(o.id==='IRON') kill(o); return (G.stats.crushed||0)>=8; }); return [G.stats.crushed,tick-t0,loose('RUBI'),round(c.hp)];"
    )
    ok("a hauler carries rubble to the crusher first", r[0] == 8 and r[2] == 0, r)
    r = T("hall({pow:false}); const c=CR[0]; c.x=X0-200; c.y=FL; c.inv=[]; give(c,'RUBI'); return [toCrusher(c)];")
    ok("nobody brings any to one that has no power", r == [False], r)

if part("save"):
    r = T(
        "hall(); K.bag={RUBC:5,GRAVEL:7}; run(50); pour(X0-150,FL-50,0); run(200); const V=spawn('LORRY',X0+200,FL); V.bag={GRAVEL:9}; const before=[count(GRAVEL),count(MIXC),count(MIXG),K.bag,K.odd]; const s=saveGame(); const good=loadGame('claim'); UI.modal='t'; const k=objs.find(o=>o.id==='CRUSHER'); window.C=O(G.players[0].cur); window.PL=G.players[0]; const after=[count(GRAVEL),count(MIXC),count(MIXG),k.bag,k.odd]; run(300); return {s,good,before:JSON.stringify(before),after:JSON.stringify(after),n:rubbleIn(k.bag),pow:k.pow,mix:G.mix};"
    )
    ok(
        "a saved mine comes back with its rubble, gravel and mixed rock, and goes on working",
        r["s"] and r["good"] and r["before"] == r["after"] and r["n"] == 0 and r["mix"] == 1,
        r,
    )
    r = T(
        "scene(); delete G.mix; for(const l of G.lodes) delete l.mix; for(let i=0;i<N;i++) if(PURE[mat[i]]) mat[i]=PURE[mat[i]]; G.goals=G.S.goals(); const n=G.goals.length; G.home.ORE=1; saveGame(); loadGame('claim'); UI.modal='t'; run(20); G.home={}; homeGot(HT,'ORE'); return [n,G.goals.length,offered('CRUSHER'),G.banner.t,G.goals.some(q=>q.k==='crush')];"
    )
    ok(
        "a claim from before knows no crusher and keeps its goals",
        r[0] == r[1] == 9 and r[2] is False and "crusher" not in r[3] and not r[4],
        r,
    )

if part("news"):
    r = T(
        "scene(); const lock=locked('CRUSHER'), can=offered('CRUSHER'); G.banner=null; homeGot(HT,'ORE'); const a=G.banner.t; G.banner=null; homeGot(HT,'RUBI'); const b=G.banner.t; G.banner=null; homeGot(HT,'RUBC'); const c=G.banner; const q=G.goals.find(k=>k.k==='crush'); G.stats.crushed=7; const l=G.lodes.find(v=>v.mix); foundLode(l); const d=G.banner.t; return {lock,can,a,b,c,goal:[q.t,q.n,q.f()],d};"
    )
    ok(
        "it is told what rubble is, when a crusher can be built, and what a big vein is worth",
        "copper ore first" in r["lock"]
        and r["can"]
        and "crusher" in r["a"]
        and "crusher" in r["b"].lower()
        and r["c"] is None
        and r["goal"][1:] == [20, 7]
        and "crusher" in r["d"],
        r,
    )
    r = T(
        "scene(); const l=G.lodes.find(v=>v.mix); for(let i=0;i<N;i++) bg[i]&=~KNOWN; l.hit=0; const a=l.x, b=l.y; reveal(a,b,3); let e=0; for(let x=a;x<W&&matAt(x,b)!==MIXOF[l.m];x++) e=x; for(let k=0;k<3&&!l.found;k++) tell(reveal(e+30+k*8,b,40)); return [l.hit,l.found,looksLike(3,3,0)>=0];"
    )
    ok("mixed rock is hidden too, and finding it finds the vein", r[1] == 1, r)

g.close()
report()
