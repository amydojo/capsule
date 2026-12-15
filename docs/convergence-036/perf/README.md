# 036 · Performance evidence (software rendering)

Captured with `scripts/profile-036.py` on Chromium 1243 + SwiftShader (no GPU), Linux container, viewport 390 × 844, reduced motion unless stated otherwise. Each run seeds two original casts through the real UI. These numbers characterise software rendering only. They are **not** hardware or iPhone measurements.

| Metric | Baseline a83c142 | 036 M1 |
| --- | --- | --- |
| Keep Closer/Fit, tap → 2 frames (12 toggles) | median 77 ms, max 212 ms | median 80 ms, max 214 ms (no change; CSS-only, main thread 46 ms total) |
| Encounter Macro/Light toggle (8) | median 470 ms, max 1,256 ms | median 421 ms, max 1,331 ms |
| Rotate drag, 16 moves: per-move latency | median 541 ms, total 8,678 ms | median 441 ms, total 7,773 ms |
| Rotate drag: CPU mattes / main-thread matte time | 20 / 10,230 ms | 1 / 646 ms |
| Idle rAF callbacks/s in Keep and encounter | 0 / 0 | ≤0.5 / 0 |
| Post-GC JS heap | 7.95 MB | 7.95 MB |

## Findings

1. **No render loop leaks.** Keep and the encounter are already render-on-demand: idle rAF is 0.
2. **Closer/Fit is not a renderer problem.** It costs negligible main-thread layout and style work. The 035 "zoom" figures of up to 4,621 ms came from encounter magnification. There, each Macro toggle changes the quality target (780 ↔ 832, resizing the drawing buffer), and refinement steps re-render frame by frame. Each software frame costs about 0.7 s.
3. **Dominant cost: GPU fill on settled frames, surfaced by a synchronous readback.** `matte()` calls `getImageData`. That forces the deferred WebGL frame to finish and then runs a 632k-pixel CPU flood fill. A 1-pixel sync probe showed GPU completion scaling with render width: 780 px → ~730 ms, 672 → ~610, 576 → ~480, 480 → ~400, 390 → ~290 ms. A bit-identical JS rewrite of the matte was no faster (81 vs 87 ms across five exposures), so it was discarded.
4. **Adaptive quality works** (672 → 576 → 480 → 390 while dragging, refining back to 780 after release). Its qualified 390 px floor still costs about 290 ms per frame under SwiftShader. That floor is pinned by `qualify-quality-024.mjs` and was deliberately left alone.

## Changes (M1)

- Drag and refining frames are **provisional**. They skip the synchronous readback and CPU matte and use the existing soft elliptical mask. Settled frames, the only frames `arm()` exposes to Capture, are matted exactly as before. This removes a GPU sync point and ~16–40 ms of CPU from every gesture frame on hardware.
- The adaptive-quality feedback during drag now uses input-to-frame latency (pointermove timestamp → draw), not only CPU submit time.
- 2D canvases that are read back (live examination, portrait thumbnails, hit masks) are created with `willReadFrequently`.
- `globalThis.__capsuleRenderStats` adds integer and time counters (updates, resizes, film passes, mattes and provisional frames).
