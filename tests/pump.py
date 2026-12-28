"""Pump intake and outlet stay where they were put. Only a player picks them up, and only on purpose."""
from pw import *
g = Game(390, 844, True, 2); bad = []
def ok(n, v, i=""):
    print("PASS" if v else "FAIL", n, i, flush=True)
    if not v: bad.append(n)
g.ev("""(()=>{ window.lab=(b)=>{UI.hud(true); const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;};
 window.run=(n,x=0,y=0,f)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ if(f&&f(i)) break; for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);}; window.tip=()=>{UI.hud(true); const e=document.querySelector('.tip'); return e.style.display==='none'?'':e.textContent;};
 window.scene=(plus=true)=>{ SET.plus=plus; SET.players=1; UI.close(); demo=false; newGame('vale',{players:1,plus,seed:5}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); G.time=0.35;
   for(const o of objs) if(o!==C&&D(o).kind!=='building') kill(o); run(1); for(let y=300;y<360;y++) for(let x=880;x<1120;x++) setM(x,y,y<340?AIR:ROCK); C.x=960; C.y=340; C.vx=C.vy=0; C.inv=[]; setAct(C,'walk');
   window.PU=spawn('PUMP',1080,340,{con:100}); finishBuilding(PU); PU.pow=1; window.IN=O(PU.in); window.OU=O(PU.out); IN.x=940; OU.x=990; for(const o of [IN,OU]){ o.y=338; o.vx=o.vy=0; } run(30); }; })()""")
def T(js): return g.ev("(()=>{%s})()" % js)

for plus in ("true", "false"):
    m = "Plus" if plus == "true" else "Classic"
    r = T(f"scene({plus}); run(60,1,0); run(110,-1,0); run(90,1,0); return [+!!IN.cont,+!!OU.cont,C.inv.length,C.x];"); ok(m + ": walking over them leaves them alone", r[:3] == [0, 0, 0], r)
    r = T(f"scene({plus}); C.x=IN.x; run(4); const L=[lab('throw')]; tapB('throw'); run(20); L.push(C.inv.map(o=>o.id).join(),lab('throw')); return L;"); ok(m + ": empty hands get a button for it", r[1] == "INTAKE" and r[0] == "Pick up intake" and r[2] == "Throw", r)
r = T("scene(); for(let k=0;k<3;k++){ const w=newCrew(0,900+k*50,338,{}); w.job='haul'; w.y=340; } const W0=objs.filter(o=>o.id==='CREW'&&o!==C); C.x=1100; let got=0; for(const w of W0) for(const e of [IN,OU]){ w.inv=[]; for(let i=0;i<70;i++){ w.x=e.x-8+i*0.25; w.y=e.y; setAct(w,'walk'); collect(w); if(w.inv.length) got++; } if(take(w,e)) got++; } run(400); return [got,+!!IN.cont,+!!OU.cont,W0.length];")
ok("workers never take them", r[:3] == [0, 0, 0] and r[3] == 3, r)
r = T("scene(); const w=newCrew(0,900,338,{}); w.y=340; w.job='haul'; w.inv=[]; IN.cont=w.u; w.inv.push(IN); const g0=spawn('GOLD',0,0); g0.cont=w.u; w.inv.push(g0); run(60); return [IN.cont,Math.round(IN.y),w.inv.some(o=>o===IN),IN.gone||0,Math.abs(IN.x-900)<40];")
ok("a worker who still has one from an older save puts it down", r[0] == 0 and not r[2] and r[3] == 0 and r[4], r)
r = T("scene(); give(C,'ROCK'); C.x=IN.x; run(4); const L=[lab('throw'),tip()]; run(6,0,1); L.push(C.inv.length); run(14,0,1); L.push(C.inv.map(o=>o.id).join()); return L;")
ok("with something in hand: a hint, and holding down picks it up", r[0] == "Throw" and "Hold down" in r[1] and "intake" in r[1] and r[2] == 1 and r[3] == "ROCK,INTAKE", r)
r = T("scene(); C.x=IN.x; spawn('ORE',IN.x+5,338,{rest:true,noTake:tick+500}); run(3); return [lab('throw')];"); ok("ore next to it goes first", r == ["Pick up"], r)
r = T("scene(); for(let y=338;y<380;y++) for(let x=900;x<980;x++) setM(x,y,WATER); for(let x=880;x<1000;x++) for(let y=380;y<390;y++) setM(x,y,ROCK); C.x=940; C.y=372; setAct(C,'swim'); IN.x=940; IN.y=378; give(C,'ROCK'); run(3); C.x=IN.x; C.y=IN.y-2; const L=[C.act]; run(30,0,1,()=>{C.air=100; return C.inv.length>1;}); L.push(C.inv.map(o=>o.id).join()); return L;")
ok("under water, too", r[1] == "ROCK,INTAKE", r)
r = T("scene(); C.x=IN.x; run(3); tapB('throw'); run(5); C.x=1000; tapB('throw'); run(80); return [IN.cont,IN.x>1000,C.inv.length];"); ok("thrown, it stays where it lands", r == [0, True, 0], r)
print("failed", bad, g.err[:3]); g.close()
