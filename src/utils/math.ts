export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function phaseForTime(minutes: number): string {
  const m = minutes % 1440;
  if (m >= 21 * 60 && m < 22 * 60 + 15) return "Civil Twilight";
  if (m >= 22 * 60 + 15 || m < 1 * 60) return "Astronomical Night";
  if (m >= 1 * 60 && m < 2 * 60 + 30) return "Deep Night";
  if (m >= 2 * 60 + 30 && m < 3 * 60 + 30) return "Nautical Dawn";
  return "Astronomical Night";
}
