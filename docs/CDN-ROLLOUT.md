# KEKIP CDN rollout

- Cloudflare production uses `infra/cdn-assets`; previews stay disabled. Do not deploy Render from this branch.
- The initial known download is `https://9165ccad.kekip-assets.pages.dev/party-lab/Golge_GUNCEL_ORTAK_CORE.glb`.
- The upgraded media build generates `media-manifest.json` and content-addressed aliases. Verify the production build commit and the immutable deployment URL in the Pages dashboard; do not substitute the mutable project URL.
- Download the manifest from that exact deployment and run the import script with the full source commit. This is a preparation step, not a deployment. Never import a manifest from an unverified deployment.
- Existing paths, changed files, unsupported requests and disabled flags continue through normal Render handling. A remote CDN outage after a redirect is not automatically recovered by the current middleware; disable the flags or roll back and redeploy if needed.
- `KEKIP_CDN_ENABLED=true` enables model redirects and `KEKIP_CDN_IMAGES=true` adds CORS-mode image redirects. Both default off. Non-CORS images stay on Render to preserve canvas usage.
- Validate GLB loading, textures, CORS, camera and avatar rendering in a real browser before enabling live. No API, session or websocket changes.
- The audio branch currently has no committed audio binaries; the CDN builder accepts public audio/sounds/music folders once real licensed files are available. Audio routing is not yet enabled.
- Keep deployment pinned until a later verified snapshot is prepared. Render publishing remains manual.

## Verified snapshot

Pages dashboard confirms production commit a42b9007231a7695756373413dc3d4511dffd5e0 at https://5c08d287.kekip-assets.pages.dev. Uploaded media manifest contains 1402 entries, 1041 eligible entries. Git tree comparison confirms the 1041 eligible blob IDs and sizes are unchanged from the initial snapshot. The middleware derives the immutable URL from the local file's SHA-256 only after checking its Git blob identity. Browser CORS and actual asset loading remain a release gate.
