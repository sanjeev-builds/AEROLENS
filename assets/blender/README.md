# Editable engine assets

Store reviewed `.blend` sources here, alongside per-engine provenance and unit/axis notes. **A versioned candidate passes Blender 4.5.15's complete corrected audit and save/reopen checks; visual approval is pending.** See [the normal investigation and exact paths](../../docs/BLENDER_NORMAL_INVESTIGATION.md). `turbofan-source-free-v002/` contains the current candidate and final views; `turbofan-normal-diagnostics-v003/` contains the explicitly UNAPPROVED diagnostic scene/eight views. All previous strict failures and earlier render attempts remain preserved.

See [the Blender validation instructions](../../docs/BLENDER_VALIDATION.md) for the launcher, import audit, seven functional assembly parents, three evidence views and candidate-master acceptance gate. Use explicit `-NormalStorage source-free-v1` for the documented derivative; default `imported` retains strict raw-import failure. Outputs go in a new `turbofan-validation-<timestamp>/` folder. A `CANDIDATE.blend` is not visually approved merely because automated import checks pass.

Rebuildable GLB exports belong in ignored `assets/generated/`; preserve the component manifest and licenses alongside every exported delivery. Keep the full-detail master separate from future optimized Quest derivatives. Do not blanket-decimate or merge away authored identities in the master.
