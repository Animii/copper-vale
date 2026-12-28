"""Run the test scripts side by side and sum up: python tests/run.py [names...] [-j 4]

Without names it runs every script that checks something on its own. Full output goes to tests/shots/<name>.log.
"""

import argparse
import concurrent.futures as cf
import os
import pathlib
import re
import subprocess
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
LOGS = HERE / "shots"
# Not tests: the harness, this file, and tools that need arguments or a person looking at the pictures.
TOOLS = {"pw", "run", "ai", "look", "tour"}
# These measure speed or real-time movement, so nothing else may run beside them.
ALONE = {"flow", "feel", "scout", "systems", "tutorial"}


def run(name, limit):
    t = time.time()
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
    try:
        r = subprocess.run(
            [sys.executable, str(HERE / f"{name}.py")], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, timeout=limit
        )
        out, code = r.stdout.decode("utf8", "replace"), r.returncode
    except subprocess.TimeoutExpired as e:
        out, code = (e.stdout or b"").decode("utf8", "replace") + f"\nFAIL {name} took longer than {limit} s", 1
    (LOGS / f"{name}.log").write_text(out, encoding="utf8")
    passed, failed = len(re.findall(r"^PASS", out, re.M)), re.findall(r"^FAIL.*", out, re.M)
    good = code == 0 and not failed and passed > 0  # a script that checked nothing has not passed
    print(f"{'ok  ' if good else 'FAIL'} {name:<11} {passed:>3} passed {len(failed):>2} failed {time.time() - t:5.0f} s", flush=True)
    if not good:
        print("\n".join("     " + q[:300] for q in failed or out.strip().splitlines()[-8:] or ["no output"]), flush=True)
    return good, passed


def main():
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("names", nargs="*")
    a.add_argument("-j", type=int, default=min(4, os.cpu_count() or 1), help="scripts at the same time")
    a.add_argument("--limit", type=int, default=600, help="seconds per script")
    o = a.parse_args()
    every = sorted(f.stem for f in HERE.glob("*.py") if f.stem not in TOOLS)
    names = [pathlib.Path(n).stem for n in o.names] or every
    unknown = [n for n in names if n not in every]
    if unknown:
        a.error(f"no such test: {', '.join(unknown)}. There are: {', '.join(every)}")
    LOGS.mkdir(exist_ok=True)
    t = time.time()
    with cf.ThreadPoolExecutor(max(1, o.j)) as pool:
        res = list(pool.map(lambda n: run(n, o.limit), [n for n in names if n not in ALONE]))
    res += [run(n, o.limit) for n in names if n in ALONE]
    lost = sum(not g for g, _ in res)
    print(f"\n{sum(n for _, n in res)} checks in {len(res)} scripts, {lost} scripts failed, {time.time() - t:.0f} s")
    sys.exit(1 if lost else 0)


if __name__ == "__main__":
    main()
