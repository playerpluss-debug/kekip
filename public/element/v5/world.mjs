import { moveSpecial } from "./tide.mjs";
import { airPower, fireSeat } from "./powers.mjs";
import { adventure, reset } from "./story.mjs";
import { link, fly, restore } from "./duet.mjs";
// Coordinates are metres. Surface origins are at the centre of the top face.
export function world() {
  const solids = [];
  function add(id, x, z, w, d, y = 0, h = 0.42, slope = 0) {
    const b = { id, x, z, w, d, y, h, slope };
    solids.push(b);
    return b;
  }
  add("pier", 0, 14, 11, 8);
  add("yard", 0, 6, 18, 8);
  add("store", -3, 6, 5, 5, 4, 4);
  add("pass", 0, -3, 5, 10);
  add("quay", 0, -8.5, 10, 1);
  add("west", -11, 1, 6, 6);
  add("bend", -13, -4, 2, 4);
  add("ramp", -8, -4, 8, 4, 1.8, 0.48, 0.45);
  add("bridge", 0, -4, 8, 4, 3.6, 0.55);
  for (let i = 0; i < 15; i++)
    add("step", 4.25 + i * 0.5, -4, 0.5, 4, 3.6 - i * 0.24);
  for (const x of [-3.4, 3.4]) add("pillar", x, -4, 1.2, 3.9, 3.1, 4);
  add("east", 13, -4, 3, 5);
  add("return", 13, 3, 3, 9);
  add("link", 10.25, 6, 2.5, 3);
  add("lookout", -5.5, -8, 5, 4, 3.6);
  add("landing", -5, -12, 4, 4);
  add("walk", -5, -9, 4, 2);
  add("island", 1, -20, 18, 12);
  add("tower", 5, -20, 4, 4, 10, 10);
  const raft = add("raft", 1, -10.34, 4, 3);
  const players = [-1, 1].map((x, i) => ({
    seat: i,
    x,
    y: 0,
    z: 14,
    vx: 0,
    vz: 0,
    vy: 0,
    heading: Math.PI,
    floor: "pier",
    grace: 6,
    buffer: 0,
    land: 0,
    deaths: 0,
    power: 0,
    dash: 0,
    cooldown: 0,
    aerial: false,
    pulse: 0,
  }));
  return { solids, players, raft, t: 0 };
}
export const top = (b, x) =>
  b.y + b.slope * Math.max(-b.w / 2, Math.min(b.w / 2, x - b.x));
const inside = (b, x, z, r) =>
  Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r;
const R = 0.29,
  H = 1.8;
