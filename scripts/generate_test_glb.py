#!/usr/bin/env python3
"""Generate the procedural test rig GLB for the Skeleton & Animation Studio.

This is a synthetic, code-generated humanoid-ish rig (boxes + 15 bones +
3 procedural clips) used ONLY to test the tool. It is NOT an original
FEZ model or FEZ animation, and must never be described as one.

Usage: python3 scripts/generate_test_glb.py [output.glb]
Default output: public/models/test-rig-procedural.glb
"""
import json
import math
import struct
import sys
from pathlib import Path

# name, parent index (or None), world position
BONES = [
    ("Hips", None, (0.0, 1.00, 0.0)),
    ("Spine", 0, (0.0, 1.35, 0.0)),
    ("Head", 1, (0.0, 1.85, 0.0)),
    ("UpperArm_L", 1, (0.35, 1.60, 0.0)),
    ("ForeArm_L", 3, (0.65, 1.60, 0.0)),
    ("Hand_L", 4, (0.90, 1.60, 0.0)),
    ("UpperArm_R", 1, (-0.35, 1.60, 0.0)),
    ("ForeArm_R", 6, (-0.65, 1.60, 0.0)),
    ("Hand_R", 7, (-0.90, 1.60, 0.0)),
    ("UpperLeg_L", 0, (0.15, 0.95, 0.0)),
    ("LowerLeg_L", 9, (0.15, 0.50, 0.0)),
    ("Foot_L", 10, (0.15, 0.10, 0.0)),
    ("UpperLeg_R", 0, (-0.15, 0.95, 0.0)),
    ("LowerLeg_R", 12, (-0.15, 0.50, 0.0)),
    ("Foot_R", 13, (-0.15, 0.10, 0.0)),
]
BONE_INDEX = {name: i for i, (name, _, _) in enumerate(BONES)}

# Box segments: centre, size, [(bone, weight)] for top vertices,
# [(bone, weight)] for bottom vertices (blends demonstrate weight view).
SEGMENTS = [
    ((0.0, 1.32, 0.0), (0.50, 0.72, 0.28), [("Spine", 1.0)], [("Hips", 0.6), ("Spine", 0.4)]),
    ((0.0, 1.98, 0.0), (0.32, 0.38, 0.32), [("Head", 1.0)], [("Head", 0.8), ("Spine", 0.2)]),
    ((0.50, 1.60, 0.0), (0.34, 0.16, 0.16), [("UpperArm_L", 1.0)], [("UpperArm_L", 1.0)]),
    ((0.78, 1.60, 0.0), (0.28, 0.13, 0.13), [("ForeArm_L", 1.0)], [("ForeArm_L", 1.0)]),
    ((0.97, 1.60, 0.0), (0.14, 0.11, 0.05), [("Hand_L", 1.0)], [("Hand_L", 1.0)]),
    ((-0.50, 1.60, 0.0), (0.34, 0.16, 0.16), [("UpperArm_R", 1.0)], [("UpperArm_R", 1.0)]),
    ((-0.78, 1.60, 0.0), (0.28, 0.13, 0.13), [("ForeArm_R", 1.0)], [("ForeArm_R", 1.0)]),
    ((-0.97, 1.60, 0.0), (0.14, 0.11, 0.05), [("Hand_R", 1.0)], [("Hand_R", 1.0)]),
    ((0.15, 0.72, 0.0), (0.19, 0.50, 0.19), [("UpperLeg_L", 1.0)], [("UpperLeg_L", 0.7), ("LowerLeg_L", 0.3)]),
    ((0.15, 0.30, 0.0), (0.15, 0.44, 0.15), [("LowerLeg_L", 1.0)], [("LowerLeg_L", 1.0)]),
    ((0.15, 0.05, 0.06), (0.15, 0.10, 0.30), [("Foot_L", 1.0)], [("Foot_L", 1.0)]),
    ((-0.15, 0.72, 0.0), (0.19, 0.50, 0.19), [("UpperLeg_R", 1.0)], [("UpperLeg_R", 0.7), ("LowerLeg_R", 0.3)]),
    ((-0.15, 0.30, 0.0), (0.15, 0.44, 0.15), [("LowerLeg_R", 1.0)], [("LowerLeg_R", 1.0)]),
    ((-0.15, 0.05, 0.06), (0.15, 0.10, 0.30), [("Foot_R", 1.0)], [("Foot_R", 1.0)]),
]

