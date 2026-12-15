# CAPSULE / 036 · Continuity document

Update this file at every checkpoint so another agent can resume safely.

## Source continuity (recovered 2026-12-15)

- `integration/convergence-036` and `integration/convergence-035` both pointed at `a83c142166bb4c8b11d457a3b65c5514fd9f5915`. Astra created the 036 branch but pushed no 036 commits. Uncommitted work from that session was in an ephemeral container and could not be recovered.
- **Authoritative baseline:** `a83c142` (035 + VAULT 032 transit `32c0d78` + CHIAROSCURO 026 lineage). It is 141 commits ahead of `main` (`a537721`). Production and `main` were not touched.
- Working branch: `claude/zealous-bell-puceyk`, fast-forwarded from `main` to the baseline, followed by 036 commits.
- Inherited 035 claims were re-verified (below), not assumed.

## Qualification

Commands, run from the repo root after `npm ci` (which also runs `press:vendor`):

```
cd public/press/research && for f in qualify qualify-studio qualify-atelier-015 qualify-alchemy qualify-mixing qualify-peel qualify-elastic qualify-breaking qualify-finishing-016 qualify-recovery; do node $f.mjs; done
node scripts/qualify-lighting-026.mjs
CHROMIUM=<chromium> OUTPUT=docs/convergence-036 python3 scripts/qualify-convergence-035.py
```

| Run | Environment | Result |
| --- | --- | --- |
| Baseline `a83c142` | Chromium 1243 (Playwright), SwiftShader / WebGL disabled, Linux container | 10/10 numerical fixtures + lighting-026 pass. Browser: controls, recovery, lifecycle, release pass (macro PNG downloaded). |
| 036 typography + Keep dock | same | All of the above pass again. Captures in `docs/convergence-036/`. |

Software rendering only. No hardware GPU and no physical iPhone runs. **Physical iPhone qualification is outstanding.**

## Completed in 036

1. `public/press/living-036.css`, loaded after `living.css`. It is presentation only, with no behavioral selectors renamed.
   - Canon typography: Space Grotesk (display, counts, record names), IBM Plex Mono (index labels, readings, dose), Barlow Condensed (pour and seal commitment), Inter (body). Fallback stacks keep the instrument usable offline.
   - Keep dock: boxed Manage / Closer / Index / Arrange buttons become editorial text navigation with a blue active underline (VAULT 032 · 01). The numerical register uses display numerals.
2. `public/press/index.html` loads Google Fonts (preconnect, `display=swap`).

## Known defects / remaining 036 tasks

- **A · Architecture:** rails are still CSS girders around portraits. Deep space, moving carriers, foreground refraction, continuous camera travel and wide desktop perspective are not started. The Figma 06 wide composition is the target.
- **B · PHOTON:** no optical changes in 036.
- **C · Visual convergence:** remaining items are the "‹ Object" boxed back control, the count in publication blue ("Objects. 09"), the tool sheets, the finishing, folio and history layouts, the seal native range, and a full pass against atlas 132-3 / lifecycle 133-2 / recovery 132-1333.
- **D · Performance:** 035 measured magnification at 28–4,621 ms across two frames on SwiftShader. Profiling and render-on-demand are not started. Hardware measurements are needed.
- **E · Kinetics:** not started.
- Webfonts are a third-party request. Consider vendoring them under `public/press/fonts/` for offline and privacy reasons.
- No iPhone Safari, haptics, safe-area, assistive technology, long cure or sustained GPU memory runs.

## Preview deployments

- 035: https://capsule-mvnzkvvh1-amy-dos-projects.vercel.app/press/ (protected)
- 036: not yet deployed from this session. Production must not be promoted without operator acceptance.
