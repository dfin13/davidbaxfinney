"""Turn the private family explorer into the portal page.

    python3 -I tools/build_portal.py EXPLORER.html [EXTRA.json ...]      writes build/portal.html

EXPLORER.html is the single-file explorer kept outside this repository.
Each EXTRA.json layers more family onto it, in order. Any of these keys:
  "add" or "kin": [relatives]        "patch": {relative's name: fields}   "drop": [names of duplicate relatives]
  "people": [direct ancestors by ahnentafel number]   "fill": [{ahn, missing fields}]
No family data lives in this repository: only build/portal.html (ignored by git)
and its encrypted form, public/portal.bin, ever hold it.
"""
import json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1]
extras = [json.load(open(f, encoding="utf-8")) for f in sys.argv[2:]]
h = open(src, encoding="utf-8").read()


def sub(old, new, count=1):
    global h
    assert h.count(old) == count, (h.count(old), old[:80])
    h = h.replace(old, new)


# ---------- data ----------
lines = h.split("\n")
di = next(i for i, l in enumerate(lines) if l.startswith("const D="))
D = json.loads(lines[di][len("const D="):].rstrip(";").replace("<\\/", "</"))

SIB = re.compile(r"(half-)?(brother|sister) of (.+?)(?:\s*[,;(]|$)", re.I)
for k in D["kin"]:
    m = SIB.match(k.get("rel") or "")
    if m:  # a sibling of someone on the main line; which one is settled below, once every layer is in
        k["pos"], k["sx"] = [k["near"], 1], "m" if m.group(2).lower() == "brother" else "f"
        if m.group(1):
            k["half"] = True
seen = {p["ahn"]: p for p in D["people"]}

UNPLACED = []
PROOFS = []
PEDS = []
LIMIT = 2 ** 53  # the page counts generations with whole numbers kept exact up to here
def same_person(a, b):
    ta, tb = set(re.findall(r"[a-z]+", unicodedata.normalize("NFKD", a).encode("ascii", "ignore").decode().lower())), set(re.findall(r"[a-z]+", unicodedata.normalize("NFKD", b).encode("ascii", "ignore").decode().lower()))
    ta -= {"of", "de", "the", "la", "le", "du"}; tb -= {"of", "de", "the", "la", "le", "du"}
    return bool(ta and tb) and (ta <= tb or tb <= ta or len(ta & tb) >= 2)
