"""Lay out verified point geometry and bilingual labels over original ImageGen atlas art."""

import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ART = Path(__file__).parent / "art"
CHINESE = {
    "Central Chengdu": "成都中心城区",
    "East Chengdu": "成都东部",
    "Cultural landmarks": "成都文化地标",
    "Greater Chengdu": "大成都",
    "Southwest": "西南地区",
    "Northwest": "西北地区",
    "North": "华北地区",
    "Northeast": "东北地区",
    "East": "华东地区",
    "Central": "华中地区",
    "South": "华南地区",
}
GREEN = "#244939"
INK = "#213e32"
GEOMETRY = json.loads((ART.parent / "geometry.json").read_text())


def face(size, latin=False):
    path = (
        "/System/Library/Fonts/Helvetica.ttc"
        if latin
        else "/System/Library/Fonts/Supplemental/Songti.ttc"
    )
    return ImageFont.truetype(path, size)


def page(slug, size):
    with Image.open(ART / (slug + ".webp")) as src:
        return ImageOps.fit(src.convert("RGB"), size, method=Image.Resampling.LANCZOS)


def english_lines(draw, text, font, limit):
    lines = []
    for word in text.split():
        if lines and draw.textlength(lines[-1] + " " + word, font=font) <= limit:
            lines[-1] += " " + word
        else:
            lines.append(word)
    return lines


def projected(items, bounds):
    left, top, right, bottom = bounds
    xs = [t["location"][1] for t in items]
    ys = [t["location"][0] for t in items]
    lon = (min(xs) + max(xs)) / 2
    lat = (min(ys) + max(ys)) / 2
    cos = math.cos(math.radians(lat))
    scale = min(
        (right - left) / max(0.00001, (max(xs) - min(xs)) * cos),
        (bottom - top) / max(0.00001, max(ys) - min(ys)),
    )

    def pixel(x, y):
        return (
            round((left + right) / 2 + (x - lon) * scale * cos),
            round((top + bottom) / 2 + (lat - y) * scale),
        )

    return [pixel(x, y) for x, y in zip(xs, ys)], scale, pixel


