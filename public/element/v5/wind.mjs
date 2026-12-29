// A travelling gust in metres, sampled at simulation time, never per screen.
export function breeze(seconds, x, z) {
  const phase = seconds - x * 0.051 - z * 0.037;
  const gust = Math.max(0, Math.sin(phase * 1.37)) ** 3;
  return 0.32 * Math.sin(phase * 2.24) + 0.68 * gust;
}
