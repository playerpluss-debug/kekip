/* Only user-approved sound assets go here. The local src is a logical path; playback resolves it to the Cloudflare CDN, never Render.
 * Asset example (not enabled): id: {approved:true, src:'/party-lab/audio/id.ogg', bus:'music', volume:.8, loop:true}
 * Route examples: 'music.city.day', 'music.cafe', 'ambience.city.night',
 * 'ambience.pond', 'step.stone.walk', 'step.grass.run', 'jump.wood', 'land.wood',
 * 'scene.transition', 'ui.click', 'ui.panel.open', 'ui.panel.close', 'ui.chat',
 * 'fish.cast', 'fish.splash', 'fish.bite', 'fish.hook', 'fish.reel', 'fish.success', 'fish.failure',
 * 'reward.rare', 'inventory.equip', 'inventory.move', 'trade.buy', 'trade.sale',
 * 'activity.cook', 'activity.butcher', 'home.place', 'home.store', 'emote.clap', 'emote.cheer'.
 * Values are a list of approved asset IDs.
 * Keep author, source and license metadata with every selected asset.
 */
window.KEKIPCityAudioConfig=Object.freeze({assets:Object.freeze({}),routes:Object.freeze({})});
