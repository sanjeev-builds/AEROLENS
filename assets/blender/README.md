# Editable engine assets

Store reviewed `.blend` sources here, alongside per-engine provenance and unit/axis notes. **The GLB has been imported with Blender 4.5.15, but normal discrepancies block the candidate master.** No reviewed or candidate `.blend` exists. See [the emission fix and latest audit outcome](../../docs/BLENDER_EMISSION_FIX.md).

See [the Blender validation instructions](../../docs/BLENDER_VALIDATION.md) for the launcher, import audit, seven functional assembly parents, three evidence views and candidate-master acceptance gate. Actual import, identity/material/topology/bounds and movement checks have run; render/save/reopen paths remain untested because the normal gate fails. Outputs go in a new `turbofan-validation-<timestamp>/` folder. A `CANDIDATE.blend` is not visually approved merely because automated import checks pass.

Rebuildable GLB exports belong in ignored `assets/generated/`; preserve the component manifest and licenses alongside every exported delivery. Keep the full-detail master separate from future optimized Quest derivatives. Do not blanket-decimate or merge away authored identities in the master.
