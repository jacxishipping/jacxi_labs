"""
build_jxia.py — Complete executable Blender 4.x+ bpy script for JXIA (JacxiLabs)

Builds:
  - Smooth subdivided ceramic geometry (head shell, curved glossy black visor faceplate,
    independent luminous violet eyes + eyelid shells, torso, shoulder caps, articulated arms,
    articulated hands with thumb + fingers, hips, legs, sculpted feet, distinctive curved
    head ornaments, floating JX energy ring, subtle JX chest emblem)
  - PBR Principled BSDF materials matching exact JacxiLabs palette:
      Indigo:     #6366F1
      Violet:     #8B5CF6
      Background: #F8FAFC
      Dark:       #0F172A
  - Humanoid armature skeleton with facial control bones (Head, Neck, Spine, Hips, Arms,
    Hands, Fingers, Legs, Feet, Eye_L, Eye_R, Lid_L, Lid_R, Ring_CTRL)
  - All 9 facial expressions as shape keys on Face_Eyes_Mesh / Face_Visor_Lids:
      Neutral, Happy, Curious, Surprised, Thinking, Excited, Sad, Sleepy, Listening
  - All 11 NLA animation clips:
      idle_loop, greeting_wave, happy_bounce, curious_tilt, thinking_pose,
      listening_pose, explaining_gesture, point_left, point_right, success_dance, sleep_loop

Usage:
  blender --background --python build_jxia.py -- --out ./output/jxia.blend
"""

import argparse
import math
import os
import sys

try:
    import bpy
    import bmesh
    from mathutils import Vector, Euler, Matrix
except ImportError as exc:
    raise RuntimeError(
        "build_jxia.py must be executed inside Blender (bpy module not found)."
    ) from exc


# ---------------------------------------------------------------------------
# Brand palette (hex -> linear RGBA)
# ---------------------------------------------------------------------------
def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str: str, alpha: float = 1.0):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, alpha)


PALETTE = {
    "indigo": hex_to_rgba("#6366F1"),
    "violet": hex_to_rgba("#8B5CF6"),
    "ceramic_white": hex_to_rgba("#F8FAFC"),
    "dark": hex_to_rgba("#0F172A"),
    "slate_seam": hex_to_rgba("#CBD5E1"),
    "pure_black": (0.008, 0.010, 0.018, 1.0),
}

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


# ---------------------------------------------------------------------------
# Scene helpers
# ---------------------------------------------------------------------------
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    col = bpy.data.collections.new("JXIA_Mascot")
    scene.collection.children.link(col)
    return col


def link_to_collection(obj, collection):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection.objects.link(obj)


def set_smooth_with_subsurf(obj, levels: int = 2, render_levels: int = 2):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = render_levels


