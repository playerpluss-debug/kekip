// Original additive clips, sampled with the action clock so remote frames
// can skip directly to contact and recovery. Offsets use the rig's local axes.
const tracks = {
  roll: {
    hip_L: [0, -0.55, -1.1, -0.8, 0],
    hip_R: [0, -0.3, -1.25, -1, 0],
    knee_L: [0, 0.7, 1.6, 1.15, 0],
    knee_R: [0, 0.4, 1.5, 1.32, 0],
    neck: [0, -0.28, 0.37, 0.26, 0],
    spine: [0, -0.24, 0.5, 0.38, 0],
    shoulder_R: [0, -0.72, -1.62, -0.92, 0],
    elbow_R: [0, -0.4, -1, -0.5, 0],
    shoulder_L: [0, -1.13, -1.48, -1, 0],
    elbow_L: [0, -0.7, -0.98, -0.6, 0],
  },
  guard: {
    neck: [0, 0.09, 0.34, 0.17, 0],
    spine: [0, 0.13, -0.12, 0.14, 0],
    shoulder_L: [0, -0.6, -1, -0.68, 0],
    elbow_L: [0, -0.9, -1.48, -1, 0],
    shoulder_R: [0, -0.4, -0.92, -0.6, 0],
    elbow_R: [0, -0.5, -1.3, -0.62, 0],
  },
  throw: {
    spine: [0, -0.22, 0.31, 0.14, 0],
    neck: [0, 0.12, -0.18, -0.13, 0],
    shoulder_R: [0, -2.3, -1.48, -0.8, 0],
    elbow_R: [0, -1.27, -0.1, -0.13, 0],
    shoulder_L: [0, -1.14, 0.27, 0.14, 0],
    elbow_L: [0, -0.46, -0.72, -0.56, 0],
  },
  punch: {
    spine: [0, -0.1, 0.22, 0.18, 0],
    shoulder_R: [0, -0.52, -1.58, -1.21, 0],
    elbow_R: [0, -1.49, -0.04, -0.54, 0],
    elbow_L: [0, -1.2, -1.51, -0.84, 0],
  },
  drink: {
    neck: [0, 0.14, -0.42, -0.28, 0],
    spine: [0, 0.06, -0.13, -0.04, 0],
    elbow_R: [0, -0.88, -1.78, -1.55, 0],
  },
  flinch: {
    neck: [0, -0.36, 0.13, 0.22, 0],
    spine: [0, -0.34, -0.08, 0.26, 0],
    shoulder_L: [0, -1.23, -1.74, -0.59, 0],
    shoulder_R: [0, -1.36, -1.8, -0.61, 0],
  },
  tease: {
    neck: [0, -0.16, 0.22, -0.26, 0],
    spine: [0, 0.11, 0.37, 0.12, 0],
    shoulder_R: [0, -1.58, -2.37, -1.58, 0],
    elbow_R: [0, -0.63, -0.28, -0.89, 0],
  },
  slip: {
    shoulder_L: [0, -1.21, 0.3, -0.43, 0],
    shoulder_R: [0, 0.27, -1.49, -0.74, 0],
    spine: [0, -0.2, 0.22, -0.18, 0],
    neck: [0, 0.23, -0.25, 0.15, 0],
  },
};
// Ease into anticipation and out of recovery, keeping the two contact keys fixed.
export function clipTime(t) {
  t = Math.max(0, Math.min(1, t));
  if (t < 0.26) {
    const u = t / 0.26;
    return 0.26 * u * u * (2 - u);
  }
  if (t > 0.74) {
    const u = (1 - t) / 0.26;
    return 1 - 0.26 * u * u * (2 - u);
  }
  return t;
}
export function stunts(T, model) {
  const clips = new Map(),
    active = [],
    q = new T.Quaternion();
  function bind(name) {
    const rows = [];
    for (const [key, angles] of Object.entries(tracks[name])) {
      const bone = model.getObjectByName(key);
      if (!bone?.isBone) continue;
      const data = angles.flatMap((x) => q.setFromEuler(new T.Euler(x, 0, 0)).toArray());
      const track = new T.QuaternionKeyframeTrack(key + '.quaternion', [0, 0.26, 0.47, 0.74, 1], data);
      rows.push({ bone, base: new T.Quaternion(), curve: track.createInterpolant() });
    }
    clips.set(name, rows);
    return rows;
  }
  return {
    sample(c) {
      if (!Object.hasOwn(tracks, c?.clip) || !Number.isFinite(c.progress)) return;
      for (const row of clips.get(c.clip) ?? bind(c.clip)) {
        row.base.copy(row.bone.quaternion);
        row.bone.quaternion.multiply(q.fromArray(row.curve.evaluate(clipTime(c.progress))));
        active.push(row);
      }
    },
    restore() {
      while (active.length) {
        const { bone, base } = active.pop();
        bone.quaternion.copy(base);
      }
    },
  };
}
export function castMotion(id, u, recipient, blocked, damage) {
  if (u <= 0 || u >= 1) return null;
  if (!recipient) {
    if (id === 12) return { clip: 'drink', progress: u };
    if ([2, 5, 8, 10, 11].includes(id)) return { clip: 'throw', progress: Math.min(1, u / 0.57) };
    if (id === 13 || id === 14) return { clip: 'punch', progress: Math.min(1, u / 0.79) };
    return null;
  }
  if (blocked) return { clip: 'guard', progress: Math.max(0, (u - 0.3) / 0.7) };
  if (u < 0.62 || !damage) return null;
  const v = (u - 0.62) / 0.38;
  if (id !== 16) return { clip: 'flinch', progress: v };
  // Roll around the body centre rather than the feet. Rejoin the pawn
  // exactly at rest without moving the authoritative network transform.
  const a = v * v * (3 - 2 * v) * Math.PI * 2;
  return {
    clip: 'roll',
    progress: v,
    lift: 0.86 * (1 - Math.cos(a)) + 0.32 * Math.sin(v * Math.PI),
    pitch: -a,
    lean: 0,
    brace: 0,
    twist: 0,
  };
}

// Sample the existing eyelid clips on impact. No edits to face meshes or cosmetics.
export function reactionTime(character, elapsed, pose, gesture) {
  if (gesture?.kind === 'cheer') return 0;
  if (!pose) return elapsed;
  const contact = pose.clip === 'flinch' || pose.clip === 'roll' || pose.clip === 'slip';
  const guard = pose.clip === 'guard';
  const t = pose.progress;
  const shut = contact
    ? Math.sin(Math.PI * Math.min(1, t / 0.48))
    : guard
      ? Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.35) / 0.34)))
      : pose.action === 'sad'
        ? 0.56 * pose.force
        : pose.action === 'tumble'
          ? pose.force
          : 0;
  if (!(shut > 1e-6)) return elapsed;
  return character === 'golge' ? 1.2 + 0.16 * shut : 3.7 + 0.14 * shut;
}
