"""Render the authoring example from Natural Earth 1:110m Admin 0 countries."""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

def render(data, destination):
    width, height = 960, 600
    image = Image.new("RGB", (width, height), "#cededc")
    draw = ImageDraw.Draw(image)
    def point(lon, lat):
        return ((lon + 6) / 16 * width, (54 - lat) / 9.9 * height)
    for feature in data["features"]:
        geom = feature["geometry"]
        polygons = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        for polygon in polygons:
            ring = polygon[0]
            if not any(-10 < x < 15 and 40 < y < 58 for x, y in ring):
                continue
            draw.polygon([point(x, y) for x, y in ring], fill="#ebe7d6", outline="#859e8e",width=2)
    label = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 26)
    for name, lon, lat in [("Paris",2.3488,48.8534),("Brussels",4.3488,50.8505),("London",-.1257,51.5085)]:
        x,y=point(lon,lat)
        draw.ellipse((x-4,y-4,x+4,y+4), fill="#27594c")
        draw.text((x+9,y),name,anchor="lm",font=label,fill="#244b40")
    path=Path(destination)
    path.parent.mkdir(parents=True,exist_ok=True)
    image.save(path,quality=88,method=6)
if __name__=="__main__":
    render(json.loads(Path(sys.argv[1]).read_text()),sys.argv[2])