def landscape(image, deck, bounds, pixel):
    left, top, right, bottom = bounds
    layer = Image.new("RGBA", (right - left, bottom - top), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for kind, paths in GEOMETRY[deck].items():
        for path in paths:
            pts = [(x - left, y - top) for x, y in (pixel(*p) for p in path)]
            if kind in ("wood", "lake"):
                if len(pts) >= 3:
                    d.polygon(pts, fill="#d9e2c4" if kind == "wood" else "#bbd9d6")
            elif len(pts) >= 2:
                d.line(
                    pts,
                    fill="#c4b293" if kind == "road" else "#8fbbb8",
                    width=2 if kind == "road" else 4,
                )
    image.paste(layer, (left, top), layer)


def north(draw, x, y):
    draw.text(
        (x - 20, y), "WGS84   ·   N", font=face(22, True), anchor="rm", fill=GREEN
    )
    draw.polygon([(x, y - 13), (x - 6, y + 3), (x, y), (x + 6, y + 3)], fill=GREEN)
    draw.line((x, y - 2, x, y + 9), fill=GREEN, width=2)


def credit(draw, deck, xy):
    label = (
        "OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors"
        if deck == "chengdu"
        else "GeoNames · Natural Earth rivers"
    )
    draw.text(xy, label, font=face(17, True), anchor="mm", fill=GREEN)


def overlaps(a, b, gap=0):
    return (
        a[0] < b[2] + gap
        and a[2] + gap > b[0]
        and a[1] < b[3] + gap
        and a[3] + gap > b[1]
    )


def place(point, w, h, occupied, points, bounds):
    x, y = point
    left, top, right, bottom = bounds
    candidates = []
    for d in (17, 43, 70, 100, 140, 185, 235, 310):
        for dx, dy in [
            (d, -h / 2),
            (-d - w, -h / 2),
            (-w / 2, d),
            (-w / 2, -d - h),
            (d, -d - h),
            (-d - w, d),
            (d, d),
            (-d - w, -d - h),
        ]:
            a = min(right - w, max(left, x + dx))
            b = min(bottom - h, max(top, y + dy))
            box = (int(a), int(b), int(a + w + 1), int(b + h + 1))
            cost = (
                sum(overlaps(box, v, 5) for v in occupied) * 100000
                + sum(overlaps(box, (px, py, px, py), 5) for px, py in points) * 5000
                + math.hypot(max(a - x, 0, x - a - w), max(b - y, 0, y - b - h))
            )
            candidates.append((cost, box))
    return min(candidates, key=lambda c: c[0])[1]


def grid(draw, bounds):
    x, y, r, b = bounds
    for a in range(x + 50, r, 96):
        draw.line((a, y, a, b), fill="#e1dfc9", width=1)
    for h in range(y + 24, b, 96):
        draw.line((x, h, r, h), fill="#e1dfc9", width=1)


def leader(draw, point, box):
    x, y = point
    a, b, r, d = box
    draw.line((x, y, min(r, max(a, x)), min(d, max(b, y))), fill="#7d8c72", width=2)


def region(deck, group, items, out):
    width, height = 1400, 1000
    slug = deck + "-" + group.replace(" ", "-").lower()
    im = page(slug, (width, height))
    draw = ImageDraw.Draw(im)
    draw.text((55, 37), CHINESE[group], font=face(60), fill=GREEN)
    draw.text((60, 122), group, font=face(43, True), fill=INK)
    draw.text(
        (62, 192),
        (
            "公共地标  /  Public landmarks"
            if deck == "chengdu"
            else "行政中心  /  Administrative seats"
        ),
        font=face(24),
        fill="#526650",
    )
    bounds = (40, 293, 1360, 896)
    grid(draw, bounds)
    points, scale, pixel = projected(items, (246, 350, 1140, 834))
    landscape(im, deck, bounds, pixel)
    credit(draw, deck, (800, 950))
    targets = []
    labels = []
    occupied = []
    for t, point in zip(items, points):
        name = t["answer"]
        en = t["meaning"]
        zhfont = face(37 if len(name) < 10 else 30)
        efont = face(23, True)
        lines = english_lines(draw, en, efont, 326)
        w = (
            math.ceil(
                max(
                    draw.textlength(name, font=zhfont),
                    *(draw.textlength(l, font=efont) for l in lines),
                )
            )
            + 24
        )
        h = 52 + len(lines) * 28 + 8
        box = place(point, w, h, occupied, points, bounds)
        if any(overlaps(box, o) for o in occupied):
            raise ValueError("Overlapping bilingual labels: " + slug + " " + name)
        occupied.append(box)
        labels.append((box, name, zhfont, lines, efont))
        leader(draw, point, box)
        a, b, r, d = box
        v = {k: val for k, val in t.items() if k != "location"}
        v.update(
            shapes=[
                dict(
                    type="rect",
                    x=a / width,
                    y=b / height,
                    w=(r - a) / width,
                    h=(d - b) / height,
                )
            ],
            anchorX=str(point[0] / width),
            anchorY=str(point[1] / height),
            latitude=str(t["location"][0]),
            longitude=str(t["location"][1]),
            reference=t["location"][2],
        )
        targets.append(v)
    for box, name, zf, lines, ef in labels:
        a, b, r, d = box
        draw.rounded_rectangle(
            box, radius=9, fill="#fffdf1", outline="#bcc4ab", width=2
        )
        draw.text(((a + r) / 2, b + 28), name, font=zf, anchor="mm", fill=INK)
        for i, line in enumerate(lines):
            draw.text(
                ((a + r) / 2, b + 62 + 28 * i),
                line,
                font=ef,
                anchor="mm",
                fill="#395944",
            )
    for x, y in points:
        draw.ellipse(
            (x - 6, y - 6, x + 6, y + 6), fill="#9b5535", outline="#faf6e4", width=1
        )
    north(draw, width - 58, height - 48)
    draw.line((190, 945, 290, 945), fill=GREEN, width=3)
    draw.text(
        (304, 945),
        f"{100/scale*111.2:.2g} km",
        anchor="lm",
        font=face(19, True),
        fill=GREEN,
    )
    im.save(out / (slug + "-bilingual.webp"), quality=86, method=6)
    return dict(
        id=slug,
        kind="image",
        title=group,
        language="zh-CN",
        image="atlas/v1/" + slug + "-bilingual.webp",
        aspect=width / height,
        targets=targets,
        seconds=0,
        attribution=(
            "GeoNames · CC BY 4.0 · Natural Earth rivers · PRC classification: locpg.gov.cn"
            if deck == "china"
            else "Wikivoyage and Wikipedia contributors · CC BY-SA 4.0 · OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors · ODbL"
        )
        + ". Illustration: ImageGen.",
        instructions="Name the place at the marked label.",
    )


def overview(deck, groups, out):
    width, height = 1920, 1370
    im = page(deck + "-overview", (width, height))
    d = ImageDraw.Draw(im)
    china = deck == "china"
    d.text((72, 55), "认识中国" if china else "认识成都", font=face(88), fill=GREEN)
    d.text(
        (78, 177),
        "Discover China" if china else "Discover Chengdu",
        font=face(58, True),
        fill=GREEN,
    )
    d.text(
        (80, 264),
        (
            "行政中心总览  /  Administrative seats"
            if china
            else "地标总览  /  Public landmarks"
        ),
        font=face(30),
        fill=GREEN,
    )
    items = [t for rows in groups.values() for t in rows]
    bounds = (54, 436, 940, 1220)
    grid(d, bounds)
    points, _, pixel = projected(items, (108, 505, 887, 1145))
    landscape(im, deck, bounds, pixel)
    credit(d, deck, (840, 1335))
    d.rounded_rectangle(
        (950, 383, 1897, 387 + 54 * ((len(items) + 1) // 2)),
        radius=18,
        fill="#faf4df",
        outline="#d4cdb1",
        width=2,
    )
    occupied = []
    labels = []
    for i, point in enumerate(points):
        box = place(point, 41, 34, occupied, points, bounds)
        occupied.append(box)
        labels.append(box)
        leader(d, point, box)
    for i, (box, point) in enumerate(zip(labels, points), 1):
        a, b, r, h = box
        d.rounded_rectangle(box, radius=8, fill="#e3e8d3", outline="#869b81")
        d.text(
            ((a + r) / 2, (b + h) / 2),
            str(i),
            font=face(22, True),
            anchor="mm",
            fill=INK,
        )
        x, y = point
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill="#96563d")
    count = (len(items) + 1) // 2
    for i, t in enumerate(items):
        col, row = divmod(i, count)
        x = 970 + col * 458
        y = 396 + row * 54
        d.text((x, y + 6), str(i + 1), font=face(20, True), fill="#8b553c")
        d.text((x + 40, y), t["answer"], font=face(29), fill=INK)
        en = t["meaning"]
        ef = face(23, True)
        while d.textlength(en, font=ef) > 403 and ef.size > 14:
            ef = face(ef.size - 1, True)
        d.text((x + 41, y + 31), en, font=ef, fill="#405c47")
    north(d, width - 65, height - 32)
    im.save(out / (deck + "-overview-bilingual.webp"), quality=87, method=6)
