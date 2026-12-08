# Avatar 21.0.9 — diagonal asset contract

The existing character sources are authoritative: `motion-assets-691.js` loads three Gece and seven Gölge source parts. The cardinal renderer remains unchanged until native diagonal art passes review.

Each character requires eight independent sheets: front-right, front-left, back-right, back-left, each in walk and run. Each sheet is 2560 × 1080 transparent PNG, arranged in a 4 × 2 grid of 640 × 540 frames. Frame order is row-major. Anchor is (320,460); do not scale the head independently between frames. Use the existing front/side/back character designs as references, not whole-body skew or crossfades.

Acceptance:
- Review all eight frames and the last-to-first transition of every clip.
- Check face dimensions, hair outline, neck seam, foot contact and silhouette.
- Check both characters independently; mirroring is not evidence of a valid asymmetric outfit.
- Load the complete pack through AvatarDiagonal2109.load before enabling it.
- Retain existing cardinal animation and action fallback.
- Do not enable in city or remove existing cosmetics until the visual review is complete.

This is an asset specification, not a completed animation pack.
