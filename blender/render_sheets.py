"""
render_sheets.py — Renders orthographic, 3/4, expression, material, and pose sheets for JXIA.

Usage:
  blender --background ./output/jxia.blend --python render_sheets.py -- --out ./output/sheets
"""

import argparse
import math
import os
import sys

try:
    import bpy
    from mathutils import Vector
except ImportError as exc:
    raise RuntimeError(
        "render_sheets.py must be executed inside Blender (bpy module not found)."
    ) from exc


EXPRESSION_NAMES = [
    "Neutral",
    "Happy",
    "Curious",
    "Surprised",
    "Thinking",
    "Excited",
    "Sad",
    "Sleepy",
    "Listening",
]


def setup_studio(scene, width=1024, height=1024):
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [
        e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items
    ] else "BLENDER_EEVEE"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new("JXIA_Studio_World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.94, 0.96, 0.99, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Key, fill, and subtle violet rim light
    lights = [
        ("Key_Light", "AREA", (2.4, -2.6, 2.8), 160.0, (1.0, 0.99, 0.98), 2.0),
        ("Fill_Light", "AREA", (-2.6, -1.8, 1.9), 75.0, (0.92, 0.94, 1.0), 2.4),
        ("Rim_Light", "AREA", (0.2, 2.4, 2.2), 110.0, (0.72, 0.60, 1.0), 1.6),
    ]
    for name, ltype, loc, energy, color, size in lights:
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if hasattr(ldata, "size"):
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        direction = Vector((0.0, 0.0, 1.05)) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lobj)

    cam_data = bpy.data.cameras.new("Sheet_Cam")
    cam_obj = bpy.data.objects.new("Sheet_Cam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    return cam_obj


def point_camera(cam_obj, loc, target, ortho=False, ortho_scale=2.6, lens=50.0):
    cam_obj.location = Vector(loc)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_obj.data.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        cam_obj.data.ortho_scale = ortho_scale
    else:
        cam_obj.data.lens = lens


def set_expression(name: str):
    for obj in bpy.data.objects:
        if obj.name.startswith("JXIA_Eye_") and obj.data and obj.data.shape_keys:
            for kb in obj.data.shape_keys.key_blocks:
                if kb.name == "Basis":
                    continue
                kb.value = 1.0 if kb.name == name else 0.0


def render_to(scene, filepath: str):
    scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    print(f"[render_sheets] Rendered: {filepath}")


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Render JXIA reference sheets")
    parser.add_argument("--out", default="./output/sheets", help="Output folder")
    return parser.parse_args(argv)


def main():
    args = parse_args()
    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    scene = bpy.context.scene
    cam = setup_studio(scene, width=960, height=960)

    # 1. Orthographic turnaround views (front, side, rear)
    views = [
        ("ortho_front.png", (0.0, -4.0, 1.05), (0.0, 0.0, 1.05), True, 2.5),
        ("ortho_side.png", (4.0, 0.0, 1.05), (0.0, 0.0, 1.05), True, 2.5),
        ("ortho_rear.png", (0.0, 4.0, 1.05), (0.0, 0.0, 1.05), True, 2.5),
        ("view_three_quarter.png", (2.1, -3.1, 1.55), (0.0, 0.0, 1.05), False, 2.5),
    ]
    for filename, loc, tgt, ortho, scale in views:
        point_camera(cam, loc, tgt, ortho=ortho, ortho_scale=scale)
        render_to(scene, os.path.join(out_dir, filename))

    # 2. Expression sheet (close-up visor renders for all 9 expressions)
    expr_dir = os.path.join(out_dir, "expressions")
    os.makedirs(expr_dir, exist_ok=True)
    point_camera(cam, (0.0, -1.65, 1.38), (0.0, -0.05, 1.38), ortho=False, lens=65.0)
    for expr in EXPRESSION_NAMES:
        set_expression(expr)
        render_to(scene, os.path.join(expr_dir, f"expr_{expr.lower()}.png"))
    set_expression("Neutral")

    # 3. Material close-up sheet (ceramic + visor + violet eye + indigo ring)
    mat_dir = os.path.join(out_dir, "materials")
    os.makedirs(mat_dir, exist_ok=True)
    point_camera(cam, (0.95, -1.55, 1.32), (0.0, 0.0, 1.15), ortho=False, lens=55.0)
    render_to(scene, os.path.join(mat_dir, "material_closeup.png"))

    # 4. Pose sheet (sample frames across key NLA clips)
    pose_dir = os.path.join(out_dir, "poses")
    os.makedirs(pose_dir, exist_ok=True)
    arm = bpy.data.objects.get("JXIA_Armature")
    if arm and arm.animation_data:
        point_camera(cam, (1.8, -3.4, 1.4), (0.0, 0.0, 1.02), ortho=False, lens=50.0)
        for clip_name in ["greeting_wave", "curious_tilt", "thinking_pose", "point_left", "point_right", "sleep_loop"]:
            action = bpy.data.actions.get(clip_name)
            if action is None:
                continue
            arm.animation_data.action = action
            scene.frame_set(18)
            render_to(scene, os.path.join(pose_dir, f"pose_{clip_name}.png"))
        arm.animation_data.action = None


if __name__ == "__main__":
    main()
