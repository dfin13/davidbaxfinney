"""Copy of a DNA results file for publishing, without results that are extremely negative and give nothing to act on.
The full file stays in the vault; only the copy that gets locked onto the site is trimmed.

  python3 tools/dnascrub.py results.json out.json

Rules (any person):
- mind and behaviour scores on the unfavourable side and extreme: risk traits at percentile 85 or above,
  good traits (happiness, intelligence, education, wellbeing) at 15 or below.
- carrier calls of a dominant disorder as homozygous: on a chip these are read errors, and alarming.
Health scores where something can be done (screening, diet, sun, blood pressure) are kept."""
import json, re, sys

RISK = re.compile(r"depress|adhd|autis|bipolar|schizo|neurotic|lonel|insomnia|ever smoked|anxiety|ptsd|anorexia|suicid|alcohol (use )?disorder|cannabis use disorder|mood", re.I)
GOOD = re.compile(r"happiness|well-?being|intelligence|cognitive|educational|life satisfaction", re.I)
DOMINANT = re.compile(r"neurofibromatosis|huntington|marfan|polycystic kidney disease, autosomal dominant", re.I)

def pct(x):
    for k in ("percentile", "percentile_population_score", "pct"):
        v = x.get(k)
        if isinstance(v, (int, float)):
            return v
    return None

hidden = set()
def judge(src):
    for m in src.get("mind") or []:
        t, p = m.get("trait", ""), pct(m)
        if p is None:
            continue
        if (RISK.search(t) and p >= 85) or (GOOD.search(t) and p <= 15):
            hidden.add(t)

def drop(x):
    if isinstance(x, dict):
        t = x.get("trait") or x.get("name") or ""
        if t in hidden:
            return None
        c = x.get("condition") or ""
        if DOMINANT.search(c) and re.search(r"homozygous|two copies", str(x.get("status", "")) + " " + str(x.get("zygosity", "")), re.I):
            hidden.add(c)
            return None
        return {k: v for k, v in ((k, drop(v)) for k, v in x.items()) if v is not None or x[k] is None}
    if isinstance(x, list):
        return [y for y in (drop(v) for v in x) if y is not None]
    if isinstance(x, str) and hidden and any(h in x for h in hidden):
        return x  # free text is left as written; the trait records themselves are gone
    return x

src = json.load(open(sys.argv[1]))
for k in ("indel_probes",):  # ambiguous chip indel readings stay in the vault
    (src.get("health") or {}).pop(k, None)
judge(src)
out = drop(src)
def clean(x):  # NaN and infinity are not JSON: the page could not read the file
    if isinstance(x, float) and (x != x or x in (float("inf"), float("-inf"))):
        return None
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, list):
        return [clean(v) for v in x]
    return x
json.dump(clean(out), open(sys.argv[2], "w"), ensure_ascii=False, allow_nan=False)
print("left out:", "; ".join(sorted(hidden)) or "nothing")
