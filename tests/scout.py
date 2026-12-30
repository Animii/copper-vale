"""Looking for ore in Deep Claim: what is hidden, what a look, a knock and a blast bring to light, the dark map, saves."""

import sys

from pw import *

sys.stdout.reconfigure(encoding="utf-8")

g = Game(390, 844, True, 2)
g.ev("""(()=>{ window.run=(n,x=0,y=0,f)=>{ RAW[0].tx=x; RAW[0].ty=y; for(let i=0;i<n;i++){ if(f&&f(i)) break; for(const p of G.players) feed(p); stepGame(); } RAW[0].tx=RAW[0].ty=0; };
 window.scene=(seed)=>{ SET.plus=true; SET.players=1; UI.close(); demo=false; newGame('claim',{players:1,plus:true,seed}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); window.CR=objs.filter(c=>c.id==='CREW'&&!G.isPlayer(c)); CR.forEach(c=>c.job='none'); for(const o of objs) if(D(o).kind==='animal') kill(o); };
 window.box=(a,b,c,d,m=AIR)=>{ for(let y=b;y<d;y++) for(let x=a;x<c;x++) if(mat[x+y*W]!==GRANITE) setM(x,y,m); };
 window.room=(x,y,r=40)=>{ x=round(x); y=round(y); box(x-r,y-24,x+r,y); box(x-r,y,x+r,y+4,EARTH); C.x=x; C.y=y; C.vx=C.vy=0; C.tgt=0; C.inside=0; C.inv=[]; C.hp=100; C.knockT=-99; setAct(C,'walk'); };
 window.lab=(b)=>{UI.hud(true); const e=document.querySelector('.act.'+b); return e.classList.contains('off')?'':e.firstChild.textContent;}; window.tapB=(b)=>{RAW[0].hit[b]=1; run(1);};
 window.goal=()=>{UI.hud(true);return document.querySelector('.goal').textContent;}; window.tip=()=>{UI.hud(true); const e=document.querySelector('.tip'); return e.style.display==='none'?'':e.textContent;};
 window.shown=(x,y)=>looksLike(floor(x)+floor(y)*W,floor(x),floor(y)); window.heart=(l)=>{ for(let r=0;r<40;r++) for(let a=0;a<6;a+=.3) { const x=round(l.x+cos(a)*r),y=round(l.y+sin(a)*r); if(matAt(x,y)===l.m) return [x,y]; } }; })()""")


def T(js):
    return g.ev("(()=>{%s})()" % js)


r = T(
    "scene(1); let seen=0,all=0,odd=0; for(let y=420;y<H;y++) for(let x=0;x<W;x++) { const m=mat[x+y*W]; if(!TREASURE[m]) continue; all++; const s=shown(x,y); if(TREASURE[s]) seen++; else if(s!==EARTH&&s!==ROCK) odd++; } const l=G.lodes[2],[x,y]=heart(l), c=cellColor(x,y), v=veil; mat[x+y*W]=veil(x,y); const plain=cellColor(x,y); mat[x+y*W]=l.m; return [all,seen,odd,c===plain]"
)
ok("a new claim shows no ore, it looks like the ground around it", r[0] > 50000 and r[1] == 0 and r[2] == 0 and r[3], r)

r = T(
    "scene(1); const l=G.lodes[2], x=l.x; let y=l.y; const close=()=>{ for(let b=-38;b<=38;b++) for(let q=-38;q<=38;q++) if(b*b+q*q<1444&&pureOf(matAt(x+q,y-9+b))===l.m) return 1; return 0; }; while(close()) y++; const o=spawn('GOLD',x+20,y-34); o.stuck=1; const was=knownAt(o.x,o.y-3); room(x,y,14); run(12); let near=0,far=0; for(let Y=l.y-60;Y<l.y+90;Y++) for(let X=l.x-150;X<l.x+150;X++) if(pureOf(mat[X+Y*W])===l.m) { const d=hypot(X-C.x,Y-C.y+9); if(pureOf(shown(X,Y))===l.m) { if(d<41) near++; else if(d>50) far++; } else if(d<41) near=-1e9; } return [near,far,was,knownAt(o.x,o.y-3),l.found]"
)
ok("a miner sees what is a few metres off, and nothing further away", r[0] > 0 and r[1] == 0 and not r[2] and r[3] and not r[4], r)