FACES = [  # (normal, corner offsets in unit-cube space)
    ((0, 0, 1), [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]),
    ((0, 0, -1), [(1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1)]),
    ((1, 0, 0), [(1, -1, 1), (1, -1, -1), (1, 1, -1), (1, 1, 1)]),
    ((-1, 0, 0), [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)]),
    ((0, 1, 0), [(-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1)]),
    ((0, -1, 0), [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)]),
]


def build_geometry():
    pos, norm, joints, weights, indices = [], [], [], [], []
    for centre, size, top_w, bottom_w in SEGMENTS:
        base = len(pos) // 3
        for normal, corners in FACES:
            for cx, cy, cz in corners:
                pos.extend([
                    centre[0] + cx * size[0] / 2,
                    centre[1] + cy * size[1] / 2,
                    centre[2] + cz * size[2] / 2,
                ])
                norm.extend(normal)
                influence = top_w if cy > 0 else bottom_w
                j = [BONE_INDEX[name] for name, _ in influence] + [0] * (4 - len(influence))
                w = [weight for _, weight in influence] + [0.0] * (4 - len(influence))
                joints.extend(j[:4])
                weights.extend(w[:4])
        for f in range(6):
            a = base + f * 4
            indices.extend([a, a + 1, a + 2, a, a + 2, a + 3])
    return pos, norm, joints, weights, indices


def quat(axis, degrees):
    half = math.radians(degrees) / 2
    s = math.sin(half)
    return [axis[0] * s, axis[1] * s, axis[2] * s, math.cos(half)]


# clip name -> [(bone, path, [values per keyframe])]; times shared below.
TIMES = [0.0, 0.5, 1.0, 1.5, 2.0]
CLIPS = {
    "Test_Wave_Procedural": [
        ("UpperArm_L", "rotation", [quat((0, 0, 1), a) for a in (0, 70, 95, 70, 0)]),
        ("ForeArm_L", "rotation", [quat((0, 0, 1), a) for a in (0, -25, 30, -25, 0)]),
        ("Head", "rotation", [quat((0, 1, 0), a) for a in (0, 15, -15, 15, 0)]),
    ],
    "Test_Bow_Procedural": [
        ("Spine", "rotation", [quat((1, 0, 0), a) for a in (0, 35, 50, 35, 0)]),
        ("Head", "rotation", [quat((1, 0, 0), a) for a in (0, 15, 25, 15, 0)]),
        ("UpperArm_R", "rotation", [quat((0, 0, 1), a) for a in (0, -30, -45, -30, 0)]),
    ],
    "Test_Step_Procedural": [
        ("UpperLeg_L", "rotation", [quat((1, 0, 0), a) for a in (0, -40, 0, 40, 0)]),
        ("UpperLeg_R", "rotation", [quat((1, 0, 0), a) for a in (0, 40, 0, -40, 0)]),
        ("LowerLeg_L", "rotation", [quat((1, 0, 0), a) for a in (0, 30, 5, 30, 0)]),
        ("LowerLeg_R", "rotation", [quat((1, 0, 0), a) for a in (0, 5, 30, 5, 0)]),
        ("Hips", "translation",
         [[0.0, y, 0.0] for y in (1.00, 1.06, 1.00, 1.06, 1.00)]),
    ],
}


