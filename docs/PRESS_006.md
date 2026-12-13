# PRESS 006 · Clear first

Base 6d23aa58153c743b2c996bb6878d9464f6e9e33d on feat/press-instrument-005. The protected 005 preview matched the latest READY preview in the project's deployment history. The separate research/press-inclusion-library-007 ref pointed at this same base when work began.

006 changes the default of new drafts to Clear with low haze and restrained particles. Stored drafts keep their formula. Records marked press-006 use the revised optics. Earlier records retain the previous rendering path, inferred placement where necessary, and original renderer metadata. The numerical matter-001-dimensionless model is unchanged. Curing still follows elapsed time, with one-second clock feedback and 60 scheduled scene refresh intervals per cure plus interaction and lifecycle redraws.

## Rendering

Rounded shoulder and heel rings support the wet face. A contour coordinate places a narrow return reflection around the edge. The rear, middle and front groups have separate depth-tested linear render targets when the mold is full (98% threshold). Camera projection and the refracted entrance direction determine a separate sample position per group using its mean local depth. Exit-side shading and path-dependent softening separate foreground from rear detail. Front reflections remain above all groups. The sequence reverses when the object turns over. Incomplete fills use the original single transmission pass so exposed components can still be edited. New placements on a full pressing start at 88% height. Direct depth editing is in Adjust.

This is a three-band approximation. Geometry within a band shares one refraction sample distance. Thickness is approximate, sidewall visibility is blended near grazing angles and real multiple internal reflections are not solved. A partial fill can change appearance as the top layer closes. Material settings are visual studies, not measured resin formulas. No hardware iOS performance claim.

## Reproduction

Use npm ci and npm run dev at the root. Open /press/index.html. The separate protected project capsule-press-clear-006 uses the standalone build in PRESS_004.md and includes a deployment-only study.html with rendered captures. Storage is browser-origin specific. Recover saved JSON through Vault on the preview.

The study uses seed 8731, Tag, pigment #d5d3c8, density 0.24, sparkle 0.18, bubbles 0.32, no stir, full fill, instant cure and an empty layer array. Coordinates are normalized, angle in degrees, height from rear.

| Inclusion | X | Y | Scale | Angle | Height |
| --- | ---: | ---: | ---: | ---: | ---: |
| Remy | -0.12 | -0.11 | 1.29 | -7 | 0.06 |
| Chain | 0.09 | 0.15 | 1.44 | -31 | 0.50 |
| Pearl | 0.26 | 0.14 | 1.16 | 0 | 0.94 |

Chromium SwiftShader with emulated mobile touch at 390 × 844. Captured a front view, both obliques, matched Clear/Milk/Opal, mold and release. Dragging Remy from the tray and applying a two-touch transform yielded size 1.201 and rotation 25.07 degrees. Tap and held pours placed successive objects at 0.33, 0.6633 and 0.88. Checked the early-release lock across reload, advanced the browser clock 301 seconds, then pulled to demold. Imported 004, pre-depth legacy and 006 JSON fixtures into the same collection and compared each against source data and the existing release. Software rendering was slow under concurrent test load. A reload timed out on the first pass and passed with less frequent optical updates and a longer test timeout. Final stills were collected in separate runs.
