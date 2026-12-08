"""Region outlines for the "Where we come from" map.

    python3 tools/origins_geo.py <explorer folder>

Reads open boundary files in ~/FamilyDNA/ref/geo (Natural Earth 5.1.2, public domain; geoBoundaries gbOpen SVK and POL ADM2,
CC BY 4.0) and writes <explorer>/origins_geo.json: a TopoJSON with two layers, "regions" (one shape per origin region key)
and "base" (country outlines for context). Needs mapshaper (~/FamilyDNA/tools/geo). Nothing is fetched here.
"""
import json, os, re, subprocess, sys, tempfile, unicodedata

E = sys.argv[1]
G = os.path.expanduser("~/FamilyDNA/ref/geo")
MS = os.path.expanduser("~/FamilyDNA/tools/geo/node_modules/.bin/mapshaper")


def plain(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower())


FR = {
    "fr_brittany": "Finistère Côtes-d'Armor Morbihan Ille-et-Vilaine Loire-Atlantique",
    "fr_normandy": "Calvados Manche Orne Eure Seine-Maritime",
    "fr_maine": "Sarthe Mayenne Maine-et-Loire",
    "fr_aunis": "Charente-Maritime",
    "fr_poitou": "Vienne Deux-Sèvres Vendée Charente",
    "fr_guyenne": "Gironde Dordogne Lot-et-Garonne Lot Landes Gers",
    "fr_languedoc": "Aude Hérault Gard Haute-Garonne Tarn",
    "fr_provence": "Bouches-du-Rhône Var Vaucluse Alpes-de-Haute-Provence Alpes-Maritimes",
    "fr_paris": "Paris Seine-et-Marne Yvelines Essonne Hauts-de-Seine Seine-Saint-Denis Val-de-Marne Val-d'Oise",
    "fr_north": "Nord Pas-de-Calais Somme",
    "fr_champagne": "Marne Aube Haute-Marne Ardennes",
    "fr_burgundy": "Yonne Côte-d'Or Nièvre Saône-et-Loire",
    "fr_east": "Moselle Meurthe-et-Moselle Meuse Vosges Bas-Rhin Haut-Rhin",
    "fr_auvergne": "Puy-de-Dôme Cantal Haute-Loire Allier Creuse",
    "fr_lyonnais": "Loire Rhône Isère Drôme",
}
SVK = {  # geoBoundaries names are mangled; match on a few stable letters
    "ca_zemplin_sk": ["humen", "michalovce", "trebi", "vranov", "sobrance"],
    "ca_spis_sk": ["starklubov", "poprad", "gelnica", "spieskn"],
    "ca_zipser": ["kermarok", "levoca"],
    "ca_rusyn": ["medzilaborce", "snina", "stropkov", "svidn"],
}
POL = {"ca_goral": ["tatrzański", "nowotarski"], "ca_rusyn": ["gorlicki"]}
ADM1 = {  # (adm0_a3, name or region) -> key
    ("UKR", "Transcarpathia"): "ca_rusyn",
    ("UKR", "L'viv"): "ca_eastslav", ("UKR", "Ivano-Frankivs'k"): "ca_eastslav",
    ("HUN", "Borsod-Abaúj-Zemplén"): "ca_magyar",
    ("GBR", "Cornwall"): "en_cornwall", ("GBR", "Fermanagh"): "ir_gaelic",
    ("DEU", "Niedersachsen"): "de_luneburg",
    ("BEL", "West Flanders"): "fl_ostend",
    ("IND", "Gujarat"): "in_surat",
    ("CAN", "Québec"): "fr_canada",
}
SC_LOW = "Dumfries and Galloway|Scottish Borders|South Ayrshire|East Ayrshire|North Ayrshire|South Lanarkshire|North Lanarkshire|East Lothian|Midlothian|West Lothian|Edinburgh|Glasgow|Renfrewshire|East Renfrewshire|Inverclyde|Falkirk|Stirling|Fife|Clackmannanshire|West Dunbartonshire|East Dunbartonshire"
UNITS = {"England": ["en_untraced", "en_colonial"], "Scotland": ["sc_untraced"], "Wales": ["en_wales"], "Northern Ireland": ["sc_ulster"]}
COUNTRY = {"FRA": "fr_untraced", "IRL": "ir_untraced", "DEU": "de_untraced", "NLD": "nl_dutch", "LVA": "de_baltic", "FIN": "fi_lab",
           "IND": "in_untraced", "MOZ": "af_recent", "MDG": "af_recent", "AGO": "af_central", "COD": "af_central", "PHL": "sea_lab",
           "EGY": "wa_egypt", "ESP": "se_iberian", "PRT": "se_iberian", "AUT": "de_garrison"}
