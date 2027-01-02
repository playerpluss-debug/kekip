# City V3 performance investigation

Base 20c468e. Partial development build. No deployment.

Run with Playwright installed and CITY_CHROMIUM pointing to a Chromium binary
using node scripts/city-v3.cjs. Set CITY_ROOT to the comparison public directory.
The former compositor experiment has been removed. DEVICE=mobile CHARACTER=golge selects the touch run.
The fixture uses a simulated account, solo Gece, 1280x800, ArrowRight and SwiftShader.
Samples end after at least eight seconds. They can overshoot on long frames.
The low FPS column uses the slowest 1% of intervals (only one here).

| Build | RAF/s | median ms | P95 ms | low FPS | readPixels calls | read ms |
|---|---:|---:|---:|---:|---:|---:|
| V2 | 0.50 | 1232 | 4538 | 0.22 | 6 | 11562 |
| V3 before direct experiment | 0.72 | 906 | 2769 | 0.36 | 6 | 8036 |
| Direct experiment | 0.67 | 66 | 16223 | 0.06 | 0 | 0 |

These tiny samples on a shared software renderer include competing workloads.
They demonstrate blocking reads but cannot establish hardware FPS improvements.
Direct mode skips CPU grading and uses the last speech anchor during movement.
It remains disabled by default because of the long stall.

Movement at 10 FPS previously integrated 0.5 seconds per second. The 125 ms
travel cap restores full distance down to 8 FPS while the existing world collision
solver subdivides travel. Lower rates still lose time. Animation dt remains capped.
Dragging beyond 42.5 CSS pixels starts sprint and returning below 35.36 stops it.

Server microbenchmark used the first 16 resident positions as observers, 500 ticks,
75500 rows per trial. Median of three runs for no cache was 1365 ms and with a
fresh Map shared across viewers each tick 204 ms. This excludes transport and DB.

Before release repeat with physical GPUs and phones, real multiplayer under loss
and latency, crowded dressed characters, repeated transitions, long memory traces,
audio, economy, social persistence and protected-area regression checks.

## Follow-up with WebGL2 pixel pack buffers

One reusable buffer per active actor, zero-timeout fence polling and the
previous completed image during transfers. Exact CPU color processing remains.
First appearances, actions and fishing can still block. WebGL work itself may
stall on software drivers. Counters are cumulative since renderer creation.

15 second minimum samples, SwiftShader, one solo account, different runs.
Desktop Gece keyboard yielded 6.28 RAF/s, median 28.2 ms, P95 1028 ms,
13 read calls totaling 148 ms. Mobile emulation Gölge yielded 11.12 RAF/s,
median 45.6 ms, P95 352 ms, 10 reads totaling 283 ms. The joystick kept
sprinting with a second contact and returned to zero after touch cancellation.
These are diagnostics, not physical device results or a stable speedup ratio.
The desktop run preceded the final graphics and input edits.

City suite with PGlite available: 331 passed, six skipped, zero failed.
The stale position regression is simulated. Production jitter, sustained load,
physical device thermals and long session memory behavior remain unverified.
