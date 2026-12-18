# `/public/models/`

The official JXIA character asset is included here:

```text
web/public/models/jxia.glb
```

The GLB was generated from the project’s existing Blender design with Blender 4.0.2 and exported at **1,043,864 bytes**. The Khronos glTF validator reported no errors or warnings, and Three.js `GLTFLoader` successfully parsed it. It contains 34 meshes, 6 materials, 11 named animation clips, and 9 facial morph targets (`Neutral`, `Happy`, `Curious`, `Surprised`, `Thinking`, `Excited`, `Sad`, `Sleepy`, and `Listening`). Draco compression was unavailable in the Blender build environment; the uncompressed asset is about 1 MB.

`src/components/jxia/JXIACharacter.tsx` checks for this file and loads it when available. The procedural ceramic character remains as a fallback if the GLB is absent or the asset check fails.

To reproduce the model, see `../../../docs/IMPLEMENTATION_PLAN.md` and use `../../../blender/build_jxia.py` followed by `../../../blender/export_glb.py`.
