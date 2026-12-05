# 19.2.1 — Animated vegetation technical audit

Baseline: main 4df583d3de48fa26dbd8e4546a791ae72383c54a.

## Verified inventory
- City world: zero active trees and zero active landscape beds; 20 deferred tree references and 58 deferred planting references.
- Deferred trees: green 7, cherry 4, maple 6, wisteria 1, gold 2.
- Deferred beds: daisies 24, pink shrubs 22, green shrubs 12.
- Existing size classes: small 0.70, medium 1.00, large 1.32, landmark 1.65.
- Six existing tree profiles and four small-plant profiles.

## Renderer
- city-art-1501.js: specFor, geometry, paintTreeWind, vegetationMotion, ambientNature, landscapeLifeBudget, treeGroundLayout.
- Existing tree motion shears the crown raster as one piece while leaving the lower raster fixed. This is a useful fallback but not independent branch motion.
- Existing weather response includes wind, rain and snow; existing ground contact cache and scene-depth ordering should be preserved.
- High-quality particle budgets: desktop 36 foliage / 16 fireflies; mobile 20 / 8. Low quality or reduced motion disables these effects.
- Existing image loader limits concurrent asset loads to four.

## 19.2 implementation constraints
- Keep city planting deferred; no new solid objects or changes to paths, cinema, other buildings, avatar, or multiplayer systems during collection design.
- First create individually approved transparent tree art matching the city's 2:1 ground projection and existing painted architecture.
- Define a fixed root anchor and independently calibrated crown/branch regions. Preserve a static fallback.
- Reuse asset loading, weather and quality systems. Bound animation and particle work, use reduced-motion static frames.
- Test in an isolated preview before city placement; do not declare visual or frame-rate acceptance without browser tests.

## Validation
Executed existing world and art modules with the existing scene-order dependency. 96 assertions passed: 10 vegetation profiles × 4 weather cases × 2 checks (finite bounded motion and reduced-motion suppression), 12 quality budget checks, and 4 deferred inventory checks. No visual browser, real FPS, or new artwork validation performed.

Next: 19.2.2 custom tree artwork, starting with a green deciduous tree.