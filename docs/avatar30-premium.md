# Premium Avatar Core 3.0 / Gölge — P0

Independent lab: /party-lab/avatar30.html. Uses pinned Three.js 0.170.0 from jsDelivr (no paid API or account). Procedural original volumetric meshes, orthographic camera, eight yaw presets, drag rotation, lighting and shadows. No changes to city, store or legacy avatar. This is an articulated prototype, not a production skinned character; approval of model silhouette precedes skinning, animation and integration. CDN and WebGL availability required. No Render deployment.

## P4 — shared motion contract
Engine-independent deterministic poses and neutral/idle crossfade. Fixed 18 joint names; root translation separate from skeletal rotation. Future walk/run/jump and game input controllers must use the same contract. Gölge and Gece will share joint names but use different geometry/proportions. Jump roadmap: anticipation, takeoff, airborne, landing, recovery, moving/stationary variants and multiplayer synchronization. No current city/store integration.

## P7 — jump action
One-shot deterministic jump: preparation, airborne, landing, recovery to idle/walk/run. Space and lab button. Duplicate requests while active are ignored. Root height is a visual prototype; authoritative game physics, world displacement, collision and network replication remain future integration tasks. Corrected IK signs for Three.js +X rotation.

## P8 — reusable input contract
Eight quantized headings, normalized diagonal velocity, walk 2.45 / run 4.2 game units per second, shortest-path bounded yaw. Independent controller exposes input velocity and animation pose; game world remains responsible for authoritative movement and collision. Lab keyboard and multi-touch inputs preview animation in place. No city integration yet.

## P10 — Gölge silhouette refinement
Reduced sleeve volume and shoulder width, adjusted shoulder joint location without changing leg lengths or motion contract. Defined jaw, brow and nose profile; adjusted pelvis transition; added separate finger and shoe details. Visual acceptance requires new screenshots. Gece will use a separate body profile, not a recolored Gölge.

## P11 — tailored Gölge geometry
Replaced stacked torso ellipsoids with a height-varying superellipse profile and tapered shoulder volume. Added chest-bound neckline and subtler eyelid, nose and mouth details. Preserves the existing skeleton and motion contract. Visual acceptance and browser regression remain required.

## P12 — deformation audit
Samples 25 deterministic poses per idle/walk/run/jump sequence using the actual skinned mesh vertex transforms in the browser. Tests finite vertices, valid normalized skin weights, unscaled bones and rigid head distances. Records maximum sampled triangle-edge stretch as a diagnostic, not a subjective quality gate. Restores the preview pose after auditing. This is not proof of zero clipping, foot sliding or premium visual quality.

## P13 — Gece base profile
Separate tailored torso, shoulder width, waist, hip, jaw, eye and limb cross-sections for Gece. Shared 18-joint names and unchanged sagittal leg lengths preserve the motion contract. Character selection via query parameter. Hair and cosmetics intentionally absent. Both profiles require visual approval and Gece-specific deformation/browser verification before integration.

## P15 — comparison-driven refinement
P14 screenshots showed horizontal torso bands, visible waist transition and closely matching faces. P14 diagnostic peak edge ratios: Gölge run 2.1782, Gece run 2.1184. Replaced torso profile interpolation with monotone cubic tangents, increased field resolution, extended shirt hem, widened elbow/knee weight transitions, adapted shoulder weights to each profile and refined Gece facial proportions. Requires fresh browser comparison; no assertion of improved visual quality until reviewed.

## P16 — seated interaction
Shared seated pose and controlled sit/stand transitions. Movement requests trigger standing; authoritative velocity is suppressed during seated transitions, and jumping is blocked while seated. Lab controls are pose previews only. Actual chair/bench seat transforms, collision and multiplayer occupancy remain integration work. Geometry audit now includes seated poses.

## P17 — activity foundations
Fishing cast/wait/reel and carry poses, guarded action state, reusable hand equipment sockets. No physical fishing line, prop assets, catch logic or multiplayer state yet. Carry is a stationary upper-body pose in this lab; blended locomotion and prop alignment require later validation.

## P18 — social emotes
Four deterministic one-shot emotes (wave, clap, cheer, dance), shared across both rigs. Activity guards block incompatible actions; completion returns to locomotion. Browser lab controls, deformation sampling and unit tests added. Hand contact, foot planting and visual polish remain subject to review; multiplayer replication not yet implemented.

## P19–P26 — gait continuity and experimental contact IK
Preserved gait phase across speed changes, added upper-body carrying over moving legs, analog cadence and model-space planted speed. Added world contact anchors and bounded sagittal/lateral IK. P26 enables this correction in both lab previews with profile-specific hip spacing and a synthetic walking root. The visible preview remains in place; no real city collision-resolved position is connected. The exposed footLockError measures pre-correction target discrepancy, not final mesh slip. Visual and browser review remains necessary before production integration.

## P27–P53 — validated shared controller baseline
Reference commit: `042697c2331d0d3f51d849cfa5880d09f639fb8e`. All 29 motion unit tests, both character browser reviews and isolated city/legacy compatibility jobs passed (runs 48116840309 and 48116840416). Shared controller includes acceleration, braking, reversal, speed-driven cadence, torso balance, pivot steps and reset. Laboratory equipment includes auxiliary finger joints, grip profiles and temporary fishing activity. No production avatar replacement or Render deployment performed by the assistant.

## Production integration acceptance gates
1. Visual review of Gölge and Gece independently: eight views, stationary and moving jump, walk/run, turn, head stability, shoulder/hip silhouette and clipping. Automated deformation checks do not establish subjective visual approval.
2. Integrate behind a reversible opt-in, preserving existing city avatar and store. World collision-resolved displacement must drive movement cadence and foot contacts; preview synthetic root is not authoritative.
3. Validate desktop/mobile performance and multiplayer replication before switching defaults. Cosmetics must target the approved shared rig, with independent character geometry. Temporary fishing mini-game is not a final gameplay design.
