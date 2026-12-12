# Purple Galaxy equipment pack

Resource Override v1 pack built from the user-supplied Galaxy Red AK pack. Covers 54 equipment/ammunition items with 464 image rules: AK47, conventional and laser guns, snipers, armor including SWAT/Tesla/kevlar/hazmat, hats, ammunition, axes, pickaxes, hammers, bows, crossbows, spears and explosives. Day/night, held, ground and inventory variants are included where present in game assets. Buildings, terrain and food are outside this equipment pack.

All images are embedded PNGs. Original texture canvases and alpha masks are retained. The art was edited with image generation and sliced back into the original texture slots. Additional equipment was checked against original game asset names; 141 native PNGs were downloaded, including replacement of 11 Tesla rules and 130 new rules. External laser effects are now embedded lavender variants.

Import `resource-override.json` through Resource Override's Load Rules control and disable the previous skin pack to avoid duplicate rules. This pack only replaces images and can coexist with an independently installed game script.

Verification: all 464 PNGs decode; no duplicate URLs; all images embedded; actual Resource Override import and all 464 URL redirects passed in Chromium 138 on a controlled HTML page. No live gameplay appearance test is claimed. See `verification.json` and `preview.png`. Browser test: `node texture-packs/purple-galaxy/browser.test.cjs /path/to/resource-override.json` (requires Chromium and Resource Override paths configured in that test).

Format correction: group ID is `d7`, satisfying the extension importer’s `^d[0-9]+$` requirement (`src/ui/importExport.js`). The strict schema check and import/export round trip confirm all 464 rules are enabled and all 464 replacement PNGs remain embedded.