r = T(
    "scene(1); G.banner=null; const l=G.lodes[2]; G.lodes=[l]; room(l.x-l.rx-160,l.y+30); run(10); const b=lab('use'); tapB('use'); const during=lab('use'); run(50); const far=C.msg, w=waves.length, f=l.found; room(l.x-l.rx-75,l.y+30); run(10); tapB('use'); run(60); const t=tip(), n=goal(); run(20); return [b,during,far,f,C.msg,l.found,t,l.n,G.goals.find(q=>q.k==='lode').done]"
)
ok(
    "knocking: the answer tells the side and how far",
    r[0] == "Knock" and r[1] == "" and "Something big" in r[2] and "right" in r[2] and "very close" not in r[2] and not r[3],
    r,
)
ok(
    "knocking close by finds the vein: banner, goal",
    r[5] == 1 and r[4] == "There it is!" and "A big vein" in r[6] and "pieces" in r[6] and r[8],
    r,
)

r = T(
    "scene(1); const q=G.gaps.find(q=>q.y===1246); room(q.x,1215); foundLode(G.lodes[2]); G.deepest=2; run(60); const a=tip(), f=q.found; run(200); return [a,f,tip(),q.found]"
)
ok("a find stays on the screen before the next message", "A big vein" in r[0] and not r[1] and "A gap in" in r[2] and r[3], r)

r = T(
    "scene(2); const l=G.lodes[0]; const hear=(dx,dy)=>{ for(const q of G.lodes) q.found=q===l?0:1; C.msg=''; answer(C,{x:l.x+dx,y:l.y+dy}); return C.msg; }; const L=[hear(300,0),hear(-300,0),hear(0,-260),hear(0,90),hear(-250,-250),hear(130,20)]; l.found=1; for(const q of G.lodes) q.found=1; C.msg=''; answer(C,{x:l.x,y:l.y}); L.push(C.msg); l.found=0; C.msg=''; answer(C,{x:l.x,y:1000}); L.push(C.msg); return L"
)
ok(
    "words for every side, the granite swallows the sound, an empty level says so",
    "to the left" in r[0]
    and "to the right" in r[1]
    and "below me" in r[2]
    and "above me" in r[3]
    and "down to the right" in r[4]
    and "very close" in r[5]
    and "No more big veins" in r[6]
    and "No more big veins" in r[7],
    r,
)

r = T(
    "scene(3); const q=G.gaps.find(q=>q.y===1246); room(q.x-200,1215); run(5); tapB('use'); run(60); const a=[q.seen,G.log.map(l=>l.t).join('|'),goal()]; return a"
)
ok("knocking near the granite finds a gap", r[0] == 1 and "hollow" in r[1] and "20 m" in r[1] and "in the granite" in r[2], r)

r = T(
    "scene(1); const l=G.lodes[3],[x,y]=heart(l); const a=shown(x,y); explode(x-30,y,18); run(40); return [a!==l.m, shown(x+8,y)===l.m||mat[x+8+y*W]!==l.m, l.hit]"
)
ok("a blast shows the ore around it", r[0] and r[1] and r[2] > 100, r)

r = T(
    "scene(1); const E=spawn('ELEVATOR',809,baseOf(0).y,{con:100}); finishBuilding(E); const K=O(E.case), W2=spawn('WINDMILL',960,baseOf(0).y,{con:100}); connect(E.u,W2.u); C.inv=[]; C.x=809; C.y=K.y; run(2); tapB('use'); run(1400,0,1,()=>{W2.store=900; return K.y>760;}); let n=0,all=0; for(let y=600;y<740;y++) for(let x=780;x<840;x++) { all++; if(knownAt(x,y)) n++; } let cop=0; for(let y=600;y<740;y++) for(let x=760;x<860;x++) if(pureOf(shown(x,y))===ORE) cop++; return [round(K.y),n/all,cop,lab('use')]"
)
ok("a lift shows what lies beside its shaft, the first copper too", r[0] > 740 and r[1] > 0.99 and r[2] > 60, r)

