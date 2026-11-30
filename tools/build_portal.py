"""Turn the private family explorer into the portal page.

    python3 -I tools/build_portal.py EXPLORER.html [EXTRA.json ...]      writes build/portal.html

EXPLORER.html is the single-file explorer kept outside this repository.
Each EXTRA.json layers more family onto it, in order. Any of these keys:
  "add" or "kin": [relatives]        "patch": {relative's name: fields}
  "people": [direct ancestors by ahnentafel number]   "fill": [{ahn, missing fields}]
No family data lives in this repository: only build/portal.html (ignored by git)
and its encrypted form, public/portal.bin, ever hold it.
"""
import json, os, re, sys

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

for k in D["kin"]:
    m = re.match(r"(half-)?(brother|sister) of ", k.get("rel") or "", re.I)
    if m:  # a sibling of someone on the main line
        k["pos"], k["sx"] = [k["near"], 1], "m" if m.group(2).lower() == "brother" else "f"
        if m.group(1):
            k["half"] = True
seen = {p["ahn"]: p for p in D["people"]}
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
    for k in D["kin"]:
        f = dict(x.get("patch", {}).get(k["name"], {}))
        if "note_add" in f:  # a sentence added to what is already known
            k["note"] = (k.get("note", "") + " " + f.pop("note_add")).strip()
        k.update(f)
    for f in x.get("annot", []):  # sentences added to direct ancestors
        if f["ahn"] in seen:
            seen[f["ahn"]]["note"] = (seen[f["ahn"]].get("note", "") + " " + f["note_add"]).strip()
    for k in x.get("add", []) + x.get("kin", []):
        same = [o for o in D["kin"] if o["name"].lower() == k["name"].lower()]  # one person reached by two routes
        if any(not o.get("b") or not k.get("b") or o["b"] == k["b"] for o in same) or k["near"] not in seen:
            continue
        D["kin"].append(k)
for k in D["kin"]:  # a line of descent starts at the brother or sister it descends from
    if k.get("pos") and k["pos"][1] == 1 and not k.get("ln"):
        k["ln"] = [k["name"]]
for a in sorted(seen):  # keep every line unbroken down to the family
    c = a // 2
    while c > 7 and c not in seen:
        seen[c] = {"ahn": c, "name": "Not yet named", "ph": True}
        D["people"].append(seen[c])
        c //= 2

for k in ("cousins", "cousinTotal"):  # the old DNA page's match list: not carried into the archive
    D.pop(k, None)
txt = json.dumps(D, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
assert not re.search(r'"rel":"your ', txt), "a relationship is still written from one person's side"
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
    sub("const m=mixOf(a);if(m&&!p.ph)L+=mixHTML(m,", "const m=mixOf(a);if(m&&!p.ph)L+=ORIGF.html(a,")
    sub("ORIGF.html(a,p.mix&&a<=3?'Ancestry, from DNA':'Ancestry, from the family tree')", "ORIGF.html(a,a<=7?'Ancestry, from DNA and records':'Ancestry, from the family tree')")
# sources: every person's records, trees, books and notices (sources.json, made in the vault by sources_build.py);
# only titles, years, places, repositories and addresses go in, never the vault's file paths or grades
SRCP = os.path.join(os.path.dirname(os.path.abspath(src)), "sources.json")
if os.path.exists(SRCP):
    S = json.load(open(SRCP, encoding="utf-8"))
    keep = lambda L: [{k: s[k] for k in ("t", "k", "y", "pl", "r", "u", "si") if k in s} for s in L]
    s_ = json.dumps({"p": {a: keep(L) for a, L in S["people"].items()}, "k": {n: keep(L) for n, L in S["kin"].items()}},
                    ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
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
sub("\nshow(location.hash.slice(1)||'net',false);", "\nshow(location.hash.slice(1)||'net',false);POV.start();")
i = h.rindex("</script>")  # the other styles load after the main page script
h = h[:i] + "".join(open(HERE + "/" + f, encoding="utf-8").read() for f in ("tabs.js", "styles.js", "share.js", "sharecard.js", "livemap.js", "story.js", "oldmap.js", "tree.js", "everyone.js", "timeline.js", "welcome.js", "dna.js")) + h[i:]
sub("const LAND=", "const LAND=window.FP_LAND=")  # the Old Map style draws the same coastlines
sub("<title>Bax Finney Lineage</title>", "<title>Family: Explained</title>")
sub('<div class="brand">Bax de Savignac <span>&amp;</span> Finney</div>', '<div class="brand">Family<i class="fp-colon"></i> Explained</div>')

# names: "Bax de Savignac" stops with Gaetan's generation; his children and theirs are plain Bax.
# Nicole is Sharon Ehlers' daughter, Jean-Pierre's stepdaughter (Gaetan's memoir), so she carries no Bax name.
RENAMES = {"Isabelle Bax de Savignac": "Isabelle Bax", "Jean-Pierre Bax de Savignac": "Jean-Pierre Bax",
           "Caroline Bax de Savignac": "Caroline Bax", "Catherine Bax de Savignac": "Catherine Bax",
           "Timothy Bax de Savignac": "Timothy Bax", "Nicole Bax de Savignac": "Nicole",
           "Mélissa": "Melissa"}  # her own spelling, per David
for old, new in RENAMES.items():
    h = h.replace(old, new)
assert "—" not in h
out = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
       '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">'
       "<style>html{height:100%}body{margin:0}</style></head><body>" + h + "</body></html>")
os.makedirs(HERE + "/../build", exist_ok=True)
open(HERE + "/../build/portal.html", "w", encoding="utf-8").write(out)
print("people", len(D["people"]), "relatives", len(D["kin"]), "who can sign in by name", sum(1 for k in D["kin"] if k.get("liv") and k.get("pos")), "bytes", len(out))
