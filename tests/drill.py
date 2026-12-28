"""Punching bats with things lying about or a full pack, and charges drilled into the ore."""
from pw import *
import sys
g = Game(390, 844, True, 3); bad = []
def ok(n, v, i=""):
    print("PASS" if v else "FAIL", n, i)
    if not v: bad.append(n)
g.ev("""(()=>{ window.lab=(b)=>{const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;};
 window.tapB=(b)=>{RAW[0].hit[b]=1;}; window.run=(n,f)=>{for(let i=0;i<n;i++){ if(f) f(i); for(const p of G.players) feed(p); stepGame(); }};
 window.fresh=(plus,seed=5)=>{ SET.plus=plus; SET.players=1; UI.close(); demo=false; newGame('vale',{players:1,plus,seed}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); for(const o of objs) if(o!==C&&(D(o).kind==='item'||D(o).kind==='animal'||o.id==='CREW')) kill(o); };
 // a cave of its own: x,y is the floor under the miner, m the stuff around it
 window.cave=(m,gap=8,earth=0)=>{ const X=1000,Y=700; for(let y=Y-120;y<Y+120;y++) for(let x=X-160;x<X+160;x++) setM(x,y,GRANITE); for(let y=Y-100;y<Y+100;y++) for(let x=X-140;x<X+140;x++) setM(x,y,x<X+gap&&y<Y?EARTH:m); for(let y=Y-26;y<Y;y++) for(let x=X-130;x<X+gap;x++) setM(x,y,AIR); if(earth) for(let y=Y;y<Y+100;y++) for(let x=X-140;x<X+gap-1;x++) setM(x,y,EARTH); C.x=X; C.y=Y; C.vx=C.vy=0; C.dir=1; C.inv=[]; C.sel=0; C.in=blankIn(); C.hp=100; C.air=100; setAct(C,'walk'); };
 window.nuggets=(id)=>objs.filter(o=>o.id===id&&!o.gone).length; window.hud=()=>{UI.hud(true);}; })()""")

# ---- bats
BAT = """((inv,loose,plus)=>{ fresh(plus); cave(ROCK,60); for(const i of inv) give(C,i); for(let k=0;k<loose;k++) spawn('ROCK',C.x-8+k*8,C.y,{rest:true});
  const b=spawn('BAT',C.x+26,C.y-14,{hp:12}); let t=0,labels={},thrown=0; const n0=C.inv.length; let first='';
  while(!b.gone&&t<500){ hud(); const l=lab('throw'); labels[l]=(labels[l]||0)+1; if(l==='Punch') tapB('throw'); run(1); t++; if(C.inv.length<n0) thrown++; } return {dead:!!b.gone,t,hp:Math.round(C.hp),labels,thrown,inv:C.inv.length,blasts:G.stats.blasts}; })(%s,%d,%s)"""
for plus in ("true", "false"):
    for inv, loose, n in ((["ROCK"] * 0, 0, "empty hands"), ([], 4, "stones lying about"), (["GOLD", "GOLD"], 0, "gold in hand"), (["FLINT", "FLINT"], 3, "flints in hand and stones about"), (["GOLD", "GOLD", "TFLINT"][: 3 if plus == "true" else 2], 0, "full pack")):
        r = g.ev(BAT % (repr(inv).replace("'", '"'), loose, plus)); ok(f"bat, {n}, plus {plus}", r["dead"] and r["hp"] > 70 and not r["thrown"] and not r["blasts"], r)
# mashing the button all the time must not throw a flint either while the bat is about, and the pick up comes back
r = g.ev("""(()=>{ fresh(true); cave(ROCK,60); give(C,'FLINT'); const b=spawn('BAT',C.x+18,C.y-12,{hp:12}); let t=0; while(!b.gone&&t++<400){ tapB('throw'); run(1);} const a=G.stats.blasts, n=C.inv.length; run(14); hud(); return {dead:!!b.gone,blasts:a,n,after:lab('throw')}; })()""")
ok("mashing: no flint thrown at the own feet, then back to Throw", r["dead"] and r["blasts"] == 0 and r["n"] == 1 and r["after"] == "Throw", r)
r = g.ev("""(()=>{ fresh(true); cave(ROCK,60); spawn('ROCK',C.x+4,C.y,{rest:true}); hud(); return lab('throw'); })()"""); ok("no bat: still Pick up", r == "Pick up", r)

