"""The sound review page: every scene must play its own sound, with each take, through the real game code."""
import pw, sys
pw.URL = (pw.ROOT / "audition.html").as_uri() + "#all"
from playwright.sync_api import sync_playwright
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1280, 800)
pwr = sync_playwright().start(); b = pwr.chromium.launch(executable_path=pw.exe(), args=["--autoplay-policy=no-user-gesture-required"]); c = b.new_context(viewport=dict(width=W, height=H)); p = c.new_page(); err = []; bad = []
p.on("pageerror", lambda e: err.append(str(e) + (e.stack or "")[:400])); p.on("console", lambda m: err.append(m.text) if m.type in ("error", "warning") else None)
p.goto(pw.URL); p.wait_for_selector(".gate .big", timeout=60000); p.click(".gate .big")
p.wait_for_function("LIST.every(q=>Object.keys(TAKES[q.id]||{}).every(l=>Sound.bufs[q.id]&&Sound.bufs[q.id][l]))", timeout=60000)
ids = p.evaluate("LIST.map(q=>q.id)"); print(len(ids), "sounds,", p.evaluate("LIST.reduce((n,q)=>n+A.takes(q.id).length,0)"), "takes decoded")
# step each scene by hand, one full round with each take, and note what the page really starts
p.evaluate("""()=>{ window.realSnd=Sound.play; window.L0=requestAnimationFrame; window.got=[]; const s=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(...a){ for(const id in Sound.bufs) for(const l in Sound.bufs[id]) if(Sound.bufs[id][l].buf===this.buffer) got.push(id+l); return s.apply(this,a); }; }""")
for i, sid in enumerate(ids):
    r = p.evaluate("""async(i)=>{ const G0=A.go; open1(i); const id=A.cue().id, n=SCENES[id].len, out={first:0,takes:'',others:0}; A.go=false; const mid=Math.round(n*0.4);
      for(const l of A.takes()){ A.auto=false; A.take=l; got.length=0; begin1(); const at=[]; A.go=true; for(let t=0;t<n&&UI.modal!=='end';t++){ const k=got.length; Sound.last={}; stepGame(); if(A.t%20===0||id==='wind'||id==='rain') { G.wind=G.fixWind; G.rain=G.fixRain; Sound.ambience(); } if(got.length>k&&!at.length) at.push(t); } A.go=false; if(got.includes(id+l)) out.takes+=l; out.first=at[0]; out.n=got.filter(x=>x===id+l).length; out.others+=got.filter(x=>x!==id+l).length; if(UI.modal==='end') UI.close(); }
      A.take='A'; begin1(); A.go=true; for(let t=0;t<Math.max(out.first+4,10)&&UI.modal!=='end';t++) stepGame(); A.go=false; render(); if(G.players[0].el) UI.hud(true); return out; }""", i)
    good = r["takes"] == "ABCDE" and not r["others"]; print("PASS" if good else "FAIL", sid, r)
    if not good: bad.append(sid)
    p.screenshot(path=pw.SHOTS / f"aud_{i+1:02d}_{sid}.png"); p.evaluate("A.go=true")
p.evaluate("for(const k in PICKED) delete PICKED[k]; A.keep={};open1(0)"); p.keyboard.press("Shift+A"); p.keyboard.press("Shift+C"); p.keyboard.press("ArrowDown"); p.click(".take:nth-child(2) .use"); p.keyboard.press("ArrowDown"); p.click(".none"); assert p.evaluate("A.cue().code") == "04"
p.click("text=Copy choices"); print("choices:", p.input_value("textarea")); assert p.input_value("textarea") == "01AC 02B 03-"
p.wait_for_timeout(500); p.screenshot(path=pw.SHOTS / f"aud_page_{W}.png"); print("failed", bad, "errors", err[:4]); b.close(); pwr.stop(); sys.exit(1 if bad or err else 0)
