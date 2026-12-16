"""Extract geographic context at build time. Inputs: OpenFreeMap tile directory, Natural Earth river zip.
Requires mapbox-vector-tile, shapely and pyshp. The renderer uses the checked-in extract offline.
"""

import json, math, sys
from pathlib import Path
from collections import defaultdict
import mapbox_vector_tile
import shapefile
from shapely.geometry import shape, box


def lines(geom, polygons):
    if geom.is_empty:
        return
    if geom.geom_type == "Polygon" and polygons:
        yield geom.exterior.coords
    elif geom.geom_type == "LineString" and not polygons:
        yield geom.coords
    elif hasattr(geom, "geoms"):
        for part in geom.geoms:
            yield from lines(part, polygons)


def city(directory):
    layers = defaultdict(list)
    for path in sorted(Path(directory).glob("*.pbf")):
        z, x, y = map(int, path.stem.split("-"))
        tile = mapbox_vector_tile.decode(
            path.read_bytes(), default_options={"y_coord_down": True}
        )
        for name, kind, classes in [
            ("landcover", "wood", {"wood"}),
            ("water", "lake", {"river", "lake"}),
            ("waterway", "river", {"river"}),
            ("transportation", "road", {"trunk", "motorway", "primary"}),
        ]:
            if name not in tile:
                continue
            extent = tile[name]["extent"]
            for f in tile[name]["features"]:
                if f["properties"].get("class") not in classes:
                    continue
                geom = (
                    shape(f["geometry"])
                    .intersection(box(0, 0, extent, extent))
                    .simplify(1.5)
                )
                for coords in lines(geom, kind in ("wood", "lake")):
                    result = []
                    for px, py in coords:
                        lon = (x + px / extent) * 360 / (2**z) - 180
                        lat = math.degrees(
                            math.atan(
                                math.sinh(
                                    math.pi * (1 - 2 * (y + py / extent) / (2**z))
                                )
                            )
                        )
                        result.append([round(lon, 5), round(lat, 5)])
                    layers[kind].append(result)
    return layers


def country(archive):
    rivers = []
    with shapefile.Reader(archive) as src:
        for row in src.iterShapeRecords():
            if row.shape.shapeType == 0 or row.record["scalerank"] > 5:
                continue
            g = (
                shape(row.shape.__geo_interface__)
                .intersection(box(70, 16, 139, 55))
                .simplify(0.03)
            )
            rivers.extend(
                [
                    [list(map(lambda n: round(n, 4), xy)) for xy in coords]
                    for coords in lines(g, False)
                ]
            )
    return {"river": rivers}


out = Path(__file__).with_name("geometry.json")
out.write_text(
    json.dumps(
        {"chengdu": city(sys.argv[1]), "china": country(sys.argv[2])},
        separators=(",", ":"),
    )
    + "\n"
)
