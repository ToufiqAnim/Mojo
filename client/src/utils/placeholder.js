// Shown when a product has no photo yet: a small on-brand drawing (no outside service, works offline).
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
<rect width="400" height="400" fill="#F5F5F5"/>
<rect x="150" y="82" width="100" height="196" rx="16" fill="#C42128"/>
<rect x="158" y="72" width="84" height="14" rx="6" fill="#A11B21"/>
<rect x="150" y="150" width="100" height="52" fill="#FFFFFF" opacity="0.95"/>
<text x="200" y="185" font-family="Arial Black, Arial, sans-serif" font-size="30" font-weight="900" fill="#C42128" text-anchor="middle">MOJO</text>
<text x="200" y="326" font-family="Arial, sans-serif" font-size="18" fill="#737373" text-anchor="middle">Photo coming soon</text>
</svg>`;

export const PRODUCT_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
