// Capture the same camera/actor frame the native renderer is using.
{
  const __visualWeapon = (ⲅ̜ࡈ.о༨̇ >>> 8) & 255;
  const __visualProfile = ρ︃︍[ᴎ٣‌].ﾠࡂс[__visualWeapon];
  const __visualPlayers = [];
  // Use only the active player list that this renderer uses, not the pool of
  // reusable entities. Copy numbers; never expose or mutate native actors.
  for (let index = 0; index < ᴄߓ३[ᴌࡀ๖]; index++) {
    const actor = ⲥܘ３[ᴄߓ३.ⲥᄅߓ[index]];
    if (!actor || actor.ոι５ === І̄︆.ⲅ̜ࡈ.id || actor.ոι５ <= 0) continue;
    __visualPlayers.push({id: actor.ոι５, entityId: actor.id,
      generation: actor.ᅟс̜, x: actor.x, y: actor.y});
  }
  globalThis.__standaloneAimView = {
    at: performance.now(), ownId: І̄︆.ⲅ̜ࡈ.id,
    ownX: ⲅ̜ࡈ.x, ownY: ⲅ̜ࡈ.y, weapon: __visualWeapon,
    playerRadius: Number(ρ︃︍[ᴎ٣‌].ᴌߓі),
    cameraX: ԁ̝ᴑ, cameraY: ࡀᴌ̈, scale: ԁࡄރ,
    viewWidth: ᅟ͏ᄇ * 2, viewHeight: οᚆ̵ * 2,
    speed: Number(__visualProfile?.і༩ܖ) * 1000, range: Number(__visualProfile?.path),
    players: __visualPlayers
  };
}
