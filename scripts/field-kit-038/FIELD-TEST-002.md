# CAPSULE · Field kit 038 · for FIELD TEST 002

This folder is the complete PRESS studio of CONVERGENCE 038, the build that answers FIELD TEST 001. It needs no
network and no account. Nothing is uploaded: casts, exhibitions and exports stay in this browser's local storage.

## Start
1. Install Python 3 if the computer does not have it (macOS: `python3` in Terminal prompts to install it).
2. In this folder: `python3 serve.py`. A browser opens at `http://localhost:8038/press/`.
3. iPhone on the same Wi-Fi: `python3 serve.py --lan`, then open the printed `http://…:8038/press/` address in Safari.
   The phone's local storage is separate from the computer's.

Opening `press/index.html` directly from the file system does not work: browsers do not load modules from `file://`.

## Your FIELD TEST 001 collection
`field-test-001-collection.json` is the collection you exported (Saffron Orbit, Clear custom, Clear custom · Finished).
Vault → Manage → Import collection → choose the file. Records import unchanged; their ids are kept.

## What changed since 037 (please re-test)
- Arrange → Left → Done now commits. Moves stop at the exhibition edge; Cancel restores exactly. The rails stay while arranging.
- The line above the pigment name says what to do next: tap resin to deposit, rod to mix, deposit pigment first.
  A deposited pigment carries a small tick. Resin opens on Clear / Milk / Opal directly.
- Vault: clear specimens sit in a shaded niche instead of in front of a light pool; foreground glazing no longer crosses them.
- Examine → Macro: a 4:5 frame shows exactly what Capture saves (1080 × 1350). Instruments stay outside it.
  Settled frames show the same transmission as the Vault plate.
- Gilding renders as metal leaf: crisp edge, faceted reflection. Add `?gild=016` to the address for the previous look.
- "Name" no longer breaks inside the word; the chamber reading no longer truncates; primary bars have an inset.

## Known limits
- Headless Chromium qualified this build. Physical iPhone and native Safari behaviour is exactly what this test is for.
- Digital curing is a simplified visual model, not calibrated epoxy chemistry.
