// Track actual deck displacement, including stops at walls. Ignore teleport corrections.
export function footing() {
  let last,
    distance = 0,
    foot = 1,
    brake = 0;
  return (p, dt) => {
    const reset = !last || last.scene !== p.scene || last.deaths !== p.deaths;
    const move = reset ? 0 : Math.hypot(p.x - last.x, p.z - last.z);
    const ground = !!p.floor && !p.ride && !p.swim;
    const continuous = !reset && move <= Math.max(0.65, dt * 13);
    const speed = Math.hypot(p.vx, p.vz);
    const run = ground && !p.dash && speed > 2.5;
    let contact = 0;
    if (!continuous || !ground) {
      distance = brake = 0;
    } else if (last.ground) {
      brake = Math.max(
        brake * Math.exp(-dt * 11),
        Math.min(1, (last.speed - speed) / Math.max(0.1, dt * 46)),
      );
      if (speed < 0.18) distance = 0;
      else if (!p.dash) {
        distance += move;
        const step = run ? 1.12 : 0.68;
        if (distance >= step) {
          distance %= step;
          foot = -foot;
          contact = foot;
        }
      }
    }
    const landing =
      continuous && ground && !last.ground && p.land > 0 && !last.ride;
    const launch = continuous && !ground && last.ground && !p.ride && p.vy > 2;
    last = {
      scene: p.scene,
      deaths: p.deaths,
      x: p.x,
      z: p.z,
      ground,
      speed,
      ride: !!p.ride,
    };
    return {
      stride:
        foot * Math.sin(Math.PI * Math.min(1, distance / (run ? 1.12 : 0.68))),
      contact,
      landing,
      launch,
      foot,
      brake,
      run: run ? Math.min(1, speed / 5.6) : 0,
    };
  };
}
export function below(p, solids) {
  if (p.ride || p.swim || p.floor) return null;
  return solids.find(
    (b) =>
      p.y >= b.y &&
      Math.abs(p.x - b.x) <= b.w / 2 &&
      Math.abs(p.z - b.z) <= b.d / 2,
  );
}

// Sample the locomotion mixer before a loaded pose. Keep the supporting
// ankle at its base height without moving the simulation or its hitbox.
export function supportFoot(root) {
  const ankles = ["ankle_L", "ankle_R"]
    .map((name) => root.getObjectByName(name))
    .filter((b) => b?.isBone);
  const point = root.position.clone();
  let height = null;
  function sole() {
    let lowest = Infinity;
    for (const bone of ankles)
      lowest = Math.min(lowest, bone.getWorldPosition(point).y);
    return lowest;
  }
  return {
    sample(p, gait) {
      height =
        ankles.length === 2 &&
        p.floor &&
        !p.ride &&
        ["winch", "lift", "reel", "haul", "slideWeight"].includes(gait.action)
          ? sole()
          : null;
    },
    plant() {
      if (height === null) return;
      root.position.y += Math.max(-0.115, Math.min(0.115, height - sole()));
      height = null;
    },
  };
}
