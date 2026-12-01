#!/usr/bin/env python3
"""Extract all 77 authentic Sango2 item sprites (TLHS RGB565 .SHP) from Sango2.PAK into public/items/{id}.png."""

import os
import struct
import sys
from collections import deque
from PIL import Image

DEFAULT_PAK = r"C:\Program Files (x86)\Steam\steamapps\common\Sango2\Sango2.PAK"


def decode_tlhs_565(raw: bytes) -> Image.Image:
    _magic, _f1, _f2, _f3, _key, w, h, _ox, _oy = struct.unpack("<4s8I", raw[:36])
    row_offs = struct.unpack(f"<{h}I", raw[36 : 36 + 4 * h])
    grid: list[list[int | None]] = [[None] * w for _ in range(h)]

    for y in range(h):
        pos = row_offs[y]
        end = row_offs[y + 1] if y + 1 < h else len(raw)
        x = 0
        while pos + 4 <= end:
            skip, cnt = struct.unpack_from("<HH", raw, pos)
            pos += 4
            if cnt == 0:
                break
            x += skip
            for _ in range(cnt):
                if pos + 2 > end:
                    break
                val = struct.unpack_from("<H", raw, pos)[0]
                pos += 2
                if x < w:
                    grid[y][x] = val
                x += 1

    # Flood-fill outer pure-black pixels to transparent while preserving interior outlines
    bg = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if grid[y][x] in (None, 0) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if grid[y][x] in (None, 0) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx] and grid[ny][nx] in (None, 0):
                bg[ny][nx] = True
                q.append((nx, ny))

    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y in range(h):
        for x in range(w):
            val = grid[y][x]
            if val is None or bg[y][x]:
                px[x, y] = (0, 0, 0, 0)
            else:
                r = ((val >> 11) & 0x1F) * 255 // 31
                g = ((val >> 5) & 0x3F) * 255 // 63
                b = (val & 0x1F) * 255 // 31
                px[x, y] = (r, g, b, 255)
    return img


def main() -> None:
    pak_path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PAK
    out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join("public", "items")
    os.makedirs(out_dir, exist_ok=True)

    with open(pak_path, "rb") as f:
        _magic, count, dir_off, _ = struct.unpack("<4sIII", f.read(16))
        f.seek(dir_off)
        entries: dict[str, tuple[str, int, int]] = {}
        for _ in range(count):
            rec = f.read(64)
            size, off = struct.unpack("<II", rec[:8])
            name = rec[24:64].split(b"\x00", 1)[0].decode("ascii", errors="ignore")
            entries[name.lower()] = (name, off, size)

        _, sango_off, sango_size = entries["sango.ini"]
        f.seek(sango_off)
        sango_text = f.read(sango_size).decode("cp950", errors="ignore")

        extracted = 0
        for block in sango_text.split("[ITEM]")[1:]:
            block = block.split("\n[")[0]
            kv: dict[str, str] = {}
            for line in block.splitlines():
                if "=" in line:
                    k, v = line.split("=", 1)
                    kv[k.strip().upper()] = v.strip()
            if "SEQUENCE" not in kv:
                continue
            seq = int(kv["SEQUENCE"])
            spr = kv.get("SPRITE", "")
            shp_key = f"shape\\{spr}.shp".lower()
            if shp_key not in entries:
                print(f"[WARN] missing {shp_key} for #{seq}")
                continue
            _, soff, ssize = entries[shp_key]
            f.seek(soff)
            img = decode_tlhs_565(f.read(ssize))
            img.save(os.path.join(out_dir, f"{seq}.png"), optimize=True)
            extracted += 1

    print(f"Extracted {extracted} item sprites into {out_dir}")


if __name__ == "__main__":
    main()
