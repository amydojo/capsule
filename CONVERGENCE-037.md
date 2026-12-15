# CAPSULE · CONVERGENCE 037 — Beyond the Mockup

Branch `claude/zealous-bell-puceyk`, inherited from `0ab0b23` (CONVERGENCE 036). Production untouched; no
deployment aliases, environment, secrets or user archives changed. Evidence levels are stated per item:
**Chromium** = headless Chromium 1243 with SwiftShader WebGL; **WebKit** = not available in this environment;
**iPhone** = physical validation, outstanding (operator only); **operator acceptance** = outstanding.

## 01 · Critical mobile defects — root causes

| Defect (operator IMG_9515–9518) | Root cause found | Resolution | Evidence |
|---|---|---|---|
| Vault title, exhibition identifier, count and “‹ Make” overlap | Masthead is `position:sticky` in the `#exhibition` scroller, but a 035 rule (`collectionField`, rig present) set it `background:transparent`. Any scroll offset — Safari toolbar collapse, momentum, Manage menu opening — slid “Objects. NN” beneath the kicker and back control. A 6px padding override also discarded the top safe area. Reproduced in Chromium at `scrollTop=44`. | Masthead is an opaque band again (`--paper`, carbon rule inset 21px) with `max(6px, env(safe-area-inset-top))`. No type size or offset changed. | `qualify-037` §3: header wins hit-test over banner at 0/24/60/140px, opaque background. Chromium. |
| Pour / Cure / Seal under Safari’s bottom bar | Operator captures show iOS 26 Safari leaves ≈660pt between the floating address bar and toolbar. `main{min-height:640px}` plus a 218px floor on the specimen row demanded 696px, pushing the actuator row 32px off screen. | Specimen row yields first (`minmax(150px,1fr)`), `min-height:0`; the instrument never shrinks. | `qualify-037` §1 at 390×664: `#pour #duration #empty #dial #tools` in view, document height ≤ 664. The same test **fails on 0ab0b23** (`#pour`). Chromium. |
| Mold Atelier bottom (“BODY PROFILE”) unreachable | Sheet inherited a single overflowing block with no pinned action. | Sheet is a column: masthead, scrolling body (`overscroll-behavior:contain`), primary action `position:sticky; bottom:0`. | `qualify-037` §2: profile and “Use this mold” both visible after scroll; action not covered. Chromium. |
| Dark round control at the right edge on every screen | **Not CAPSULE code.** No such element in the repository; it is the Vercel Toolbar injected on protected preview deployments. | Not modified (project setting). The operator may disable it for previews in Vercel project settings → Toolbar. | Repository grep. |

## 02 · Interface inheritance audit and resolution

The rules live in `public/press/living-037.css`. Each block names the inherited fault it resolves.

| Inherited element | Source | Resolution |
|---|---|---|
| Burgundy labels, headings and selection | Two accent tokens (`--red #983931` in `bench.css`, `--accent #92372f` in the Vault) plus 14 hard-coded copies | Copies now reference `var(--red)`. In the living layout, tokens resolve to ink for text and blue (`--control-active`) for state. Canvas overlays: inclusion selection and sculpt handle are blue. |
| Rounded selection tiles (mold, profile, supply) | bench.css 597/602, rail sheet rules | P2 cell: square compartments on a shared hairline grid, mono labels, blue compartment when selected. |
| Bordered “Done”, generic sheet buttons | bench.css 875–877 | P5 text command: ink, underline rule, blue when pressed. |
| Index rows (Material index) | `.row` burgundy | P3 index row: ink, hairline, trailing `→︎` in text presentation. |
| Primary actions | Burgundy “Use this mold”, mixed finish/seal bars | P4 primary bar: one ink bar, Barlow Condensed, blue when pressed; pinned in sheets. |
| Browser-default `select`/`input` in sheets | native controls | P6 field: instrument readout, carbon rule, mono value, drawn caret. |
| Emoji-style ↗ on iOS | U+2197 has emoji presentation | U+FE0E appended in all three labels, plus `font-variant-emoji:text`. Test selectors still match. |
| Vault Manage menu (rounded beige panel, burgundy kickers) | bench.css 880–890 | Index sheet: carbon top rule, P7 mono headings, ink rows on hairlines. |
| Focus / disabled | inconsistent | One rule: 2px blue focus ring, offset 2; disabled at .36 opacity with `not-allowed` cursor. |
| Finishing rack and actions (rounded pill column, shadowed pressed) | bench.css 720–737 | Same compartment canon as the workbench rack; metals and findings as framed cell strips. |

Behavioural selectors are unchanged. One label changed: “Shape your own ＋” → “Shape your own”, because P3 adds the arrow. Tests match by substring.

## 03/04 · Instruments and workbench console
- **Bench:** one engraved faceplate.
  - The pigment strip is a carbon-framed run of chips; the selected chip is inset-ringed.
  - The tool rack (T1–T4) is a hairline compartment grid.
  - The inclusion tray is a framed strip.
  - Pour, fill and cure share one actuator register with hairline joints.
- **Stage:** magnification, recenter and “Lift out” are square plates belonging to the stage frame.
- **Not done:** the dial itself is unchanged, and no capability was added or removed.

