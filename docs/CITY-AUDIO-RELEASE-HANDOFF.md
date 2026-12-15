# City audio release handoff

- Branch: city-audio-engine; prepared configuration commit 9c38f61f973229c0495c0264367461d8062f344a.
- CDN production branch: infra/cdn-assets; media commit 452ac24672dcbbf38d007ce1562ae8308178b298.
- Public CDN verification run 49573336327: all 38 SHA-256 and CORS checks passed; all range requests returned complete HTTP 200, no HTTP 206. This is not dashboard or browser confirmation.
- 17 source recordings mapped to 27 routes in city-audio-config.js. Both release booleans remain false; runtime config is empty. Proposed gains and M07 use in home are provisional.

## Release gates (other testing conversation)
1. Confirm exact production commit and immutable deployment URL in Cloudflare dashboard, compare manifest and existing CDN version records. No Render fallback or deployment from CDN branch.
2. Open docs/city-audio-playback-check.html in a real browser; test native and engine playback. Also test actual site origin, desktop and mobile, mute, volume, transitions, loops and HTTP 200 behavior. Export results. Do not infer audible playback from play() success.
3. Verify 22 short cuts from Actions run 49570102707 using docs/city-audio-edit-review.html; classify individual step, takeoff and landing and reject unsuitable clips. Only publish reviewed derivative files; keep original hashes unchanged. Three pack approvals require individual selection. Long cooking, reel and unbound events remain held.
4. Integrate only reviewed routes. Add visible credit access before enabling M07/M23. Confirm city/home opt-in and verify no audio traffic to Render. Do not set release booleans without actual evidence.
5. Reconcile latest main changes, including concurrent Kekipoly work. No automatic Render deployment. User performs manual deploy when release is ready.

## Audio credits
- A01: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/cutting-board-zucchini-1-s2068.html
- A03: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/frying-in-the-pan-1-s0143.html
- A05: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/raw-rice-poured-into-a-saucepan-s0201.html
- A06: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/cutlery-on-table-s1192.html
- A07: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/eau-chaude-dans-mug-s1155.html
- A08: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/room-temperature-water-in-a-mug-1-s3313.html
- A09: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/pop-corn-corn-bursting-s0413.html
- B04: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/fishing-reel-fast-s1435.html
- B07: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/splash-small-6-s1534.html
- D05: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/forest-s0100.html
- D06: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/awakening-birds-s0222.html
- D07: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/wake-birds-3-s0999.html
- D08: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/robin-2-s1668.html
- D09: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/starlings-few-s1903.html
- D10: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/wind-in-tall-grass-s0908.html
- D14: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/forest-and-stream-3-s2716.html
- D18: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/birds-at-night-s0315.html
- H02: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/steps-on-gravels-s0510.html
- H05: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/footsteps-shoe-on-concrete-s0514.html
- H15: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/footsteps-shoe-on-parquet-s0376.html
- H16: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/jumping-on-grass-1-s1839.html
- H17: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/jumping-on-concrete-1-s1835.html
- H18: BigSoundBank / LaSonotheque — CC0; https://bigsoundbank.com/jumping-on-dirt-road-1-s1837.html
- M07: Gigawowski — CC BY 4.0; https://opengameart.org/content/menutown-music; license: https://creativecommons.org/licenses/by/4.0/; unchanged source recording
- M08: pebonius — CC0; https://opengameart.org/content/calm-music-0
- M23: Brandon Morris / AntumDeluge — CC0 (selected from dual CC0 / OGA BY 3.0); https://opengameart.org/content/feel-good-island-loop; original by Brandon Morris, loop edit by AntumDeluge
- U29: BigSoundBank — CC0; https://bigsoundbank.com/small-bell-1-s0292.html
- B01: Joseph SARDIN — CC0; https://bigsoundbank.com/splash-small-1-s1529.html
- M06: OatCog — CC0; https://opengameart.org/content/coffee-house-bump; WAV to Ogg Vorbis quality 8; no edits
- M10: Kistol — CC0; https://opengameart.org/content/forget-me-not
- M14: CleytonKauffman — CC0; https://opengameart.org/content/exploration-theme
- M31: Fupi — CC0; https://opengameart.org/content/empacotatron
- H21: MentalSanityOff / qubodup — CC0; https://opengameart.org/content/jump-landing-sound
- U04: Kenney — CC0; https://kenney.nl/assets/interface-sounds
- U12: Kenney — CC0; https://kenney.nl/assets/interface-sounds
- U16: Kenney — CC0; https://kenney.nl/assets/interface-sounds
- U19: Kenney — CC0; https://kenney.nl/assets/interface-sounds
- U23: Kenney — CC0; https://kenney.nl/assets/interface-sounds

## Final test preparation

- Audio engine now pins approved manifest SHA-256 (engine commit 994bf9bc563958ef7d21091f6ba3e52ef4ef9173).
- Standalone docs/city-audio-playback-check.html embeds that engine; public/party-lab/city-audio-playback-check.html uses the shared engine for testing in the deployed site origin. Neither has been browser-tested or deployed. Use an authorized test environment only.
- Credits page public/party-lab/city-audio-credits.html is linked from City/home opt-in controls. Runtime config remains gated; no main merge or Render deployment.
- Cook/butcher hooks currently fire only after successful server response; leave long physical foley unbound until matching animated actions exist. No fake progress audio.
- A real listening result, exact Cloudflare deployment proof, and audition decisions are now the remaining dependencies; do not substitute additional automated byte checks for listening.
