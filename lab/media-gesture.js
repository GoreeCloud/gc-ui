// Local viewer gesture policy. No pointer ownership or browser API here.
export function mediaSwipeDelta({dx,dy,elapsed,rtl=false}={}) {
  if (![dx,dy,elapsed].every(Number.isFinite) || elapsed<0 || elapsed>750) return 0;
  if (Math.abs(dx)<48 || Math.abs(dx)<Math.abs(dy)*1.5) return 0;
  return (dx<0?1:-1)*(rtl?-1:1);
}
