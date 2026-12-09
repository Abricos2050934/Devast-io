# Standalone aim 0.8: prediction and cursor selection

The reference is the corrected 174.827-second uploaded video, identified by SHA
in `reference.json`. The recording was inspected as a montage of close spear
fights. Its source code, precise latency and world-coordinate trajectories are
not visible. The uploaded video and captures from it are not published here.

The independent controller selects another player when the user moves the cursor
onto them. Moving into empty space retains the chosen identity. A stationary
cursor does not continuously reselect targets as the camera moves. Space toggles
the module. No menu, automatic firing or new network hooks are introduced.

The old position/velocity Kalman filter is replaced with local velocity regression
anchored at the newest measured position. The 80–240ms history window adapts to
observed coordinate cadence. Repeated observations retain history; stops, clock
resets and teleports clear inappropriate motion. An established turn may use a
circle only after geometric, angular-rate and tangent-consistency checks. The
arc forecast is bounded by the observation interval, with tangent continuation.
The shooter's motion is estimated independently; bullets do not inherit walking
velocity. Native-frame age is added to the existing, unmeasured 80ms baseline.

Native camera fixtures verify all 15 positive projectile profiles, including
spear (weapon 5, speed 500, range 600), bow, crossbow and guns. Fists/tools without
a projectile profile continue to face the chosen player directly. No guessed
weapon speed or RTT is substituted. Spread, muzzle offsets and server position
corrections were not calibrated by this recording.

`prediction-verification.json` compares the actual old/new Wasm on deterministic
analytic trajectories. After 80ms of a reversal, the old spear case has a mean
point error of about 177 world units; after a stop, about 78. The new exact,
noise-free cases are close to numerical zero. These are synthetic inputs with
known future motion, not hit-rate measurements from the video or a live server.
A noisy straight case worsens slightly (0.09 to 0.25 units); a 100ms staircase
case is bounded below 30 units. The raw report retains all cases.

Chromium and Firefox checks exercise cursor switching, identity retention,
projectile/direct modes, camera/zoom projection, two moving actors, reversal,
aged/duplicate frames, release-edge angle refresh and native physics bindings.
The `comparison.json` scan includes the new motion module: no old runtime imports,
forbidden interfaces or identical 40-token code windows were found. This is not
proof of absence of shorter or mathematical similarities.

Final Resource Override check: 70.272 seconds on Losangeles 1, same own player
and socket, Space enabled and disabled, no page/aim exceptions. No other players
were nearby, so this does not establish live hit accuracy. The exported JSON
SHA matches that exact session; see `distribution.json` and `live-report.json`.
