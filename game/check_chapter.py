#!/usr/bin/env python3
"""Run every `$ node ...` box in one section of README.md and compare it to the transcript.

    python3 check_chapter.py                       # the twelve-call chapter
    python3 check_chapter.py --start "## Move 7" --end "## Move 8"
    python3 check_chapter.py --all                 # every $ box in the file

A box is a line starting with four spaces and "$ ", followed by the output lines (also
four-space indented, or blank inside). Each command runs in this directory. A box whose
output differs is printed with both sides, so a stale transcript is a red line and not a
reader's problem. Exit status is the number of mismatched boxes, capped at 250.
"""
import argparse, subprocess, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))

def boxes(lines):
    out = []
    i = 0
    while i < len(lines):
        ln = lines[i].rstrip("\n")
        if ln.startswith("    $ "):
            cmd = ln[6:]
            want = []
            i += 1
            while i < len(lines):
                nxt = lines[i].rstrip("\n")
                if nxt.startswith("    $ ") or (nxt.strip() and not nxt.startswith("    ")):
                    break
                if not nxt.strip():
                    # a blank line inside a box only continues if another indented line follows
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j < len(lines) and lines[j].startswith("    $ "):
                        break
                if nxt.strip():
                    want.append(nxt[4:])
                i += 1
            out.append((cmd, want))
        else:
            i += 1
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", default="## The board on the table")
    ap.add_argument("--end", default="### The deck question, answered by him")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--readme", default=os.path.join(HERE, "README.md"))
    a = ap.parse_args()

    lines = open(a.readme).readlines()
    if not a.all:
        s = next(i for i, l in enumerate(lines) if l.startswith(a.start))
        e = next(i for i, l in enumerate(lines) if i > s and l.startswith(a.end))
        lines = lines[s:e]

    bs = boxes(lines)
    bad = 0
    for cmd, want in bs:
        r = subprocess.run(cmd, shell=True, cwd=HERE, capture_output=True, text=True)
        got = [l for l in (r.stdout + r.stderr).rstrip("\n").split("\n") if l.strip() or True]
        if r.stdout + r.stderr == "":
            got = []
        want_exit = None
        if want and want[-1].strip().startswith("exit ") and want[-1].strip()[5:].isdigit():
            want_exit = int(want[-1].split()[1]); want = want[:-1]
        if want_exit is not None and r.returncode != want_exit:
            got = got + ["exit %d" % r.returncode]
            want = want + ["exit %d" % want_exit]
        if got != want:
            bad += 1
            print("FAIL  " + cmd)
            for k in range(max(len(got), len(want))):
                g = got[k] if k < len(got) else "<missing>"
                w = want[k] if k < len(want) else "<missing>"
                if g != w:
                    print("      readme: " + w)
                    print("      actual: " + g)
        else:
            print("ok    " + cmd)
    print("%d box(es), %d mismatched" % (len(bs), bad))
    sys.exit(min(bad, 250))

if __name__ == "__main__":
    main()
