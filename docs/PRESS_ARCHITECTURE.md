# PRESS / Architecture and release contract

## Current implementation
- public/press/index.html: static UI, CSS, default SVG fallback visible until successful renderer startup.
- public/press/studio.js: local storage, workbench, chamber, vault, engine, Canvas 2D, inclusion editing and export.
- public/press/remy-box.svg: recovered original BOX canon vector.
- src/pages/Archive.tsx: feature branch adds entry link to /press/index.html.
- vercel.json: /press rewrite added before SPA catch-all.
- Existing React/Vite/TypeScript application and optional generation API remain intact.
- Protected standalone Vercel project capsule-press-resin-studio deploys the workshop directly; it is not a full build of the existing app. Standalone header links back to repository, rather than pretending /archive is served.

## State contract (implemented)
LocalStorage key capsule.press.resin.v1. Envelope {version:1, casts, draft}.
Draft recipe contains title, mold, material, pigment, density, sparkle, bubbles, stir, fill, seed, objects, duration.
Inclusions contain kind, normalized x/y, size, rot, and applicable src/name/text. Image data is compressed locally; no upload server.
A cast copies the recipe and adds id, started, released, version, fill=1. Release records finalState from engine.state(1). Released artifact appearance is reconstructed from recipe and current renderer, not frozen immutable geometry or pixels.
Lifecycle derives curing/ready from elapsed wall-clock and duration, then collected from released timestamp. The app must be open only for rendering; no background worker is required. Clock changes can affect time reconstruction; no authoritative server clock.
Local storage capacity may be reached before 30-cast cap. No cross-device sync, account or backup restore. PNG and JSON export exist for released pressings; importing a saved recipe is not implemented. Storage remains isolated from original artifact repository.
Current four molds Tag/Card/Orb/Droplet, three materials Clear/Milk/Opal, six pigments, eight inclusions per cast, maximum 30 saved casts.

## Future engine boundary (proposal, not current API)
- Immutable recipe + source provenance + seed + model/renderer version.
- Engine evaluates normalized elapsed time to deterministic material snapshot.
- Renderer consumes snapshot + optical view angle without mutating cast state.
- Release freezes canonical final snapshot; version-aware legacy rendering or exported canonical asset must preserve past work.
- Recipe import validates schema, size and source asset types. Store typed source references for ATLAS contact data; do not flatten movement into fabricated data.
- Shared CAPSULE record maps preserved object and pressing to distinct artifact types; migrate explicitly, never overwrite legacy IDs/records.
- Upgrade storage to IndexedDB before large images/3D inputs; cloud only when justified. Keep local-first path.
- Frame Atlas provides mold profile, attribute/glyph/surface/identity composition; Matter Engine resolves material behavior. Integration is planned, not a completed library dependency.

## Release gates
1. Script syntax and numerical deterministic fixtures.
2. Real-browser render of initial scene, static fallback on engine failure; no uncaught console errors.
3. Complete upload/text → inclusion placement → material mix → pour → cast → wait → demold → name/inspect → export.
4. Reload mid-cure, elapsed readiness, multiple concurrent casts, storage failures and quota, retained released states.
5. iPhone touch/drag and scroll, layout at common widths, reduced motion, accessible controls.
6. Visual differentiation: clear vs milk vs opal, meaningful differences between molds and coherent CAPSULE styling.
7. Full Vite build + existing Capture/Chamber/Archive/Rediscover smoke tests before merging or promoting.
8. Confirm deployment protection; production main remains unchanged until release authorization.

## Known limitations and blockers
No live device QA yet; full application integration unbuilt/unmerged. No 3D mesh import, true fluid mechanics, physically calibrated curing or actual mold deformation. Demold is a release transition. Light examination changes directional highlights, not 3D camera orientation. Existing cast records contain model version but do not yet pin executable renderer or maintain old model implementations. Canvas fallback illustrates default mold only. These are honest scope boundaries, not features to market as complete.
