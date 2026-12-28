"""Shared browser harness and pass/fail reporting for every test script.

from pw import *
g = Game(); g.start("vale")
ok("what should be true", value, details)
g.close()

A script exits with 1 if any check failed or a page reported an error, no matter how it ends.
"""

import atexit
import glob
import os
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
SHOTS = pathlib.Path(__file__).resolve().parent / "shots"
SHOTS.mkdir(exist_ok=True)
bad = []  # names of failed checks


def ok(name, good, info=""):
    print("PASS" if good else "FAIL", name, info, flush=True)
    if not good:
        bad.append(name)


@atexit.register
def report():
    if bad:
        print("failed", bad, flush=True)
        sys.stderr.flush()
        os._exit(1)  # sys.exit has no effect this late


def exe():
    """Newest installed headless Chromium, or None to let Playwright use the one that belongs to it."""
    home = pathlib.Path.home()
    bases = [
        os.environ.get("PLAYWRIGHT_BROWSERS_PATH"),
        os.environ.get("LOCALAPPDATA", "") + "/ms-playwright",
        home / ".cache/ms-playwright",
        home / "Library/Caches/ms-playwright",
    ]
    found = [
        f
        for b in bases
        if b
        for f in glob.glob(f"{b}/chromium_headless_shell-*/*/*headless*shell*")
        if re.search(r"[/\\](chrome-headless-shell|headless_shell)(\.exe)?$", f)
    ]
    return max(found, key=lambda f: int(re.search(r"headless_shell-(\d+)", f)[1]), default=None)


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
        if self.err:
            ok("no page errors", False, self.err[:3])
        self.b.close()
        self.pw.stop()