## 05 · Architecture
- **Carriers, found via PHOTON 037:** with transparent portraits, a dark plate showed through clear resin. Isolating the Vault's real spec (`__capsuleArchitecture.lastSpec`) traced it to the 036 bogie. It sat halfway into a 60px-deep deck, and the oblique projection lifted its dark top face above the pad. The bogie now runs in the pad's own depth band in light alloy (`ARCHITECTURE_VERSION` `vault-037-a`).
- **Sparse collections (≤2 objects):** objects ride the first rail at a larger scale (44% single; 34% each for two). The field carries only the rails holding objects plus one receding gallery rail; the hall fills the rest. Saved arrangements still win: the rails extend to whatever row a saved position needs.
- **Not done:** continuous carrier and camera motion. 036 measured ≈0.2–0.6s per architecture render on SwiftShader. Per-frame rendering is unaffordable without device GPU evidence, so the cached three-layer architecture is kept.

## 06 · Optics — PHOTON 037 optical alpha
- **Finding:** the clear specimen read as an opaque grey slab because Vault portraits were cut out with a threshold flood-fill matte (`matte()`, Δ ≤ 13 from the corner colour). Inside the silhouette, transmitted light carried the photographic backdrop, which was baked into the portrait.
  - Over carbon, the 036 portrait shows a beige slab and a light smear where the wall shadow was. See `docs/convergence-037/optics/portraits-ivory-carbon.png`.
  - This was already listed in PHOTON-024 release gate 4.
- **Method:** each portrait is exposed twice against solid black and white backdrops.
  - three.js r180 draws the scene background into the transmission pass (verified in the vendored source). The difference between exposures is therefore the specimen's own transmittance.
  - α = 1 − mean(W − B)/255 and colour = B/α, solved in display space, so browser compositing is exact over black and white grounds and proportional between.
  - The photographic wall shadow and refracted pool belong to the removed backdrop, so they are hidden for these exposures only.
  - Material, shader, lighting and pose are unchanged.
- **Versioning (no silent reinterpretation):**
  - Default portraits use a new cache namespace `optical-037-v1:`.
  - `?optics=photon-024` renders and reads the 036 threshold-matte portraits under their original keys.
  - `?optics=legacy` keeps the pre-PHOTON path.
  - No stored portrait, recipe, fingerprint or final state is rewritten.
  - The live examination canvas is unchanged: it still uses the threshold matte, because a second render per frame is not affordable.
- **Controlled comparison** (`scripts/study-optics-037.py`): identical Clear, Milk and Opal casts at the same seed, pose, lighting and viewport. Only portrait compositing differs.
  - Mean α — Clear 0.815 → 0.367, Opal 0.901 → 0.625, Milk 0.987 → 0.924 (milk stays milky).
  - Cost: ≈1.07s per portrait on SwiftShader (two renders plus readback), once per object and pose, then cached.
  - This is a software-renderer judgement. GPU and iPhone appearance are outstanding.

## Performance (`scripts/profile-036.py`, SwiftShader, 390×844, single run each; `docs/convergence-037/perf/`)
| Metric | 0ab0b23 | 037 |
|---|---|---|
| Closer/Fit median / max (ms) | 31 / 53 | 29 / 59 |
| Encounter toggle median (ms) | 421 | 425 |
| Drag move median (ms); mattes over 20 frames | 473; 1 | 493; 1 |
| Architecture render (ms, 0.85 MP) | 248 | 542 (036 already recorded 215–592 ms for this measure) |
| Idle rAF in Keep / encounter | 0 / 0 | 0 / 0 |
| Heap after flow (bytes) | 8 455 576 | 8 422 224 |
| Optical portrait (two exposures + readback) | — | ≈1.07 s each, once per object/pose, cached |
Interaction cost is unchanged within single-run noise. The new cost is portrait creation, paid once per object and then served from IndexedDB.

## 08 · Qualification
| Suite | Result | Level |
|---|---|---|
| 10 numerical fixtures (`public/press/research/qualify*.mjs`) | PASS | Node |
| `qualify-lighting-026.mjs`, `qualify-quality-024.mjs` | PASS | Node |
| `qualify-convergence-035.py` (controls, recovery, lifecycle, release) | PASS | Chromium |
| `qualify-kinetic-036.py`, `qualify-vault-036.py` | PASS | Chromium |
| `qualify-037.py` (fit, sheets, masthead, sparse, optical alpha) | PASS; fails on 0ab0b23 as intended | Chromium |
| Coverage capture `capture-037.py`: 22 states × mobile 390×664 / tablet 820×1180 / desktop 1440×900 | see `docs/convergence-037/coverage/manifest.json` | Chromium |
| WebKit | **not run**: Playwright WebKit is not installed and cannot be fetched behind this environment's network policy | — |
| Physical iPhone Safari | **outstanding** | operator |

Automated passes establish function and layout arithmetic. They do not establish premium visual fidelity.

## Commands
```
npm run press:vendor
export CHROMIUM=/path/to/chrome
python3 scripts/qualify-037.py
python3 scripts/capture-037.py            # OUTPUT=dir SIZES=mobile,tablet,desktop ROOT=public
python3 scripts/study-optics-037.py       # OUTPUT=dir
```

## Remaining limitations
- **iPhone:** physical verification of the safe-area masthead, 664pt fit, sheet scrolling and optical portraits on real WebKit/GPU.
- **Live examination:** still uses the threshold matte, so approaching an object shows the 036 look until the portrait returns.
- **Operator judgement needed:**
  - dial and pigment chip refinements beyond framing;
  - far-hall contrast;
  - continuous motion.
- **Vercel Toolbar:** visible on protected previews; this is a project setting.