class BinBuilder:
    def __init__(self):
        self.data = bytearray()
        self.views = []
        self.accessors = []

    def add(self, raw: bytes, component_type, count, acc_type, min_max=None):
        while len(self.data) % 4:
            self.data.append(0)
        offset = len(self.data)
        self.data.extend(raw)
        self.views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw)})
        acc = {"bufferView": len(self.views) - 1, "componentType": component_type,
               "count": count, "type": acc_type}
        if min_max:
            acc["min"], acc["max"] = min_max
        self.accessors.append(acc)
        return len(self.accessors) - 1

    def floats(self, values, acc_type, min_max=None):
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[acc_type]
        return self.add(struct.pack("<%df" % len(values), *values), 5126,
                        len(values) // n, acc_type, min_max)


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else (
        Path(__file__).resolve().parent.parent / "public/models/test-rig-procedural.glb")
    pos, norm, joints, weights, indices = build_geometry()
    b = BinBuilder()

    mins = [min(pos[i::3]) for i in range(3)]
    maxs = [max(pos[i::3]) for i in range(3)]
    pos_acc = b.floats(pos, "VEC3", (mins, maxs))
    norm_acc = b.floats(norm, "VEC3")
    joints_acc = b.add(struct.pack("<%dH" % len(joints), *joints), 5123,
                       len(joints) // 4, "VEC4")
    weights_acc = b.floats(weights, "VEC4")
    index_acc = b.add(struct.pack("<%dI" % len(indices), *indices), 5125,
                      len(indices), "SCALAR")

    ibm = []
    for _, _, (x, y, z) in BONES:  # bind pose has no rotation: inverse = -translation
        ibm.extend([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1])
    ibm_acc = b.floats(ibm, "MAT4")

    times_acc = b.floats(TIMES, "SCALAR", ([min(TIMES)], [max(TIMES)]))
    animations = []
    for clip_name, channels in CLIPS.items():
        samplers, chans = [], []
        for bone, path, values in channels:
            flat = [v for value in values for v in value]
            out_acc = b.floats(flat, "VEC4" if path == "rotation" else "VEC3")
            samplers.append({"input": times_acc, "output": out_acc,
                             "interpolation": "LINEAR"})
            chans.append({"sampler": len(samplers) - 1,
                          "target": {"node": BONE_INDEX[bone], "path": path}})
        animations.append({"name": clip_name, "samplers": samplers, "channels": chans})

    children = {i: [] for i in range(len(BONES))}
    for i, (_, parent, _) in enumerate(BONES):
        if parent is not None:
            children[parent].append(i)
    nodes = []
    for i, (name, parent, world) in enumerate(BONES):
        local = world if parent is None else tuple(
            world[k] - BONES[parent][2][k] for k in range(3))
        node = {"name": name, "translation": list(local)}
        if children[i]:
            node["children"] = children[i]
        nodes.append(node)
    mesh_node = len(nodes)
    nodes.append({"name": "TestRigMesh", "mesh": 0, "skin": 0})

    gltf = {
        "asset": {"version": "2.0",
                  "generator": "MUSE-04 procedural test rig generator (NOT FEZ original data)"},
        "scene": 0,
        "scenes": [{"name": "TestRigScene", "nodes": [0, mesh_node]}],
        "nodes": nodes,
        "meshes": [{"name": "TestRigMesh", "primitives": [{
            "attributes": {"POSITION": pos_acc, "NORMAL": norm_acc,
                           "JOINTS_0": joints_acc, "WEIGHTS_0": weights_acc},
            "indices": index_acc, "material": 0}]}],
        "materials": [{"name": "TestRigMaterial", "pbrMetallicRoughness": {
            "baseColorFactor": [0.45, 0.65, 0.9, 1.0],
            "metallicFactor": 0.0, "roughnessFactor": 0.75}}],
        "skins": [{"name": "TestRigSkin", "inverseBindMatrices": ibm_acc,
                   "skeleton": 0, "joints": list(range(len(BONES)))}],
        "animations": animations,
        "buffers": [{"byteLength": len(b.data)}],
        "bufferViews": b.views,
        "accessors": b.accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode()
    json_bytes += b" " * (-len(json_bytes) % 4)
    bin_bytes = bytes(b.data)
    bin_bytes += b"\x00" * (-len(bin_bytes) % 4)
    total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
    glb = b"".join([
        struct.pack("<III", 0x46546C67, 2, total),
        struct.pack("<II", len(json_bytes), 0x4E4F534A), json_bytes,
        struct.pack("<II", len(bin_bytes), 0x004E4942), bin_bytes,
    ])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(glb)
    print(f"wrote {out} ({len(glb)} bytes, {len(BONES)} bones, "
          f"{len(pos) // 3} vertices, {len(CLIPS)} procedural clips)")


if __name__ == "__main__":
    main()
