# Standalone 0.9.3: client-radius contours and passive ray correction

User request: improve aim accuracy and show player hitbox/movement like the
uploaded video, including its bottom-right diagnostic text. The supplied correct
video was inspected locally. Its small text is not fully legible; the new HUD
uses explicitly named actual measurements rather than claiming recovered hidden
algorithms or guessing unreadable values. Uploaded video/frames are not published.

The player contour is read from the pinned native descriptor's ᴌߓі field (38
world units), verified by the actual game camera probe. Red indicates current
rendered body position, light dashed circle indicates the predicted interception
point, gray trail contains at most 16 observations/650 ms, and the short arrow
shows modeled movement. This client radius does not establish hidden server
collision geometry. The HUD shows actual Me/Target, distance, velocity, projectile
speed, flight time, position age and confirmed offset; it updates at most 10 Hz
and never labels position age as network RTT.

The original 0.9 numerical factory remains byte-identical. An additional passive
calibrator uses own decoded projectile coordinates plus its native angle byte
to measure perpendicular ray displacement from a stationary shooter. At least
3 independent consistent observations are required, with 300 ms stable self
positions and nearby/fresh rays. Motion, weapon/identity changes, duplicate rays,
missing angles, implausible speeds and outliers are rejected. No forward offset,
RTT, native actor mutation, transport replacement or extra packet is introduced.
The reviewed native adapters now copy that angle and client radius numerically.

An independent flight search checks the actual predictor against moving targets
with signed offsets and quantized observed/output angles. Controlled miss distances
are recorded in calibration-verification.json. Browser fixtures in Chromium and
Firefox verify that three decoded rays actually reach the controller/profile,
change its native direction, match the displayed impact, and update HUD values.
They also check both circle colors, nearest-cursor behavior, pooled canvas and
raster-work bounds at DPR 1/2. Baseline own movement, reversal, stale frame, packet
calibration and release-edge regressions pass on the final payload. The complete
native game probe verifies 38-unit radius and all 15 weapon speed/range profiles.

The earlier Resource Override isolation, 37 composed motion edits and representative
texture/CSS/helper compatibility checks remain part of the final release. These
controlled checks do not measure live hit rate, unknown future maneuvers, spread
or wall occlusion. Final live-session evidence is recorded alongside this file.

Final package: actual Resource Override 1.3.2 / Chrome 138 passed for 70.812 seconds with the same socket and actor, aim enabled throughout, successful Space release, no game/aim/observer errors, exact bootstrap and all eight owned paths. Representative texture/CSS/helper overrides passed with preserved body/canvas identity. No opponents were nearby, so live hit rate and live projectile-ray learning were not measured.

Two explicitly observed errors from the external InMobi consent script were kept separately: invalid callback and missing coreConfig. Their exact messages plus an all-stack-URLs CMP-file check distinguish them from game exceptions. The initial strict run and pre-burst-guard run are retained with their own payload hashes and are not accepted as final package evidence.

Correlated pellets are grouped within 45 ms into one sample; three sample groups spanning at least 120 ms are required. Controlled independent flight searches recorded mean miss of about 31.38 world units before and 2.15 after correction in the specific signed-offset scenes. Raster clear work remains 96.5%/98.0% below the former full-surface DPR 1/2 baseline in the controlled moving scene; these are not live accuracy/FPS measurements.

Final JSON SHA-256: `4b5fe1f7b38b2fc5e3f2cff46ce97fe7b0988044a4fabbf586bff3fdcfa32017`.
