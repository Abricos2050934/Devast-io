// Network Information is an automatic browser estimate, not a WebSocket RTT.
// Reading it creates no packets and never stores account or payload data.
use super::*;

pub(crate) fn browser_rtt(env: &V) -> Option<f64> {
    let navigator = op("soft_read", &[env.clone(), s("navigator")]).ok()?;
    if nullish(&navigator) {
        return None;
    }
    for key in ["connection", "mozConnection", "webkitConnection"] {
        let connection = prop(navigator.clone(), s(key)).ok()?;
        if !truth(&connection) {
            continue;
        }
        let value = prop(connection, s("rtt")).ok()?.as_f64()?;
        return (value.is_finite() && value > 0.0 && value <= 2000.0).then_some(value);
    }
    None
}
