use super::*;

// Keep the game canvas at its native refresh rate while limiting the mod's
// world scan and DOM/canvas overlay. Most overlay values change at packet or
// input cadence, so redrawing them faster only repeats Wasm/JS bridge work.
pub(super) fn render(parent: &V, args: &V) -> E {
    if truth(&get(parent, "stopped")?) {
        return Ok(u());
    }
    let supplied = prop(args.clone(), n(0.0))?;
    let now = if let Some(value) = supplied.as_f64().filter(|value| value.is_finite()) {
        value
    } else {
        let performance = get(parent, "performance")?;
        op("call0", &[prop(performance.clone(), s("now"))?, performance])?
            .as_f64()
            .unwrap_or(0.0)
    };
    let bindings = get(parent, "B")?;
    let synchronized = truth(&prop(bindings, s("synchronizedRender"))?);
    let playing = {
        let function = get(parent, "playing")?;
        truth(&op("call0", &[function, u()])?)
    };

    // Automation retains its own interval and must not depend on overlay FPS.
    if synchronized && playing {
        let function = get(parent, "autoBuildFrame")?;
        let _ = op("call1", &[function, u(), n(now)])?;
    }
    {
        let function = get(parent, "scanFastLoot")?;
        let _ = op("call1", &[function, u(), n(now)])?;
    }

    // Store the scheduler timestamp on the existing diagnostics object. This
    // keeps the hand-optimized function independent of generated lexical slot
    // layout while remaining local to this installed mod instance.
    let diagnostics = get(parent, "diagnostics")?;
    let previous = prop(diagnostics.clone(), s("_lastOverlayFrame"))?
        .as_f64()
        .unwrap_or(f64::NEG_INFINITY);
    let interval = 30.0;
    let settings = get(parent, "MOD")?;
    // Cursor selection must follow the physical pointer even on frames where
    // the decorative overlay is intentionally skipped.
    if synchronized
        && playing
        && truth(&prop(settings.clone(), s("mouseFovEnable"))?)
        && (truth(&prop(settings.clone(), s("AimBotEnabled"))?)
            || truth(&prop(settings.clone(), s("AimbotSpearEnabled"))?))
    {
        let function = get(parent, "updateMouse")?;
        let _ = op("call0", &[function, u()])?;
    }
    let dirty = truth(&prop(diagnostics.clone(), s("_visualDirty"))?)
        || truth(&prop(settings, s("PlayersListEnabled"))?);
    if !dirty && now > previous && now - previous < interval {
        return Ok(u());
    }

    if synchronized && playing {
        let collect = get(parent, "collect")?;
        let records = op("call0", &[collect, u()])?;
        let _ = op("write", &[parent.clone(), s("records"), records])?;
        for name in ["updateTargets"] {
            let function = get(parent, name)?;
            let _ = op("call0", &[function, u()])?;
        }
    }
    let draw = get(parent, "draw")?;
    let _ = op("call1", &[draw, u(), n(now)])?;
    let _ = op(
        "set",
        &[diagnostics.clone(), s("_lastOverlayFrame"), n(now)],
    )?;
    let _ = op("set", &[diagnostics, s("_visualDirty"), b(false)])?;
    Ok(u())
}

// Coarse rejection of non-hovered world objects before the detailed overlay.
// The existing overlay retains drawing, ownership and interaction decisions.
pub(super) fn draw_records(env: &V, tile_x: V, tile_y: V) -> E {
    let settings = get(env, "MOD")?;
    if !truth(&prop(settings.clone(), s("ShowBuildingOwner"))?)
        && !truth(&prop(settings, s("RightClickDoors"))?)
    {
        return get(env, "playerRecords");
    }
    let all = get(env, "records")?;
    let players = prop(prop(get(env, "B")?, s("categories"))?, s("player"))?;
    let filtered = op("array", &[])?;
    let length = prop(all.clone(), s("length"))?.as_f64().unwrap_or(0.0) as usize;
    let mut cursor: Option<V> = None;
    for index in 0..length {
        let record = prop(all.clone(), n(index as f64))?;
        if prop(record.clone(), s("type"))? == players {
            let _ = op("push", &[filtered.clone(), record])?;
            continue;
        }
        let entity = prop(record.clone(), s("e"))?;
        let Some(x) = prop(entity.clone(), tile_x.clone())?.as_f64() else {
            continue;
        };
        let point = if let Some(point) = &cursor {
            point.clone()
        } else {
            let point = op("call0", &[get(env, "cursorWorld")?, u()])?;
            let _ = op("write", &[env.clone(), s("ownerCursor"), point.clone()])?;
            let _ = op("write", &[env.clone(), s("ownerCursorRead"), b(true)])?;
            cursor = Some(point.clone());
            point
        };
        if !truth(&point) {
            continue;
        }
        let px = (prop(point.clone(), s("x"))?.as_f64().unwrap_or(f64::NAN) / 100.0).floor();
        let py = (prop(point, s("y"))?.as_f64().unwrap_or(f64::NAN) / 100.0).floor();
        if x == px && prop(entity, tile_y.clone())?.as_f64() == Some(py) {
            let _ = op("push", &[filtered.clone(), record])?;
        }
    }
    Ok(filtered)
}
