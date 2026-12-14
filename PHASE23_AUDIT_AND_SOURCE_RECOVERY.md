# Phase 23 — Production Audit & Stabilization

## Verified findings (December 14, 2026)

The Vercel production project `dota-2-hero-library` has 127 heroes and Phases 1–22 in its working deployment.

A real Chromium/Playwright audit found:
- All **127/127** roster portrait tiles load, but the HD enhancement route was intermittently returning HTTP **502** due to a hardcoded retired Vercel deployment URL.
- Main hero 3D model loading failed due to a third-party model host returning **403/CORS**; the page fell back to static portraits.
- The Hero Studio **Pause** button toggled its label but failed to freeze the currently playing clip.
- Desktop and mobile had no detected horizontal overflow. The five profile tabs and Phase 7/8 tools mounted successfully.
- The old toolbar displayed duplicate Favorites Sync access alongside Phase 8's full backup/sync tools.
- **42 GitHub `main` files** are truncated/corrupt (many exactly ~1,500 bytes with NUL and truncation markers). These files include `lib/heroes.json`, hero components, various API routes, global CSS, and client Phase 1–10 scripts. Do not run a GitHub-triggered production deploy or merge a branch into `main` until these files are recovered from the complete Vercel production source.

## Fixes deployed through Vercel's source-file pipeline

To avoid overwriting the functioning production code with broken GitHub files, the Phase 23 production source was assembled by reusing the **unchanged SHA-pinned files from Vercel** and replacing only explicitly audited files:

- `app/api/hd-portrait/route.ts`: fetches the original repository JPEG assets from the stable GitHub raw path, enhances with Sharp, and falls back to original images on processing errors; cache headers limit repeat load.
- `components/hero-360-preview.tsx`: uses actual GLB models from the public Sqls1 Dota 2 model dataset, compressed on the wire, with OrbitControls and Three.js animation mixer instead of the blocked legacy host; preserves drag-to-rotate, zoom and reduced-motion support.
- `components/phase4-animation-studio.tsx`: integrates the same working 360 model engine with animation selection, Pause/Play, and Reset View.
- `public/phase23.css`: updated model loading, retry and controls; hides the redundant Favorites Sync launcher while keeping its original implementation accessible in source.
- `app/layout.tsx`: preserves all Phase 1–22 CSS and JS imports while adding Phase 23 styling.
- `package.json`: adds `@types/three` required for type-safe Three.js components.
- `scripts/check-source-integrity.cjs`: checks deployed source for NUL characters, truncation markers and invalid JSON without assuming a Git checkout exists in the Vercel builder.

The model dataset is third-party and its availability may change; app users receive a portrait fallback and retry button if a GLB cannot be fetched.

## Tests completed before Phase 23 final playback fix

- Vercel production build and static generation passed.
- New source integrity check passed **87 source files**.
- Browser loaded **127/127 portraits**, of which **31** used healthy HD portrait overrides.
- No HTTP 502 portrait responses, failed asset requests, or uncaught browser errors.
- Axe 3D model loaded and rotated on drag; no legacy tilt element.
- Animation Studio loaded and played models for Axe (77 animation choices), Dawnbreaker (407), Primal Beast (179), and Clockwerk/Rattletrap (142).
- Mobile 390px viewport had zero horizontal overflow; main 360 canvas and all five tabs present.
- A pause-frame comparison confirmed the initial Phase 23 Studio Pause control was not freezing animation, prompting a follow-up fix.

## GitHub synchronization gate

**Do NOT merge this audit branch to `main`, force-push code, or trigger a GitHub production deployment yet.** The full Vercel production source must first be recovered and the 42 truncated GitHub files repaired. Then run source integrity validation, Next.js build, and browser regression checks before allowing `main` to resume deployment authority.

Phase 23 production deployment may continue to be healthy independently of GitHub. This branch is audit documentation, not a complete source backup.
