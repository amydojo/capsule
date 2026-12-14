# PRESS / CURING 009 — Material Memory
Isolated research based on PRESS 008 commit 6f84fa41f8b2eee529f3cf430f755b5f4151975e. Existing workshop and storage untouched. The 009 identifier avoids collision with Supplies 007 and Mold Atelier 008.

Open /press/research/index.html in preview. Run node public/press/research/qualify.mjs.

Reduced-order autocatalytic conversion, Arrhenius temperature dependence, lumped exotherm/cooling and adjacent-layer thermal exchange. Each pour starts independently. Cure-dependent viscosity and Stokes-like vertical particle displacement stop at gelation. A conservative release gate requires all planned pours to be present, conversion >= .86 and temperature <= ambient + 4. Snapshots reconstruct from recipe and elapsed model hours. Parameters are illustrative, not measured or safe physical casting instructions.

First in-memory qualification: 85 sampled times, monotonic bounded conversion, finite temperatures, bounded particles, deterministic replay, future-pour exclusion, independent age, warm/cool ordering, early release rejection, late readiness, post-gel particle arrest. First pour gel ~6.93 model hours in reference fixture. Subsequent free-surface fix permits bubbles to escape before a later pour exists; repeat qualification on checkout.

Limits: 1D particle motion, no cross-layer particle transport, no flow solver, no surface tension or collision, no measured calibration, no optical coupling, no actual demolding mechanics, no clock/storage integration, no actual device QA. The demo is a cross-section, not a renderer replacement. Next: validate exact checkout and integrate as version-pinned optional state provider, preserving prior records.
