# MATTER ENGINE / Research ledger
2026-12-13 · Research lineage and current evidence

## Frame Atlas lineage
- Original Yu-Gi-Oh Frame Atlas: visual vocabulary — frame, attribute, glyph, surface and hierarchy.
- 002 Mutable Matter: mutable frame, trace, prism/tilt; concept preference for trace and optical response.
- 003 Material Memory: trajectory-derived form and materials, ATLAS ride/line contact import, synthetic control until an authentic file is supplied.
- 004 Object Desire: triangle-mesh experiments with exoskeleton, inclusion and continuum; photonic inclusion favored.
- 005 Impossible Matter: milky/opal, bubble-like translucent forms; material study became too detached from collectible identity.
- Reconciliation 001R The Collectible: HOVER BONE Kinetic Record, Remy BOX Claim, Foreign Matter Opal Anomaly. Static SVG faces prevent total rendering failure; interactive optics and provenance complement design. Concept direction approved by operator; polish not approved.
- PRESS 001: give the research purpose through a playable digital manufacturing ritual. The present workshop draws from this vocabulary, but does not yet import Frame Atlas as a software library.

## Implemented model: matter-001-dimensionless
Location: public/press/studio.js, engine().

Let f be the clamped fraction of elapsed digital cure duration. Instant casts use f=1.
A dimensionless conversion variable a is integrated with 600 forward-Euler steps over a model interval of length 7:
da/dτ = (0.65 + 3.8 a^0.85) (1 - a)^1.28.
The displayed conversion is a / a_final; this is normalized model progress, not measured chemical conversion.
A gel threshold of raw a=0.64 reduces instantaneous mobility as max(0,1-a/0.64)^2.4. Integrated mobility is normalized to drive total movement; viscosity proxy is capped at 10,000 using max(0.025,1-a/0.64)^(-2.5). These are illustrative dimensionless parameters, not Pa·s.
Deterministic seeded particle positions represent bubbles rising/escaping, mica settling, and material-dependent inclusion displacement. Optical density, pigment, stir, trapped air and shimmer alter rendering/particle behavior. No fluid collision coupling. The 2D fill height is a visual volume proxy, not mass-conserving mold fill. Model time is compressed into instant, 5 min, 1 hr or 8 hr digital windows; it is not real epoxy working or curing time.
Canvas 2D uses gradients, layered opacity, highlights and light-angle response. No physically measured refraction, volume scattering or true 3D rotation.

## Research foundations (external, not claims of calibration)
- Kamal, M. R. and Sourour, S. (1973), “Kinetics and thermal characterization of thermoset cure,” Polymer Engineering & Science 13(1), 59–64. https://doi.org/10.1002/pen.760130110. Autocatalytic cure kinetics are a useful starting point. The current coefficients are invented for a digital material.
- Castro–Macosko viscosity/gelation model, described in section 4.3 of “A Review of Thermoplastic Resin Transfer Molding: Process Modeling and Simulation” (2019), https://doi.org/10.3390/polym11101555. Useful direction for cure-dependent rheology; current viscosity proxy is not a fitted Castro–Macosko model.
- Real epoxy formulations need formulation-specific temperature, reaction kinetics, gelation and rheology measurements. The present model has no reaction heat, thermal transport, stoichiometry, diffusion-limited cure, shrinkage, stress or calibrated densities.

## Next research sequence (not yet authorized builds)
A. Isolate engine from UI; lock numerical fixtures, model version and reconstructable output. Explicitly distinguish raw versus normalized conversion in UI.
B. Calibrate one digital/physical reference specimen only if actual epoxy formulation and measurements become available. Compare time, bubble distribution, inclusion displacement, clarity and shape. Record missing variables; do not fabricate reference data.
C. Replace approximate fill with bounded mass/volume-aware reduced fluid solver; qualify conservation and mold constraints, then viscosity-coupled particle mobility and collision.
D. Investigate GPU-accelerated 3D fluid/optics as an isolated research track with a mobile fallback. Compare appearance and frame time; retain a stable production renderer.
E. Integrate real Frame Atlas reusable mold, glyph, classification and material primitives through a versioned contract rather than copying unrelated prototypes.

## Qualification already observed
600-step cure curve: 101 sampled states monotonic, finite viscosity; readiness boundary and zero final mobility; deterministic particle output. Mocked DOM runtime: initialization, chain/bead insertion, instant casting/demold, persisted Vault, early release lock, five-minute elapsed-time reconstruction after restart, release. These are not real-browser or physical validation. No calibration data recovered. Actual mobile rendering, image upload, drag, PNG download and visual material acceptance remain unverified.

Research should serve the playable workshop. Do not block crafting on molecular simulation.
