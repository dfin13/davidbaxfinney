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
seen = {p["ahn"]: p for p in D["people"]}
for x in extras:
    for p in x.get("people", []):  # new ancestors, and names for those shown as not yet named
        if p["ahn"] not in seen or seen[p["ahn"]].get("ph"):
            if p["ahn"] in seen:
                D["people"].remove(seen[p["ahn"]])
            seen[p["ahn"]] = p
            D["people"].append(p)
    for f in x.get("fill", []):
        for key, v in f.items():
            if f["ahn"] in seen and key != "ahn":
                seen[f["ahn"]].setdefault(key, v)
    for k in D["kin"]:
        k.update(x.get("patch", {}).get(k["name"], {}))
    for k in x.get("add", []) + x.get("kin", []):
        same = [o for o in D["kin"] if o["name"].lower() == k["name"].lower()]  # one person reached by two routes
        if any(not o.get("b") or not k.get("b") or o["b"] == k["b"] for o in same) or k["near"] not in seen:
            continue
        D["kin"].append(k)
for a in sorted(seen):  # keep every line unbroken down to the family
    c = a // 2
    while c > 7 and c not in seen:
        seen[c] = {"ahn": c, "name": "Not yet named", "ph": True}
        D["people"].append(seen[c])
        c //= 2

txt = json.dumps(D, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
assert not re.search(r'"rel":"your ', txt), "a relationship is still written from one person's side"
lines[di] = "const D=" + txt + ";"
h = "\n".join(lines)

# ---------- page ----------
a = h.index("const relName=a=>{")
b = h.index("\n", a)
h = h[:a] + open(HERE + "/pov.js", encoding="utf-8").read() + h[b:]
sub("esc(x===1?'You':((P.get(x)||{}).name||'?').split(' ')[0])", "esc(x===1?POV.one():((P.get(x)||{}).name||'?').split(' ')[0])")
sub("""<div class="rank">${esc(k.rel||'')}</div>""", """<div class="rank">${esc(POV.kinLine(k))}</div>""")
sub("<br><span>${esc(k.rel||'')}${k.sp?", "<br><span>${esc(POV.kinLine(k))}${k.sp?")
sub("\nshow(location.hash.slice(1)||'net',false);", "\nshow(location.hash.slice(1)||'net',false);POV.start();")
j = h.index("</style>") + 8  # the plainer Constellation theme overrides the explorer's own styles
h = h[:j] + "<style>" + open(HERE + "/constellation.css", encoding="utf-8").read() + "</style>" + h[j:]
for old, new in (("shadowBlur = 18", "shadowBlur = 0"), ("shadowBlur=12", "shadowBlur=0"), ("shadowBlur=8", "shadowBlur=0"),
                 ("shadowBlur=on?20:9", "shadowBlur=on?5:0")):  # no glow on the star map
    sub(old, new)
h = re.sub(r"#f5c451|#e9bd5b", "#E9EEF0", h, flags=re.I)  # the gold accent becomes paper white
h = re.sub(r"rgba\((245,\s*196,\s*81|233,\s*189,\s*91)", "rgba(233,238,240", h)
i = h.rindex("</script>")  # the other styles load after the main page script
h = h[:i] + open(HERE + "/classic.js", encoding="utf-8").read() + h[i:]
sub("<title>Bax Finney Lineage</title>", "<title>Bax de Savignac and Finney</title>")

assert "—" not in h
out = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
       '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">'
       "<style>html{height:100%}body{margin:0}</style></head><body>" + h + "</body></html>")
os.makedirs(HERE + "/../build", exist_ok=True)
open(HERE + "/../build/portal.html", "w", encoding="utf-8").write(out)
print("people", len(D["people"]), "relatives", len(D["kin"]), "who can sign in by name", sum(1 for k in D["kin"] if k.get("liv") and k.get("pos")), "bytes", len(out))
