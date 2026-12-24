from pathlib import Path
import csv, json
from shapely.geometry import Point, shape

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "processed"
SAMPLE = ["cty_001","cty_004","cty_009","cty_014","cty_017","cty_018","cty_021","cty_023","cty_025","cty_032","cty_040","cty_115","cty_149","cty_002","cty_003","cty_005","cty_006","cty_007","cty_008","cty_010","cty_011","cty_012","cty_013","cty_015","cty_016","cty_033","cty_042","cty_049","cty_061","cty_066"]
companies = json.loads((DATA / "companies.geojson").read_text(encoding="utf-8-sig"))["features"]
wards = json.loads((DATA / "wards.geojson").read_text(encoding="utf-8-sig"))["features"]
by_company = {f["properties"]["company_id"]: f for f in companies}
by_ward = {str(w["properties"]["ward_code"]): shape(w["geometry"]) for w in wards}
missing = [cid for cid in SAMPLE if cid not in by_company]
if missing: raise SystemExit(f"Missing company IDs: {missing}")
rows=[]
for cid in SAMPLE:
    f=by_company[cid]; p=f["properties"]; lon,lat=f["geometry"]["coordinates"][:2]
    poly=by_ward.get(str(p.get("ward_code")))
    inside=bool(poly and poly.covers(Point(lon,lat)))
    rows.append({"company_id":cid,"ward_code":p.get("ward_code"),"inside_declared_ward":inside,"geocode_status":p.get("geocode_status")})
out=DATA / "T042_30_diem_kiem_tra_spatial.csv"
with out.open("w",encoding="utf-8-sig",newline="") as fp:
    w=csv.DictWriter(fp,fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
passed=sum(r["inside_declared_ward"] for r in rows)
print(f"Sample: {len(rows)}; inside declared ward polygon: {passed}/{len(rows)}; failed: {len(rows)-passed}")
print(f"Wrote: {out}")
