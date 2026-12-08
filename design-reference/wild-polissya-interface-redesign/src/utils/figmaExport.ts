import { FrameStyleVariant, FontPairingSpec } from '../types/design';

/**
 * Pure SVG Ultra HD Export for Figma (Ctrl+V / Cmd+V):
 * Zero raster embeds. Includes layered scorched ancient papyrus fibers, blackened fire-singed corners,
 * age stains, vector cracks, faded ink cartographic inscriptions, astrolabe medallions, and transparent cutout.
 */
export function buildFigmaVectorKitSvg(
  specimenId: string,
  specimenTitle: string,
  variant: FrameStyleVariant,
  font: FontPairingSpec
): string {
  const isMap = variant === 'oak';
  const baseLight = isMap ? '#EED7A4' : '#F4E4C1';
  const baseMid = isMap ? '#C99E5C' : '#D5B278';
  const burnEdge = '#220E04';
  const gold = '#E8C366';
  const enamel = isMap ? '#1D463E' : '#6A1D1D';
  const ink = '#1A0D05';

  const outerTorn =
    'M7,12 L22,3 L40,9 L62,2 L88,8 L116,2 L148,9 L180,2 L214,8 L248,2 L282,9 L314,2 L344,9 L366,4 L372,28 L366,64 L373,108 L365,158 L373,214 L366,274 L373,338 L365,404 L373,470 L366,536 L373,600 L365,664 L373,726 L367,794 L344,806 L310,798 L272,806 L234,798 L194,806 L154,798 L114,806 L74,798 L36,805 L10,796 L4,750 L11,694 L3,632 L11,568 L4,502 L11,436 L3,368 L11,300 L4,232 L11,166 L3,102 L10,44 Z';

  const innerCutout =
    'M21,74 L54,68 L90,75 L130,68 L172,74 L214,68 L256,75 L298,68 L338,74 L355,70 L357,124 L351,188 L358,258 L351,334 L357,412 L351,492 L358,572 L351,652 L356,728 L352,782 L316,787 L272,780 L228,787 L184,780 L140,787 L96,780 L52,787 L20,782 L24,724 L18,652 L24,578 L18,502 L24,424 L18,348 L24,270 L18,194 L23,124 Z';

  const renderAstrolabe = (id: string, cx: number, cy: number) => `
    <g id="${id}">
      <circle cx="${cx}" cy="${cy}" r="18" fill="#180D06" stroke="${gold}" stroke-width="2.2"/>
      <circle cx="${cx}" cy="${cy}" r="13" fill="${enamel}" stroke="${gold}" stroke-width="1"/>
      <path d="M${cx} ${cy - 11} L${cx + 2.8} ${cy - 2.8} L${cx + 11} ${cy} L${cx + 2.8} ${cy + 2.8} L${cx} ${cy + 11} L${cx - 2.8} ${cy + 2.8} L${cx - 11} ${cy} L${cx - 2.8} ${cy - 2.8} Z" fill="${gold}"/>
      <circle cx="${cx}" cy="${cy}" r="2.6" fill="#A82420" stroke="${gold}" stroke-width="0.9"/>
    </g>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="375" height="812" viewBox="0 0 375 812" fill="none" xmlns="http://www.w3.org/2000/svg">
  <title>Дике Полісся — ${specimenTitle} (SVG Ultra HD)</title>
  <defs>
    <pattern id="papyrusFiber" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M0 6 H24 M0 16 H24 M5 0 V24 M17 0 V24" stroke="#6E441A" stroke-opacity="0.16" stroke-width="0.7"/>
      <path d="M2 11 H22 M11 2 V22" stroke="#FFF6DF" stroke-opacity="0.18" stroke-width="0.5"/>
    </pattern>
    <linearGradient id="agedMapGrad" x1="0" y1="0" x2="375" y2="812" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${baseMid}"/>
      <stop offset="50%" stop-color="${baseLight}"/>
      <stop offset="100%" stop-color="${baseMid}"/>
    </linearGradient>
    <radialGradient id="scorchTL" cx="0" cy="0" r="95" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0C0502" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#3D1C08" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#3D1C08" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g id="01_UltraHD_Torn_Scorched_Map_Frame">
    <path fill-rule="evenodd" clip-rule="evenodd" d="${outerTorn} ${innerCutout}" fill="url(#agedMapGrad)" stroke="${burnEdge}" stroke-width="2.5"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="${outerTorn} ${innerCutout}" fill="url(#papyrusFiber)"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="${outerTorn} ${innerCutout}" fill="url(#scorchTL)"/>
    <path d="${innerCutout}" stroke="#2A1205" stroke-width="2.6"/>
    <path d="${innerCutout}" stroke="${gold}" stroke-width="1.2" stroke-opacity="0.85"/>
    <!-- Paper Cracks &amp; Scuffs -->
    <g id="Cracks_And_Burns" stroke="#1E0D04" stroke-opacity="0.65" stroke-width="0.9" stroke-linecap="round">
      <path d="M12 110 L21 116 L17 125"/>
      <path d="M366 280 L356 286 L360 295"/>
      <path d="M14 640 L23 634 L20 624"/>
    </g>
    ${renderAstrolabe('Astrolabe_TL', 24, 24)}
    ${renderAstrolabe('Astrolabe_TR', 351, 24)}
    ${renderAstrolabe('Astrolabe_BL', 24, 788)}
    ${renderAstrolabe('Astrolabe_BR', 351, 788)}
  </g>
  <g id="02_Scorched_Title_Scroll">
    <path d="M58 24 L95 20 L145 25 L195 20 L245 25 L292 21 L317 25 L324 42 L315 61 L262 57 L204 62 L146 57 L92 61 L59 58 L50 42 Z" fill="#2A1408" stroke="${gold}" stroke-width="2"/>
    <text x="187.5" y="46" text-anchor="middle" fill="#FFF4DC" font-family="${font.displayLabel}, Georgia, serif" font-size="17" font-weight="700">${specimenTitle}</text>
  </g>
  <g id="03_Transparent_Cutout">
    <text x="187.5" y="295" text-anchor="middle" fill="${gold}" fill-opacity="0.7" font-family="${font.bodyLabel}, sans-serif" font-size="12">100% прозорий виріз без пікселізації (${specimenId})</text>
  </g>
  <g id="04_Aged_Papyrus_Panel_With_Stains_And_Script">
    <path d="M26 534 L64 528 L108 535 L154 527 L204 534 L256 528 L306 535 L349 531 L353 582 L347 628 L352 678 L314 684 L268 677 L218 683 L166 678 L116 684 L68 677 L24 681 L28 630 L23 580 Z" fill="${baseLight}" stroke="${burnEdge}" stroke-width="2.2"/>
    <path d="M26 534 L64 528 L108 535 L154 527 L204 534 L256 528 L306 535 L349 531 L353 582 L347 628 L352 678 L314 684 L268 677 L218 683 L166 678 L116 684 L68 677 L24 681 L28 630 L23 580 Z" fill="url(#papyrusFiber)"/>
    <ellipse cx="305" cy="642" rx="34" ry="20" fill="#7D4A1E" fill-opacity="0.16"/>
    <text x="235" y="556" fill="${ink}" fill-opacity="0.22" font-family="Kurale, serif" font-size="10" font-style="italic">Terra Polissya · Anno 1648</text>
    <text x="44" y="574" fill="${ink}" font-family="${font.displayLabel}, Georgia, serif" font-size="16" font-weight="700">Стародавній папірус Ultra HD</text>
    <text x="44" y="596" fill="#4B301B" font-family="${font.bodyLabel}, sans-serif" font-size="12">Сліди вогню · Тріщини · Темні плями · Без пікселізації</text>
  </g>
</svg>`;
}

export function downloadSvgFile(filename: string, svgContent: string) {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
