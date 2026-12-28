"""Walk out of blast craters in low tunnels: many shapes, only one direction held."""

import json
import sys

from pw import *

if len(sys.argv) > 1:
    import pw

    pw.URL = pathlib.Path(sys.argv[1]).resolve().as_uri()
g = Game()
for plus in (True, False):
    g.start("vale", plus=plus)
    g.ev("(UI.modal='t',0)")
    r = g.ev("""(()=>{ const c=O(G.players[0].cur), out=[]; let n=0, tight=0; for(const o of objs) if(o!==c&&D(o).kind!=='building') kill(o);
      const X=300, Y=560; for (const d of [1,-1]) for (const R of [12,15,18,22,26]) for (let h=-6;h<=20;h+=2) for (let f=0;f<4;f++) { n++;
        for(let y=Y-90;y<Y+60;y++) for(let x=X-150;x<X+150;x++) setM(x,y,EARTH);
        const T=Y-10.5+f*0.25; for(let x=-110;x<=0;x+=0.75) digCircle(X+d*x,T,10.5,null); digCircle(X+d*(8+f),T+h,R,null);
        c.act='walk'; c.x=X+d*(8+f); c.y=T+h; c.vx=c.vy=0; c.hp=100; c.air=100; c.guide=0; c.tgt=0; c.ang=0; let ok=0, seen={};
        for(let i=0;i<60;i++){c.in=blankIn(); stepCrew(c);} const y0=c.y;
        for(let i=0;i<500&&!ok;i++){ tick++; c.in=blankIn(); c.in.x=-d; stepCrew(c); if(i>400) seen[c.act]=(seen[c.act]||0)+1; if((c.x-X)*d<-60) ok=1; }
        const room=()=>{ const s=[[Math.floor(c.x),Math.floor(c.y)]], v=new Set(); while(s.length){ const [x,y]=s.pop(), k=x*4096+y; if(v.has(k)||!bodyFree(x,y)) continue; v.add(k); if((x-X)*d<-60) return 1; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,-1]]) s.push([x+a,y+b]); } return 0; };
        if(!ok && !room()) tight++; else if(!ok) out.push({d,R,h,f,x:Math.round((c.x-X)*d),y:Math.round(c.y-Y),y0:Math.round(y0-Y),seen}); }
      return [n,out,tight]; })()""")
    print("plus" if plus else "classic", "stuck", len(r[1]), "of", r[0], "and", r[2], "with truly no room for a body")
    ok("walks out of every crater, " + ("plus" if plus else "classic"), not r[1])
    for q in r[1][:12]:
        print("  ", json.dumps(q))
g.close()
