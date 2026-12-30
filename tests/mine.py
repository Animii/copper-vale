"""A mine with levels: the granite and its gaps, building underground, the depot, supplies, haulers, lorries and trains between shafts."""

import sys

from pw import *

sys.stdout.reconfigure(encoding="utf-8")
only = sys.argv[1:]
g = Game(390, 844, True, 3)
g.ev("""(()=>{ window.run=(n,x=0,y=0,f)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ G.wind=55; if(f&&f(i)) break; for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.box=(a,b,c,d,m=AIR)=>{ if(a>c)[a,c]=[c,a]; for(let y=b;y<d;y++) for(let x=a;x<c;x++) if(mat[x+y*W]!==GRANITE) setM(x,y,m); };
 window.tip=()=>{UI.hud(true); const e=document.querySelector('.tip'); return e.style.display==='none'?'':e.textContent;}; window.goal=()=>{UI.hud(true);return document.querySelector('.goal').textContent;};
 window.lab=(b)=>{UI.hud(true); const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;}; window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);};
 window.at=(x,y)=>{C.x=x;C.y=y;C.vx=C.vy=0;C.tgt=0;C.inside=0;C.inv=[];C.sel=0;C.hp=100;setAct(C,'walk');};
 window.scene=(seed,plus=true)=>{ SET.plus=plus; SET.players=1; UI.close(); demo=false; newGame('claim',{players:1,plus,seed}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); window.PL=G.players[0]; window.HT=baseOf(0); G.time=.35; for(const o of objs) if(['BAT','WIPF'].includes(o.id)||D(o).kind==='animal'||(o.id==='TREE'&&Math.abs(o.x-809)<130)) kill(o); window.S0=809; window.CR=objs.filter(c=>c.id==='CREW'&&!G.isPlayer(c)); CR.forEach(c=>c.job='none'); const away=(y,x)=>G.gaps.filter(q=>q.y===y).sort((a,b)=>Math.abs(Math.abs(a.x-x)-450)-Math.abs(Math.abs(b.x-x)-450))[0]; window.q0=away(886,S0); window.q1=away(1246,q0.x); window.d1=Math.sign(q0.x-S0); window.d2=Math.sign(q1.x-q0.x); };
 window.build=(id)=>{ C.inv=[]; C.sel=0; give(C,'KIT'); PL.place=id; const pr=placeProblem(id,round(C.x),floor(C.y)); if(pr){PL.place=null; return pr;} UI.place(PL,C); const s=objs[objs.length-1]; s.got={...D(s).comp}; s.con=100; finishBuilding(s); return s; };
 window.F1=861; window.F2=1150;
 // two shafts, two levels, the way it looks when somebody has dug it all
 window.mine=(seed,dep=true)=>{ scene(seed); at(745,topY(745)); build('WINDMILL'); at(680-70,topY(610)); const w=build('WINDMILL'); if(typeof w!=='string'){ const m=objs.filter(o=>o.id==='WINDMILL'); connect(m[0].u,m[1].u); } at(S0,topY(S0)); window.E1=build('ELEVATOR'); window.K1=O(E1.case); box(S0-15,E1.y,S0+16,F1+2); box(S0-d1*0,F1-24,q0.x+d1*30,F1); box(S0+d1*16,F1,q0.x+d1*30,F1+4,EARTH); run(3); at(q0.x,F1); window.E2=build('ELEVATOR'); window.K2=O(E2.case);
  box(q0.x-15,F1,q0.x+16,F2+2); box(q0.x,F2-24,q1.x+d2*30,F2); box(q0.x+d2*16,F2,q1.x+d2*30,F2+4,EARTH); run(3); if(dep){ at(q0.x+d2*70,F2); window.D2=build('DEPOT'); at(S0+d1*70,F1); window.D1=build('DEPOT'); } run(20); };
 window.cnt=(id)=>{ let n=0; for(const o of objs) if(!o.gone){ if(o.id===id) n++; if(o.bag&&!D(o).base) n+=o.bag[id]||0; } for(const k of plats) if(k.load) n+=k.load[id]||0; return n+(G.home[id]||0); };
 window.rails=(a,b,y)=>{ if(a>b)[a,b]=[b,a]; for(let k=Math.round(a/TIE);k*TIE<=b;k++) G.rails.push([k*TIE,y]); tieIx=null; };
 window.clearFloor=()=>{ for(const o of objs) if(D(o).kind==='item'&&!o.cont&&o.y>400) kill(o); };
 window.cells=()=>PL.menu.items.map(e=>e.n+(e.off?' [off]':'')); window.tab=(t)=>{[...document.querySelectorAll('.win .tabs button')].find(e=>e.textContent===t).click();}; })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


def part(n):
    return not only or n in only


if part("map"):
    for seed in range(1, 13):
        r = T(f"""const t=performance.now(); scene({seed}); const ms=performance.now()-t, L=[[S0],...[886,1246,1586].map(y=>G.gaps.filter(q=>q.y===y).map(q=>q.x))], wall=[], open=[];
          [886,1246,1586].forEach((Y,i)=>{{ const gs=G.gaps.filter(q=>q.y===Y); for(let x=12;x<W-12;x++){{ let n=0; for(let y=Y-40;y<Y+70;y++) if(mat[x+y*W]===GRANITE) n++; if(!n&&gs.every(q=>Math.abs(x-q.x)>q.w+12)) wall.push([i,x]); }} for(const q of gs) {{ let free=1; for(let y=q.y-60;y<q.y+300;y++) for(let x=q.x-16;x<=q.x+16;x++) if(mat[x+y*W]===GRANITE||TREASURE[mat[x+y*W]]) free=0; open.push(free); }} }});
          const near=(m,x,y0,y1,r)=>{{ let n=0; for(let y=y0;y<y1;y++) for(let X=Math.max(0,x-r);X<Math.min(W,x+r);X++) {{ const q=mat[X+y*W]; if(q===m) n++; else if(PURE[q]===m) n+=.5; }} return Math.round(n/YIELD_BLAST[m][1]); }};
          return {{ms:Math.round(ms),L,open,wall:wall.slice(0,4),cop:[near(ORE,S0,300,880,150),near(ORE,S0,300,880,2000)],iron:near(IRON,0,890,1240,4000),crys:near(CRYS,0,1250,1580,4000),sung:near(LODE,0,1590,2200,4000),lodes:G.lodes.map(l=>[MATNAME[l.m],l.x,l.y,l.n])}}""")
        L = r["L"]
        sides = [min((abs(x - S) for x in L[1] if (x < S) == left), default=999) for S in L[0] for left in (True, False)]
        below = [min(abs(x - q) for q in up) for up, low in zip(L, L[1:], strict=False) for x in low]
        ok(
            f"map {seed}: several gaps in every sheet, one on either side of the first shaft, none below another",
            [len(q) for q in L[1:3]] >= [4, 3]
            and len(L[3]) >= 2
            and max(sides) <= 310
            and min(below) >= 100
            and all(r["open"])
            and not r["wall"],
            [L, sides, min(below), r["wall"], r["ms"]],
        )
        ok(
            f"map {seed}: some ore near the shaft, much more to be found",
            r["cop"][0] >= 10
            and r["cop"][1] > r["cop"][0] * 2.5
            and r["iron"] >= 200
            and r["crys"] >= 120
            and r["sung"] >= 60
            and all(q[3] > 60 for q in r["lodes"]),
            [r["cop"], r["iron"], r["crys"], r["sung"], r["lodes"]],
        )
        r = T(
            f"""scene({seed}); const L=[[S0],...[886,1246,1586].map(y=>G.gaps.filter(q=>q.y===y).map(q=>q.x))], out=[]; [861,1222,1562].forEach((y,i)=>{{ for(const s of L[i]) {{ const t=L[i+1].reduce((a,b)=>Math.abs(b-s)<Math.abs(a-s)?b:a), a=Math.min(s,t)+20,b=Math.max(s,t)-20; let best=null; for(const up of [0,12,24,36]) {{ let hard=0,runs=0,was=0; for(let x=a;x<b;x++){{ let h=0; for(let k=2;k<22;k++) {{ const m=mat[x+(y-up-k)*W]; if(SOLID[m]&&!DIGF[m]) h=1; }} hard+=h; if(h&&!was) runs++; was=h; }} if(!best||hard<best[3]) best=[Math.round((b-a)/10),Math.round(hard/(b-a)*100),runs,hard]; }} out.push(best.slice(0,3)); }} }}); return out"""
        )
        ok(f"map {seed}: from every shaft soft ground leads to the next gap, with a few walls", all(q[1] <= 50 and q[2] <= 9 for q in r), r)
if part("gap"):
    r = T(
        "scene(3); at(S0,topY(S0)); build('ELEVATOR'); const a=goal(); box(S0-30,F1-24,S0+30,q0.y+30); at(S0+22,F1-2); run(480); const n=G.gaps.filter(q=>q.seen); return [a,tip(),goal(),n.length,n[0]&&n[0].found,n[0]&&n[0].x<C.x?'left':'right',n[0]&&round(abs(n[0].x-C.x)/10)]"
    )
    ok(
        "granite under the feet: a banner tells the way, the goal bar keeps it",
        f"draught from the {r[5]}" in r[1]
        and "not the only one" in r[1]
        and f"{r[6]} m" in r[2]
        and "Gap in the granite" not in r[0]
        and r[3] == 1
        and not r[4],
        r,
    )
    r = T(
        "G.home.ORE=10; at(q0.x+20,F1); box(q0.x-30,F1-24,q0.x+60,F1); run(40); return [tip(),goal(),q0.found,G.goals?G.goals.filter(x=>x.done).length:0]"
    )
    ok("standing in a gap: found", "A gap in the granite" in r[0] and r[2] and "in the granite" not in r[1], r)
    r = T(
        "for(const q of G.gaps) q.seen=0; const L=G.gaps.filter(q=>q.y===886).slice(1,3); L.forEach(q=>q.seen=1); const x=round((L[0].x+L[1].x)/2); box(x-40,F1-24,x+40,F1); at(x,F1); run(3); return [goal(),L.map(q=>round(abs(q.x-x)/10))]"
    )
    ok("two known gaps: the goal bar shows the nearest on either side", f"← {r[1][0]} m" in r[0] and f"{r[1][1]} m →" in r[0], r)
if part("build"):
    r = T(
        "scene(1); at(q0.x,F1); box(q0.x-60,F1-24,q0.x+60,F1); PL.place='ELEVATOR'; give(C,'KIT'); const t=tip(); const e=build('ELEVATOR'); window.E2=e; run(100); return [t,typeof e==='string'?e:[e.id,G.lines.length,e.pow],solid(q0.x,F1-50)]"
    )
    ok(
        "a lift where no shaft reaches: the tip says no power, the site digs its room",
        "no power until a tunnel does" in r[0] and r[1][0] == "ELEVATOR" and r[1][1] == 0 and not r[2],
        r,
    )
    r = T(
        "at(745,topY(745)); build('WINDMILL'); at(S0,topY(S0)); window.E1=build('ELEVATOR'); box(S0-15,E1.y,S0+16,F1+2); box(S0,F1-24,q0.x,F1); run(100); return [G.lines.length,E2.pow]"
    )
    ok("the tunnel breaks through: the cable follows by itself", r[0] == 2 and r[1] == 1, r)
    r = T(
        "mine(1,false); at(q0.x+d2*200,F2); const a=build('DEPOT'); at(q0.x+d2*30,F2); const b=build('DEPOT'); at(q0.x+d2*70,F2); const c=build('DEPOT'); at(S0-100,topY(S0-100)); const d=build('DEPOT'); return [a,b,typeof c==='string'?c:c.id,typeof d==='string'?d:d.id]"
    )
    ok("a depot belongs beside a shaft, and not in it", "shaft" in str(r[0]).lower() and "free" in str(r[1]).lower() and r[2] == "DEPOT", r)
    r = T(
        "scene(2); box(S0-90,F1-24,S0+90,F1); box(S0-90,F1,S0+90,F1+4,EARTH); const M=[]; for(let k=0;k<6;k++) { const o=spawn('TFLINT',S0-30+k*12,F1-32-k*2); o.stuck=1; o.vx=o.vy=0; M.push(o); } let n=0; const f=explode; explode=function(...a){n++;return f(...a);}; at(S0,F1); const e=build('ELEVATOR'); run(200); explode=f; return [n,typeof e==='string'?e:e.id,M.filter(o=>!o.gone).length,objs.filter(o=>D(o).kind==='building'&&o.fire).length]"
    )
    ok(
        "flints in the wall are put down while the room is dug, nothing goes off",
        r[0] == 0 and r[1] == "ELEVATOR" and r[2] == 6 and r[3] == 0,
        r,
    )
if part("depot"):
    r = T(
        "mine(1); put(D1.bag,'IRON',25); put(D1.bag,'GOLD',5); put(D1.bag,'PROP',3); const w=G.wealth[0]; let mx=0; run(2500,0,0,()=>{ if(K1.load) mx=Math.max(mx,bagN(K1.load)); return !depotLoad(D1)&&!K1.load; }); run(5); return [G.home.IRON,G.wealth[0]-w,D1.bag,mx,depotInfo(D1),G.stats.lifted,abs(K1.y-E1.y)<3]"
    )
    ok("ore in the depot goes up to the hut, supplies stay", r[0] == 25 and r[1] >= 25 and r[2] == {"PROP": 3} and r[3] == 30, r)
    r = T(
        "mine(1); put(D2.bag,'IRON',90); let hp=0; run(4000,0,0,()=>{ hp=Math.max(hp,heapAt(E2)); return !K2.load&&!depotLoad(D2); }); run(400); const lost=objs.filter(o=>o.id==='IRON'&&!o.gone&&(abs(o.x-E2.x)>70||o.y>F1+10)).length, side=objs.filter(o=>o.id==='IRON'&&(o.x-E2.x)*-d1>0).length; return [hp,objs.filter(o=>o.id==='IRON'&&!o.gone).length,depotLoad(D2),cnt('IRON'),lost,side,depotInfo(D2),hops(D2)]"
    )
    ok(
        "no depot at the upper end: a heap beside the shaft, nothing falls in",
        r[1] >= 60 and r[3] == 90 and r[4] == 0 and r[5] == r[1] and r[1] + r[2] == 90 and r[7] == 2,
        r,
    )
    r = T(
        "mine(1); at(S0+d1*142,F1); window.E3=build('ELEVATOR'); window.K3=O(E3.case); for(let y=F1-2;y<F1+160;y++) for(let x=E3.x-15;x<=E3.x+110;x++) if(y<F1+100?x<=E3.x+15:y>=F1+130&&y<F1+134) setM(x,y,y<F1+130?AIR:EARTH); for(let y=F1+98;y<F1+130;y++) for(let x=E3.x-15;x<=E3.x+110;x++) setM(x,y,AIR); run(3); at(E3.x+70,F1+130); const d=build('DEPOT'); if(typeof d==='string') return d; put(d.bag,'IRON',30); at(HT.x,HT.y); const h=hops(d); run(3000,0,0,()=>(G.home.IRON||0)>=30); return [G.home.IRON,heapAt(E3),h,depotInfo(d)]"
    )
    ok("two shafts side by side: from the cage into the depot, and on up", r[0] == 30 and r[1] == 0 and r[2] == 2, r)
    r = T(
        "mine(1); put(D1.bag,'IRON',30); at(K1.x,E1.y); run(1); K1.y=E1.y; C.tgt=0; setAct(C,'walk'); let mv=0; run(300,0,0,()=>{ mv=Math.max(mv,abs(K1.y-E1.y)); }); const a=mv; at(HT.x,HT.y); run(2500,0,0,()=>!depotLoad(D1)&&!K1.load); return [a,G.home.IRON]"
    )
    ok("somebody stands on the cage: the ore waits for him", r[0] < 3 and r[1] == 30, r)
    r = T(
        "mine(1); put(D1.bag,'IRON',30); run(3000,0,0,()=>K1.load&&K1.y<E1.y+300&&K1.y>E1.y+60); const y=round(K1.y-E1.y), n=bagN(K1.load||{}); const gn=JSON.stringify(G.gaps); saveGame(); if(!loadGame('claim')) return 'no'; UI.modal='t'; window.K1=plats[0]; const n2=K1.load?bagN(K1.load):0; run(2500,0,0,()=>(G.home.IRON||0)>=30); return [y,n,n2,G.home.IRON,gn===JSON.stringify(G.gaps)]"
    )
    ok("saved and loaded with ore in the cage", r != "no" and r[1] == 30 and r[2] == 30 and r[3] == 30 and r[4], r)
    r = T(
        "mine(1); put(D1.bag,'IRON',30); run(3000,0,0,()=>K1.load&&K1.y<E1.y+300); const e=O(K1.of); kill(e); run(300); return [cnt('IRON'),objs.filter(o=>o.id==='IRON'&&!o.gone).length]"
    )
    ok("the lift is gone under way: the ore falls down, it is not lost", r[0] == 30 and r[1] == 30, r)
    r = T(
        "scene(1,false); at(S0,topY(S0)); window.E1=build('ELEVATOR'); window.K1=O(E1.case); box(S0-15,E1.y,S0+16,F1+2); box(S0,F1-24,S0+200,F1); box(S0+16,F1,S0+200,F1+4,EARTH); run(3); at(S0+70,F1); const d=build('DEPOT'); if(typeof d==='string') return d; put(d.bag,'IRON',12); run(4000,0,0,()=>(G.home.IRON||0)>=12); return [G.home.IRON]"
    )
    ok("Classic too", r == [12], r)
if part("window"):
    r = T(
        "mine(1); at(D1.x-17,F1); run(3); const l=lab('use'); give(C,'IRON'); give(C,'TFLINT'); run(2); tapB('use'); run(2); return [l,C.inside===D1.u,C.inv.map(o=>o.id),D1.bag,PL.menu&&PL.menu.title,[...document.querySelectorAll('.win .tabs button')].map(e=>e.textContent),PL.menu?cells():0,document.querySelector('.win')?.textContent.slice(0,300)]"
    )
    ok("walk in: raw ore is put down, tools stay in hand", r[1] and r[2] == ["TFLINT"] and r[3].get("IRON") == 1 and len(r[5]) == 2, r)
    g.shot("mine_depot")
    r = T(
        "put(HT.bag,'PROP',5); tab([...document.querySelectorAll('.win .tabs button')][1].textContent); run(2); const a=cells(); const k=PL.menu.items.findIndex(e=>e.n===DEF.PROP.name); const w=G.wealth[0], p=HT.bag.PROP; document.querySelectorAll('.win .cell')[k].click(); run(2); const go=[...document.querySelectorAll('.win button')].map(e=>e.textContent); return [a,k,go,p,HT.bag.PROP,G.down]"
    )
    print("from the hut", r)
    g.shot("mine_supply")
    r2 = T("run(700); return [G.down.length,D1.bag.PROP||0,HT.bag.PROP]")
    ok("supplies from the hut arrive in the depot", r2[0] == 0 and r2[1] >= 1 and r2[1] + r2[2] == 5, r2)
    r3 = T(
        "delete HT.bag.METAL; G.stats.bought={}; UI.depot(PL,C,D1,'Hut'); const it=PL.menu.items.find(e=>e.n==='Buy copper bar'); if(!it) return PL.menu.items.map(e=>e.n); G.wealth[0]=99; it.f(); const way=G.down.length; run(100); const mid=G.stats.bought.METAL; run(700); return [way,mid,D1.bag.METAL||0,G.stats.bought.METAL]"
    )
    ok("a bar bought down there is known as bought, on its way and after", r3 == [1, 1, 1, 1], r3)
if part("crew"):
    r = T(
        "mine(3); clearFloor(); CR.forEach(c=>c.job='haul'); for(let i=0;i<18;i++) spawn('IRON',q0.x-d1*(60+i*5),F1-2); let dug=0; const f=digCircle; digCircle=function(x,y,r,c){ const q=f(x,y,r,c); if(c&&c.id==='CREW'&&!G.isPlayer(c)) dug+=q.n; return q; }; const t0=tick; run(9000,0,0,()=>(G.home.IRON||0)>=18); digCircle=f; return [tick-t0,G.home.IRON,G.stats.lifted,dug,CR.map(c=>round(c.hp))]"
    )
    ok("haulers bring ore to the depot, not all the way up", r[1] == 18 and r[2] >= 12 and not r[3] and min(r[4]) > 90, r)
    r = T(
        "mine(4); clearFloor(); CR.forEach(c=>c.job='haul'); const V=spawn('LORRY',q0.x-d1*120,F1); for(let i=0;i<16;i++) spawn('IRON',q0.x-d1*(90+i*5),F1-2); const x0=V.x; let far=0; const t0=tick; run(9000,0,0,()=>{ far=Math.max(far,abs(V.x-x0)); return (G.home.IRON||0)>=16&&!V.trip; }); return [tick-t0,G.home.IRON,round(far),round(V.x-x0),V.y,CR.map(c=>round(c.hp))]"
    )
    ok("haulers push the lorry to the depot and bring it back", r[1] == 16 and r[2] > 150 and abs(r[3]) < 12, r)
    r = T(
        "mine(3); clearFloor(); CR.forEach(c=>c.job='mine'); let dug=0; run(9000); return [G.home,CR.map(c=>[round(c.x),round(c.y),c.act,round(c.hp),c.msg]),G.stats.lifted]"
    )
    print("miners after 9000 ticks", r)
    ok("miners come to no harm", all(c[3] > 60 for c in r[1]), "")
if part("train"):
    r = T(
        "mine(1); clearFloor(); rails(S0+d1*34,q0.x-d1*20,F1); window.V=spawn('TRAIN',q0.x-d1*60,F1); for(let i=0;i<40;i++) spawn('IRON',q0.x-d1*(40+(i%30)),F1-2); run(20); const p=trainPlan(V); at(V.x,F1); if(typeof p==='string') return p; startTrain(V,C); at(HT.x,HT.y); const t0=tick; run(9000,0,0,()=>(G.home.IRON||0)>=40); return [tick-t0,G.home.IRON,V.run&&V.run.trips,p.home,round(V.x),G.stats.lifted]"
    )
    ok("the train takes the heap at shaft two to the depot at shaft one", isinstance(r, list) and r[1] == 40 and r[2] >= 1, r)
    r = T(
        "mine(1); clearFloor(); rails(q0.x+d2*34,q1.x,F2); window.V=spawn('TRAIN',q1.x-d2*30,F2); rails(S0+d1*34,q0.x-d1*20,F1); window.V2=spawn('TRAIN',S0+d1*200,F1); for(let i=0;i<60;i++) spawn('CRYS',q1.x-d2*(5+i%40),F2-2); run(20); const a=trainPlan(V),b=trainPlan(V2); if(typeof a==='string'||typeof b==='string') return [a,b]; at(V.x,F2); startTrain(V,C); at(V2.x,F1); startTrain(V2,C); at(HT.x,HT.y); const t0=tick; run(16000,0,0,()=>(G.home.CRYS||0)>=60); return [tick-t0,G.home.CRYS,cnt('CRYS'),!!V.run,!!V2.run,V.run&&V.run.trips,V2.run&&V2.run.trips,heapAt(E2)]"
    )
    ok("two levels, two trains, two shafts: 60 crystals come home alone", isinstance(r[0], int) and r[1] == 60 and r[3] and r[4], r)
    r = T(
        "mine(1); clearFloor(); rails(S0-d1*34,S0-d1*34,F1); box(S0-d1*300,F1-24,S0,F1); box(S0-d1*300,F1,S0-d1*16,F1+4,EARTH); rails(S0-d1*30,S0-d1*280,F1); window.V=spawn('TRAIN',S0-d1*250,F1); for(let i=0;i<20;i++) spawn('ORE',S0-d1*(255+i),F1-2); run(20); const p=trainPlan(V); if(typeof p==='string') return p; at(V.x,F1); startTrain(V,C); at(HT.x,HT.y); const t0=tick; run(9000,0,0,()=>(G.home.ORE||0)>=20); return [tick-t0,p,G.home.ORE,!!V.run,round(V.x-S0)]"
    )
    ok("the depot is across the shaft: the train still reaches it", isinstance(r, list) and r[2] == 20 and r[3], r)
    r = T(
        "mine(4); clearFloor(); CR.forEach(c=>c.job='haul'); const V=objs.find(o=>o.id==='LORRY'); V.x=S0+5; V.y=E1.y; V.bag={ORE:9}; V.lowX=S0+5; V.lowY=F1; at(HT.x,HT.y); const t0=tick; let low=0; run(3000,0,0,()=>{ for(const c of CR) if(c.x>S0-16&&c.x<S0+16&&c.y>K1.y+3) low++; return (G.home.ORE||0)>=9; }); return [tick-t0,G.home.ORE||0,low]"
    )
    ok("a loaded lorry on the cage at the top: the hauler steps onto the cage, not under it", r[1] == 9 and r[2] == 0, r)
if part("crusher"):
    # the hall is dug by the building site itself, the rubble comes by train or by hand
    r = T(
        "mine(1); clearFloor(); at(S0+d1*140,F1); window.K=build('CRUSHER'); if(typeof K==='string') return K; const line=G.lines.some(l=>l.includes(K.u)); rails(S0+d1*34,q0.x-d1*20,F1); window.V=spawn('TRAIN',q0.x-d1*60,F1); for(let i=0;i<40;i++) spawn('RUBI',q0.x-d1*(40+(i%30)),F1-2); run(20); const p=trainPlan(V); at(V.x,F1); if(typeof p==='string') return p; startTrain(V,C); at(HT.x,HT.y); const t0=tick; run(9000,0,0,()=>(G.home.IRON||0)>=20); return [tick-t0,G.home.IRON,G.home.RUBI||0,line,G.stats.crushed,K.bag.GRAVEL]"
    )
    ok(
        "a crusher beside the depot: the train brings rubble, only clean ore goes up",
        isinstance(r, list) and r[1] == 20 and r[2] == 0 and r[3] and r[4] == 40 and r[5] == 20,
        r,
    )
    r = T(
        "mine(4); clearFloor(); kill(D1); kill(D2); at(S0+d1*140,F1); window.K=build('CRUSHER'); if(typeof K==='string') return K; CR.forEach(c=>c.job='haul'); for(let i=0;i<14;i++) spawn('RUBC',S0+d1*(230+i*5),F1-2); at(HT.x,HT.y); const t0=tick; run(12000,0,0,()=>(G.home.ORE||0)>=7); return [tick-t0,G.home.ORE,G.home.RUBC||0,G.stats.crushed,CR.map(c=>round(c.hp))]"
    )
    ok(
        "without a depot the haulers bring rubble to the crusher and the ore up to the hut",
        isinstance(r, list) and r[1] >= 7 and r[2] == 0 and r[3] == 14 and min(r[4]) > 60,
        r,
    )
if part("goals"):
    r = T(
        "mine(1); clearFloor(); G.home.ORE=10; run(60); const z=goal(); G.lodes[0].found=1; run(60); const y=goal(); G.stats.crushed=20; q0.found=1; run(60); const a=goal(); G.home.IRON=40; run(60); const b=goal(); G.home.CRYS=25; G.home.SUNG=40; run(60); const c=goal(); G.deals=10; run(60); const d=goal(); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); return [a,b,c,d,z,y,G.won]"
    )
    ok(
        "the goals follow each other and end",
        "iron" in r[0] and "crystal" in r[1] and "orders" in r[2] and "All goals" in r[3] and "big vein" in r[4] and "in a crusher" in r[5],
        r,
    )
g.close()
