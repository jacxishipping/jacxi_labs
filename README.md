# jacxiLabs

The jacxiLabs client-facing website: a Next.js app with an optional 3D "Porcelain Observatory" spatial experience, six destination pages, and the JXIA mascot.

Live site: [jacxilabs.vercel.app](https://jacxilabs.vercel.app)

## Layout

```text
web/       Next.js 15 App Router site (React 19, TypeScript, Three.js / R3F, Zustand)
blender/   Blender scripts that build, render, and export the JXIA mascot GLB
scripts/   run.cloud Blender pipeline helper
docs/      Architecture, implementation plan, spatial concept, diagrams
```

## Web app

Requirements: Node.js 22+ and npm.

```bash
cd web
npm ci
npm run dev        # local development
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm start          # serve the production build
```

Routes:

- `/` — spatial home with a text-first index, quiet-motion and text-view controls.
- `/about`, `/solutions`, `/products`, `/technology`, `/research`, `/contact` — statically generated destination pages.
- The JXIA mascot loads `web/public/models/jxia.glb` and falls back to a procedural ceramic character when the asset or WebGL is unavailable.

Contact intake does not run a server: the form composes a draft in your own email app via `mailto:`, and nothing is transmitted or stored by the site. A direct email link is also provided.

## JXIA asset pipeline

The official GLB is committed at `web/public/models/jxia.glb`. To rebuild it, use Blender 4.x:

```bash
cd blender
mkdir -p output
blender --background --factory-startup --python build_jxia.py -- --out ./output/jxia.blend
blender --background ./output/jxia.blend --python export_glb.py -- --out ./output/jxia_raw.glb
cp ./output/jxia_raw.glb ../web/public/models/jxia.glb
```

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) for the full pipeline, including optional GLB optimization and run.cloud usage.

## CI

`.github/workflows/ci.yml` runs on the self-hosted `runcloud` runner: install, typecheck, production build, and syntax checks for the Blender Python and shell scripts.

## License

No license has been declared for this repository. All content is © jacxiLabs; add a LICENSE file before granting any reuse rights.
