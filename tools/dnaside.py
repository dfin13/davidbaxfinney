"""Rows for "You and your mother, side by side" on a child's DNA page.

  python3 tools/dnaside.py child_results.json parent_results.json   -> prints JSON rows [[label, child, parent], ...]

Reads two full results files (pipeline me_dna.json) and picks the plain facts worth comparing. Nothing is uploaded.
"""
import json, re, sys


def pick(d):
    a = d.get("ancestry") or {}
    ad = (a.get("admixture") or {}).get("broad") or {}
    eu = sum(v for k, v in ad.items() if isinstance(v, (int, float)) and "European" in k)
    sa = ad.get("South Asian (Indian)")
    deep = a.get("ancient") or {}
    lin = d.get("lineages") or {}
    st = d.get("structure") or {}
    blood = {b.get("system"): b.get("result") for b in d.get("blood") or [] if isinstance(b, dict)}
    risk = (d.get("health") or {}).get("risk") or []
    apoe = next((r.get("result") for r in risk if isinstance(r, dict) and re.fullmatch(r"e\d/e\d", str(r.get("result", "")))), None)
    traits = [t.get("result", "") for t in d.get("traits") or [] if isinstance(t, dict)]
    lact = next((t for t in traits if "actase" in t), None)
    caf = next((t for t in traits if "caffeine" in t.lower()), None)
    pg = {p.get("gene"): p.get("phenotype") for p in (d.get("health") or {}).get("pharmacogenomics") or [] if isinstance(p, dict)}
    pig = d.get("pigmentation") or {}
    def eye():
        pr = sorted(((v, k) for k, v in ((pig.get("eye") or {}).get("probabilities") or {}).items() if isinstance(v, (int, float))), reverse=True)
        if not pr:
            return None
        if len(pr) > 1 and pr[0][0] - pr[1][0] < 0.05:
            return f"{pr[0][1].lower()} or {pr[1][1].lower()} (too close to call)"
        return f"{pr[0][1].lower()} ({pr[0][0]:.0%})"
    roh = (st.get("roh") or {}).get("total_mb_over_1_5")
    return [
        ("European ancestry", f"{eu:.1f}%" if eu else None),
        ("South Asian trace", f"{sa:.1f}%" if isinstance(sa, (int, float)) else None),
        ("Bronze Age steppe herders", f"{deep.get('Steppe')}%" if deep.get("Steppe") is not None else None),
        ("Early farmers", f"{deep.get('EEF')}%" if deep.get("EEF") is not None else None),
        ("Hunter-gatherers", f"{deep.get('WHG')}%" if deep.get("WHG") is not None else None),
        ("Neanderthal", f"{a.get('neanderthal_pct')}%" if a.get("neanderthal_pct") is not None else None),
        ("Father's line (Y)", (lin.get("y") or {}).get("haplogroup") or "None (women carry no Y)"),
        ("Mother's line (mtDNA)", (lin.get("mt") or {}).get("haplogroup")),
        ("Blood group", blood.get("ABO")),
        ("Eye colour", eye()),
        ("Hair colour", (pig.get("hair") or {}).get("call")),
        ("Milk as an adult", lact),
        ("Caffeine", caf),
        ("APOE", apoe),
        ("CYP2C19 (clopidogrel, some antidepressants)", pg.get("CYP2C19")),
        ("CYP2D6 (codeine, many antidepressants)", pg.get("CYP2D6")),
        ("CYP2C9 (warfarin, painkillers)", pg.get("CYP2C9")),
        ("SLCO1B1 (statins)", pg.get("SLCO1B1")),
        ("Runs of identical DNA", f"{roh} Mb" if roh is not None else None),
    ]


if __name__ == "__main__":
    c, p = (json.load(open(x)) for x in sys.argv[1:3])
    rows = [[lab, cv or "", pv or ""] for (lab, cv), (_, pv) in zip(pick(c), pick(p)) if cv or pv]
    print(json.dumps(rows, ensure_ascii=False))
