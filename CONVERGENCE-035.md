# CAPSULE / 035 · The living instrument

Integration preview only. Open /press/ on the protected branch deployment. Use a fresh browser profile for destructive testing. Browser storage is origin-scoped. Production objects do not appear automatically on a preview host. Use Manage to import a copy of a collection. The preview writes locally.

## Lineage and design

- First parent 69efd96d0e0153bb29bfdf41f4f49d8178eaddd4 on experiment/chiaroscuro-026 includes the four INSTRUMENT 025 changes and six more commits over that branch. PHOTON 024R at a401b0b2d4f8e1ca18cfdcb08455ce3733bd6a96 was 126 commits ahead of main at comparison.
- Second parent 32c0d78885a31361bd843403ff92b3561c7d59de adds only public/press/research/transit-032.html over PHOTON. That file is retained for research. It is never loaded by the collection.
- Reviewed the [atlas](https://www.figma.com/design/AeFWuMgv3UQriQMhxuZ1nA?node-id=132-3), [topology](https://www.figma.com/design/AeFWuMgv3UQriQMhxuZ1nA?node-id=132-994), [lifecycle](https://www.figma.com/design/AeFWuMgv3UQriQMhxuZ1nA?node-id=133-2) and [exceptions](https://www.figma.com/design/AeFWuMgv3UQriQMhxuZ1nA?node-id=132-1333). The workbench and exhibition use live counts, fills, names and casts. Reference photos are excluded.

## Implementation and capability inventory

| Area | Retained behavior and integration |
| --- | --- |
| Shell | public/press/index.html and living.css add the chromatic bench, responsive specimen area, seal dialog and exhibition surroundings. Existing workshop and collection share studio.js. No separate guide on launch. A session pointer resumes a valid cast after reload. Returning from Keep restores the underlying object, chamber or bench. |
| Material | Clear, Milk and Opal, density, air, shimmer, light, name, five durations from instant to natural, eight pigment channels, stored formulas, timed deposition, needle, rod, paddle, undo, partial and sustained pours, three layer register and empty confirmation. Dial changes initial dose, dwell continues to increase it. Arrow keys, Home and End are supported. |
| Form | Tag, Card, Orb, Droplet, Heart, Pebble, Petal, Shield, Capsule and 16-point custom contour. Thin, Classic and Chunky profiles, shape templates, saved molds and keyboard contour editing. |
| Inclusions | Built-in objects, images, type, GLB mesh and personal supply library. Placement, scale, rotation, free or held suspension, vertical depth control, numeric transforms, removal. Existing eight-object and size checks remain. |
| Commit and cure | Full pour opens a separate lock. Range commitment and button use the same save gate. Failed write keeps the dialog and draft. Draft JSON export is a backup only. Archive import expects a collection. Native recipe, elapsed-time conversion, heat, layer and inclusion state, eligibility and frozen release snapshot stay in the inherited solver. |
| Release and finish | Existing physical pull, sound and haptic hooks, gesture-free release and original record persistence. Buff, abrade, gild, engrave, stamp, metal selection, ring, chain and drop, undo, reset, exit and independent finishParent identity. |
| Keep | Existing SHA-keyed portraits, cache, sequential GPU jobs, direct numerical register, Closer and Fit, scroll, approach, browse, previous and next, orbit, light, macro and capture. Unarranged collections use CSS rails with carriers and actual renderer-generated portraits. A live Three.js specimen takes over in examination. Saved free layouts retain their positions. Arrange supports move, resize, rotate, inclusion, exclusion, undo, cancel and save. Manage retains named rooms, lighting, active casts, archive import and export. |
| Records | Folio, name, note, favorite, collection membership, material provenance, recipe reuse, personal resources, individual JSON, PNG, deletion and imported historical records retain existing formats. Import journal and original cast keys are unchanged. |
| Optics | material.js and research/lighting-026.mjs retain projected PHOTON masks, quality tiers, optical rigs, material transmission and capture. Ceramic adds a distinct cache key, directional warm rim and periwinkle projected shadow. Explicit editorial, sculptural, nocturne, baseline and legacy paths remain. |

## Qualification record

Local Chromium 133 on Linux with Playwright, SwiftShader WebGL and separate runs with WebGL disabled. Tested the press subtree served by a local HTTP server with Three 0.180.0. The root Vite build runs separately on Vercel. No production data or physical devices were used.

| Exercise | Observation |
| --- | --- |
| Source and numerical fixtures | Node passed research/qualify, qualify-studio, qualify-atelier-015, qualify-alchemy, qualify-mixing, qualify-peel, qualify-elastic, qualify-breaking, qualify-finishing-016 and qualify-recovery (.mjs), plus scripts/qualify-lighting-026.mjs. Recovery covered six cases and seven transaction checks. Breaking covered 90 shape, profile and speed cases. |
| Touch emulation, 390 × 844 | Dial moved from .53 to .83, interrupted pour stopped, hold filled without sealing, lock slider committed one cast, early release remained disabled after browsing. Custom mold keyboard edit and depth change persisted. Invalid archive left storage unchanged. Forced WebGL absence produced flat preview. |
| Reduced motion | Keyboard dose increment, needle, bead, instant pour, simulated storage failure, retry, chamber reload, accessible release, ring variant and exact original comparison passed. Index, approach, return, closer, fit, position adjustment and saved positions passed. Desktop viewport 1280 × 800 had 1280 px document width. |
| Motion enabled | Cancelled a partial pull, completed a second pull, applied a stamp, saved variant, entered live examination and downloaded a macro PNG. The download was observed. Pixel equivalence has not been established. |
| Performance | After forced garbage collection, three visits with two prepared historical casts used 7,200,908 / 7,243,348 / 7,278,000 JS heap bytes. A new original and variant used 7,732,660 / 7,753,820 / 8,249,664. Short samples do not establish stability or measure GPU memory. Twelve magnification actions timed across two animation frames each ranged from 28 to 4,621 ms on shared software rendering. This fails a smooth interaction target. |
| Visual inspection | Compared local workbench, chamber, release, encounter, exhibition and desktop renders to the approved boards. Fixed header collision and first carrier clipping. Remaining differences are listed below. |

The browser cases were executed as separate scripts during development. scripts/qualify-convergence-035.py consolidates them for replay. Run npm run press:vendor after dependency installation, then run the script with Python Playwright and Chromium. The consolidated run on 947054f passed controls, recovery, lifecycle and release. The final three post-GC JS heap readings were 8,294,880 / 7,860,008 / 8,355,648 bytes. The downloaded file was P-MXO7KWJK-B6VE-detail.png. One earlier immediate assertion after a range gesture raced the UI. The consolidated test waits for the release control before checking the stored count and disabled state.

[Protected interactive preview](https://capsule-mvnzkvvh1-amy-dos-projects.vercel.app/press/) · [Replay checks](scripts/qualify-convergence-035.py)

The protected deployment returned a Vercel sign-in redirect anonymously. Authenticated retrieval returned HTTP 200 for the entry page, studio.js and living.css. Browser interactions ran against local source.

### Chromium captures

| Make | Chamber | Original |
| --- | --- | --- |
| ![Bench](docs/convergence-035/bench.png) | ![Chamber](docs/convergence-035/cure.png) | ![Original](docs/convergence-035/original.png) |

| Keep | Approach |
| --- | --- |
| ![Two preserved objects](docs/convergence-035/room.png) | ![Approach](docs/convergence-035/enc.png) |

![Desktop](docs/convergence-035/desktop.png)

## Open release gates

- Exhibition rails and glass are procedural CSS surrounding real portraits. The reference's deep architectural space, moving mechanical carriers, foreground refraction, continuous camera travel and wide desktop perspective remain incomplete. Fit and Closer provide two scales. An arranged layout uses the inherited free field.
- System typography and simplified controls differ from the atlas. Some tool sheets, finishing, folio, history, success and exception states still use inherited layouts. The Seal view uses a native range with a custom grip. The optional guide and full launch restoration of exhibition viewpoint are absent.
- No iPhone Safari, hardware haptics, speaker response, safe-area, assistive-technology, long-duration cure, sustained memory, native GPU or cross-browser qualification. Full personal GLB, large archives, multi-tab conflicts, all arrangement permutations and interrupted import recovery were not rerun end to end. Local storage errors can prevent draft changes from surviving reload.
- Review visual fidelity and interaction latency on hardware before any promotion. Production remains unchanged.
