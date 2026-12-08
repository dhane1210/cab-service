"""Build the local place search index from a Geofabrik Sri Lanka extract."""
import json
import sys
from pathlib import Path

import osmium

RANK = {"city": 1, "town": 2, "suburb": 3, "village": 4, "quarter": 5}
LANDMARKS = {"bus_station", "hospital", "university"}


def build(source):
    entries = {}
    for obj in osmium.FileProcessor(source, osmium.osm.NODE):
        if not obj.is_node() or not obj.location.valid():
            continue
        tags = obj.tags
        rank = RANK.get(tags.get("place"))
        if rank is None:
            if tags.get("railway") == "station" or tags.get("aeroway") == "aerodrome":
                rank = 3
            elif tags.get("amenity") in LANDMARKS:
                rank = 5
            else:
                continue
        native = tags.get("name")
        name = tags.get("name:en") or native
        if not name:
            continue
        coords = (round(obj.location.lat, 5), round(obj.location.lon, 5))
        label = name
        city = tags.get("addr:city")
        if city and city.casefold() not in name.casefold():
            label = f"{name}, {city}"
        alias = native if native and native != name else ""
        key = (label, *coords)
        entries[key] = (rank, [label, *coords, alias])
    return [item for _, item in sorted(entries.values())]


if __name__ == "__main__":
    source, destination = sys.argv[1:]
    data = build(source)
    Path(destination).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Indexed {len(data)} named places")
