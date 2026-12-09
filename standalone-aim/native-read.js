// Injected into the pinned native game's closure. Read-only numeric snapshot;
// no old mod runtime, outgoing packet hook or weapon mutation is installed.
globalThis.__standaloneAimRead = () => {
  if (е͏٠.state !== 1) return null;
  const frame = globalThis.__standaloneAimView;
  if (!frame || performance.now() - frame.at > 250 || !Number.isInteger(frame.ownId) || frame.ownId <= 0) return null;
  return {
    ...frame,
    inputOriginX: ɑεߍ + 1, inputOriginY: ⲅࡀ༠,
    inputRatioX: аࡈࡂ.options.рނ︆, inputRatioY: аࡈࡂ.options.ܐ̣ࠄ
  };
};
globalThis.__standaloneAimSetVector = (dx, dy) => {
  globalThis.__standaloneAimVector = Number.isFinite(dx) && Number.isFinite(dy) ? {x: dx, y: dy} : null;
};
globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  return ᴌсࡈ.angle;
};
