# CAPSULE / CONVERGENCE 038 — The Art of the Invisible

Branch `claude/zealous-bell-puceyk` · inherits CONVERGENCE 037 at `c48509fe0ac83f5a04a687dc375544b8915398c8`.
CONVERGENCE 034 remains the design canon. Production is untouched: protected preview only, no alias, permission or
environment change. The approved product loop is unchanged: Sculpt → Manufacture → Preserve → Finish → Compare →
Photograph. Nothing here adds gamification, progression, rewards or new destinations.

Evidence: `docs/convergence-038/`. BORT's exported collection is the regression fixture
`scripts/fixtures/field-test-001-collection.json` (app-exported records only: no screenshots, uploads or personal data).

## BORT · FIELD TEST 001 · finding-by-finding resolution

| # | Finding (FIELD-REPORT.md) | Cause found | Resolution | Evidence |
|---|---|---|---|---|
| 1 | Arrange → Left → Done: “Exhibition not saved · Invalid field position” | Done persisted every node, including untouched wide-layout defaults (`w` 9–17, `x` from 6) that the archive validator (x 8–92, w 22–110) rejects. The move itself was valid. Reproduced on `c48509f` with BORT's collection (`REPRODUCE=1`). | One bounds definition (`FIELD`) shared by validator and editor, numerically identical, so **validation is not weakened**. Defaults now lie inside it. Every move clamps before commit, and Done refuses an outside position by naming the object. | `qualify-arrangement-038.py`: 1/2/3 objects × 900×730, 1440×900, 390×664 |
| 1a | Constraint should be visible while moving, not at Done | — | Clamped moves show “Exhibition edge” / “Smallest/Largest size for the exhibition” as they happen | same |
| 1b | Right ×2 → Cancel; position after reload | — | Cancel restores DOM and storage exactly; commits survive reload with identical layout; record ids and labels unchanged | same |
| 1c | Arrange removed the trusses | Arrange used the non-transit field and skipped `mountArchitecture` | Arrange keeps the VAULT 032 transit field and rails (carriers omitted while editing, restored on Done) | same: `.composition.edit .arch-mid`, `lastSpec` |
| 2 | Ink → Rod did nothing; the message came after the stroke | The only guidance was a transient status after the gesture | The dosage line states the next action **before** the gesture: `Rose · tap resin to deposit` → `· tap to add · rod to mix` → `Rod · drag through resin` → `Rod · mixing`; `Rod · deposit pigment first` while waiting. Deposited pigments carry a tick; waiting tools read as hatched compartments. Simulation untouched. | `pigment-states-390.jpg`; `qualify-field-038.py` |
| 2a | Clear / Milk / Opal buried under Tools → Material index → Recipe & cure | — | Resin opens on three base compartments (same canonical select, same `change()` path). No new destination. | `qualify-convergence-035.py` and `qualify-037.py` now choose resin through them |
| 3 | Windows read as broad pale planes | Flat `0xdbe6ef` panes | Panes carry a sky gradient (cooler above, warm haze at the sill) | `vault-*-037-vs-038.jpg` |
| 3a | Diagonal foreground structure crosses clear specimens | Margin glazing fins drawn regardless of carriers | A fin whose glazing would overlap a carried object is omitted | same |
| 3b | Bright room gives clear resin little separation | An **additive** light pool sat directly behind each carrier | Lit hall: a warm-grey well behind the specimen and a tight contact shade at the pad, from environment and illumination only. **Material opacity unchanged.** Dark rig keeps its pools. (`vault-038-a`) | same |
| 4 | Macro: opaque panel cuts across the artifact; final framing not shown | Macro scaled the canvas 1.43× under a paper panel; export geometry derived separately | Explicit 4:5 frame, the largest that fits the free stage clear of masthead and instruments, with registration marks and `4:5 · 1080 × 1350`. The room outside is veiled. Export copies exactly the framed rectangle (same centre, scale, rotation, macro). Compact caption on narrow screens. No new card. | preview/export mean abs diff 0.5–0.9/255 at three viewports; `macro-*` sheets |
| 4a | Export halo greyer than intended | The canvas gradient faded to `transparent` (black), which greys a non-premultiplied canvas gradient | Fades to the same hue at zero alpha | same |
| 5 | Original shifts appearance bench → stage → Vault | Vault plate uses PHOTON 037 optical alpha; live examination used the 036 threshold matte (milky white) | Settled examination frames use the same optical alpha (black/white exposures). Shown immediately, refined about 90 ms later; Capture arms only on the refined frame; moving frames skip it. Bench lighting is unchanged and still differs by design: wet resin in a tray versus a released specimen. | `macro-900-037-export-vs-038-preview-vs-038-export.jpg` |
| 6 | Gild reads as soft ochre airbrush, not metal leaf | Diffuse tone `metalTone*shine` through a soft 128² mask, plus a transmission halo | **GILD 038**: crisp, slightly torn leaf threshold, crinkled sheet facets reflecting a studio surround, saturated darks, one tight key, no glow; transmission follows the leaf (no halo). `?gild=016` renders the historical look. Recorded finishing ops are unchanged; portrait cache namespaced `gild-038:`. | `gild-016-vs-038-same-record-same-pose.jpg` (BORT's variant, same pose, Macro export) |
| 7 | “Name” wraps as NAM/E at 900×730 | `overflow-wrap:anywhere` on sheet lines | Field labels never break inside a word; the value field yields | — |
| 7a | “READY TO RELE…” | 26px nowrap + ellipsis | Reading scales `clamp(17px,4.6vw,26px)` and wraps as a last resort | — |
| 7b | Black mold CTA nearly touches its left edge | Primary bars had no inline padding | 18px inset on every primary bar (sheet margin) | — |
| 8 | Native iPhone confirmation | — | **Outstanding release gate.** The offline kit below is for that test. | — |

Not changed, and why:
- “Encounter has not yet surpassed the static exhibition in depth.” Item 5 removes the milky examination look. A deeper redesign of the encounter is outside a craft pass.
- Saffron Orbit's demold short pull let go without releasing the cast. That is intended peel behaviour. Interrupted demold is now qualified separately.

## Section 08 · independent regression (`scripts/qualify-field-038.py`)
RECORDED means read from BORT's own exported records; OBSERVED means exercised live in this run (Chromium 900×730).
See `docs/convergence-038/field-regression.txt` for the verbatim run output.

- RECORDED: the custom mold geometry survived manufacture. Original and variant carry the same 16-point silhouette.
- RECORDED: a pearl (bead) is in the original and the descendant.
- RECORDED: gold leaf is on the variant only. The original has no finishing (immutable ancestry).
- RECORDED: pigment deposition and rod mixing are in Saffron Orbit's alchemy.
- OBSERVED: import preserves all three records field-for-field.
- OBSERVED: Macro shows a 4:5 frame clear of the instruments. The export is 1080×1350 and matches the framed preview.
- OBSERVED: examination and export leave the original and descendant records unchanged.
- OBSERVED: the operator can return from the Vault to manufacture.
- OBSERVED: the next action is stated before each gesture. Deposit and rod stroke are recorded.
- OBSERVED: a demold interrupted by reload preserves the cast exactly once, as released. BORT's records are untouched.
- Arrangement commit and cancel: `qualify-arrangement-038.py`.

## Inherited suites (final tree)
See the table filled in at delivery below.

## Performance
See below. SwiftShader software rendering, 390×844, single runs: indicative, not native.

## Field kit for FIELD TEST 002
`docs/convergence-038/capsule-field-kit-038.zip`, built by `scripts/build-field-kit-038.sh`. It holds the static PRESS app with
vendored three.js r180 (MIT, licence included) and self-hosted fonts, BORT's collection, `serve.py` (Python 3, no packages;
`--lan` serves an iPhone on the same Wi-Fi) and `FIELD-TEST-002.md`. Works with no network. `BUILD` names the commit.

## Release gates still open
- Physical iPhone and native Safari qualification (WebKit is unavailable here; every browser result above is headless Chromium).
- Operator / creative acceptance (Amy).
- Production promotion: not performed and not authorised.
