//! Numeric primitives stay in Wasm. Coercion and object hooks retain the
//! original JavaScript implementation so valueOf, BigInt and strings keep
//! their exact behaviour (and exceptions).
use super::*;

pub(super) fn binary(operator: &V, left: &V, right: &V) -> Result<V, V> {
    if let (Some(a), Some(c)) = (left.as_f64(), right.as_f64()) {
        let code = operator.as_string().unwrap_or_default();
        let value = match code.as_str() {
            "+" => n(a + c),
            "-" => n(a - c),
            "*" => n(a * c),
            "/" => n(a / c),
            "%" => n(a % c),
            "===" | "==" => b(a == c),
            "!==" | "!=" => b(a != c),
            "<" => b(a < c),
            ">" => b(a > c),
            "<=" => b(a <= c),
            ">=" => b(a >= c),
            // Rust casts saturate; JS bitwise operators use ToInt32. Keep
            // those and exponentiation (different IEEE edge cases) in JS.
            _ => return bridge_binary(operator, left, right),
        };
        return Ok(value);
    }
    bridge_binary(operator, left, right)
}

pub(super) fn unary(operator: &V, value: &V) -> Result<V, V> {
    match operator.as_string().as_deref() {
        Some("!") => Ok(b(!truth(value))),
        Some("void") => Ok(u()),
        Some("+") if value.as_f64().is_some() => Ok(value.clone()),
        Some("-") if value.as_f64().is_some() => Ok(n(-value.as_f64().unwrap())),
        _ => bridge_unary(operator, value),
    }
}
