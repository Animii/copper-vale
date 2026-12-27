"""Shared browser harness. Uses the newest Chromium already installed."""
import glob, os, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
SHOTS = pathlib.Path(__file__).resolve().parent / "shots"
SHOTS.mkdir(exist_ok=True)


def exe():
    base = os.environ["LOCALAPPDATA"] + r"\ms-playwright"
    return sorted(glob.glob(base + r"\chromium_headless_shell-*\*\chrome-headless-shell.exe"))[-1]


class Game:
    def __init__(self, w=1280, h=720, touch=False, dpr=1):
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch(executable_path=exe())
        self.c = self.b.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, device_scale_factor=dpr)
        self.p = self.c.new_page()
        self.err = []
        self.p.on("pageerror", lambda e: self.err.append(str(e) + "\n" + (e.stack or "")[:600]))
        self.p.on("console", lambda m: self.err.append(m.text) if m.type == "error" else None)
        self.p.goto(URL)
        self.p.wait_for_function("typeof UI!=='undefined' && UI.modal==='title'", timeout=60000)

    def ev(self, s):
        return self.p.evaluate(s)

    def shot(self, n):
        self.p.screenshot(path=SHOTS / (n + ".png"))

    def start(self, sid, plus=True, players=1):
        self.ev(f"(SET.plus={str(plus).lower()},SET.players={players},UI.close(),begin('{sid}'))")

    def close(self):
        self.b.close()
        self.pw.stop()
