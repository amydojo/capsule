# PRESS 013 · Substance authorship

Branch research/press-alchemy-013 from DEMOLD 012 f8325c9777855b303748ff4284ec81bb6fc8e033. The original deployment is unchanged. The Materials reference is CAPSULE balanced screen grid frame 71:365.

## Handling

New workshop drafts start with Clear and a partial pour. The root retains the ordinary PRESS collection. The independent ?alchemy=bloom, ?alchemy=filament, ?alchemy=marble and ?alchemy=blend trials start full on first use with seed 8731 and instant curing. Each trial has its own draft and collection key to prevent one trial changing another. Saved formulations and personal supplies are shared within the same origin.

Choose a well, tap to deposit, hold for more, or drag through a deposit to stretch it. A 220 ms dwell before dragging adds a drop first. A drag without the dwell transports existing matter. Tap the current ingredient name to examine or position inclusions. Adding a supply also switches to placement. Lift out previews full casts. Undo removes the last deposit or stroke. Empty resets the liquid. Supplies houses Save formulation and the saved mixes.

## Design choice

With the same five drops and recorded stroke, Bloom left a broad cloud with a softly dispersed boundary. Filament retained the strongest, narrowest loop. Marble turned back on itself where the stroke met the original pool. Blend keeps a relatively strong path response, intermediate diffusion radius and intermediate rotational shear. Research settings are URL fixtures, not a second workshop navigation hierarchy.

## Model

research/alchemy.mjs replays seeded Lagrangian pigment samples. A depth-bounded cloud grows for 6.5 seconds of bench time. Each resampled drag segment displaces samples in the active pour with a localized velocity kernel, a transverse rotation term and speed-dependent spreading. Swirls arise from repeated changes of direction. The active stroke resumes from cached points when earlier state is unchanged. Each layer receives its own integral of the 009R mobility. Accumulated travel broadens the kernel and lowers the cloud, with stronger settling for metal, until the gel gate stops travel. The numerical cure law is unchanged. A sealed cast cannot be stirred. Bench gestures act on mobile liquid, with independent histories reconstructed at seal. There is no chemical calibration, conservation guarantee, full fluid solver or interlayer mixing.

The renderer splats the samples into a bounded 112 × 112 × 14 RGBA8 texture. Eighteen object-space samples along the refracted viewing direction modulate transmitted color, local scattering and angle-dependent pearlescence. Sparse high-alpha samples mark metal. The three inclusion bands and outer reflections remain Clear First. Optical channels share finite resolution. Dense clouds can saturate, fine strands soften at magnification, materials do not fully occlude each other per inclusion depth, and pigment can be clipped at mold boundaries. The flat fallback cannot reproduce volumetric pigment.

## Preservation

The optional alchemy field v13 stores the study kernel, normalized paths with speed, deposition times, pour indices, positions, heights, amounts, six constituent fractions and referenced formulation IDs. The pressing also includes the original seed, recipe and frozen cure state. The field is reconstructed rather than serializing GPU textures. Up to 160 events and 128 points per path. Undo operates on events. A named personal formulation stores ID, v13, kernel, normalized ingredient amounts and mean dose, without point coordinates or stroke paths. Adding a formulation to an existing composition retains the casting's kernel. Old records with no alchemy field continue down the historical path. Local storage capacity still applies.

## Qualification

Run npm ci and npm run build at root, then serve public/press on port 8030. Run node public/press/research/qualify-alchemy.mjs, other qualify*.mjs and supplies/integration.test.js. Python Playwright scripts in scripts/alchemy-browser.py and scripts/alchemy-studies.py use Chromium with optional CHROME executable and CAPTURES directory. The study script injects identical synthetic inputs and captures actual WebGL. The browser script uses emulated touch for deposition, stirring, undo, formulation reuse and release. Deployment-only study.html embeds eight browser captures.

Distinct fields, deterministic replay, incremental equivalence, protected lower pour, zero gel mobility, clear regions and stabilized reconstruction passed. Six historical recovery groups, seven transaction assertions and 14 supply GLBs also passed. The original Vite chunk-size warning remains.

On this shared host, 12 full field rebuilds for the five-drop comparison in Chromium took 40–88 ms each (median about 60 ms). Five emulated stroke steps including two animation frames and synchronized GPU pixel readback took 1.08–1.94 seconds per step in SwiftShader. This is a slow software-rendered diagnostic, not native throughput. Long histories cost more. A separate concurrent run with a shortened 25-second reload timeout timed out. Physical iPhone frame rate, interaction feel and Safari compatibility remain unverified.