function move(p, axis, delta, blocks) {
  p[axis] += delta;
  for (const b of blocks) {
    if (!inside(b, p.x, p.z, R)) continue;
    const y = top(b, p.x);
    if (y <= p.y + (p.floor ? 0.27 : 0.001) || y - b.h >= p.y + H - 0.001)
      continue;
    p[axis] =
      b[axis] -
      Math.sign(delta) * ((axis === "x" ? b.w : b.d) / 2 + R + 0.00001);
    p["v" + axis] = 0;
  }
}
export function tick(s, inputs = []) {
  if (s.tale) inputs = adventure(s, inputs);
  if (s.duet) link(s, inputs);
  const old = s.raft.z;
  s.raft.z = -11.5 + 1.16 * Math.cos((++s.t * Math.PI) / 180);
  if (s.tale?.skiff) return;
  for (const p of s.players) {
    if (p.ride && moveSpecial(s, p)) continue;
    if (p.flight) {
      p.power = p.dash = p.pulse = 0;
      p.aerial = false;
      fly(p);
      continue;
    }
    const { x = 0, z = 0, jump = false, dash = false } = inputs[p.seat] || {};
    if (p.floor === "raft") p.z += s.raft.z - old;
    const length = Math.hypot(x, z),
      rate = 5.6 / Math.max(1, length);
    const free = ![4, 7, 11].includes(s.tale?.chapter);
    if (p.cooldown) p.cooldown--;
    if (p.pulse) p.pulse--;
    // Ground burst lasts 10 fixed steps. Brake to running speed before takeoff.
    if (free && dash && p.floor && !p.cooldown && !jump && !p.buffer) {
      p.dash = 10;
      p.cooldown = 48;
      if (length > 0.1) p.heading = Math.atan2(x, z);
    }
    if (p.dash && (!free || !p.floor || jump)) {
      p.dash = 0;
      const scale = Math.max(1, Math.hypot(p.vx, p.vz) / 5.6);
      p.vx /= scale;
      p.vz /= scale;
    }
    if (p.dash) {
      const speed = 5.6 + (10 * (p.dash - 1)) / 9;
      p.vx = Math.sin(p.heading) * speed;
      p.vz = Math.cos(p.heading) * speed;
      p.dash--;
    } else {
      const dx = x * rate - p.vx,
        dz = z * rate - p.vz;
      const f = Math.min(
        1,
        (p.floor ? (length ? 36 : 48) : 16) / 60 / (Math.hypot(dx, dz) || 1),
      );
      p.vx += dx * f;
      p.vz += dz * f;
      if (length && !(p.power > 0 && fireSeat(s) === p.seat))
        p.heading = Math.atan2(x, z);
    }
    p.buffer = jump ? 8 : Math.max(0, p.buffer - 1);
    p.grace = p.floor ? 6 : Math.max(0, p.grace - 1);
    p.land = Math.max(0, p.land - 1);
    if (p.buffer && p.grace) {
      p.aerial = free;
      p.vy = 8.3;
      p.grace = p.buffer = p.land = 0;
      p.floor = null;
    }
    // Only a fresh press after takeoff can spend the second jump.
    else if (free && jump && p.aerial && !p.floor) {
      p.aerial = false;
      p.buffer = 0;
      p.pulse = 15;
      p.vy = Math.max(6.9, p.vy);
      if (length > 0.1) {
        p.vx = x * rate;
        p.vz = z * rate;
      }
    }
    airPower(p, fireSeat(s) === p.seat, dash && !jump, free, x, z);
    if (p.slide) {
      p.vz = -9;
      p.heading = Math.PI;
    }
    const near = s.solids.filter((b) =>
      inside(
        b,
        p.x,
        p.z,
        R + Math.max(Math.abs(p.vx), Math.abs(p.vz)) / 60 + 0.001,
      ),
    );
    if (p.vx) move(p, "x", p.vx / 60, near);
    if (p.vz) move(p, "z", p.vz / 60, near);
    p.vy = Math.max(-32, p.vy - 22 / 60);
    let next = p.y + p.vy / 60,
      ground = null,
      best = -Infinity;
    for (const b of near) {
      if (!inside(b, p.x, p.z, R - 0.001)) continue;
      const y = top(b, p.x),
        bottom = y - b.h;
      if (p.vy > 0 && p.y + H <= bottom + 0.001 && next + H >= bottom) {
        next = bottom - H;
        p.vy = 0;
      }
      if (
        p.vy <= 0 &&
        y <= p.y + (p.floor ? 0.27 : 0.001) &&
        y >= next - (p.floor ? 0.27 : 0) &&
        y > best
      ) {
        ground = b.id;
        best = y;
      }
    }
    if (ground) {
      p.power = 0;
      p.aerial = false;
      if (!p.floor && p.vy < -3) p.land = 9;
      next = best;
      p.vy = 0;
    }
    p.y = next;
    p.floor = ground;
    if (
      p.y < -2.4 ||
      Math.abs(p.x) > 30 ||
      Math.abs(p.z) > (s.tale?.chapter === 18 ? 88 : 35)
    ) {
      const deaths = p.deaths + 1;
      Object.assign(p, world().players[p.seat], { deaths });
      if (s.tale) reset(s, p);
      else restore(s, p);
    }
  }
}
export function camera(p) {
  return {
    seat: p.seat,
    yaw: 0,
    pitch: 0.245,
    zoom: 5.3,
    pendingYaw: 0,
    pendingPitch: 0,
    angular: 0,
    leadX: 0,
    leadZ: 0,
    y: p.y + 1.24,
    x: p.x,
    z: p.z,
    d: 5.3,
    scene: p.scene,
    deaths: p.deaths,
  };
}
// Intersect a padded camera ray with the three slab pairs of each solid.
// Subtract the ramp's rise from the vertical axis to test it in flat space.
function clearance(c, blocks, dx, dy, dz, max) {
  for (const b of blocks) {
    const slope = b.slope || 0;
    let start = 0,
      end = max;
    for (let axis = 0; axis < 3; axis++) {
      const offset =
        axis === 0
          ? c.x - b.x
          : axis === 1
            ? c.z - b.z
            : c.y - b.y + b.h / 2 - slope * (c.x - b.x);
      const velocity = axis === 0 ? dx : axis === 1 ? dz : dy - slope * dx;
      const extent = (axis === 0 ? b.w : axis === 1 ? b.d : b.h) / 2 + 0.16;
      if (Math.abs(velocity) < 1e-8) {
        if (Math.abs(offset) > extent) {
          end = -1;
          break;
        }
      } else {
        const a = (-extent - offset) / velocity,
          bound = (extent - offset) / velocity;
        start = Math.max(start, Math.min(a, bound));
        end = Math.min(end, Math.max(a, bound));
        if (start > end) break;
      }
    }
    if (start <= end) max = Math.max(0.02, start - 0.025);
  }
  return max;
}
export function follow(c, p, blocks, turn = 0, center = false, motion) {
  if (c.deaths !== p.deaths || c.scene !== p.scene) Object.assign(c, camera(p));
  if (center) {
    c.yaw = Math.PI - p.heading;
    c.pitch = 0.245;
    c.zoom = 5.3;
    c.pendingYaw = c.pendingPitch = c.angular = 0;
  } else {
    c.pendingYaw += motion?.yaw || 0;
    c.pendingPitch += motion?.pitch || 0;
    c.zoom = Math.min(5.3, Math.max(2.6, c.zoom + (motion?.zoom || 0)));
  }
  c.angular += (turn * 0.044 - c.angular) * 0.4;
  c.yaw += c.angular + c.pendingYaw * 0.4;
  c.pitch = Math.min(0.95, Math.max(-0.16, c.pitch + c.pendingPitch * 0.4));
  c.pendingYaw *= 0.6;
  c.pendingPitch *= 0.6;
  // Smooth the shoulder target. Keep yaw fixed while strafing to prevent feedback.
  c.x += (p.x - c.x) * 0.24;
  c.z += (p.z - c.z) * 0.24;
  c.y += (p.y + 1.24 - c.y) * (p.floor ? 0.19 : 0.095);
  c.y = Math.min(p.y + 1.66, Math.max(p.y + 0.78, c.y));
  const dx = -Math.sin(c.yaw),
    dz = Math.cos(c.yaw),
    dy = c.pitch + Math.min(0.4, Math.max(0, -p.vy - 5) * 0.06);
  const limit = clearance(c, blocks, dx, dy, dz, 5.3);
  // Pull in immediately for collision, ease zoom and recovery in open space.
  c.d = Math.min(
    limit,
    c.d + Math.max(-0.12, Math.min(0.105, (c.zoom - c.d) * 0.12)),
  );
  let rise = dy * c.d;
  if (c.d < 1.9) {
    // Recheck the entire elevated segment so a low ceiling blocks the lift.
    const wanted = rise + (1.9 - c.d) * 1.5;
    let low = rise,
      high = wanted;
    for (let i = 0; i < 7; i++) {
      const mid = (low + high) / 2;
      if (clearance(c, blocks, dx, mid / c.d, dz, c.d + 0.024) >= c.d)
        low = mid;
      else high = mid;
    }
    rise = low;
  }
  c.eye = [c.x + dx * c.d, c.y + rise, c.z + dz * c.d];
  c.leadX = (c.leadX || 0) * 0.9 + p.vx * 0.1;
  c.leadZ = (c.leadZ || 0) * 0.9 + p.vz * 0.1;
  const lead = Math.min(0.135, c.d * 0.028);
  c.target = [c.x + c.leadX * lead, c.y, c.z + c.leadZ * lead];
}