def place_chain(t, hit):
    """Put a traced chain into the tree: the steps above the anchor become ancestors, the steps back down become relatives."""
    path = [x for x in (t.get("path") or []) if isinstance(x, dict)]
    a = t.get("anchor")
    if not path or a not in seen or t.get("grade") not in ("documented", "likely", "possible"):
        return
    top = next((i for i, x in enumerate(path) if x.get("top")), None)
    if top is None:
        top = len(path) - 1 if t.get("kind") == "ancestor" else min(len(path) - 1, t.get("up") or 0)
    cur, ahns = a, {0: a}
    for i in range(1, top + 1):
        x = path[i]
        nxt = cur * 2 + (1 if x.get("sx") == "f" else 0)
        if nxt > LIMIT or "not yet named" in x.get("name", ""):
            UNPLACED.append((t["name"], "too deep" if nxt > LIMIT else "unnamed step", x.get("name")))
            return
        old = seen.get(nxt)
        if old and not old.get("ph"):
            if not same_person(old["name"], x["name"]):
                UNPLACED.append((t["name"], "tree has " + old["name"], x["name"]))
                return  # the tree already has someone else here: leave the chain on the characters page
        else:
            if old:
                D["people"].remove(old)
            p = {"ahn": nxt, "name": x["name"], "b": x.get("b"), "d": x.get("d"), "note": x.get("note") or "", "src": x.get("src") or "", "chain": True}
            p = {k: v for k, v in p.items() if v not in (None, "")}
            seen[nxt] = p
            D["people"].append(p)
        cur = nxt
        ahns[i] = cur
    if t.get("kind") == "ancestor":
        for o in hit:
            if not o.get("ahn"):
                o["ahn"] = cur
        return
    if top < 1:
        if a // 2 not in seen:
            return
        line = a // 2  # the chain starts at the shared ancestor: the viewer's side runs through the anchor's own child
        prev = seen[line]["name"]
    else:
        line = ahns.get(top - 1)  # the child of the shared ancestor on the viewer's side
        prev = path[top - 1]["name"]
    ln = []
    for j in range(top + 1, len(path)):
        x = path[j]
        if "not yet named" in x.get("name", ""):
            return
        if re.match(r"\s*((his|her|their) )?(husband|wife|spouse|second husband|second wife)\b", x.get("note") or "", re.I):
            return  # a marriage step, not a child: the chain stops being a line of descent here
        if j == top + 1 and x["name"].strip().lower() == prev.strip().lower():
            UNPLACED.append((t["name"], "chain does not branch at the shared ancestor", x["name"]))
            return
        ln.append(x["name"])
        word = ("brother" if x.get("sx") == "m" else "sister" if x.get("sx") == "f" else "sibling") if j == top + 1 else ("son" if x.get("sx") == "m" else "daughter" if x.get("sx") == "f" else "child")
        rel = f"{word} of {prev}"
        if not any(k["name"].lower() == x["name"].lower() for k in D["kin"]):
            k = {"name": x["name"], "rel": rel, "near": line, "pos": [line, len(ln)], "ln": list(ln), "sx": x.get("sx"), "b": x.get("b"), "d": x.get("d"),
                 "note": x.get("note") or "", "src": x.get("src") or "", "chain": True}
            D["kin"].append({k2: v for k2, v in k.items() if v not in (None, "")})
        prev = x["name"]

