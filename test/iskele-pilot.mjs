import {
  station,
  driver,
  lane,
  target,
  helmsman,
} from "../public/element/v5/story.mjs";
export function pilot(s, i) {
  const a = s.tale,
    n = a.chapter,
    p = s.players[i];
  const v = { x: 0, z: 0, use: true };
  if (n === 4) {
    const error = i === driver(a) ? lane(a) * 5 - a.boat : target(a) - a.aim;
    v.x = Math.abs(error) > 0.1 ? Math.sign(error) : 0;
    v.press =
      a.clock >= 255 && !a.cleared && i !== driver(a) && Math.abs(error) < 0.25;
    return v;
  }
  const goal = station(a, i);
  const rider = (a.phase ? 1 - helmsman(a) : helmsman(a)) !== i;
  if (n === 1 && rider && a.charge < 90) return v;
  if (n === 2 && rider && p.floor === "lift" + i && a.charge < 300) return v;
  if (n === 5 && Math.abs(p.z - goal[2]) > 0.5 && Math.abs(goal[0]) < 1)
    goal[0] = p.x;
  if (n === 5 && Math.abs(goal[0]) < 1 && Math.abs(p.z - goal[2]) < 0.4)
    goal[0] = 0;
  if (n === 5 && Math.abs(goal[0]) > 4 && Math.abs(p.x - goal[0]) > 0.5)
    goal[2] = p.z;
  if (n === 3 || n === 5) v.use = a.clock < (n === 3 ? 450 : 330);
  if (n === 3 && a.clock === (helmsman(a) === i ? 180 : 360) && !a.marks[i])
    v.use = false;
  const dx = goal[0] - p.x,
    dz = goal[2] - p.z,
    len = Math.hypot(dx, dz);
  if (len > 0.32) {
    v.x = dx / len;
    v.z = dz / len;
  }
  return v;
}
