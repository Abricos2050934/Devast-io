# Standalone 0.9.2: resource compatibility, nearest selection, guide work

Requested scope: repair the user's 0.9 alongside animations and texture/skin
Resource Override rules; continuously choose the actor nearest the cursor;
reduce guide rendering cost. The 0.10 predictor is not used in this package.

The original 0.9 packed input is decoded as data without running its scripts.
Its prediction factory and settings are retained byte-identical. A separate
compat-0.9 controller adds nearest-visible selection each update, removal/
generation handling, outside-window release, and direct native angle updates
without synthetic mousemove bubbling into third-party handlers.

All 37 existing motion-profile edits are composed at build time. Three anchors
changed by numeric aim observations are rebased through AST; reverse application
must restore the original native/aim client. No runtime motion loader competes
for the main game URL. Underlying native read/camera/input adapters are retained.

The isolated loader uses ordered dynamic scripts, no document.write, private
/__standalone_aim/ paths and exact URL matches. Duplicate boot does not run the
client twice. The original source query and unrelated textures/CSS/helper JS
pass through. Real Resource Override matcher/request dispatch fixtures verify
both group orders, file and URL overrides, DOM preservation and payload recovery.

Chromium and Firefox fixtures check selection beyond the old 36-pixel radius,
switching as actors move under a stationary cursor, generation changes/loss,
canvas reuse, outside-window behavior, correct native angle and all guide colors
at DPR 1/2. For 120 static input updates there are zero guide redraws while all
120 native aim updates execute. A moving test scene clears 98.3%/99.0% fewer
pixels than its former full-surface DPR 1/2 baseline. This is measured raster
work in that scene, not an FPS or universal latency claim. Tests also retain the
0.9 movement reversal, own movement/snapshot age, packet calibration, passive
learning, stale frame and release-edge regressions. Native full-game probes
check all 15 weapon profiles and animation building lifecycle helpers.

Actual Resource Override evidence and final distribution checks are recorded
alongside this document. The user's own texture/skin JSONs were not supplied;
representative independent SVG texture, CSS and helper-script overrides are used.
No uploaded user video is published here.

Final actual Chrome 138 / Resource Override 1.3.2 check passed for 70.69 seconds on the same socket and actor, aim enabled throughout, no game/aim/observer errors. Exact loader and all eight owned resource URLs were verified. Separate SVG URL override, CSS override and helper JS ran successfully, including expected decoded RGBA [209,43,137,255], CSS variable, one helper execution, and preserved body/canvas identity. No opponents were nearby, so live hit accuracy was not measured.

The first texture fixture used an SVG file MIME header unsupported by Resource Override's legacy MIME parser; the client itself was already loaded without game errors. The fixture was corrected to a normal SVG URL override, then the full final run passed.

Distribution SHA-256: `80a5c80fd1d5ab17cb31537aa0a0dfebed8e7972cf754564a98b4d7f094b502c`.
