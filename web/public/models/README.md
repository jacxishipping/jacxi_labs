# `/public/models/`

Place the locally generated and optimized `jxia.glb` file here:

```text
web/public/models/jxia.glb
```

This file is **intentionally absent** in the sandbox VM because Blender is not installed in the build environment. While absent, `src/components/jxia/JXIACharacter.tsx` seamlessly renders the **procedural ceramic JXIA fallback**.

See `../../docs/IMPLEMENTATION_PLAN.md` for the exact local Blender 4.x+ build, render, export, and Meshopt/KTX2 optimization commands.
