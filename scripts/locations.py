"""Generate local suggestions from https://download.geonames.org/export/dump/cities500.zip (CC BY 4.0)."""
import json, re, sys, zipfile
from collections import defaultdict
from pathlib import Path

cities = defaultdict(list)
with zipfile.ZipFile(sys.argv[1]) as z:
    for row in z.open("cities500.txt"):
        fields = row.decode().split("\t")
        name, ascii_name, aliases = fields[1:4]
        country, pop = fields[8], int(fields[14])
        if not country:
            continue
        names = [ascii_name, name]
        if pop >= 20000 or fields[7] == "PPLC":
            names.extend(a for a in aliases.split(",") if re.fullmatch(r"[一-鿿]{2,12}|[ء-ي ]{2,30}", a))
        cities[country].append((pop, "|".join(dict.fromkeys(names))))
data = {k:list(dict.fromkeys(v for _,v in sorted(rows,reverse=True))) for k,rows in sorted(cities.items())}
Path("public/cities.json").write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")))
print(len(data), sum(map(len,data.values())))