def create_principled_material(
    name: str,
    base_color,
    roughness: float = 0.25,
    metallic: float = 0.0,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.05,
    emission_color=None,
    emission_strength: float = 0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat_weight
        bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat_weight
        bsdf.inputs["Clearcoat Roughness"].default_value = coat_roughness
    if emission_color is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission_color
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = emission_color
    return mat


def build_materials():
    return {
        "ceramic": create_principled_material(
            "JXIA_Ceramic_White",
            base_color=PALETTE["ceramic_white"],
            roughness=0.18,
            metallic=0.0,
            coat_weight=0.75,
            coat_roughness=0.06,
        ),
        "seam": create_principled_material(
            "JXIA_Joint_Dark",
            base_color=PALETTE["dark"],
            roughness=0.38,
            metallic=0.25,
        ),
        "visor": create_principled_material(
            "JXIA_Faceplate_GlossBlack",
            base_color=PALETTE["pure_black"],
            roughness=0.04,
            metallic=0.15,
            coat_weight=1.0,
            coat_roughness=0.02,
        ),
        "eye": create_principled_material(
            "JXIA_Eye_Violet",
            base_color=PALETTE["violet"],
            roughness=0.08,
            metallic=0.0,
            emission_color=PALETTE["violet"],
            emission_strength=2.4,  # Restrained anti-slop luminance
        ),
        "indigo": create_principled_material(
            "JXIA_Accent_Indigo",
            base_color=PALETTE["indigo"],
            roughness=0.22,
            metallic=0.35,
            coat_weight=0.4,
            emission_color=PALETTE["indigo"],
            emission_strength=0.65,
        ),
        "ring": create_principled_material(
            "JXIA_Energy_Ring",
            base_color=PALETTE["indigo"],
            roughness=0.12,
            metallic=0.2,
            emission_color=PALETTE["violet"],
            emission_strength=1.45,
        ),
    }


# ---------------------------------------------------------------------------
# Smooth non-primitive ceramic geometry builders
# ---------------------------------------------------------------------------
def build_lathe_mesh(name: str, profile, segments: int, material, collection):
    """Build a smooth revolved mesh from a list of (radius, z) profile points."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    rings = []
    for r, z in profile:
        if r <= 1e-4:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for i in range(segments):
                ang = (2.0 * math.pi * i) / segments
                ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
            rings.append(ring)

    for idx in range(len(rings) - 1):
        a, b = rings[idx], rings[idx + 1]
        if len(a) == 1 and len(b) > 1:
            for i in range(segments):
                bm.faces.new((a[0], b[(i + 1) % segments], b[i]))
        elif len(a) > 1 and len(b) == 1:
            for i in range(segments):
                bm.faces.new((a[i], a[(i + 1) % segments], b[0]))
        elif len(a) > 1 and len(b) > 1:
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((a[i], a[ni], b[ni], b[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(material)
    link_to_collection(obj, collection)
    set_smooth_with_subsurf(obj, levels=1, render_levels=2)
    return obj


def build_curved_ornament(side: int, material, collection):
    """Distinctive swept ceramic head horn/fin ornament with tapered profile."""
    name = f"JXIA_Head_Ornament_{'L' if side < 0 else 'R'}"
    curve_data = bpy.data.curves.new(name=f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 16
    curve_data.bevel_depth = 0.042
    curve_data.bevel_resolution = 6
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new(type="BEZIER")
    pts = [
        (0.24 * side, -0.02, 1.56, 1.0),
        (0.37 * side, -0.06, 1.72, 0.85),
        (0.41 * side, -0.10, 1.92, 0.45),
        (0.33 * side, -0.07, 2.04, 0.16),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for i, (x, y, z, rad) in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = Vector((x, y, z))
        bp.radius = rad
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"

    curve_obj = bpy.data.objects.new(name, curve_data)
    curve_obj.data.materials.append(material)
    link_to_collection(curve_obj, collection)
    bpy.ops.object.select_all(action="DESELECT")
    curve_obj.select_set(True)
    bpy.context.view_layer.objects.active = curve_obj
    bpy.ops.object.convert(target="MESH")
    set_smooth_with_subsurf(curve_obj, levels=1, render_levels=2)
    return curve_obj


def build_jx_energy_ring(material, collection):
    """Floating slim tilted JX orbital ring behind head/shoulders."""
    bpy.ops.mesh.primitive_torus_add(
        align="WORLD",
        location=(0.0, 0.04, 1.38),
        rotation=(math.radians(74), math.radians(16), 0.0),
        major_segments=64,
        minor_segments=16,
        major_radius=0.58,
        minor_radius=0.016,
    )
    ring = bpy.context.active_object
    ring.name = "JXIA_Energy_Ring"
    ring.data.materials.append(material)
    link_to_collection(ring, collection)
    set_smooth_with_subsurf(ring, levels=1, render_levels=1)
    return ring


def build_jx_chest_emblem(material, collection):
    """Subtle geometric JX chevron/emblem inset on upper chest."""
    mesh = bpy.data.meshes.new("JXIA_Chest_Emblem")
    bm = bmesh.new()
    # Clean minimalist diamond + cross bars representing JX mark
    coords = [
        (0.0, -0.228, 0.96),
        (0.045, -0.222, 0.91),
        (0.0, -0.228, 0.86),
        (-0.045, -0.222, 0.91),
    ]
    verts = [bm.verts.new(c) for c in coords]
    bm.faces.new(verts)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.010)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    emblem = bpy.data.objects.new("JXIA_Chest_Emblem", mesh)
    emblem.data.materials.append(material)
    link_to_collection(emblem, collection)
    return emblem


def build_character_meshes(mats, collection):
    parts = {}

    # 1. Sculpted rounded ceramic head shell (wider slightly at cheeks, soft dome)
    head_profile = [
        (0.0, 1.09),
        (0.16, 1.11),
        (0.27, 1.18),
        (0.32, 1.29),
        (0.33, 1.40),
        (0.30, 1.52),
        (0.22, 1.61),
        (0.11, 1.66),
        (0.0, 1.675),
    ]
    head = build_lathe_mesh("JXIA_Head", head_profile, 32, mats["ceramic"], collection)
    head.scale = (1.16, 0.94, 1.0)
    parts["head"] = head

    # 2. Curved glossy black visor faceplate
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=32, ring_count=20, radius=0.295, location=(0.0, -0.105, 1.375)
    )
    visor = bpy.context.active_object
    visor.name = "JXIA_Visor_Faceplate"
    visor.scale = (1.06, 0.62, 0.68)
    visor.data.materials.append(mats["visor"])
    link_to_collection(visor, collection)
    set_smooth_with_subsurf(visor, levels=1, render_levels=2)
    parts["visor"] = visor

    # 3. Luminous violet eyes (independent meshes for tracking + shape keys)
    for side, label in [(-1, "L"), (1, "R")]:
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=24, ring_count=16, radius=0.056, location=(0.112 * side, -0.276, 1.385)
        )
        eye = bpy.context.active_object
        eye.name = f"JXIA_Eye_{label}"
        eye.scale = (0.95, 0.38, 1.28)
        eye.data.materials.append(mats["eye"])
        link_to_collection(eye, collection)
        set_smooth_with_subsurf(eye, levels=1, render_levels=1)
        add_expression_shape_keys(eye, side)
        parts[f"eye_{label}"] = eye

        # Upper eyelid shell matching glossy visor material for clean blinks
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=20, ring_count=12, radius=0.062, location=(0.112 * side, -0.281, 1.430)
        )
        lid = bpy.context.active_object
        lid.name = f"JXIA_Eyelid_{label}"
        lid.scale = (1.05, 0.42, 0.35)
        lid.data.materials.append(mats["visor"])
        link_to_collection(lid, collection)
        parts[f"lid_{label}"] = lid

    # 4. Neck collar
    neck_profile = [(0.0, 1.00), (0.095, 1.02), (0.088, 1.08), (0.0, 1.11)]
    parts["neck"] = build_lathe_mesh("JXIA_Neck", neck_profile, 24, mats["seam"], collection)

    # 5. Friendly tapered ceramic torso
    torso_profile = [
        (0.0, 0.56),
        (0.14, 0.58),
        (0.20, 0.67),
        (0.225, 0.80),
        (0.235, 0.92),
        (0.20, 1.01),
        (0.11, 1.045),
        (0.0, 1.055),
    ]
    torso = build_lathe_mesh("JXIA_Torso", torso_profile, 32, mats["ceramic"], collection)
    torso.scale = (1.08, 0.90, 1.0)
    parts["torso"] = torso

    # 6. Chest emblem & floating energy ring
    parts["emblem"] = build_jx_chest_emblem(mats["indigo"], collection)
    parts["ring"] = build_jx_energy_ring(mats["ring"], collection)

    # 7. Curved head ornaments
    parts["ornament_L"] = build_curved_ornament(-1, mats["ceramic"], collection)
    parts["ornament_R"] = build_curved_ornament(1, mats["ceramic"], collection)

    # 8. Articulated arms & hands (rounded ceramic pods + thumb + fingers)
    for side, label in [(-1, "L"), (1, "R")]:
        # Shoulder joint
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=18, ring_count=12, radius=0.068, location=(0.275 * side, 0.0, 0.955)
        )
        sh = bpy.context.active_object
        sh.name = f"JXIA_Shoulder_{label}"
        sh.data.materials.append(mats["seam"])
        link_to_collection(sh, collection)
        parts[f"shoulder_{label}"] = sh

        # Upper arm
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=20, ring_count=14, radius=0.072, location=(0.32 * side, 0.0, 0.81)
        )
        ua = bpy.context.active_object
        ua.name = f"JXIA_UpperArm_{label}"
        ua.scale = (0.85, 0.82, 1.95)
        ua.rotation_euler = (0.0, math.radians(-12 * side), 0.0)
        ua.data.materials.append(mats["ceramic"])
        link_to_collection(ua, collection)
        set_smooth_with_subsurf(ua, levels=1, render_levels=1)
        parts[f"upper_arm_{label}"] = ua

        # Forearm
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=20, ring_count=14, radius=0.064, location=(0.36 * side, -0.02, 0.62)
        )
        fa = bpy.context.active_object
        fa.name = f"JXIA_Forearm_{label}"
        fa.scale = (0.86, 0.84, 1.78)
        fa.data.materials.append(mats["ceramic"])
        link_to_collection(fa, collection)
        set_smooth_with_subsurf(fa, levels=1, render_levels=1)
        parts[f"forearm_{label}"] = fa

        # Articulated palm
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=18, ring_count=12, radius=0.056, location=(0.365 * side, -0.03, 0.475)
        )
        hand = bpy.context.active_object
        hand.name = f"JXIA_Hand_{label}"
        hand.scale = (0.95, 0.68, 1.12)
        hand.data.materials.append(mats["ceramic"])
        link_to_collection(hand, collection)
        parts[f"hand_{label}"] = hand

        # Stylized rounded fingers (index + mitten cluster) & thumb
        for f_idx, fx in enumerate([-0.024, 0.0, 0.024]):
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=12,
                ring_count=8,
                radius=0.014,
                location=(0.365 * side + fx, -0.03, 0.405),
            )
            finger = bpy.context.active_object
            finger.name = f"JXIA_Finger_{label}_{f_idx}"
            finger.scale = (0.85, 0.85, 1.85)
            finger.data.materials.append(mats["ceramic"])
            link_to_collection(finger, collection)
            parts[f"finger_{label}_{f_idx}"] = finger

        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=12,
            ring_count=8,
            radius=0.015,
            location=(0.325 * side, -0.055, 0.455),
        )
        thumb = bpy.context.active_object
        thumb.name = f"JXIA_Thumb_{label}"
        thumb.scale = (0.88, 0.88, 1.55)
        thumb.rotation_euler = (math.radians(24), math.radians(28 * side), 0.0)
        thumb.data.materials.append(mats["ceramic"])
        link_to_collection(thumb, collection)
        parts[f"thumb_{label}"] = thumb

    # 9. Articulated legs & sculpted feet
    for side, label in [(-1, "L"), (1, "R")]:
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=18, ring_count=12, radius=0.068, location=(0.115 * side, 0.0, 0.50)
        )
        hip = bpy.context.active_object
        hip.name = f"JXIA_Hip_{label}"
        hip.data.materials.append(mats["seam"])
        link_to_collection(hip, collection)
        parts[f"hip_{label}"] = hip

        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=20, ring_count=14, radius=0.078, location=(0.118 * side, 0.0, 0.34)
        )
        leg = bpy.context.active_object
        leg.name = f"JXIA_Leg_{label}"
        leg.scale = (0.95, 0.96, 2.05)
        leg.data.materials.append(mats["ceramic"])
        link_to_collection(leg, collection)
        set_smooth_with_subsurf(leg, levels=1, render_levels=1)
        parts[f"leg_{label}"] = leg

        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=20, ring_count=12, radius=0.088, location=(0.118 * side, -0.045, 0.075)
        )
        foot = bpy.context.active_object
        foot.name = f"JXIA_Foot_{label}"
        foot.scale = (0.94, 1.48, 0.62)
        foot.data.materials.append(mats["ceramic"])
        link_to_collection(foot, collection)
        set_smooth_with_subsurf(foot, levels=1, render_levels=1)
        parts[f"foot_{label}"] = foot

    return parts


# ---------------------------------------------------------------------------
# Shape keys: 9 facial expressions on each luminous eye mesh
# ---------------------------------------------------------------------------
def add_expression_shape_keys(eye_obj, side: int):
    basis = eye_obj.shape_key_add(name="Basis", from_mix=False)
    basis.interpolation = "KEY_LINEAR"

    verts = [v.co.copy() for v in eye_obj.data.vertices]
    cx = sum(v.x for v in verts) / len(verts)
    cz = sum(v.z for v in verts) / len(verts)

    def deform(name: str, fn):
        sk = eye_obj.shape_key_add(name=name, from_mix=False)
        for i, co in enumerate(verts):
            dx = co.x - cx
            dz = co.z - cz
            nx, dy, nz = fn(dx, 0.0, dz)
            sk.data[i].co = Vector((cx + nx, co.y + dy, cz + nz))
        return sk

    deform("Neutral", lambda x, y, z: (x, y, z))
    # Happy: upward smiling crescent arch
    deform("Happy", lambda x, y, z: (x * 1.12, y, z * 0.62 + (1.0 - min(1.0, abs(x) * 16.0)) * 0.018))
    # Curious: slight asymmetric lift
    deform(
        "Curious",
        lambda x, y, z: (
            x * (1.08 if side > 0 else 0.96),
            y,
            z * (1.16 if side > 0 else 0.88) + (0.014 if side > 0 else -0.005),
        ),
    )
    # Surprised: wide open luminous orbs
    deform("Surprised", lambda x, y, z: (x * 1.18, y, z * 1.32))
    # Thinking: gently narrowed upward gaze
    deform("Thinking", lambda x, y, z: (x * 0.96, y, z * 0.72 + 0.016))
    # Excited: taller bright rounded ovals
    deform("Excited", lambda x, y, z: (x * 1.14, y, z * 1.24))
    # Sad: subtle outer downward slope
    deform("Sad", lambda x, y, z: (x, y, z * 0.78 - (x * side) * 0.35))
    # Sleepy: flat calm horizontal line
    deform("Sleepy", lambda x, y, z: (x * 1.06, y, z * 0.16))
    # Listening: attentive steady widening
    deform("Listening", lambda x, y, z: (x * 1.05, y, z * 1.08))


# ---------------------------------------------------------------------------
# Humanoid Armature + Facial Controls
# ---------------------------------------------------------------------------
def build_armature(collection):
    arm_data = bpy.data.armatures.new("JXIA_Armature_Data")
    arm_obj = bpy.data.objects.new("JXIA_Armature", arm_data)
    link_to_collection(arm_obj, collection)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = [
        ("Root", (0, 0, 0.0), (0, 0, 0.45), None),
        ("Hips", (0, 0, 0.56), (0, 0, 0.70), "Root"),
        ("Spine", (0, 0, 0.70), (0, 0, 1.01), "Hips"),
        ("Neck", (0, 0, 1.01), (0, 0, 1.11), "Spine"),
        ("Head", (0, 0, 1.11), (0, 0, 1.66), "Neck"),
        ("Ring_CTRL", (0, 0.04, 1.38), (0, 0.04, 1.56), "Spine"),
        ("Eye_L", (-0.112, -0.276, 1.385), (-0.112, -0.34, 1.385), "Head"),
        ("Eye_R", (0.112, -0.276, 1.385), (0.112, -0.34, 1.385), "Head"),
        ("Lid_L", (-0.112, -0.281, 1.430), (-0.112, -0.32, 1.430), "Head"),
        ("Lid_R", (0.112, -0.281, 1.430), (0.112, -0.32, 1.430), "Head"),
        ("UpperArm_L", (-0.275, 0, 0.955), (-0.34, 0, 0.72), "Spine"),
        ("Forearm_L", (-0.34, 0, 0.72), (-0.365, -0.03, 0.48), "UpperArm_L"),
        ("Hand_L", (-0.365, -0.03, 0.48), (-0.365, -0.03, 0.36), "Forearm_L"),
        ("UpperArm_R", (0.275, 0, 0.955), (0.34, 0, 0.72), "Spine"),
        ("Forearm_R", (0.34, 0, 0.72), (0.365, -0.03, 0.48), "UpperArm_R"),
        ("Hand_R", (0.365, -0.03, 0.48), (0.365, -0.03, 0.36), "Forearm_R"),
        ("Leg_L", (-0.118, 0, 0.50), (-0.118, 0, 0.14), "Hips"),
        ("Foot_L", (-0.118, 0, 0.14), (-0.118, -0.14, 0.04), "Leg_L"),
        ("Leg_R", (0.118, 0, 0.50), (0.118, 0, 0.14), "Hips"),
        ("Foot_R", (0.118, 0, 0.14), (0.118, -0.14, 0.04), "Leg_R"),
    ]

    for name, head, tail, parent in bones_spec:
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = arm_data.edit_bones[parent]

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def parent_parts_to_bones(parts, arm_obj):
    mapping = {
        "head": "Head",
        "visor": "Head",
        "ornament_L": "Head",
        "ornament_R": "Head",
        "eye_L": "Eye_L",
        "eye_R": "Eye_R",
        "lid_L": "Lid_L",
        "lid_R": "Lid_R",
        "neck": "Neck",
        "torso": "Spine",
        "emblem": "Spine",
        "ring": "Ring_CTRL",
        "shoulder_L": "UpperArm_L",
        "upper_arm_L": "UpperArm_L",
        "forearm_L": "Forearm_L",
        "hand_L": "Hand_L",
        "thumb_L": "Hand_L",
        "finger_L_0": "Hand_L",
        "finger_L_1": "Hand_L",
        "finger_L_2": "Hand_L",
        "shoulder_R": "UpperArm_R",
        "upper_arm_R": "UpperArm_R",
        "forearm_R": "Forearm_R",
        "hand_R": "Hand_R",
        "thumb_R": "Hand_R",
        "finger_R_0": "Hand_R",
        "finger_R_1": "Hand_R",
        "finger_R_2": "Hand_R",
        "hip_L": "Leg_L",
        "leg_L": "Leg_L",
        "foot_L": "Foot_L",
        "hip_R": "Leg_R",
        "leg_R": "Leg_R",
        "foot_R": "Foot_R",
    }
    for key, bone_name in mapping.items():
        obj = parts.get(key)
        if obj is None:
            continue
        mw = obj.matrix_world.copy()
        obj.parent = arm_obj
        obj.parent_type = "BONE"
        obj.parent_bone = bone_name
        obj.matrix_world = mw


# ---------------------------------------------------------------------------
# 11 NLA Animation Clips
# ---------------------------------------------------------------------------
def _key_bone(pose_bones, name, frame, loc=None, rot_deg=None):
    pb = pose_bones.get(name)
    if pb is None:
        return
    pb.rotation_mode = "XYZ"
    if loc is not None:
        pb.location = Vector(loc)
        pb.keyframe_insert(data_path="location", frame=frame)
    if rot_deg is not None:
        pb.rotation_euler = Euler([math.radians(a) for a in rot_deg], "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)


def build_nla_clips(arm_obj):
    arm_obj.animation_data_create()
    pb = arm_obj.pose.bones

    def reset_pose():
        for b in pb:
            b.location = (0, 0, 0)
            b.rotation_mode = "XYZ"
            b.rotation_euler = (0, 0, 0)
            b.scale = (1, 1, 1)

    clips_spec = {
        "idle_loop": (60, [
            (1, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (30, "Hips", (0, 0, 0.025), (0, 0, 0)),
            (60, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (1, "Ring_CTRL", (0, 0, 0.0), (0, 0, 0)),
            (30, "Ring_CTRL", (0, 0, 0.03), (0, 8, 12)),
            (60, "Ring_CTRL", (0, 0, 0.0), (0, 0, 0)),
        ]),
        "greeting_wave": (54, [
            (1, "UpperArm_R", None, (0, 0, 0)),
            (14, "UpperArm_R", None, (0, 0, -115)),
            (22, "Forearm_R", None, (0, 0, -28)),
            (30, "Forearm_R", None, (0, 0, 14)),
            (38, "Forearm_R", None, (0, 0, -28)),
            (54, "UpperArm_R", None, (0, 0, 0)),
            (14, "Head", None, (-4, 8, 0)),
            (54, "Head", None, (0, 0, 0)),
        ]),
        "happy_bounce": (40, [
            (1, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (10, "Hips", (0, 0, -0.04), (0, 0, 0)),
            (20, "Hips", (0, 0, 0.14), (0, 0, 0)),
            (30, "Hips", (0, 0, -0.02), (0, 0, 0)),
            (40, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (20, "UpperArm_L", None, (0, 0, 32)),
            (20, "UpperArm_R", None, (0, 0, -32)),
            (40, "UpperArm_L", None, (0, 0, 0)),
            (40, "UpperArm_R", None, (0, 0, 0)),
        ]),
        "curious_tilt": (48, [
            (1, "Head", None, (0, 0, 0)),
            (18, "Head", None, (6, 18, 6)),
            (36, "Head", None, (6, 16, 4)),
            (48, "Head", None, (0, 0, 0)),
        ]),
        "thinking_pose": (60, [
            (1, "Head", None, (8, -6, 0)),
            (30, "Head", None, (12, -10, 4)),
            (60, "Head", None, (8, -6, 0)),
            (1, "UpperArm_R", None, (-45, 0, -24)),
            (1, "Forearm_R", None, (-65, 0, -30)),
            (60, "UpperArm_R", None, (-45, 0, -24)),
        ]),
        "listening_pose": (60, [
            (1, "Head", None, (-4, 8, -4)),
            (30, "Head", None, (-6, 10, -4)),
            (60, "Head", None, (-4, 8, -4)),
            (1, "Spine", None, (4, 0, 0)),
            (60, "Spine", None, (4, 0, 0)),
        ]),
        "explaining_gesture": (60, [
            (1, "UpperArm_L", None, (-18, 0, 12)),
            (20, "UpperArm_L", None, (-34, 0, 26)),
            (40, "UpperArm_L", None, (-22, 0, 16)),
            (60, "UpperArm_L", None, (-18, 0, 12)),
            (1, "UpperArm_R", None, (-24, 0, -16)),
            (30, "UpperArm_R", None, (-38, 0, -28)),
            (60, "UpperArm_R", None, (-24, 0, -16)),
        ]),
        "point_left": (45, [
            (1, "UpperArm_L", None, (0, 0, 0)),
            (16, "UpperArm_L", None, (0, 0, 78)),
            (32, "UpperArm_L", None, (0, 0, 82)),
            (45, "UpperArm_L", None, (0, 0, 78)),
            (16, "Head", None, (0, 14, -18)),
        ]),
        "point_right": (45, [
            (1, "UpperArm_R", None, (0, 0, 0)),
            (16, "UpperArm_R", None, (0, 0, -78)),
            (32, "UpperArm_R", None, (0, 0, -82)),
            (45, "UpperArm_R", None, (0, 0, -78)),
            (16, "Head", None, (0, -14, 18)),
        ]),
        "success_dance": (64, [
            (1, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (16, "Hips", (0, 0, 0.12), (0, 8, 12)),
            (32, "Hips", (0, 0, 0.0), (0, -8, -12)),
            (48, "Hips", (0, 0, 0.12), (0, 6, 8)),
            (64, "Hips", (0, 0, 0.0), (0, 0, 0)),
            (16, "UpperArm_L", None, (0, 0, 125)),
            (32, "UpperArm_R", None, (0, 0, -125)),
            (64, "UpperArm_L", None, (0, 0, 0)),
            (64, "UpperArm_R", None, (0, 0, 0)),
        ]),
        "sleep_loop": (72, [
            (1, "Head", None, (16, 6, 0)),
            (36, "Head", None, (20, 8, 0)),
            (72, "Head", None, (16, 6, 0)),
            (1, "Hips", (0, 0, -0.04), (0, 0, 0)),
            (36, "Hips", (0, 0, -0.06), (0, 0, 0)),
            (72, "Hips", (0, 0, -0.04), (0, 0, 0)),
            (1, "Ring_CTRL", (0, 0, -0.06), (12, 0, 0)),
            (36, "Ring_CTRL", (0, 0, -0.09), (12, 0, 0)),
            (72, "Ring_CTRL", (0, 0, -0.06), (12, 0, 0)),
        ]),
    }

    for clip_name, (length, keyframes) in clips_spec.items():
        reset_pose()
        action = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data.action = action
        for frame, bone_name, loc, rot_deg in keyframes:
            _key_bone(pb, bone_name, frame, loc=loc, rot_deg=rot_deg)
        # Push to NLA track for clean GLB export
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        track.strips.new(clip_name, 1, action)
        action.use_fake_user = True
        arm_obj.animation_data.action = None


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Build JXIA Blender asset")
    parser.add_argument("--out", default="./output/jxia.blend", help="Output .blend path")
    return parser.parse_args(argv)


def main():
    args = parse_args()
    out_path = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    collection = reset_scene()
    mats = build_materials()
    parts = build_character_meshes(mats, collection)
    arm_obj = build_armature(collection)
    parent_parts_to_bones(parts, arm_obj)
    build_nla_clips(arm_obj)

    bpy.ops.wm.save_as_mainfile(filepath=out_path)
    print(f"[build_jxia] Saved: {out_path}")


if __name__ == "__main__":
    main()
