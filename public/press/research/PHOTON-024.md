# PHOTON 024 — THE WEIGHT OF LIGHT

Baseline: PUBLIC BETA 001, 6b2a07d784cb69f10fd4983ddf1a1a798ac6bebe.
Branch: experiment/photon-024. No production promotion authorized.

Open /press/ for the candidate; /press/?optics=legacy retains the inherited shadow implementation and cache namespace. Compare the same artifact, pose, lighting and environment.

## Candidate
- 512-square projected silhouette mask, actual world-space geometry of the silicone mold, resin shell, selected inclusions and findings. Directional projection uses the current key vector. Maximum blending avoids repeated attenuation from overlapping shell triangles.
- Two-scale softened mask, transmission-dependent resin occlusion and motion-dependent blur. This is a planar shadow approximation, not a full light transport or contact-occlusion solution.
- Inclusion shading follows key direction; the artistic refracted light pool is aligned to the projected mask. It is not photon-traced caustics.
- Portrait cache namespaced by optics version; artifact fingerprints and saved recipes unchanged.

## Release gates (not yet executed)
1. Screenshot same clear, milk, opal, pigment and custom mold specimens with old/new renderer at identical pose, zoom and illumination. Check opaque vs clear density and direction.
2. Rotate, pour, manipulate and demold; verify shadow follows actual geometry, no clipping, jumps or stale masks. Inspect penumbra and mold-to-resin contact; implement localized occlusion if still needed.
3. Compare all photographic rigs, deep inclusions, hardware, light manipulation and macro capture. Verify shaders compile and old/new modes remain equivalent apart from intended optical changes.
4. Vault: verify light/dark portraits, historic artifact identity and cache isolation. Existing threshold matte remains a limitation; investigate independent optical alpha/receiver compositing rather than sacrificing transmission.
5. Physical iPhone Safari and desktop: measure GPU/render time, memory, interaction smoothness, context loss and fallback. Do not promote unless visual and performance qualification pass.

No existing artifacts or production configuration changed. Decorative UI shadow simplification is intentionally deferred until visual capture identifies distracting controls.

## 024R integration
Base: Adaptive Optics 024R, 773e1f25162ad147645932cf92c4216ea8ca0ebb. Optical changes ported from c223e4a9ad3e8df15013fd953b84f124b0e8219d. The original branches remain unchanged.
The projected mask render is inside the adaptive GPU measurement. Adaptive volume samples, stepped recovery, fixed portrait quality, viewport layouts, and optics-specific portrait caching are preserved. Legacy mode preserves the adaptive quality policy while disabling PHOTON shadows. Qualification is pending; do not promote based on a successful deployment alone.
