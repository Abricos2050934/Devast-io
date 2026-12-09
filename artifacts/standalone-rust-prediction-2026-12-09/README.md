# Standalone 0.9: Rust-equivalent prediction

The user requested the prediction amount/direction from the repository's Rust
assembly. The default adaptive source is used (`VideoAimEnabled:false`, native
auto speed, zero extra configured latency). The numerical module is deliberately
shared: `standalone-aim/prediction-core.js` matches `mod/ballistic-model.js`.
The previous independent 0.8 Rust kernel is retained under `legacy-0.8`.
The standalone controller, cursor selection and native numeric taps are separate.

`tests/rust-golden.json` was generated from the actual current Rust/WebAssembly
fixture (SHA recorded in the file), not from the standalone result. It contains
576 input histories and reference outputs across linear, circle, strafe and
drifting-strafe motion, all 15 native profiles, Adaptive/Video timing and lateral
launch offsets. The portable replay has maximum numeric error zero on these
cases, with an enforced tolerance 1e-7. This establishes equivalence on those
inputs, not an observed live hit rate or the video author's hidden algorithm.

The native packet decoder copies the original server x/y, not interpolation
destinations. Its original update/removal calls remain intact. History and
projectile calibration continue while the Space toggle is off, without claiming
input direction. The controller handles stale/duplicate observations, removed
actors and delayed renderer frames. Tests include raw server and render positions
separated by 50 units, calibrated speed, passive learning and frame recovery.

Browser fixtures check the real native profile table and native angle routines
in Chromium/Firefox. UI selection phases restore visible actor positions and
pause motion during screenshots: otherwise a delayed screenshot could let an
actor walk off-screen before the next cursor command. Motion itself is checked
in separate moving/analytic scenes. An initial native-angle fixture also needed
to wait for the game's view metrics after the now synchronous JS initialization.
The cyan guide marker was enlarged so it stays visible when zero lead overlaps
the prediction marker.

Live verification exposed two test setup issues: late consent/preroll UI and
Resource Override's append-only import. Older groups must be disabled, not merely
reimported. The final harness verifies the new bootstrap and all unique SHA-keyed
part URLs. A prior 70-second socket-only observation was rejected: the old active
group let the toggle switch off on a delayed renderer frame. The final client
separates native session validity from renderer freshness; the final gate requires
the aim to remain enabled at every observation throughout the complete soak.

No uploaded user video or captures of it are published in these artifacts.

Final release: actual Resource Override 1.3.2 in Chrome 138 imported this exact JSON; all eight redirect paths verified. The same guest and server socket stayed active for 70.63 seconds, every observed sample had aim enabled, and native numeric observation errors were null. No opponents were nearby, so this run does not establish live targeting or hit accuracy. Both Chromium and Firefox fixtures passed with the final payload hash.

JSON SHA-256: `401aed0df08da085411b0dd5dcf97be5843bc78de76aae20ec2461a3479ffc59`.
