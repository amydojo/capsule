# PRESS / INCLUSION LIBRARY 007 — Independent research track

Baseline pinned: feat/press-instrument-005 at 6d23aa58153c743b2c996bb6878d9464f6e9e33d. No modifications to existing workbench, renderer, storage or active Astra branch. Clear First remains owner of material quality. This directory is an additive asset pack, not a competing product.

## Contents
14 original procedural assets across hardware, jewels, fragments, botanicals and miniatures. Millimeter dimensions, meter-space centered geometry, +Z front, explicit normals, indexed triangles, standard glTF 2.0 PBR materials. Original work, no downloaded assets or third-party geometry. Botanical and jewelry shapes are stylized approximations, not scans; physics density classes are qualitative labels, not measured values. Chain is a rigid decorative assembly, not a physical chain solver. Orbit knot is original geometry, not actual HOVER BONE data. Remy BOX remains in inherited renderer; no personal uploads copied.

## Integrator contract (proposed)
Import {SupplyLibrary} from './supplies/library.js'. get(id) returns immutable-by-convention metadata and parts (material, p/n/i arrays); clone before mutation. GLB encoder exports self-contained binaries on demand. Recommended renderer adapter: create a THREE.BufferGeometry per part with Float32 position/normal and Uint16 index, THREE.MeshStandardMaterial from baseColorFactor converted as linear values, metallicFactor/roughnessFactor; group, uniform scale to fit mold dimensions, then apply existing x/y/rotation/depth. Keep legacy kinds unchanged. Introduce additive kind 'supply' with assetId, assetVersion, scale, placement and source provenance only after 006 acceptance; validate in recipe decoder, freeze resolved asset bytes/version for release, never rewrite old recipes. Renderer can consume same library for tray thumbnails and final inclusion. No current PRESS recipe accepts supply kind. Preserve actual source assets in IndexedDB, not localStorage; local cabinet persistence and import-to-cast are future integration work.

## Custom GLB intake
8 MiB and 50k triangle provisional ceiling; self-contained GLB v2, one JSON and BIN chunk, no required extensions/external URIs. inspectGLB does a bounded preliminary container and metadata check, not a comprehensive glTF validator or sandbox. Before production parsing, qualify complete accessor ranges, indices, finite values, node transforms, texture decode limits, material extensions, unsupported skin/animation/compression, mesh bounds and containment. Recenter/normalize preview without mutating source. Do not store untrusted external URLs. Full import, arbitrary texture rendering, persistence and placement remain deferred. No HOVER BONE importer implemented.

## Qualification
14 assets, 17924 total indexed triangles, geometry finite and indices in range. Not run in tool environment. Static SVG projections generated from actual mesh triangles, not photorealistic previews. Browser export and native mobile acceptance not tested. Browser preview independent of the rendering branch. Run node --experimental-default-type=module public/press/supplies/test.js or serve the directory to open index.html. No new app navigation or deployment of main.

## Next sequence
006 Clear First qualification → 007 integrate supply tray and personal reusable asset store → 008 Mold Atelier → 009 Material Alchemy → 010 Vault. Integrate after operator acceptance; prioritize creative breadth without reintroducing configuration panels.
