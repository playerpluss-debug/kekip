// Progress is replicated by winchTick. Use the same angular displacement
// for the handle, crank pin, player weight shift and first gear.
export function crankPose(hot,level) {
  const angle=-1.3*level;
  const force=Math.sin(Math.PI*level);
  const travel=level*level*(3-2*level);
  const pin=hot
    ? [3+.32*Math.sin(angle),1.15+.32*Math.cos(angle),9.27]
    : [-3,2.31-level*1.35,9.34];
  return {
    angle, pin, force,
    x:hot ? .145*Math.sin(angle):.036*force,
    y:hot?1.13-.21*travel:1.23-.49*travel,
    reach:hot ? .46-.09*force:.42-.07*travel,
    twist:hot?angle*.53:.12*force,
  };
}
