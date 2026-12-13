# PRESS 004 · Material embodiment

Research only. Parent 0b4c1c50fb4fd862ae8ff5b269eda3d0857a6e3d. Compare against 09e992b (002) and the parent (003R). No change to matter-001-dimensionless or the collection key. New casts identify press-004. Old records retain their fields and use the original flat photograph export. The 003 inspector source remains available at the parent. The new viewport reinterprets older pressings. It does not freeze old pixels.

## Reproduce

Use npm ci and npm run dev at the repository root. Open /press/index.html. npm run build also stages the two pinned Three.js modules and license. For an isolated static deployment copy public/press into a separate working directory, run npm ci and npm run build there, then serve index.html, bench.css, object.js, studio.js, material.js, remy-box.svg and vendor/ together. Vercel project capsule-press-material-004 uses this standalone build with authentication on all deployments. Storage is per origin. Use exported JSON to recover existing pressings.

## Optical study

One Three.js scene carries the mold, curved resin profile, bore, inclusions, particles and environment across the lifecycle. A contoured silicone wall and rising contact line surround a deformable surface. Stir and pour change its shape. The chamber uses the original elapsed conversion and movement snapshots. Release separates the tray and object. Drag a subject to reposition it or drag elsewhere to turn the assembly. Lift out previews the object before casting. Use the magnification control for detail.

MeshPhysicalMaterial supplies screen-space transmission, IOR 1.49, environment reflections, dispersion and clearcoat. Roughness and diffuse transmission approximate milk scattering. Opal adds local, view-dependent color and iridescence. Layer color follows local height. The rear perimeter, contact shadow, stream, mixing, clipping and demolding are approximations. No measured material parameters, fluid dynamics, collision solver, volumetric light transport or elasticity. Extreme viewing angles, near-edge placements and intersecting inclusions can show artifacts. A flat fallback remains for unavailable WebGL.

## Verification

Local headless Chromium with SwiftShader, 390 by 844 touch emulation. Inspect the browser console and confirm object3d stays visible. Add Remy, drag, add chain and pearl, change depth, empty and pour. Seal a five-minute cast, check the release lock before and after reload, advance the browser clock 301 seconds, demold, reload the Vault and drag to turn. Recover an exported 003R record beside the 004 release and compare the original serialized values. Exercise the image picker with a test screenshot. Compare Clear, Milk and Opal at yaw -36 and pitch 19, then at 1.85x. Control fixture uses seed 142857, default Opal Tag with Remy, chain and bead in that order, instant cure, yaw 21 and pitch -16. Native iOS, real-time GPU performance, physical calibration and operator acceptance remain open.
