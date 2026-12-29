"""Generate the bundled street index from banco-ceps. See docs/enderecos.md."""
import gzip
import json
import re
import sys
import tarfile
import unicodedata
from collections import defaultdict
from pathlib import Path
from statistics import median

web = Path(__file__).resolve().parents[1] / "apps/web"
out = web / "public/enderecos"
out.mkdir(exist_ok=True)


def key(text):
    plain = unicodedata.normalize("NFD", text.lower()).encode("ascii", "ignore")
    return re.sub("[^a-z0-9]+", " ", plain.decode()).strip()


def write(name, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    (out / (name + ".bin")).write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))


def center(points):
    return [round(median(values), 5) for values in zip(*points)]


cities = {(uf, key(city)): (lat, lon) for city, uf, lat, lon in
          json.loads((web / "src/shared/lib/municipalities.json").read_text())}
groups = defaultdict(lambda: defaultdict(list))
with tarfile.open(sys.argv[1], "r|gz") as source:
    for member in source:
        source.members.clear()
        if not member.isfile() or not re.search(r"/cep/\d{8}\.json$", member.name):
            continue
        entry = json.load(source.extractfile(member))
        city = key(entry["localidade"])
        uf = entry["uf"]
        area = entry["bairro"].strip()
        street = entry["logradouro"].strip()
        origin = cities.get((uf, city))
        if not origin or not area or not street or len(area) > 160 or len(street) > 200:
            continue
        # Dedicated building postcodes include numbers and unit descriptions.
        if int(entry["cep"][-3:]) >= 900 and re.search(r"\d", street):
            continue
        try:
            lat, lon = float(entry["latitude"]), float(entry["longitude"])
        except (KeyError, TypeError, ValueError):
            continue
        if abs(lat - origin[0]) < 0.55 and abs(lon - origin[1]) < 0.55:
            groups[uf, city, area][street].append((lat, lon))

# Each group of streets belongs to one district. Load street data only on demand.
areas = defaultdict(lambda: defaultdict(list))
chunk = []
part = 0
total = 0
for (uf, city, district), streets in sorted(groups.items()):
    if total >= 9000:
        write(str(part), chunk)
        part += 1
        total = 0
        chunk = []
    rows = [[street, *center(points)] for street, points in sorted(streets.items())]
    lat, lon = center([row[1:] for row in rows])
    # A distant, inconsistent coordinate is not a reliable street reference.
    for row in rows:
        if abs(row[1] - lat) > 0.05 or abs(row[2] - lon) > 0.05:
            del row[1:]
    areas[uf][city].append([district, lat, lon, part, len(chunk)])
    chunk.append(rows)
    total += len(rows)
write(str(part), chunk)
for uf, towns in areas.items():
    write(uf, towns)
print(sum(map(len, areas.values())), "municípios,", len(groups), "bairros,",
      sum(map(len, groups.values())), "logradouros,", part + 1, "partes")
