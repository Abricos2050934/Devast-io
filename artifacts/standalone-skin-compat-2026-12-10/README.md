# Skin overlay compatibility, 0.9.4

The uploaded skin pack makes every canvas background black with an important CSS rule. The old full-screen guide layer therefore hid all game textures whenever a target was selected. Only the guide layer now sets transparent background and no background image with inline important declarations; the actual game canvas stays black.

The private combined JSON has 259 rules: 8 aim script parts, all 250 skin rules and the previously active FPS helper. Skin/helper rule contents are unchanged; file IDs are new, unique and outside the supplied export range. Obsolete complete-client replacements are excluded. The predictor factory remains byte-identical.

Chromium and Firefox DPR 1/2 controller checks pass under global important black canvas CSS. Actual Resource Override supplies the uploaded CSS, scripts and images in a controlled scene: the old aim covers 9,764 nonblack texture pixels with black; the fixed aim preserves the exact texture pixel hash, including after local skin selection and a second Space toggle. No uploaded assets or screenshots are published here.

The exact combined JSON also passes a 70.649-second native game session with aim enabled throughout, one game socket, one own actor, decoded observations, all 8 expected script paths, native black background, local skin menu, FPS helper and no game exceptions. No opponent was visible during that live session, so selected-target rendering is verified in the controlled scene rather than claimed as a live encounter.

See `standalone-aim/SKIN-COMPAT-0.9.4.md` for import and rebuild instructions. The user-specific combined JSON remains in the private workspace exports.
