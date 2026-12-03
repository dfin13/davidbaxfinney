"""Merge approved family corrections into the live corrections layer.

  python3 tools/apply_corrections.py <explorer folder>

Reads <explorer>/drafts/submissions/pending.json (written by the daily check: a layer with "patch", "correct",
"annot", "add", plus "ids", the submission ids it covers) and folds it into <explorer>/kin_family_submissions.json.
Patches for the same person merge (a later note_add is appended, other fields replace). Prints the ids so they can
be marked applied, then empties the pending file. Nothing is published here.
"""
import json, os, sys

E = sys.argv[1]
pend_p = os.path.join(E, "drafts/submissions/pending.json")
live_p = os.path.join(E, "kin_family_submissions.json")
if not os.path.exists(pend_p):
    print("nothing pending")
    sys.exit(0)
pend = json.load(open(pend_p, encoding="utf-8"))
live = json.load(open(live_p, encoding="utf-8")) if os.path.exists(live_p) else {"made": "auto", "note": "Family corrections"}
for name, f in (pend.get("patch") or {}).items():
    cur = live.setdefault("patch", {}).setdefault(name, {})
    for k, v in f.items():
        if k == "note_add" and cur.get("note_add"):
            cur["note_add"] = (cur["note_add"] + " " + v).strip()
        elif k == "sources":
            cur["sources"] = (cur.get("sources") or []) + [s for s in v if s not in (cur.get("sources") or [])]
        else:
            cur[k] = v
for key in ("correct", "annot", "add", "fill"):
    if pend.get(key):
        live.setdefault(key, []).extend(pend[key])
json.dump(live, open(live_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
ids = pend.get("ids") or []
os.replace(pend_p, pend_p + ".applied")
print(" ".join(ids))
