"""Extracts the Shelekhov area from a Protomaps planet build into a small
PMTiles file for the site (vector tiles, OpenStreetMap data, ODbL).

    pip install pmtiles requests
    python3 design/extract_map.py [BUILD]   # e.g. 20261217.pmtiles

Tiles are read with HTTP range requests, so the 140 GB planet file is never
downloaded in full.
"""
import functools
import math
import sys
from pathlib import Path

import requests
from pmtiles.reader import Reader
from pmtiles.tile import zxy_to_tileid, Compression, TileType
from pmtiles.writer import Writer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/map/shelekhov.pmtiles"
BUILD = sys.argv[1] if len(sys.argv) > 1 else "20261217.pmtiles"
URL = f"https://build.protomaps.com/{BUILD}"

# Shelekhov with some margin (lon/lat).
WEST, SOUTH, EAST, NORTH = 104.00, 52.16, 104.19, 52.25
MIN_Z, MAX_Z = 10, 15

session = requests.Session()


@functools.lru_cache(maxsize=4096)
def get_bytes(offset, length):
    r = session.get(URL, headers={"Range": f"bytes={offset}-{offset + length - 1}"}, timeout=60)
    r.raise_for_status()
    return r.content


def tile_range(z):
    n = 2 ** z

    def x(lon):
        return int((lon + 180) / 360 * n)

    def y(lat):
        return int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)

    return range(x(WEST), x(EAST) + 1), range(y(NORTH), y(SOUTH) + 1)


def main():
    reader = Reader(get_bytes)
    header = reader.header()
    metadata = reader.metadata()
    tiles = []
    for z in range(MIN_Z, MAX_Z + 1):
        xs, ys = tile_range(z)
        for x in xs:
            for y in ys:
                data = reader.get(z, x, y)
                if data:
                    tiles.append((zxy_to_tileid(z, x, y), data))
        print(f"z{z}: {len(xs) * len(ys)} tiles")

    tiles.sort()
    with open(OUT, "wb") as f:
        writer = Writer(f)
        for tile_id, data in tiles:
            writer.write_tile(tile_id, data)
        writer.finalize(
            {
                "tile_type": header["tile_type"],
                "tile_compression": header["tile_compression"],
                "min_zoom": MIN_Z,
                "max_zoom": MAX_Z,
                "min_lon_e7": int(WEST * 1e7),
                "min_lat_e7": int(SOUTH * 1e7),
                "max_lon_e7": int(EAST * 1e7),
                "max_lat_e7": int(NORTH * 1e7),
                "center_zoom": 15,
                "center_lon_e7": int(104.0898 * 1e7),
                "center_lat_e7": int(52.2064 * 1e7),
            },
            {**metadata, "description": f"Shelekhov extract of Protomaps build {BUILD}"},
        )
    print(OUT, OUT.stat().st_size, "bytes,", len(tiles), "tiles")


if __name__ == "__main__":
    main()
