"""Fold the researchers' drafts into two layers the build reads.

  python3 tools/merge_drafts.py <explorer folder>

Reads drafts/lines/ties_*.json, drafts/hubs/ties_*.json and drafts/characters/ties_gateway.json (chains to notable people
and climbed ancestors) and every proof_*.json (verdicts on single parent-child links). Writes kin_ties_more.json and
kin_proofs.json next to the other layers. When two drafts trace the same person, the better graded, longer-sourced one wins.
"""
import glob, json, os, sys

E = sys.argv[1]
RANK = {"documented": 3, "likely": 2, "possible": 1}


import re
AHN = re.compile(r"\(?\bahn\s*\d+\)?[;,:]?\s*", re.I)


def load(p):
    try:
        return json.loads(AHN.sub("", open(p, encoding="utf-8").read()))
    except Exception as e:  # a draft still being written
        print("skip", os.path.basename(p), e)
        return {}


base = {t["name"].lower() for t in load(os.path.join(E, "kin_ties.json")).get("ties", [])}
ties, proofs = {}, {}
for p in sorted(glob.glob(os.path.join(E, "drafts/lines/ties_*.json")) + glob.glob(os.path.join(E, "drafts/hubs/ties_*.json"))
                + glob.glob(os.path.join(E, "drafts/characters/ties_gateway.json"))):
    for t in load(p).get("ties", []):
        if not isinstance(t, dict) or not isinstance(t.get("name"), str) or t.get("grade") not in RANK or t["name"].lower() in base:
            continue
        if p.endswith("ties_gateway.json") and not t.get("fun_checked"):
            t = dict(t, fun=None)  # facts written from memory wait for a check against their source
        k = t["name"].lower()
        score = (RANK[t["grade"]], len(t.get("path") or []) > 0, len(json.dumps(t)))
        if k not in ties or score > ties[k][0]:
            ties[k] = (score, t)
for p in sorted(glob.glob(os.path.join(E, "drafts/**/proof_*.json"), recursive=True)):
    for l in load(p).get("links", []):
        if isinstance(l, dict) and isinstance(l.get("from"), str) and isinstance(l.get("to"), str) and l.get("verdict"):
            k = frozenset((l["from"].lower(), l["to"].lower()))
            order = {"proven": 4, "contradicted": 3, "strengthened": 2, "unchanged": 1}
            if k not in proofs or order.get(l["verdict"], 0) > order.get(proofs[k]["verdict"], 0):
                proofs[k] = l
peds = []
for p in sorted(glob.glob(os.path.join(E, "drafts/peds/*.json"))):
    peds.extend(load(p).get("parents", []))
json.dump({"made": "auto", "parents": peds}, open(os.path.join(E, "kin_peds.json"), "w"), ensure_ascii=False, indent=1)
chk = load(os.path.join(E, "drafts/characters/fun_checked.json")).get("fun", {})
for _, t in ties.values():
    if t["name"] in chk:
        t["fun"] = chk[t["name"]]
fx = {"correct": [], "remove": [], "people": [], "annot": [], "move": []}
for fp in sorted(glob.glob(os.path.join(E, "drafts/characters/fixes_pass*.json"))):
    one = load(fp)
    for k in fx:
        fx[k].extend(one.get(k, []))
json.dump({"made": "auto", "note": "Corrections from contradictions reviews after pass 1", **fx},
          open(os.path.join(E, "kin_fixes_pass2.json"), "w"), ensure_ascii=False, indent=1)
tier = {"made": "auto", "note": "Families of the contacts David invites (drafts/living/kin_tier2_*.json)", "add": [], "patch": {}, "ties": []}
for fp in sorted(glob.glob(os.path.join(E, "drafts/living/kin_tier2_*.json"))):
    one = load(fp)
    seen_n = {a["name"] for a in tier["add"]}
    tier["add"] += [a for a in one.get("add", []) if isinstance(a, dict) and a.get("name") and a["name"] not in seen_n]
    for n, f in (one.get("patch") or {}).items():
        tier["patch"].setdefault(n, {}).update(f)
    tier["ties"] += [t for t in one.get("ties", []) if isinstance(t, dict)]
json.dump(tier, open(os.path.join(E, "kin_tier2.json"), "w"), ensure_ascii=False, indent=1)
out = [t for _, t in ties.values()]
json.dump({"made": "auto", "note": "Chains from the line, hub and gateway researchers", "ties": out}, open(os.path.join(E, "kin_ties_more.json"), "w"), ensure_ascii=False, indent=1)
json.dump({"made": "auto", "kind": "proof", "links": list(proofs.values())}, open(os.path.join(E, "kin_proofs.json"), "w"), ensure_ascii=False, indent=1)
print("pedigree entries", len(peds), "ties", len(out), "proofs", len(proofs), {v: sum(1 for l in proofs.values() if l["verdict"] == v) for v in ("proven", "strengthened", "unchanged", "contradicted")})
