# Avatar Core 21.0.1 — baseline audit
Baseline: 83e1bdf176d3cd824aa729aaf8755a6e9e22ff1c (20.9.7).
Scope: source inspection only; no runtime, artwork, catalog, account, or city changes.

## Confirmed findings
- City movement already accepts continuous two-axis displacement. In public/party-lab/city.html, motion() projects displacement to sx=dx-dy, sy=dx+dy and collapses it to four directions with a dominant-axis comparison. city-motion-core.js duplicates the four-direction decision on the server. Preserve movement/collision/speeds (walk 3.5, run 6) and distance-driven phase when replacing direction classification.
- public/party-lab/kozmetik-core.js bind().render validates only front/back/left/right; public/party-lab/city-motion-view.js frameKey() also admits only those four directions and quantizes movement to eight phase bins. Diagonal names cannot be enabled in city.html alone.
- public/party-lab/party-avatar-600.js constructs the versioned motion-document adapter (detached runtime, iframe fallback). Both underlying adapters use 640x540 canvases with a common nominal foot anchor at (320,460). Keep fallback, cancellation and loading checks.
- Gece (gece-part3.js): native front locomotion uses four sequence entries, back uses six, side uses eight; rendered at constant scale .86 with frame-specific anchors. Left is mirrored. Directional pose fallback is not genuine diagonal artwork.
- Golge (golge-part7.js): native adapter uses eight frames per movement cycle. Movement body height is im.height*1.22, idle height 300, and integrated hair/body images use native-frame scale and padding. Separate hair overlays use per-frame hair metadata (hx,hy,hw,hh,tilt). golge-head-567.js also derives optional procedural hair/face overlays from frame landmarks. A varying head silhouette or overlay size is plausible; source inspection does not prove which layer causes the observed front-run size fluctuation. Do not normalize whole-body height blindly or rescale the entire sprite as a head fix.
- City ground rows are per character, mode and front/back/side; diagonals would currently inherit side values. AccessoryCore infers several landmarks from silhouettes; old wardrobe layers require separate migration.
- city-art-1501.js remote renderer caches up to 64 reduced 320x270 frames, shared by character/direction/mode/phase; max one or two new builds per render depending on quality. Keep a bounded budget while adding directions; do not increase cache without measurement.

## Next gate (21.0.2): Golge front run
Capture all eight frames of the native base with legacy cosmetics disabled in a browser, then repeat for default and fitted hair. Measure head bounds/landmarks and foot anchor independently. Distinguish intentional vertical bob/tilt from size change. Compare frame dimensions, head/hair metadata and silhouettes. Fix only the layer proven to vary; check all eight phases, local and remote render, idle/walk/side/back regressions, and performance. Browser validation is required before calling the visible issue resolved.

## Subsequent gates
1. Establish stable character proportions, anchor and direction contract.
2. Supply genuinely distinct diagonal idle/walk/run art for both bases; no four-way fallback marketed as eight-way motion.
3. Update shared local/server direction classifier, adapter validation, remote cache key, anchor tables, mini-map facing and interactions together, with compatibility tests.
4. Verify input normalization, phase continuity, direction transitions, foot contact, desktop/mobile, multiplayer and bounded cache/FPS.
5. Only after base approval, migrate to new 2.5D-native cosmetic assets. Do not delete legacy catalogs/assets or player ownership during this audit.

## Validation status
20.9.7 deployment is live; CI city layout suite 9/9 passed. No browser visual/FPS verification was performed during this source audit. No runtime modification or new runtime test result is claimed.