ITA_N = {"Piemonte", "Lombardia", "Veneto", "Liguria", "Emilia-Romagna", "Friuli-Venezia Giulia", "Trentino-Alto Adige", "Valle d'Aosta"}


def feats(path):
    return json.load(open(os.path.join(G, path), encoding="utf-8"))["features"]


def main():
    out = []
    add = lambda key, geom: out.append({"type": "Feature", "properties": {"r": key}, "geometry": geom})
    fr = {plain(n): k for k, v in FR.items() for n in v.split(" ")}
    a1 = feats("ne_10m_admin_1_states_provinces.geojson")
    for f in a1:
        p = f["properties"]
        a3, nm = p.get("adm0_a3"), p.get("name") or ""
        if a3 == "FRA" and plain(nm) in fr:
            add(fr[plain(nm)], f["geometry"])
        if (a3, nm) in ADM1:
            add(ADM1[(a3, nm)], f["geometry"])
        if a3 == "GBR" and re.fullmatch(SC_LOW, nm or ""):
            add("sc_lowland", f["geometry"])
        if a3 == "ITA" and p.get("region") in ITA_N:
            add("se_italian", f["geometry"])
        if a3 == "ITA" and p.get("region") == "Sardegna":
            add("se_sardinian", f["geometry"])
        if a3 == "IND" and re.search(r"Daman|Dadra", nm):
            add("in_daman", f["geometry"])
    for f in feats("gb_SVK_ADM2.geojson"):
        n = plain(f["properties"]["shapeName"])
        for k, keys in SVK.items():
            if any(plain(x) in n for x in keys):
                add(k, f["geometry"])
    for f in feats("gb_POL_ADM2.geojson"):
        n = f["properties"]["shapeName"].lower()
        for k, keys in POL.items():
            if any(x in n for x in keys):
                add(k, f["geometry"])
    base = []
    for f in feats("ne_50m_admin_0_map_units.geojson"):
        p = f["properties"]
        gu, a3 = p.get("GEOUNIT") or p.get("geounit"), p.get("ADM0_A3") or p.get("adm0_a3")
        for k in UNITS.get(gu, []):
            add(k, f["geometry"])
        home = {"FRA": "France", "NLD": "Netherlands", "PRT": "Portugal", "ESP": "Spain"}
        if a3 in COUNTRY and gu not in UNITS and (a3 not in home or gu == home[a3]):
            add(COUNTRY[a3], f["geometry"])
        base.append({"type": "Feature", "properties": {"n": p.get("NAME") or p.get("name")}, "geometry": f["geometry"]})
    found = sorted({f["properties"]["r"] for f in out})
    print("regions", len(found), found)
    with tempfile.TemporaryDirectory() as t:
        rp, bp = os.path.join(t, "regions.json"), os.path.join(t, "base.json")
        json.dump({"type": "FeatureCollection", "features": out}, open(rp, "w"))
        json.dump({"type": "FeatureCollection", "features": base}, open(bp, "w"))
        dst = os.path.join(E, "origins_geo.json")
        subprocess.run([MS, "-i", rp, bp, "combine-files", "snap",
                        "-target", "regions", "-dissolve", "r", "-simplify", "weighted", "18%", "keep-shapes",
                        "-target", "base", "-filter-fields", "n", "-simplify", "weighted", "12%", "keep-shapes",
                        "-o", "target=*", "format=topojson", "quantization=100000", "precision=0.01", dst], check=True)
        print("wrote", dst, os.path.getsize(dst) // 1024, "KB")


main()
