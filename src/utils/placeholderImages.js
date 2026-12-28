/**
 * Generates crisp, self-contained SVG data-URI placeholders for costume models
 * so that demo models always render cleanly without broken external images.
 */

const PALETTES = [
  { bg: '#eef2ff', accent: '#4f46e5', text: '#312e81' },
  { bg: '#ecfeff', accent: '#0891b2', text: '#164e63' },
  { bg: '#fef3c7', accent: '#d97706', text: '#78350f' },
  { bg: '#fce7f3', accent: '#db2777', text: '#831843' },
  { bg: '#ecfdf5', accent: '#059669', text: '#064e3b' },
  { bg: '#f3e8ff', accent: '#9333ea', text: '#581c87' },
  { bg: '#fff1f2', accent: '#e11d48', text: '#881337' },
  { bg: '#f1f5f9', accent: '#475569', text: '#0f172a' },
];

export function buildCostumePlaceholder(title, subtitle = 'Vestuario', paletteIndex = 0) {
  const palette = PALETTES[Math.abs(paletteIndex) % PALETTES.length];
  const safeTitle = String(title || 'Vestuario')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 22);
  const safeSub = String(subtitle || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 24);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="${palette.bg}" />
    <circle cx="200" cy="118" r="56" fill="${palette.accent}" fill-opacity="0.12" />
    <path d="M170 92 L185 78 L215 78 L230 92 L244 110 L230 122 L222 112 L226 168 L174 168 L178 112 L170 122 L156 110 Z" fill="${palette.accent}" fill-opacity="0.88" />
    <path d="M188 78 Q200 92 212 78" fill="none" stroke="${palette.bg}" stroke-width="3" />
    <text x="200" y="212" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="18" font-weight="700" fill="${palette.text}">${safeTitle}</text>
    <text x="200" y="236" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="500" fill="${palette.accent}">${safeSub}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
