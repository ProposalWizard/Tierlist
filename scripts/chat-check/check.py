#!/usr/bin/env python3
"""Which chats changed the same files, and which have work with no patch note.

  python3 scripts/chat-check/check.py [--hours 24] [--branch origin/Harry] [--notes-since 2026-11-28]

Reads git only: every commit names its chat in a "Claude-Session:" line. Run
`git fetch origin` first. It sees SAVED (committed and pushed) work only: ask a
chat, or read its recent events, for work it has not pushed yet.
"""
import argparse, collections, json, os, re, subprocess

ROOT = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True).stdout.strip()
# Rebuilt by tools or added to by every chat: a shared edit here is not a clash of ideas.
ROUTINE = re.compile(r"^(brain/_index|SESSION_LOG\.md|lib/teamRoom/brainBundle\.json|lib/patchNote|lib/admin(Guides|Registry)\.ts|marketing/board\.json)")


def git(*a):
    r = subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True, errors="replace")
    if r.returncode:
        raise SystemExit(f"git {a[0]} failed: {r.stderr.strip()}")
    return r.stdout


def commits(branch, since):
    out = git("log", branch, "--no-merges", f"--since={since}", "--name-only", "--format=%x01%h%x02%s%x02%b%x03")
    for block in out.split("\x01")[1:]:
        head, _, files = block.partition("\x03")
        sha, subject, body = head.split("\x02", 2)
        ids = re.findall(r"session_\w+", body)
        yield sha, subject, ids[-1] if ids else None, [f for f in files.split("\n") if f.strip()]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--hours", type=float, default=24)
    p.add_argument("--branch", default="origin/Harry")
    p.add_argument("--notes-since", default="4 weeks ago")
    a = p.parse_args()
    with open(os.path.join(ROOT, "team/chats.json")) as f:
        names = {c["id"]: c["name"] for c in json.load(f)["chats"]}
    who = lambda s: names.get(s, f"UNKNOWN {s}" if s else "no chat named")

    touched, count = collections.defaultdict(collections.Counter), collections.Counter()
    for _, _, s, files in commits(a.branch, f"{int(a.hours * 60)} minutes ago"):
        count[who(s)] += 1
        for f in files:
            touched[f][who(s)] += 1
    print(f"WORK SAVED ON {a.branch}, LAST {a.hours:g} HOURS")
    for n, c in count.most_common():
        print(f"  {c:4}  {n}")

    pairs = collections.defaultdict(list)
    for f, c in touched.items():
        if len(c) > 1 and not ROUTINE.match(f):
            pairs[tuple(sorted(c))].append(f)
    print("\nSAME FILES CHANGED BY MORE THAN ONE CHAT")
    for group, files in sorted(pairs.items(), key=lambda x: -len(x[1])):
        print(f"  {' + '.join(group)}: {len(files)}")
        for f in sorted(files)[:15]:
            print(f"      {f}")
    if not pairs:
        print("  none")

    # A chat's work counts as written up until its last commit that touched the patch notes.
    waiting, done = collections.Counter(), set()
    for _, _, s, files in commits(a.branch, a.notes_since):  # newest first
        if s in done:
            continue
        if "lib/patchNotesData.ts" in files:
            done.add(s)
        else:
            waiting[who(s)] += 1
    print(f"\nCHANGES SAVED SINCE THAT CHAT'S LAST PATCH NOTE (since {a.notes_since})")
    for n, c in waiting.most_common():
        print(f"  {c:4}  {n}")

    top = 0
    for ref in git("for-each-ref", "--format=%(refname)", "refs/remotes/origin").split():
        r = subprocess.run(["git", "-C", ROOT, "show", f"{ref}:lib/patchNotesData.ts"], capture_output=True, text=True, errors="replace")
        top = max([top, *(int(n) for n in re.findall(r'"version": "0\.(\d+)', r.stdout))])
    print(f"\nHIGHEST PATCH NOTE ON ANY BRANCH: 0.{top}. NEXT FREE: 0.{top + 1}")


main()
