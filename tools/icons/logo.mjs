// The Lockspace logo: the lime square with the dark "⌑" (square lozenge) mark from the header brand.
// Drawn as a path so it does not depend on which font a phone has.
export const LIME = '#b6ff70';
export const INK = '#151711';

// Concave-sided square centred on (32, 32) in a 64×64 box; `half` = half its width, `bow` = how far each side bends in.
export function lozenge(half = 13, bow = 5) {
  const a = 32 - half, b = 32 + half;
  return `M${a} ${a}Q32 ${a + bow} ${b} ${a}Q${b - bow} 32 ${b} ${b}Q32 ${b - bow} ${a} ${b}Q${a + bow} 32 ${a} ${a}Z`;
}

const mark = (color, width = 4.4) => `<path d="${lozenge()}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="miter" stroke-miterlimit="4"/>`;

// Rounded tile, for favicons and the "any" icon.
export const roundedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${LIME}"/>${mark(INK)}</svg>`;
// Full-bleed tile: Android masks it to its own shape, iOS rounds it; the mark sits well inside the safe zone.
export const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${LIME}"/>${mark(INK)}</svg>`;
// Monochrome silhouette for Android's notification badge and "monochrome" icon: Android keeps only the alpha channel,
// so it is a white rounded tile with the mark cut out.
export const monoSvg = (inset = 4) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><mask id="m"><rect x="${inset}" y="${inset}" width="${64 - 2 * inset}" height="${64 - 2 * inset}" rx="${11 - inset / 2}" fill="#fff"/>${mark('#000', 5.2)}</mask><rect width="64" height="64" fill="#fff" mask="url(#m)"/></svg>`;