# ---- what the drill hole is worth
LAY = """((id,mat,how)=>{ let sum=0,hp=0,N=12,fail=0; const out=mat===GOLD?'GOLD':mat===ORE?'ORE':'CRYS'; for(let n=0;n<N;n++){ fresh(true,n+1); cave(mat,8,1); give(C,id);
  if(how==='drill'){ hud(); if(lab('item')!=='Drill in'){fail++;continue;} tapB('item'); run(40); if(C.inv.length) fail++; }
  else { const o=C.inv.pop(); release(o,C.x+4,C.y-1,0,0,C); o.safe=1; o.fuse=105; o.noTake=tick+200; }
  for(let i=0;i<150&&objs.some(o=>o.fuse);i++){ RAW[0].tx=-1; run(1);} RAW[0].tx=0; run(60); sum+=nuggets(out); hp+=C.hp; } return {n:+(sum/N).toFixed(1),hp:Math.round(hp/N),fail}; })('%s',%s,'%s')"""
for mt in ("GOLD", "ORE", "CRYS"):
    for i in ("FLINT", "TFLINT", "SFLINT", "DYNA"):
        a, b = g.ev(LAY % (i, mt, "lay")), g.ev(LAY % (i, mt, "drill")); ok(f"{mt} {i}: laid {a['n']}, drilled {b['n']}", b["n"] > a["n"] * 1.25 and b["hp"] >= 95 and not b["fail"], [a, b])
# ---- every direction, on the ground, on a wall, on the lift
AIM = """((dx,dy)=>{ fresh(true); cave(GOLD,60); for(let y=0;y<100;y++) for(let x=0;x<8;x++) setM(1008+x,700-100+y,GOLD); for(let x=-130;x<8;x++) for(let y=0;y<60;y++) setM(1000+x,700-86+y,GOLD); give(C,'TFLINT'); RAW[0].tx=dx; RAW[0].ty=dy; feed(G.players[0]); hud(); const l=lab('item'), k=ctxItem(C); tapB('item'); run(2); RAW[0].tx=RAW[0].ty=0; run(40); const f=objs.find(o=>o.fuse); const p=f&&[Math.round(f.x-1000),Math.round(f.y-700)]; for(let i=0;i<90;i++){RAW[0].tx=-1;run(1);} RAW[0].tx=0; const q=f&&!f.gone?[Math.round(f.x-1000),Math.round(f.y-700)]:'gone'; run(70); return {l,p,q,got:nuggets('GOLD'),hp:C.hp}; })(%d,%d)"""
for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (1, -1), (0, -1)):
    r = g.ev(AIM % (dx, dy)); ok(f"aim {dx},{dy}: stays in its hole", r["l"] == "Drill in" and r["p"] == r["q"] and r["p"] and r["got"] > 8 and r["hp"] == 100, r)
