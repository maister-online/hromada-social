#!/usr/bin/env python3
"""Create an orthographic mesh atlas for the uploaded skeleton GLTF.

The atlas preserves each GLTF mesh as an independent panel and plots actual
vertex positions in front (X/Z), side (Y/Z), and top (X/Y) projections.
It is a diagnostic only; it does not alter or rig the source model.
"""
import json, math, os, struct, sys
from pathlib import Path

gltf_path = Path(sys.argv[1])
out_path = Path(sys.argv[2])
doc = json.loads(gltf_path.read_text())
buffers = []
for item in doc.get("buffers", []):
    uri = item.get("uri")
    if not uri:
        raise SystemExit("GLTF buffer has no external URI")
    buffers.append((gltf_path.parent / uri).read_bytes())

nodes = doc.get("nodes", [])
mesh_nodes = [(i, n) for i, n in enumerate(nodes) if "mesh" in n]
if not mesh_nodes:
    raise SystemExit("No mesh nodes found")

def points_for(mesh_index):
    mesh = doc["meshes"][mesh_index]
    pts = []
    for primitive in mesh.get("primitives", []):
        ai = primitive.get("attributes", {}).get("POSITION")
        if ai is None:
            continue
        accessor = doc["accessors"][ai]
        view = doc["bufferViews"][accessor["bufferView"]]
        raw = buffers[view.get("buffer", 0)]
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        stride = view.get("byteStride", 12)
        count = accessor["count"]
        for k in range(0, count, max(1, count // 1800)):
            off = start + k * stride
            x, y, z = struct.unpack_from("<3f", raw, off)
            pts.append((x, y, z))
    return pts

meshes = []
for node_index, node in mesh_nodes:
    pts = points_for(node["mesh"])
    if not pts:
        continue
    mins = [min(p[j] for p in pts) for j in range(3)]
    maxs = [max(p[j] for p in pts) for j in range(3)]
    meshes.append({"node": node_index, "mesh": node["mesh"], "name": node.get("name", f"node_{node_index}"),
                   "points": pts, "min": mins, "max": maxs})

cols, cell_w, cell_h = 4, 520, 270
rows = math.ceil(len(meshes) / cols)
W, H = cols * cell_w, rows * cell_h
parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<rect width="100%" height="100%" fill="#171717"/>',
         '<style>text{font-family:Arial,sans-serif;fill:#eee}.label{font-size:17px;font-weight:bold}.small{font-size:12px;fill:#bbb}.axis{stroke:#555;stroke-width:1}.mesh{fill:#d8cdb5;fill-opacity:.72;stroke:#f1e5ce;stroke-width:.6}</style>']
views = [("FRONT X/Z", 0, 2), ("SIDE Y/Z", 1, 2), ("TOP X/Y", 0, 1)]
for idx, item in enumerate(meshes):
    ox, oy = (idx % cols) * cell_w, (idx // cols) * cell_h
    parts.append(f'<rect x="{ox+5}" y="{oy+5}" width="{cell_w-10}" height="{cell_h-10}" rx="8" fill="#242424" stroke="#555"/>')
    parts.append(f'<text class="label" x="{ox+18}" y="{oy+28}">{item["name"]}  (node {item["node"]}, mesh {item["mesh"]})</text>')
    for vi, (title, ax, ay) in enumerate(views):
        vx, vy = ox + 14 + vi*168, oy + 45
        vw, vh = 158, 188
        xs = [p[ax] for p in item["points"]]
        ys = [p[ay] for p in item["points"]]
        xmin, xmax, ymin, ymax = min(xs), max(xs), min(ys), max(ys)
        dx, dy = max(xmax-xmin, 1e-6), max(ymax-ymin, 1e-6)
        scale = min((vw-12)/dx, (vh-12)/dy)
        cx, cy = vx + vw/2, vy + vh/2
        parts.append(f'<text class="small" x="{vx+2}" y="{vy+11}">{title}</text>')
        parts.append(f'<line class="axis" x1="{vx+4}" y1="{vy+vh/2}" x2="{vx+vw-4}" y2="{vy+vh/2}"/>')
        parts.append(f'<line class="axis" x1="{vx+vw/2}" y1="{vy+18}" x2="{vx+vw/2}" y2="{vy+vh-4}"/>')
        for x, y, z in item["points"]:
            px = cx + (x if ax == 0 else y if ax == 1 else z - xmin) * scale
            # Correct projection origin independently for each axis
            av = (x, y, z)[ax]
            bv = (x, y, z)[ay]
            px = cx + (av - (xmin if ax == 0 else ymin if ax == 1 else min(p[ax] for p in item["points"]))) * scale - dx*scale/2
            py = vy + vh/2 - (bv - (ymin if ay == 0 else min(p[ay] for p in item["points"]))) * scale + dy*scale/2
            parts.append(f'<circle class="mesh" cx="{px:.1f}" cy="{py:.1f}" r="1.25"/>')
    mn, mx = item["min"], item["max"]
    parts.append(f'<text class="small" x="{ox+18}" y="{oy+250}">bounds X {mn[0]:.2f}–{mx[0]:.2f} | Y {mn[1]:.2f}–{mx[1]:.2f} | Z {mn[2]:.2f}–{mx[2]:.2f}</text>')
parts.append("</svg>")
out_path.parent.mkdir(parents=True, exist_ok=True)
out_path.write_text("\n".join(parts))
print(f"Created {out_path}: {len(meshes)} independent mesh panels, 3 orthographic views each")
