# Premium Avatar Core 3.0 / Gölge — P0

Independent lab: /party-lab/avatar30.html. Uses pinned Three.js 0.170.0 from jsDelivr (no paid API or account). Procedural original volumetric meshes, orthographic camera, eight yaw presets, drag rotation, lighting and shadows. No changes to city, store or legacy avatar. This is an articulated prototype, not a production skinned character; approval of model silhouette precedes skinning, animation and integration. CDN and WebGL availability required. No Render deployment.

## P4 — shared motion contract
Engine-independent deterministic poses and neutral/idle crossfade. Fixed 18 joint names; root translation separate from skeletal rotation. Future walk/run/jump and game input controllers must use the same contract. Gölge and Gece will share joint names but use different geometry/proportions. Jump roadmap: anticipation, takeoff, airborne, landing, recovery, moving/stationary variants and multiplayer synchronization. No current city/store integration.
