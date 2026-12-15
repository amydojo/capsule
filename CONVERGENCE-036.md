# CAPSULE / 036 · Continuity document

Update this file at every checkpoint so another agent can resume safely.

## Source continuity

- `integration/convergence-036` == `integration/convergence-035` == `a83c142166bb4c8b11d457a3b65c5514fd9f5915` when recovered (2026-12-15). Astra pushed no 036 commits, and uncommitted work in Astra's container could not be recovered.
- **Authoritative baseline:** `a83c142` (035 + VAULT 032 transit + CHIAROSCURO 026 + PHOTON lineage), 141 commits ahead of `main` (`a537721`).
- **Working branch:** `claude/zealous-bell-puceyk`. Production, `main`, aliases, environment and data were never touched.

## Milestones (all on claude/zealous-bell-puceyk)

| Commit | Milestone |
| --- | --- |
| 70f0d86 | Recovery continuity; canon typography layer `living-036.css`; editorial Keep dock |
| bf24d54 | **M1 performance.** Profiler `scripts/profile-036.py`; provisional drag and refining frames; latency-fed adaptive quality. Evidence: `docs/convergence-036/perf/README.md` |
| 5b8139d | **M2 VAULT 032 architecture.** `public/press/vault-architecture.mjs`; crossing X rails on wide; `#release` starts disabled |
| f99ed7f | **M3 visual canon.** Self-hosted OFL fonts (`public/press/fonts`, `fonts-036.css`); Vault header, blue count, chamber, commitments, text instruments |
| ad281a4 | **M5 kinetics.** Dial notch resistance, settle, clicks, PageUp/PageDown; pour quarter detents; `scripts/qualify-kinetic-036.py` |
| 89b7a99 | Vault qualification `scripts/qualify-vault-036.py`; cross-open architecture cache; precise ghost-click guard |

### Architecture (M2) in brief

`renderArchitecture(spec)` builds a three.js scene in a **transient** WebGL context: deck slabs with the publication-blue edge, instanced Warren trusses with gussets and cross ties, glass balustrades, wheeled carrier bogies with hangers and pads, light pools, periwinkle contact shadows and a vermilion rim light. Behind them sits the ivory hall: arched lumen wells on mobile, panoramic glazing on wide, receding secondary rails under fog, and skylight beams. It renders three bitmap layers (far, mid and near) and releases the context. The DOM relics sit between mid and near, unchanged: identity, hit masks, arrangement, register and approach. An oblique projection keeps z=0 pixel-aligned with relic carriers. The far layer gets scroll parallax with motion and stays static with reduced motion. Approach dims the layers and dollies the far layer. Without WebGL the CSS rails remain. Layers are cached across Keep reopen when geometry is identical. Unarranged wide collections ride the crossing rails, as in Figma 06; saved arrangements are never repositioned.

### PHOTON (M4)

The PHOTON engine was deliberately left unchanged. Its outputs are tied to versioned portrait cache keys and to the CHIAROSCURO lighting qualification. Changing shaders without hardware to judge them would risk qualified output for an unmeasured gain. Periwinkle shadows and the vermilion rim were added at the environment level, in the architecture. Revisit once hardware evidence is available.

## Qualification (run from repo root after `npm ci`; CHROMIUM=/path/to/chrome)

```
cd public/press/research && for f in qualify qualify-studio qualify-atelier-015 qualify-alchemy qualify-mixing qualify-peel qualify-elastic qualify-breaking qualify-finishing-016 qualify-recovery; do node $f.mjs; done; cd -
node scripts/qualify-lighting-026.mjs && node scripts/qualify-quality-024.mjs
python3 scripts/qualify-convergence-035.py     # inherited: controls, recovery, lifecycle, release
python3 scripts/qualify-kinetic-036.py         # dial detents
python3 scripts/qualify-vault-036.py           # architecture, identity, parallax, sustained
python3 scripts/profile-036.py <label>         # measurements (JSON)
```

Results at 89b7a99 (Chromium 1243, SwiftShader or WebGL disabled, Linux container): **all pass.** That covers 10/10 numerical fixtures, lighting-026, quality-024, all 4 inherited browser cases, kinetic, and Vault 036. The 035 lock assertion was racy: the baseline failed it 4 times in 6. The cause was `#release` being enabled for one frame on an uncured cast. That is fixed in the product, and the test now records the first observation and requires the persisted state.

## Performance (software rendering; see perf/README.md)

| Metric | Baseline a83c142 | Final |
| --- | --- | --- |
| Keep Closer/Fit, tap → 2 frames | median 77 ms, max 212 ms | median 28 ms, max 63 ms |
| Rotate drag: CPU mattes / matte time (20 frames) | 20 / 10,230 ms | 1 / 659 ms |
| Rotate drag per-move latency (SwiftShader) | median 541 ms | median 494 ms (fill-bound under software rendering) |
| Encounter Macro/Light toggle | median 470 ms | median 474 ms (unchanged; GPU fill) |
| Architecture render (once per geometry) | n/a | 592 ms, 0.85 MP of layers |
| Idle rAF in Keep / encounter | 0 / 0 | 0 / 0 |
| Keep open/close ×12 heap (vault qualification) | n/a | 9.27 → 9.46 MB (~2%) |

No hardware GPU or physical device measurements exist yet.

## Known defects and remaining work

- **Physical iPhone qualification is outstanding.** That includes Safari, haptics (the Vibration API is unsupported on iOS Safari, so detents there are audible only), safe areas, VoiceOver, long cures, GPU memory and frame pacing.
- Hardware-accelerated performance has not been measured. The software numbers do not predict device frame rates.
- Architecture: carriers are static (no motion along rails). Arranged (free) layouts get rails behind but carriers follow saved positions, and some hangers are long. Mobile far arches are approximate relative to the Figma reference photography.
- Visual canon: register selection highlight, folio two-tone title, material-history timeline, collection management list and seal-range grip are only partly converged.
- PHOTON optical refinement is pending hardware evidence (see above).
- The far parallax reach is capped by the field's scroll height at render time.

## Preview deployments (protected, Vercel preview target; production untouched)

Vercel builds a protected preview for each push to this branch. The final verified URL is in the operator handoff.
