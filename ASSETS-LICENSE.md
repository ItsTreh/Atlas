# ATLAS sculpture — all rights reserved

© 2026 Tred (github.com/ItsTreh). All rights reserved.

The code in this repository is licensed under the GNU Affero General Public
License, version 3 or later (see `LICENSE`). The files below are **not**
covered by that license:

- `assets/anatomy/Male_Body.blend`
- `assets/anatomy/Male_Body_rigged.blend`
- `assets/anatomy/Male_Body.paint.png`
- `assets/anatomy/Male_Body.paint.json`
- `assets/anatomy/male-body.glb`
- `assets/anatomy/male-body.manifest.json`
- `js/anatomy-model-male-body.js`
- `js/marble-sole.js` (the sole of its left foot)
- `.github/readme/` (the README's clips, which show the sculpture)

Together they are the Male_Body sculpture: its geometry, rig, muscle painting
and region data, in source and exported form, and the clips recorded of it.
`js/anatomy-model-male-body.js` and `js/marble-sole.js` are scripts only as
wrappers; their contents are the sculpture's geometry.

You may view these files and run them as part of the official ATLAS. You may
not copy, modify, redistribute or reuse them, in whole or in part, in any other
project, product or fork without written permission from the copyright holder.

Forks of ATLAS can run without them: the page falls back to the SVG figure
(`js/anatomy.js`), which is covered by the AGPL along with the rest of the
code, and Nutrition leaves out its footprints.

## Third-party files

`js/anatomy-decode.js` holds parts of meshoptimizer's reference decoder,
© 2016-2026 Arseny Kapoulkine, under the MIT License, printed in the file.

`fonts/cormorant-garamond/` holds Cormorant Garamond, © 2015 the Cormorant
Project Authors, under the SIL Open Font License 1.1 (`OFL.txt` there). It is
neither all rights reserved nor AGPL: the OFL lets it ship inside ATLAS and its
apps, as long as `OFL.txt` goes with it and the font is never sold on its own.
