# Full Rust host with standalone aim 0.9.5

The previous separate no-aim file was not found in the accessible saves, so the current Rust host was cleaned and rebuilt in an isolated profile. Its old aim module, predictor/motion/targeting/tracking helpers, settings, menu, keys, native angle ownership, firing hooks and custom aim transport are excluded rather than disabled. Generic player-list, label, connection, storage, rendering and automation functionality remains.

The new Wasm has 182 owned functions. Eleven old native aim hooks and 46 settings are removed. The JS bridge no longer includes the old targeting/motion helper exports. The exact previously verified 0.9.5 JS aim payload is appended with its own native camera/input/numeric observation adapters. Its hash is recorded in audit.json; the other mod features remain in Rust/Wasm.

Static checks inspect the clean host, all Rust sources, Wasm and native section, confirm exclusion of old Rust modules/APIs, confirm the single embedded Wasm equals the rebuilt file, and unpack the delivered JSON back to the exact client. Twenty-nine Wasm/feature tests pass, including menu, visual settings, cached roster updates, doors, login preparation, player rejoin and connection lifecycle.

Chromium and Firefox full-client scenes pass native clan/angle probes, nearest-enemy selection, newly allied target release, no old Z binding, Space, M, one transparent guide canvas and combined disposal. Early test harness problems (probe inserted outside the camera closure and empty audio fixtures) were corrected without changing the shipped client.

The exact final JSON also passes a 70.756-second native guest session with actual Resource Override and a deliberately stale about:blank tab tracker, the same character/socket, aim enabled throughout, decoded observations, all five expected resource paths, Space release and zero game/aim exceptions. No opponent was visible during that live session; controlled scene checks are not presented as a live clan encounter or hit-rate measurement.

Install the complete JSON instead of the old Rust/updater and standalone-aim groups. Keep all five rules enabled. Space toggles aim; M opens the other mod controls. User skin assets are not included. Source and rebuild instructions are in rust-aim-replacement/README.md. The previous publication channels were not overwritten.
