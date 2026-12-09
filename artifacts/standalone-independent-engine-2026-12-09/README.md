# Standalone 0.10: independent trajectory implementation

The user asked for Rust-like prediction amounts/directions but a different
implementation and integration. Version 0.9 embedded the shared numerical source;
0.10 removes it. `mod/ballistic-model.js` and the main Rust assembly are unchanged.

The new engine has an explicitly timestamped observe/snapshot/calibrate/aim API,
per-actor ActorHistory, MotionEstimator and a separate FlightSearch. Generic
modified Gram-Schmidt QR fitting replaces the reference's separate normal-equation
fits for circular geometry and oscillations. Centered regression estimates velocity
and observation timing. The controller no longer changes a shared predictor clock.
It retains its private native observation/input hooks, Space toggle and cursor
selection. No old Rust dispatcher, prediction factory, socket replacement or
independent packet sender is used.

The existing 576-case real Rust/WebAssembly reference was NOT regenerated. The
new implementation reproduces coordinates, angle, launch and flight time with
maximum absolute error 4.01e-12 (test tolerance 1e-7), covering linear, circular,
periodic strafe and drifting strafe motion, 15 native profiles and Adaptive/Video.
This is a numerical compatibility check, not a proof of live hit accuracy.
Physical assumptions, reviewed thresholds, standard interception equations and
underlying game code remain common; zero token overlap is not claimed.

The Firefox canvas fixture initially let the actor continue walking during host
scheduling delays, leaving the view before its pixel check. Its movement is now
a bounded sine path, keeping the camera test in view regardless of host delays.
This changes the test scene, not the product or assertions.

Final browser/live release evidence is recorded alongside this file. No uploaded
user video is published in these artifacts.

Final actual Resource Override 1.3.2 / Chrome 138 run passed for 71.065 seconds on losangeles2.devast.io with the same socket and own actor. Every sample kept aim enabled and had no core/native observation error. Exact bootstrap and all eight redirect paths were verified. There were no nearby opponents; live hits were not measured. The first attempt hit the initial-ready timeout, with the aim already present in its final diagnostic state; the gate now gives the native adapter 90 seconds to initialize. A narrowly classified AbortError from the external Adinplay script is retained separately from game errors. No ad response or game transport was replaced.

Final JSON SHA-256: `4e38fb51cc6521e377aab52d1c8a14f84675f9401535b1a080581d385edc8ef4`.
