"""Bake the same controls into an ordinary 20-second Rive linear animation.
Keep the bone and wrist readback nodes intact. Only targets and appearance
are keyed, so Rive still solves the arm chain on each evaluated frame.
"""
import json
import pathlib
import sys
import xml.etree.ElementTree as ET

scene = pathlib.Path(sys.argv[1])
frames = json.loads(pathlib.Path(sys.argv[2]).read_text())
tree = ET.parse(scene)
root = tree.getroot()
animation = root.find(".//LinearAnimation")
animation.attrib.update(name="Pencil exchange · 20 seconds", fps="30", duration="600", loopValue="oneShot", quantize="true")
fields = {p.get("id"): p.get("name") for p in root.find("ViewModel") if p.tag.startswith("ViewModelProperty")}
next_id = 10000
for obj in list(root.iter()):
    binds = [b for b in obj.findall("DataBindContext") if b.get("direction") != "true"]
    if not binds:
        continue
    if "id" not in obj.attrib:
        next_id += 1
        obj.set("id", f"0:{next_id}")
    target = ET.SubElement(animation, "KeyedObject", objectId=obj.get("id"))
    for bind in binds:
        field = fields[bind.get("sourcePathIds").split("-")[-1]]
        track = ET.SubElement(target, "KeyedProperty", propertyKey=bind.get("propertyKey"))
        values = [(f["frame"], f["values"][field]) for f in frames]
        for i, (index, v) in enumerate(values):
            if i > 0 and i < len(values) - 1 and values[i-1][1] == v == values[i+1][1]:
                continue
            boolean = isinstance(v, bool)
            val = str(v).lower() if boolean else str(v)
            ET.SubElement(track, "KeyFrameBool" if boolean else "KeyFrameDouble",
                          value=val, frame=str(index), interpolationType="hold" if boolean or i+1 < len(values) and values[i+1][0]==index+1 and (field.endswith("grip") or field.endswith("open") or "face" in field or "overlay" in field or "body" in field) else "linear")
        obj.remove(bind)
ET.indent(tree)
tree.write(scene, encoding="unicode")
