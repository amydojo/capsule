# DEMOLD 011 · Elastic release

Research branch research/press-elastic-011 from 010R c6dd068598fca9818acd246f4fc38cdb2c879b56. The independent capsule-demold-elastic-011 Vercel project serves the standalone PRESS workshop behind authentication.

## Comparison

Append ?study=peel, ?study=pop or ?study=invert to the workshop URL. Each starts with the same instant-cured Clear tag, Classic profile, seed 8731, Remy, gold links and pearl. These sessions use temporary in-memory casts and skip local collection reads and writes. Studio returns to the normal workshop. In the workshop the selector appears only after cure. There is no change to the renderer identifier, cure recipe or artifact schema.

- Peel bends the lip around a moving arc, starting at the chosen side. A radial pull takes about 49 CSS pixels at 390 px width.
- Pop builds pressure over 390 ms, lifting the base and expanding the perimeter. Let go early to relax it.
- Invert starts at the lower edge. An upward sweep of about 66 CSS pixels turns the wall down around a raised center.

The floor has 20 radial intervals. The wall uses subdivided curved sections. Resin moves as a rigid body. One release triggers elastic recoil, a receding mold and a light sweep. The camera is locked during tension. The controlled transition to examination lasts 920 ms, can be interrupted by direct examination and respects reduced motion. Web Audio provides optional synthesized contact and release cues. The fallback release uses the same cure gate and frozen snapshot. Replay and accessible release share one stable button so a synthesized touch click cannot fall through onto a second action.

## Reproduce

Run npm ci and npm run build from the repository root. Serve public/press on port 8030 with python -m http.server 8030 -d public/press. Run python scripts/elastic-browser.py with Python Playwright and Chromium installed. CHROME optionally selects an executable. CAPTURES can name an existing directory for intermediate screenshots.

Run node on research/qualify-elastic.mjs, qualify.mjs, qualify-studio.mjs, qualify-recovery.mjs and qualify-peel.mjs in this research directory. Also run node public/press/supplies/integration.test.js from the repository root. The inherited peel fixture covers the historical 010 solver. The new elastic fixture covers all ten molds with wall and base recovery across three mechanisms.

## Limits

The mechanics are visual approximations. The model does not solve volumetric elasticity, self-contact or every resin-wall collision. Fast motion, highlights and folded geometry can look different across GPUs. Chromium mobile touch emulation at 390 × 844 with SwiftShader does not establish native iPhone performance, Safari gesture behavior, audio quality, vibration or subjective tactile preference.

## Observed results

All three integrated studies released and replayed with viewport scale 1 and empty local storage. Post-release orbit changed the rendered canvas. A separate regular workshop cast with Remy was released via Pop, saved once and reloaded with exact record equality. No page or console errors were observed in the final run. The full build, 60 geometry recovery cases, inherited numerical gates, six recovery fixtures, seven transaction checks and 14 supply GLB round trips passed.
