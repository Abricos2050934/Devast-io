# Standalone aim 0.9.5: clan allies and Space activation

The controller now excludes clan allies before comparing distances to the physical cursor. The native camera adapter copies a boolean from decoded player/clan metadata, using the current clan ID and membership generation. Leaving/joining and dissolved/reused clan slots update on the next frame; same-clan pending metadata is conservatively excluded. If a target joins the clan, native direction is released. The selection waits for an enemy while aim stays enabled.

Space uses the native #can even when the cursor is over HUD. Visible inputs retain keyboard ownership; a hidden menu input does not block the toggle.

A first live attempt loaded normal game code without the aim (recorded in first-load-before-scope-fix.json). The final file-only group no longer depends on RO's tab URL tracker: all 8 resource paths remain exact Devast.io URLs, with fresh file IDs f950..f957. No fileInject rules or user skin assets are included. A separate skin-pack merge explicitly retains its game-origin scope. Tests reproduce the old dispatcher missing about:blank and verify that the final dispatcher serves the bootstrap while unrelated requests remain untouched.

Three native snapshot tests cover clan changes, solo/no-clan players, clan zero, missing metadata, and generation reuse without mutating native objects. Six composition/RO tests pass. Chromium and Firefox controller tests at DPR 1/2 cover ally exclusion, dropping a newly allied target, enemy reacquisition, Space over HUD, chat, preserved overlay transparency and drawing limits. Actual native-client contract tests in both browsers verify clan fields, angle functions, all 15 projectile profiles and motion hooks.

The first Chromium contract attempt timed out during native initialization; the repeat with phase/error diagnostics passed. Its audio decode messages are expected from the fixture's intentionally empty audio responses. The controlled adapter cases set decoded clan fields; they are not presented as a live multi-player clan encounter. The predictor factory is byte-identical to prior releases.

The final live report is summarized in live-summary.json and exercises an intentionally stale about:blank tab tracker through actual Resource Override with no Playwright response replacement.

The same 0.9.5 game client first passed a strict 70.95-second native session. The final JSON with forced stale tab tracking survives 70.287 seconds with Space on/off, same own actor/socket, decoded observations, no aim runtime error and all eight redirects. Its strict page-error gate fails on one unclassified exception with message `false` and an empty stack. This is retained in live-summary.json; no origin is invented, no error is suppressed, and this run is not reported as an error-free pass. No other player was visible during either soak.
