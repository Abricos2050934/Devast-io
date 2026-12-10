// Capture the same camera/actor frame the native renderer is using.
{
  const __visualWeapon = (ⲅ̜ࡈ.о༨̇ >>> 8) & 255;
  const __visualProfile = ρ︃︍[ᴎ٣‌].ﾠࡂс[__visualWeapon];
  const __visualPlayers = [];
  // Decoded player metadata and the current clan incarnation. A clan slot
  // can be reused after dissolution; the old membership must not match it.
  const __visualClanId = І̄︆.ⲅ̜ࡈ.ᴎ̆๘;
  const __visualClan = Number.isInteger(__visualClanId) && __visualClanId >= 0
    ? І̄︆.а︂๐[__visualClanId] : null;
  // Use only the active player list that this renderer uses, not the pool of
  // reusable entities. Copy numbers; never expose or mutate native actors.
  for (let index = 0; index < ᴄߓ३[ᴌࡀ๖]; index++) {
    const actor = ⲥܘ３[ᴄߓ३.ⲥᄅߓ[index]];
    if (!actor || actor.ոι５ === І̄︆.ⲅ̜ࡈ.id || actor.ոι５ <= 0) continue;
    const metadata = І̄︆.ⲥܘ３[actor.ոι５];
    const sameClan = Number.isInteger(__visualClanId) && __visualClanId >= 0 && metadata?.ᴎ̆๘ === __visualClanId;
    // While same-clan membership is still loading, keep that player excluded.
    const clanAlly = sameClan && (!__visualClan || !Number.isInteger(__visualClan.ᅟс̜) ||
      !Number.isInteger(metadata.іࡅࠅ) || metadata.іࡅࠅ === __visualClan.ᅟс̜);
    __visualPlayers.push({id: actor.ոι５, entityId: actor.id,
      generation: actor.ᅟс̜, x: actor.x, y: actor.y, clanAlly});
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
