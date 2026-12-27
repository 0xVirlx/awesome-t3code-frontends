#!/usr/bin/env python3
"""Stores each project's GitHub stars in data.json and orders the README tables by them.

Needs the gh CLI, signed in. Run from anywhere: scripts/stars.py
Stars belong to the repository that holds the code. Entries that live inside T3 Code itself
or inside a catalog's repository get none, because those stars are not theirs.
"""
import json, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
NOT_THEIRS = {"pingdotgg/t3code", "nihar5hah/t3swap", "0xvirlx/awesome-t3code-frontends"}

def repo_of(url):
    m = re.match(r"https://github\.com/([\w.-]+/[\w.-]+)", url)
    return m[1].removesuffix(".git").lower() if m else None

data = json.loads((ROOT / "data.json").read_text())
cache = {}
for e in data["entries"]:
    repo = repo_of(e["repo"])
    if not repo or repo in NOT_THEIRS:
        e.pop("stars", None)
        continue
    if repo not in cache:
        q = subprocess.run(["gh", "api", f"repos/{repo}", "--jq", ".stargazers_count"], capture_output=True, text=True)
        if q.returncode:
            print("skipped", repo, q.stderr.strip()[:80])
        cache[repo] = int(q.stdout) if not q.returncode else None
    if cache[repo] is not None:
        e["stars"] = cache[repo]
(ROOT / "data.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")

stars = {e["repo"]: e.get("stars", 0) for e in data["entries"]}
ROW = re.compile(r"\*\*\[.*?\]\((.*?)\)\*\*<br>by (\S+?)(?: · ★ \d+)?(?=<| \|)")

def mark(line):
    return ROW.sub(lambda m: m[0].split(" · ★ ")[0] + (f" · ★ {stars[m[1]]}" if stars.get(m[1]) else ""), line)

def key(line):
    m = ROW.search(line)
    return -stars.get(m[1], 0) if m else 0

out, rows = [], []
for line in (ROOT / "README.md").read_text().split("\n"):
    if line.startswith("| ") and ROW.search(line):
        rows.append(mark(line))
        continue
    out += sorted(rows, key=key) + [line]
    rows = []
(ROOT / "README.md").write_text("\n".join(out + sorted(rows, key=key)))
print(len(cache), "repositories;", sum(e.get("stars", 0) > 0 for e in data["entries"]), "entries with stars")
