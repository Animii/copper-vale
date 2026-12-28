"""Pushing a lorry towards a shaft while the cage is away: it stops at the edge, the cage comes, on it goes."""

import sys, pathlib
from pw import *

src = pathlib.Path(__file__).with_name("deep.py").read_text(encoding="utf8").split('V = "window.V')[0]
exec(src)
for d, side, cage in ((200, 1, 0), (200, -1, 420), (420, 1, 200), (0, 1, 420), (0, -1, 200)):
    r = g.ev(
        """(([d,s,k])=>{ mine({levels:[200,420],job:'stay'}); K.y=Y0+k; const v=spawn('LORRY',X0+s*90,Y0+d); C.x=v.x+s*9; C.y=Y0+d; setAct(C,'walk'); let drop=0,on=0; go(20); grab(C,v); for(let i=0;i<900&&!on;i++){ C.in=blankIn(); C.in.x=-s; stepGame(); drop=Math.max(drop,v.y-Y0-d); if(Math.abs(v.x-X0)<6) on=1; } return {drop:Math.round(drop),on,cage:Math.round(K.y-Y0),act:C.act,x:Math.round(v.x-X0),msg:C.msg}; })([%d,%d,%d])"""
        % (d, side, cage)
    )
    ok(
        f"lorry at {d}, cage at {cage}, from {side}",
        r["drop"] < 6 and r["on"] and (r["cage"] == d or d == 420 and r["msg"] == "Calling the cage"),
        r,
    )
g.close()