for x in extras:
    for p in x.get("people", []):  # new ancestors, and names for those shown as not yet named
        if p["ahn"] not in seen or seen[p["ahn"]].get("ph") or p.pop("replace", False):  # replace: a record now names them properly
            if p["ahn"] in seen:
                D["people"].remove(seen[p["ahn"]])
            seen[p["ahn"]] = p
            D["people"].append(p)
    for f in x.get("fill", []):
        for key, v in f.items():
            if f["ahn"] in seen and key != "ahn":
                seen[f["ahn"]].setdefault(key, v)
    drop = set(x.get("drop", []))  # one person entered twice: the layer names the copy to leave out
    if drop:
        D["kin"] = [k for k in D["kin"] if k["name"] not in drop]
    for k in D["kin"]:
        f = dict(x.get("patch", {}).get(k["name"], {}))
        if "note_add" in f:  # a sentence added to what is already known
            k["note"] = (k.get("note", "") + " " + f.pop("note_add")).strip()
        k.update(f)
    for f in x.get("annot", []):  # sentences added to direct ancestors
        if f["ahn"] in seen:
            seen[f["ahn"]]["note"] = (seen[f["ahn"]].get("note", "") + " " + f["note_add"]).strip()
    for name, facts in (x.get("fun") or {}).items():  # fun facts for characters, shown on their panel
        for o in D.get("figures", []) + D.get("profiles", []):
            if o.get("name", "").lower() == name.lower():
                o["fun"] = facts
    PEDS.extend(x.get("parents", []))
    # corrections from the proof work: move a misplaced branch, remove wrong parents and everyone above them, fix single values
    def _above(a, root):
        while a > root:
            a //= 2
        return a == root
    for mv in x.get("move", []):
        f, to = mv["from"], mv["to"]
        moving = [p for p in D["people"] if _above(p["ahn"], f)]
        for p in moving:
            seen.pop(p["ahn"], None)
        for p in moving:
            d = p["ahn"].bit_length() - f.bit_length()
            p["ahn"] = to * 2 ** d + (p["ahn"] - f * 2 ** d)
            old = seen.get(p["ahn"])
            if old and old is not p:
                D["people"].remove(old)
            seen[p["ahn"]] = p
    for r in x.get("remove", []):
        gone = [p for p in D["people"] if _above(p["ahn"], r)]
        for p in gone:
            D["people"].remove(p)
            seen.pop(p["ahn"], None)
    for c in x.get("correct", []):
        p = seen.get(c.get("ahn"))
        if p is None or not c.get("field"):
            continue
        if c.get("new") in (None, ""):
            p.pop(c["field"], None)
        else:
            p[c["field"]] = c["new"]
    PROOFS.extend(x.get("links", []) if x.get("kind") == "proof" else [])
    for k in x.get("add", []) + x.get("kin", []):
        same = [o for o in D["kin"] if o["name"].lower() == k["name"].lower()]  # one person reached by two routes
        if any(not o.get("b") or not k.get("b") or o["b"] == k["b"] for o in same) or k["near"] not in seen:
            continue
        D["kin"].append(k)
    for t in x.get("ties", []):  # how a character is tied to the family: anchor ancestor, steps up and down, the named chain
        keep = {k: t[k] for k in ("kind", "anchor", "up", "down", "path", "spouse_of", "grade", "fame", "why", "weak") if t.get(k) is not None}
        hit = [o for o in D.get("figures", []) + D.get("profiles", []) if o.get("name", "").lower() == t["name"].lower()]
        for o in hit:
            o["tie"] = keep
            if t.get("fun") and not o.get("fun"):
                o["fun"] = t["fun"]
            if t.get("sx"):
                o["sx"] = t["sx"]
            if not o.get("ahn") and not o.get("near") and t.get("anchor"):
                o["near"] = t["anchor"]  # the ancestor's card lists them under Notable kin
        place_chain(t, hit)
        if not hit and t.get("text") and t.get("grade") in ("documented", "likely", "possible"):
            D.setdefault("figures", []).append({"name": t["name"], "b": t.get("b"), "d": t.get("d"), "link": "kin" if t.get("kind") != "ancestor" else "line",
                                                "quarter": t.get("quarter"), "text": t["text"], "rank": t.get("rank"), "tie": keep, "near": t.get("anchor"), "fun": t.get("fun"), "sx": t.get("sx")})

# pedigrees handed over by researchers: each entry names a child already in the tree and gives both parents with sources;
# resolved in passes, so a parent added in one pass can be the child of the next
def quarter_of(a):
    while a > 7:
        a //= 2
    return a if a >= 4 else None
def _byname(n):
    n = n.strip().lower()
    hits = [a for a, p in seen.items() if not p.get("ph") and p["name"].strip().lower() == n]
    return min(hits) if hits else None
for _ in range(60):
    moved = False
    for e in PEDS:
        if e.get("_done"):
            continue
        c = e.get("child_ahn") if e.get("child_ahn") in seen else _byname(e.get("child", ""))
        if not c:
            continue
        e["_done"] = True
        for role, bit in (("father", 0), ("mother", 1)):
            x = e.get(role)
            if not x or not x.get("name") or "not yet named" in x["name"]:
                continue
            a = 2 * c + bit
            if a > LIMIT:
                continue
            old = seen.get(a)
            if old and not old.get("ph"):
                continue
            if old:
                D["people"].remove(old)
            p = {k: v for k, v in {"ahn": a, "name": x["name"], "b": x.get("b"), "d": x.get("d"), "bp": x.get("bp"), "note": x.get("note") or x.get("text") or "",
                                   "src": x.get("src") or "", "chain": True, "grade": x.get("grade")}.items() if v not in (None, "")}
            seen[a] = p
            D["people"].append(p)
            moved = True
            if (x.get("fame") or 0) >= 2 and x.get("text"):  # a notable ancestor also gets a card on the characters page
                D.setdefault("figures", []).append({"name": x["name"], "b": x.get("b"), "d": x.get("d"), "link": "line", "ahn": a, "quarter": quarter_of(a),
                                                    "text": x["text"], "rank": x.get("rank"), "fun": x.get("fun"), "sx": "f" if bit else "m",
                                                    "tie": {"kind": "ancestor", "grade": x.get("grade") or "likely", "fame": x.get("fame"), "why": x.get("why")}})
    if not moved:
        break
