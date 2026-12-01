# Rust numeric runtime update

The existing Rust module retains all 406 generated functions. Numeric addition,
subtraction, multiplication, division, remainder and numeric comparisons now
execute in `rust-mod/src/operators.rs` instead of calling JavaScript's binary
operator bridge. Logical negation, void and numeric unary +/- also execute in
Rust. Mixed types, object coercions, BigInt, exponentiation and bitwise operators
retain the JavaScript fallback to preserve language semantics and exceptions.

This is an incremental Rust migration, not a claim that every browser operation
is implemented in Rust. Browser APIs, native game objects, callbacks, rendering
primitives and wasm-bindgen glue still require JavaScript. The native game is
not rewritten. No FPS improvement is claimed without a runtime benchmark.

Build output: `artifacts/rust-operators-2026-11-30/`.
Native base: verified local updater candidate
`55169a72a3f463dd52fb0f1ca7a0a5dfe601ff7aada26b04c806baf6270ad69f`.
This change does not publish or alter the remote update channel.
