/** Relative luminance (WCAG) of a hex colour without '#'. */
function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or near-black text, whichever reads well on a line colour (white on pink or orange does not). */
export function textOn(hex: string): string {
  return 1.05 / (luminance(hex) + 0.05) >= 3.9 ? '#FFFFFF' : '#0B0E0C';
}