print("pedigree entries placed:", sum(1 for e in PEDS if e.get("_done")), "of", len(PEDS))

# proof verdicts: a proven link stops being "likely"; a contradicted one makes the chain only "possible"
def _k(a, b):
    return frozenset((a.strip().lower(), b.strip().lower()))
VERD = {}
for l in PROOFS:
    if l.get("from") and l.get("to"):
        VERD[_k(l["from"], l["to"])] = l
for o in D.get("figures", []) + D.get("profiles", []):
    t = o.get("tie")
    if not t or not t.get("weak"):
        continue
    left, bad = [], False
    for w in t["weak"]:
        v = VERD.get(_k(w.get("from", ""), w.get("to", "")))
        if v and v.get("verdict") == "proven":
            continue
        if v and v.get("verdict") == "contradicted":
            bad = True
            w = dict(w, why=(v.get("evidence") or w.get("why", "")))
        elif v and v.get("verdict") == "strengthened":
            w = dict(w, why=(w.get("why", "") + " " + (v.get("evidence") or "")).strip())
        left.append(w)
    t["weak"] = left
    if bad:
        t["grade"] = "possible"
    elif not left and t.get("grade") == "likely":
        t["grade"] = "documented"

# one person, one record: characters reached by several researchers or under several names are merged, and so are relatives
def _nm(n):
    n = unicodedata.normalize("NFKD", n or "").encode("ascii", "ignore").decode().lower()
    n = re.sub(r"\(.*?\)|'[^']*'", " ", n)
    n = re.sub(r"\b(sir|saint|st|lady|lord|dame|hon|rev|dr|col|gov|capt|captain|king|queen)\b\.?", " ", n)
    return " ".join(re.sub(r"[^a-z ]", " ", n).split())
def _yr(v):
    m = re.match(r"\d{4}", str(v or ""))
    return m.group(0) if m else ""
_GR = {"documented": 3, "likely": 2, "possible": 1}
def _same(a, b):
    na, nb = _nm(a.get("name")), _nm(b.get("name"))
    if not na or not nb:
        return False
    if na == nb:
        return True
    ta, tb = na.split(), nb.split()
    if ta[0] != tb[0]:
        return False
    ba, bb, da, db = _yr(a.get("b")), _yr(b.get("b")), _yr(a.get("d")), _yr(b.get("d"))
    if ba and ba == bb and da and da == db:
        return True
    return bool(ba and ba == bb and (set(ta) <= set(tb) or set(tb) <= set(ta)))
def _merge(keep, o):
    for k, v in o.items():
        if k == "fun":
            have = {_nm(f.get("t", ""))[:60] for f in keep.get("fun") or []}
            keep["fun"] = (keep.get("fun") or []) + [f for f in v or [] if _nm(f.get("t", ""))[:60] not in have]
        elif k == "tie":
            t0 = keep.get("tie")
            if not t0 or _GR.get((v or {}).get("grade"), 0) > _GR.get(t0.get("grade"), 0) or (_GR.get((v or {}).get("grade"), 0) == _GR.get(t0.get("grade"), 0) and len(json.dumps(v)) > len(json.dumps(t0))):
                keep["tie"] = v
        elif k == "text":
            if len(v or "") > len(keep.get("text") or ""):
                keep["text"] = v
        elif keep.get(k) in (None, "", []):
            keep[k] = v
