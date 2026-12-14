# ALCHEMY 014 — The mixing instrument

Based on 66401a3. The swatches deposit at first contact. A hold feeds that drop. Select Stir and drag the steel tip through a pool. Lift to stop, Undo to remove the most recent operation, or Put away to handle the specimen. The rod starts on the face of the mold, with a maximum of 512 samples per stroke. Stir each pour before pouring the next. The optical renderer clips to the mold, but the simulation uses a rectangular volume and does not solve wall collisions.

## Replay

The first rod stroke upgrades the draft's optional alchemy record to v14. Only paths marked rod in v14 use the new transport. V13 strokes retain their previous kernel. Deposits and reusable formulation ratios follow 013. Each rod sample stores normalized x, y and speed. The simulation displaces seeded particles in a depth-dependent wake, deflecting them laterally around the tip. Fast movement increases reach and spread. A per-stroke 24 × 24 grid accumulates distance weighted by speed squared. Covered cells exchange a growing fraction of their pigment through the thickness of that pour. Only drops present at stroke time participate. Gold remains discrete. This is an artistic approximation. Large quick circuits can reach a uniform tint and the grid can soften fine boundaries. During replay the exchange weights use final particle positions, so subsequent strokes can change earlier blending.

Moving previews use every fourth particle with compensated weight, 8 optical samples and a 312 px render width. The tip tracks pointer events separately from the 32 ms coalescing timer. Settled frames replay all particles with 18 samples and 780 px width. A cache resumes unchanged path prefixes. Bloom animation follows deposit age. Long histories and actively blooming drops can still require expensive replay.

## Qualification

Run node research/qualify-mixing.mjs in public/press. With three drops and 405 points, the median of 12 full field reconstructions here was 50 ms moving and 167 ms settled. This excludes WebGL. Red/blue overlap (twice shared channel minima divided by channel sum) went from 0.37% untouched to 2.25% after a circle and 100% after five fast concentric passes. A small local stir preserved the far blue channel exactly. Reversing direction changed the volume. Cached and cold reconstruction agreed. The inherited alchemy, studio, cure, recovery, peel, elastic, breaking and supplies checks passed, including six recovery fixtures.

Serve public/press on localhost port 8030 with Three.js installed via npm ci and npm run build. Set CHROME to Chromium and CAPTURES to an output folder. Run scripts/mixing-study.py and scripts/alchemy-browser.py with Python Playwright. The comparison plates use scripted event histories in WebGL. The rod capture uses Chromium emulated touch at 390 × 844. No physical iPhone measurements.

The touch run passed deposition without stirring, Milk selection and hold, rod drag, undo, put-away, formulation reload and reuse on pour two, instant cure, hybrid release, reload, duplicate protection and clean JSON import. SwiftShader move-to-readback times were 14047 ms cold, then 895, 788, 800 and 868 ms. This deliberately blocking measurement includes CDP touch dispatch, a 45 ms wait, two animation frames and synchronous pixel readback. Software rendering remains slow. These timings cannot establish device frame rate.