r = T(
    "scene(1); const m=CR[0]; m.job='mine'; m.seam=null; give(m,'FLINT'); run(300); const a=[m.seam&&knownAt(m.seam[0],m.seam[1]),m.msg]; for(let i=0;i<N;i++) if(bg[i]===1&&mat[i]===GOLD) bg[i]|=KNOWN; m.seam=null; m.wait=0; run(400); return [a,m.seam&&[mat[m.seam[0]+m.seam[1]*W],m.seam]]"
)
ok("the crew mines only what is known", (r[0][0] is None and "Find me some ore" in r[0][1]) or r[0][0] is True, r)
ok("and goes for a vein once it is", r[1] is not None, r)

r = T(
    "scene(1); room(600,1206); run(5); tapB('use'); run(60); G.lodes[0].found=1; const n=()=>{let k=0; for(let i=0;i<N;i++) if(bg[i]&KNOWN) k++; return k;}, a=[n(),G.hide,JSON.stringify(G.lodes)]; saveGame(); const size=localStorage.length&&Object.values(localStorage).reduce((q,v)=>q+v.length,0); const ok=loadGame('claim'); UI.modal='t'; const [x,y]=heart(G.lodes[4]); return [ok,a[0]===n(),a[1],a[2]===JSON.stringify(G.lodes),!!veil,shown(x,y)!==G.lodes[4].m,round(size/1024)]"
)
ok("what is known survives saving, the rest stays hidden", all(r[:6]) and r[6] < 2000, r)

r = T(
    "delete G.hide; G.lodes=undefined; G.goals=mineGoals(); saveGame(); const ok=loadGame('claim'); UI.modal='t'; C=O(G.players[0].cur); run(60); let hidden=0; for(let y=400;y<H;y++) for(let x=0;x<W;x+=3) if(TREASURE[mat[x+y*W]]&&shown(x,y)!==mat[x+y*W]) hidden++; explode(700,700,18); run(40); UI.mapOn=true; render(); UI.mapOn=false; return [ok,!!veil,hidden,lab('use'),G.goals.some(q=>q.k==='lode')]"
)
ok("a claim from before keeps its ore in plain sight", r[0] and not r[1] and r[2] == 0 and r[3] != "Knock" and not r[4], r)

r = T(
    "newGame('vale',{players:1,plus:true}); resize(); UI.build(); UI.modal='t'; window.C=O(G.players[0].cur); run(30); let hidden=0; for(let i=0;i<N;i+=7) if(looksLike(i,i%W,(i/W)|0)!==mat[i]) hidden++; return [!!veil,hidden,lab('use')]"
)
ok("other maps show everything, nobody knocks", not r[0] and r[1] == 0 and r[2] != "Knock", r)

r = T(
    "scene(1); room(600,1206); run(5); tapB('use'); run(60); G.deepest=2; UI.mapOn=true; frame+=99; render(); const f=fogMap(), d=f.getContext('2d').getImageData(0,0,f.width,f.height).data, at=(x,y)=>d[(floor(x/10)+floor(y/10)*f.width)*4+3]; const a=[at(600,1190),at(1500,1190),at(900,100),at(600,1500)]; return a"
)
ok("the map is dark where nobody has been", r[0] == 0 and r[1] > 200 and r[2] == 0 and r[3] > 200, r)
g.shot("scout_map")

r = T(
    "scene(1); room(600,1206); run(5); const t=[]; for(let k=0;k<12;k++) { C.knockT=-99; setAct(C,'walk'); room(300+k*110,1206); run(4); for(const p of G.players) for(let i=0;i<60;i++) stepCam(p); render(); knock(C); for(let i=0;i<40;i++) { const a=performance.now(); run(1); render(); t.push(performance.now()-a); } } t.sort((a,b)=>a-b); return [t[t.length>>1],t[floor(t.length*.99)],t[t.length-1]].map(v=>Math.round(v*10)/10)"
)
ok("a knock does not make the picture stutter", r[1] < 60, r)
g.close()