def _dedupe(items):
    out = []
    for o in sorted(items, key=lambda o: (0 if o.get("ahn") else 1, o.get("ahn") or 0, -len(o.get("text") or ""))):
        hit = next((k for k in out if _same(k, o)), None)
        if hit:
            if o.get("ahn") and not hit.get("ahn"):
                hit["ahn"] = o["ahn"]
            _merge(hit, o)
        else:
            out.append(o)
    return out
_n0 = len(D.get("figures", [])) + len(D.get("profiles", []))
_prof = _dedupe(D.get("profiles", []))
_pn = {_nm(p["name"]) for p in _prof}
_figs = _dedupe([f for f in D.get("figures", [])])
for f in list(_figs):  # a person with a profile keeps the profile; what the figure knew is folded into it
    m = next((p for p in _prof if _same(p, f)), None)
    if m:
        _merge(m, f)
        _figs.remove(f)
D["profiles"], D["figures"] = _prof, _figs
_k0 = len(D["kin"])
_seen_k = {}
_kin = []
for k in D["kin"]:
    nm = _nm(k["name"])
    if "not known" in k["name"] or "not yet named" in k["name"] or not nm:
        _kin.append(k)
        continue
    key = (nm, _yr(k.get("b")) or re.sub(r"\W+", " ", (k.get("rel") or "").lower()).strip())
    if key in _seen_k:
        _merge(_seen_k[key], k)
        continue
    _seen_k[key] = k
    _kin.append(k)
D["kin"] = _kin
print("duplicates merged: characters", _n0 - len(D["figures"]) - len(D["profiles"]), "relatives", _k0 - len(D["kin"]))

# "brother of X": X is the line person the record names. Some records set near to X's parent (where the star
# hangs on the map), so the name decides, and near is used only when the name cannot be matched.
def toks(s):
    s = unicodedata.normalize("NFKD", re.sub(r"\([^)]*\)", " ", s)).encode("ascii", "ignore").decode().lower()
    return {t for t in re.findall(r"[a-z]+", s) if t not in ("the", "of", "de", "du", "la", "le", "d")}
