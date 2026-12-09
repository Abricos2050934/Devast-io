// Runs inside the native mouse-to-angle function, including manual mousedown.
// Override input coordinates only while the independent solver owns direction.
const __visualDirection = globalThis.__standaloneAimVector;
if (__visualDirection && Number.isFinite(__visualDirection.x) && Number.isFinite(__visualDirection.y)) {
  ᴌсࡈ.x = ɑεߍ + 1 + __visualDirection.x;
  ᴌсࡈ.y = ⲅࡀ༠ + __visualDirection.y;
}
