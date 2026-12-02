"""Download county boundaries (public domain, U.S. Census Bureau TIGERweb) for the states FlipList covers.

Writes data/counties.json: one compact GeoJSON FeatureCollection with properties
fips (5-digit), name ("Hinds"), st ("MS") and c ([lat, lng] internal point).
"""
import json
import os
import urllib.parse
import urllib.request

URL = "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/1/query"
QUERIES = {
    "MS": "STATE='28'",
    "GA": "STATE='13'",
    # Houston metro only
    "TX": "GEOID IN ('48201','48157','48339','48039','48071','48167')",
}


def rnd(coords):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], 3), round(coords[1], 3)]
    return [rnd(c) for c in coords]


features = []
for st, where in QUERIES.items():
    q = urllib.parse.urlencode({
        "where": where, "outFields": "GEOID,BASENAME,CENTLAT,CENTLON", "returnGeometry": "true",
        "maxAllowableOffset": "0.005", "geometryPrecision": "4", "outSR": "4326", "f": "geojson"})
    with urllib.request.urlopen(f"{URL}?{q}", timeout=120) as r:
        fc = json.load(r)
    for f in fc["features"]:
        p = f["properties"]
        features.append({"type": "Feature", "properties": {
            "fips": p["GEOID"], "name": p["BASENAME"], "st": st,
            "c": [round(float(p["CENTLAT"]), 4), round(float(p["CENTLON"]), 4)]},
            "geometry": {"type": f["geometry"]["type"], "coordinates": rnd(f["geometry"]["coordinates"])}})
    print(st, len(fc["features"]))
features.sort(key=lambda f: (f["properties"]["st"], f["properties"]["name"]))
os.makedirs("data", exist_ok=True)
with open("data/counties.json", "w") as fh:
    json.dump({"type": "FeatureCollection", "source": "U.S. Census Bureau TIGERweb, public domain",
               "features": features}, fh, separators=(",", ":"))