def named(rel, near):
    want = toks(SIB.match(rel).group(3))
    for c in (near, near // 2, 2 * near, 2 * near + 1):  # the record's own person, then the child and parents
        p = seen.get(c)
        if want and p and not p.get("ph") and want <= toks(p["name"].replace("'", " ")):
            return c
    return None
moved, disagree, unmatched = {}, [], []
for k in D["kin"]:
    m = SIB.match(k.get("rel") or "")
    if not m or k["near"] not in seen:
        continue
    a = named(k["rel"], k["near"])
    if a is None:
        other = SIB.match(k["rel"]).group(3).strip()
        if any(o["name"] == other for o in D["kin"]):  # a brother of a relative, not of a line person: no place on the line
            unmatched.append(k["name"] + " (sibling of the relative " + other + ")")
            k.pop("pos", None)
            k.pop("ln", None)
            continue
        unmatched.append(k["name"])
        a = k["pos"][0] if k.get("pos") and k["pos"][1] == 1 else k["near"]
    elif a != k["near"]:
        disagree.append(f'{k["name"]} ({k["rel"]}): near {k["near"]}, line person {a}')
    old = k.get("pos")
    k["pos"] = [a, 1]
    k.setdefault("sx", "m" if m.group(2).lower() == "brother" else "f")
    if m.group(1):
        k["half"] = True
    if old and old[0] != a:
        moved[k["name"]] = (old[0], a)
for k in D["kin"]:  # their descendants move with them
    ln = k.get("ln") or []
    if k.get("pos") and k["pos"][1] > 1 and ln and ln[0] in moved and k["pos"][0] == moved[ln[0]][0]:
        k["pos"][0] = moved[ln[0]][1]
if disagree:
    print("sibling records whose near is not the named line person (placed by the name):\n  " + "\n  ".join(disagree))
if unmatched:
    print("sibling records placed by near (name not matched):", ", ".join(unmatched))
for x in D["people"] + D["kin"]:  # doubts and grades stay in the vault; the page shows findings
    x.pop("caveat", None)
AHN = re.compile(r"\bahn \d", re.I)
names = {p["ahn"]: p["name"] for p in D["people"]}
def unahn(t):  # the evidence lines name the person already; drop the number, or put the name in its place
    t = re.sub(r"\s*\(ahn [\d, and]+\)?", "", t)
    t = re.sub(r",\s*ahn \d+", "", t)
    return re.sub(r"\bahn (\d+)\b", lambda m: names.get(int(m.group(1)), "a direct ancestor"), t)
for e in D.get("evidence", []):
    for f in ("t", "s"):
        if isinstance(e.get(f), str):
            e[f] = unahn(e[f])
for k in D["kin"]:  # a line of descent starts at the brother or sister it descends from
    if k.get("pos") and k["pos"][1] == 1 and not k.get("ln"):
        k["ln"] = [k["name"]]
for a in sorted(seen):  # keep every line unbroken down to the family
    c = a // 2
    while c > 7 and c not in seen:
        seen[c] = {"ahn": c, "name": "Not yet named", "ph": True}
        D["people"].append(seen[c])
        c //= 2

for pr in D.get("profiles", []):  # headlines read as English
    if pr.get("rank") == "Slovak immigrant of refinery Bayonne":
        pr["rank"] = "Slovak immigrant to Bayonne, the refinery city"
for k in ("cousins", "cousinTotal"):  # the old DNA page's match list: not carried into the archive
    D.pop(k, None)
txt = json.dumps(D, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
assert not re.search(r'"rel":"your ', txt), "a relationship is still written from one person's side"
assert not AHN.search(txt), "an internal ahnentafel number is on screen: " + AHN.search(txt).string[AHN.search(txt).start() - 80:AHN.search(txt).start() + 20]
lines[di] = "const D=" + txt + ";"
h = "\n".join(lines)

# ---------- page ----------
# the DNA tab is tools/dna.js. The explorer's own DNA page goes: its drawing code, its 23andMe chromosome
# segments (SEG) and the island-thread table (FAMX). The two lines 23andMe named stay, as DNAREP, for the
# "As reported by 23andMe" part of the DNA tab.
a = h.index("/* ---------- dna ---------- */")
b = h.index("/* ---------- stories ---------- */")
haps = re.findall(r'<div class="hap">([^<]+)</div>', h[a:b])
assert len(haps) == 2, haps
h = h[:a] + "function drawDNA(){}\nconst DNAREP=" + json.dumps({"y": haps[0], "mt": haps[1]}) + ";\n" + h[b:]
for name in ("SEG", "FAMX"):
    h, n = re.subn(r"\nconst " + name + r"=[^\n]*;\n", "\n", h, count=1)
    assert n == 1, name
# refined origins: the data goes in before the breakdown code; the two places that show a breakdown use it
ORIGP = os.path.join(os.path.dirname(os.path.abspath(src)), "origins_refined.json")
if os.path.exists(ORIGP):
    O = json.load(open(ORIGP, encoding="utf-8"))
    o = json.dumps({k: O[k] for k in ("taxonomy", "groups", "aliases", "terminal", "people")}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    sub("const MIXC=new Map();", "const ORIG=" + o + ";\n" + open(HERE + "/origins.js", encoding="utf-8").read() + "\nconst MIXC=new Map();")
    sub("const m=mixOf(a);if(m&&!p.ph)L+=mixHTML(m,", "const m=mixOf(a);if(m&&!p.ph&&!p.chain)L+=ORIGF.html(a,")
    sub("ORIGF.html(a,p.mix&&a<=3?'Ancestry, from DNA':'Ancestry, from the family tree')", "ORIGF.html(a,a<=7?'Ancestry, from DNA and records':'Ancestry, from the family tree')")
# sources: every person's records, trees, books and notices (sources.json, made in the vault by sources_build.py);
# only titles, years, places, repositories and addresses go in, never the vault's file paths or grades
SRCP = os.path.join(os.path.dirname(os.path.abspath(src)), "sources.json")
if os.path.exists(SRCP):
    S = json.load(open(SRCP, encoding="utf-8"))
    keep = lambda L: [{k: s[k] for k in ("t", "k", "y", "pl", "r", "u", "si") if k in s} for s in L]
    s_ = json.dumps({"p": {a: keep(L) for a, L in S["people"].items()}, "k": {n: keep(L) for n, L in S["kin"].items()}},
                    ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    assert not AHN.search(s_), "an internal ahnentafel number is in the sources"
    sub("const evLink=", "const SRCS=" + s_ + ";\n" + open(HERE + "/sources.js", encoding="utf-8").read() + "\nconst evLink=")
    sub("const ev=evFor(p);if(ev.length||p.src)L+=", "const ev=evFor(p),SX=FPSrc.html({a});if(SX)L+=SX;else if(ev.length||p.src)L+=")
if os.path.exists(HERE + "/starmap.py"):  # how the star map draws the living, the unknown and the distant
    scope = {}
    exec(open(HERE + "/starmap.py", encoding="utf-8").read(), scope)
    h = scope["apply"](h)
a = h.index("const relName=a=>{")
b = h.index("\n", a)
h = h[:a] + open(HERE + "/pov.js", encoding="utf-8").read() + h[b:]
sub("esc(x===1?'You':((P.get(x)||{}).name||'?').split(' ')[0])", "esc(x===1?POV.one():((P.get(x)||{}).name||'?').split(' ')[0])")
sub("""<div class="rank">${esc(k.rel||'')}</div>""", """<div class="rank">${esc(POV.kinLine(k))}</div>""")
sub("<br><span>${esc(k.rel||'')}${k.sp?", "<br><span>${esc(POV.kinLine(k))}${k.sp?")
sub("hits.push([k.name,k.rel||'',", "hits.push([k.name,POV.kinLine(k)||'',")  # search results say how the relative is related to the viewer
# a short name never cuts a bracket in half ("Mother: Maria Palicay)"): the bracketed part goes first
sub("const short=(n,max)=>{if(!n)return'';if(n.length<=max)return n;",
    "const short=(n,max)=>{if(!n)return'';n=n.replace(/\\s*\\([^)]*\\)/g,'').replace(/\\s+/g,' ').trim();if(n.length<=max)return n;")
# the place of death is said once: not as a fact when the life's bullets already say it
sub("if(p.dp)f.push(['Died at',p.dp]);", "if(p.dp&&!((pr&&pr.facts)||[]).some(x=>x.includes(p.dp)))f.push(['Died at',p.dp]);")
# the fourth family is called by its whole name everywhere
# a character's card shows whole sentences and a "Read more"; the full text opens with the card
sub("<p>${esc((o.text||'').slice(0,210))}${(o.text||'').length>210?'…':''}</p>",
    "<p>${(t=>{if(t.length<=230)return esc(t);let c='';for(const x of t.match(/[^.!?]+[.!?]+[\\])'\"]*\\s*/g)||[t]){if(c&&(c+x).length>230)break;c+=x}if(!c||c.length>320)c=t.slice(0,220).replace(/\\s+\\S*$/,'')+'\u2026';return esc(c.trim())+' <span class=\"more\">Read more</span>'})(o.text||'')}</p>")
# the generation rings on the star map are drawn on the canvas, where the page's French cannot reach: they say it themselves
sub("const lb=g===1?'Parents':g===2?'Grandparents':g===3?'Great-grandparents':(g-2)+' greats';",
    "const lb=g===1?'Parents':g===2?T('Grandparents','Grands-parents'):g===3?T('Great-grandparents','Arrière-grands-parents'):T((g-2)+' greats',g+'e génération');")
# the view's name goes in the address only once the page has loaded: #net and #globe are also the ids of the two canvases, and a
# browser that sees the address name an element while the page is loading scrolls to it (on a phone, under the header)
sub("if(push){try{history.replaceState(null,'','#'+v)}catch(e){}",
    "if(push){const w=()=>{try{history.replaceState(null,'','#'+v)}catch(e){}};if(document.readyState==='complete')w();else addEventListener('load',()=>setTimeout(w,0),{once:true})")
sub("[7,'Fondaumière']", "[7,'Juppin de Fondaumière']", 2)
sub("7:'Fondaumière'}", "7:'Juppin de Fondaumière'}")
sub("\nshow(location.hash.slice(1)||'net',false);", "\nshow(location.hash.slice(1)||'net',false);POV.start();")
i = h.rindex("</script>")  # the other styles load after the main page script
h = h[:i] + "".join(open(HERE + "/" + f, encoding="utf-8").read() for f in ("tabs.js", "styles.js", "share.js", "sharecard.js", "livemap.js", "story.js", "oldmap.js", "tree.js", "everyone.js", "timeline.js", "welcome.js", "dna.js", "roots.js", "i18n.js")) + h[i:]
# the "Where we come from" map: region outlines (tools/origins_geo.py) and, when present, the reference-panel painting summary
_og = os.path.join(os.path.dirname(os.path.abspath(src)), "origins_geo.json")
if os.path.exists(_og):
    _gj = open(_og, encoding="utf-8").read().replace("</", "<\\/")
    _df = os.path.join(os.path.dirname(os.path.abspath(src)), "dna_fine.json")
    _dj = open(_df, encoding="utf-8").read().replace("</", "<\\/") if os.path.exists(_df) else "{}"
    i = h.rindex("</script>")
    h = h[:i] + "\nwindow.FP_OGEO=" + _gj + ";window.FP_DNAFINE=" + _dj + ";\n" + h[i:]
sub("const LAND=", "const LAND=window.FP_LAND=")  # the Old Map style draws the same coastlines
sub("<title>Bax Finney Lineage</title>", "<title>Family: Explained</title>")
sub('<div class="brand">Bax de Savignac <span>&amp;</span> Finney</div>', '<div class="brand">Family<i class="fp-colon"></i> Explained</div>')

# names: "Bax de Savignac" stops with Gaetan's generation; his children and theirs are plain Bax.
# Nicole is Sharon Ehlers' daughter, Jean-Pierre's stepdaughter (Gaetan's memoir), so she carries no Bax name.
RENAMES = {"Isabelle Bax de Savignac": "Isabelle Bax", "Jean-Pierre Bax de Savignac": "Jean-Pierre Bax",
           "Caroline Bax de Savignac": "Caroline Bax", "Catherine Bax de Savignac": "Catherine Bax",
           "Timothy Bax de Savignac": "Timothy Bax", "Nicole Bax de Savignac": "Nicole",
           "Mélissa": "Melissa",  # her own spelling, per David
           "Mother Marie-Augustine (Caroline Lenferna de Laresle)": "Caroline Lenferna de Laresle"}  # her name; the note gives her name in religion
for old, new in RENAMES.items():
    h = h.replace(old, new)
assert "—" not in h
out = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
       '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">'
       "<style>html{height:100%}body{margin:0}</style></head><body>" + h + "</body></html>")
os.makedirs(HERE + "/../build", exist_ok=True)
open(HERE + "/../build/portal.html", "w", encoding="utf-8").write(out)
print("chains not placed:", len(UNPLACED)); [print("  ", u) for u in UNPLACED[:40]]
print("people", len(D["people"]), "relatives", len(D["kin"]), "who can sign in by name", sum(1 for k in D["kin"] if k.get("liv") and k.get("pos")), "bytes", len(out))
