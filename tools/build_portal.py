"""Turn the private family explorer into the portal page.

    python3 -I tools/build_portal.py EXPLORER.html [KIN.json] > nothing; writes build/portal.html

EXPLORER.html is the single-file explorer kept outside this repository.
KIN.json (optional) holds {"add": [relatives], "patch": {name: fields}}.
No family data lives in this repository: only build/portal.html (ignored by git)
and its encrypted form, public/portal.bin, ever hold it.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1]
extra = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else {}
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
    k.update(extra.get("patch", {}).get(k["name"], {}))
have = {(k["name"].lower(), k["near"]) for k in D["kin"]}
ahns = {p["ahn"] for p in D["people"]}
D["kin"] += [k for k in extra.get("add", []) if (k["name"].lower(), k["near"]) not in have and k["near"] in ahns]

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