r = g.ev("""(()=>{ fresh(true); cave(GOLD,8,1); for(let y=0;y<90;y++) for(let x=0;x<8;x++) setM(1000+x,600+y,AIR); for(let y=600;y<700;y++) for(let x=-20;x<8;x++) setM(1000+x,y,AIR); C.y=660; C.x=1003; setAct(C,'scale'); give(C,'TFLINT'); hud(); const l=lab('item'); tapB('item'); run(20); const y=C.y; run(20); const act=C.act; RAW[0].ty=1; run(80); RAW[0].ty=0; run(60); return {l,moved:Math.round(y-660),act,got:nuggets('GOLD'),hp:Math.round(C.hp)}; })()""")
ok("on a wall: hangs on while drilling", r["l"] == "Drill in" and r["moved"] == 0 and r["act"] == "scale" and r["got"] > 8, r)
LIFT = """((drive)=>{ fresh(true); const X=1000,y=topY(X); levelGround(X,y,30); const s=spawn('ELEVATOR',X,y,{con:1,team:0,got:{...DEF.ELEVATOR.comp}}); s.con=100; finishBuilding(s); const k=plats[plats.length-1]; for(let q=-1;q<160;q++) for(let x=-15;x<16;x++) setM(X+x,y+q,AIR); for(let q=40;q<220;q++) for(let x=16;x<80;x++) setM(X+x,y+q,GOLD); k.y=y+100; C.x=X+6; C.y=k.y; C.dir=1; setAct(C,'walk'); C.inv=[]; give(C,'TFLINT'); if(drive){tapB('use');run(2);} hud(); const l=lab('item'),a=C.act; tapB('item'); run(38); return {l,a,act:C.act,on:C.tgt===k.u,y:Math.round(C.y-k.y),fuse:objs.some(o=>o.fuse)}; })(%s)"""
r = g.ev(LIFT % "true"); ok("driving the lift: drill, then the lever is in hand again", r["l"] == "Drill in" and r["act"] == "push" and r["on"] and r["fuse"], r)
r = g.ev(LIFT % "false"); ok("standing on the cage", r["l"] == "Drill in" and r["act"] == "walk" and r["fuse"] and r["y"] == 0, r)
# ---- when not
r = g.ev("(()=>{ fresh(true); cave(GOLD,8,1); give(C,'TFLINT'); hud(); tapB('item'); run(10); tapB('jump'); run(1); const a=[C.act,C.inv.length]; run(40); return [a,C.inv.length,objs.some(o=>o.fuse)]; })()"); ok("jump calls it off, flint kept", r[0][0] in ("walk", "jump") and r[1] == 1 and not r[2], r)
for nm, code, want in (("granite", "cave(GRANITE,8,1); give(C,'FLINT')", ""), ("earth", "cave(EARTH,8); give(C,'FLINT')", ""), ("no charge in hand", "cave(GOLD,8,1); give(C,'GOLD')", ""), ("too far away", "cave(GOLD,24,1); give(C,'FLINT')", "")):
    r = g.ev("(()=>{ fresh(true); %s; hud(); return lab('item'); })()" % code); ok(f"no drilling: {nm}", r == want, r)
r = g.ev("(()=>{ fresh(false); cave(GOLD,8,1); give(C,'FLINT'); hud(); return lab('item'); })()"); ok("classic: no drilling, like the original", r == "", r)
r = g.ev("(()=>{ fresh(true); cave(GOLD,8,1); give(C,'TFLINT'); hud(); tapB('item'); run(45); saveGame(); const a=loadGame('vale'); window.C=O(G.players[0].cur); UI.modal='t'; const f=objs.find(o=>o.fuse); let t=0; while(objs.some(o=>o.fuse)&&t++<200) run(1); run(50); return {a,f:!!f,plug:f&&f.plug,got:nuggets('GOLD')}; })()"); ok("saved with the fuse burning", r["a"] and r["f"] and r["got"] > 8, r)
# ---- pictures
g.ev("(()=>{ fresh(true); cave(GOLD,8,1); give(C,'TFLINT'); give(C,'FLINT'); G.time=0.35; snapCam(G.players[0]); run(3); snapCam(G.players[0]); UI.modal=null; document.querySelectorAll('.sheet').forEach(e=>e.remove()); hud(); })()"); g.p.wait_for_timeout(500); g.shot("drill1")
x, y = g.ev("(()=>{const r=document.querySelector('.act.item').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); g.p.touchscreen.tap(x, y); g.p.wait_for_timeout(500); g.shot("drill2"); g.p.wait_for_timeout(900); g.shot("drill3")
r = g.ev("[C.inv.length,objs.some(o=>o.fuse)]"); ok("finger on the button on a phone", r == [1, True], r)
print("failed", bad, g.err[:3]); g.close()
