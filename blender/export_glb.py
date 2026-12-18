"""
export_glb.py — Exports jxia.blend to glTF Binary (.glb) preserving shape keys & NLA clips.

Usage:
  blender --background ./output/jxia.blend --python export_glb.py -- --out ./output/jxia_raw.glb
"""

import argparse
import os
import sys

try:
    import bpy
except ImportError as exc:
    raise RuntimeError(
        "export_glb.py must be executed inside Blender (bpy module not found)."
    ) from exc


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Export JXIA to GLB")
    parser.add_argument("--out", default="./output/jxia_raw.glb", help="Output .glb path")
    return parser.parse_args(argv)


def main():
    args = parse_args()
    out_path = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    # Select armature and all mesh children
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in {"MESH", "ARMATURE"}:
            obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_morph=True,
        export_morph_normal=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_nla_strips=True,
        export_optimize_animation_size=True,
    )
    print(f"[export_glb] Exported: {out_path}")


if __name__ == "__main__":
    main()
