/* Detail drawing for the magnifier: two perforated uprights, a beam with welded connectors,
   safety locks and micro-engraving that only reads under the lens. Returned as an SVG string
   so the lens can show an exact enlarged copy. */
export function lensArt() {
  const holes = (x0) => {
    let s = '';
    for (let y = 18; y < 560; y += 30) {
      for (const dx of [26, 96]) s += `<path d="M${x0 + dx} ${y} h8 v10 l-4 6 l-4 -6 z" fill="#0B1016" opacity=".85"/>`;
      s += `<rect x="${x0 + 58}" y="${y + 4}" width="6" height="6" fill="#0B1016" opacity=".7"/>`;
    }
    return s;
  };
  const ticks = (x0) => {
    let s = '';
    for (let y = 18, k = 0; y < 560; y += 30, k++) s += `<path d="M${x0 - 14} ${y} h8" stroke="#8FA8C2" stroke-width="1"/>` + (k % 3 === 0 ? `<text x="${x0 - 18}" y="${y + 3}" font-size="7" fill="#8FA8C2" text-anchor="end">${k * 50}</text>` : '');
    return s;
  };
  const weld = (x, y0, y1) => {
    let s = '';
    for (let y = y0; y <= y1; y += 4.5) s += `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="3" fill="url(#wd)" stroke="#5C4632" stroke-width=".5"/>`;
    return s;
  };
  const connector = (x, flip) => `
    <g>
      <rect x="${x}" y="226" width="62" height="128" rx="2" fill="url(#cn)"/>
      ${[0, 1, 2, 3].map(k => `<path d="M${x + (flip ? 46 : 8)} ${238 + k * 30} h8 v12 h-8 z" fill="#2A1A0E" opacity=".6"/>`).join('')}
      ${weld(flip ? x : x + 62, 252, 330)}
      <rect x="${x + 18}" y="232" width="26" height="9" rx="4" fill="#E4C21E"/>
      <circle cx="${x + 31}" cy="236.5" r="2.4" fill="#7A6A12"/>
    </g>`;
  return `<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="رسم تفصيلي لقائمين مثقّبين وعارضة ملحومة بوصلاتها">
  <defs>
    <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#2A333D"/><stop offset="1" stop-color="#141A21"/></linearGradient>
    <linearGradient id="up" x1="0" x2="1"><stop offset="0" stop-color="#1D4C82"/><stop offset=".18" stop-color="#3A7DC6"/><stop offset=".5" stop-color="#2D6BB0"/><stop offset=".82" stop-color="#3A7DC6"/><stop offset="1" stop-color="#173E6B"/></linearGradient>
    <linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB377"/><stop offset=".25" stop-color="#F38B3C"/><stop offset=".8" stop-color="#D96F22"/><stop offset="1" stop-color="#A9520F"/></linearGradient>
    <linearGradient id="cn" x1="0" x2="1"><stop offset="0" stop-color="#E9782A"/><stop offset=".5" stop-color="#F59A55"/><stop offset="1" stop-color="#D2691F"/></linearGradient>
    <radialGradient id="wd" cx=".35" cy=".35"><stop offset="0" stop-color="#E8D6BD"/><stop offset=".6" stop-color="#A98A66"/><stop offset="1" stop-color="#6B5236"/></radialGradient>
    <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="#fff" stroke-opacity=".03"/></pattern>
    <radialGradient id="light" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="560" fill="url(#bg)"/>
  <rect width="1200" height="560" fill="url(#grain)"/>
  <!-- uprights -->
  <rect x="300" y="0" width="122" height="560" fill="url(#up)"/>
  <rect x="300" y="0" width="122" height="560" fill="url(#grain)"/>
  ${holes(300)}
  ${ticks(300)}
  <rect x="860" y="0" width="122" height="560" fill="url(#up)"/>
  ${holes(860)}
  <!-- beam -->
  <rect x="422" y="240" width="438" height="100" fill="url(#bm)"/>
  <rect x="422" y="240" width="438" height="6" fill="#FFD0A8" opacity=".6"/>
  <rect x="422" y="334" width="438" height="6" fill="#7A3A08" opacity=".5"/>
  <text x="641" y="296" font-size="8.5" fill="#7A3A08" opacity=".75" text-anchor="middle" direction="ltr" font-family="IBM Plex Sans Arabic, sans-serif">RFUFCO · SASO EN 15512 · 2700 KG/PAIR · SUDAIR KSA</text>
  ${connector(422, false)}
  ${connector(798, true)}
  <!-- lower beam -->
  <rect x="422" y="470" width="438" height="70" fill="url(#bm)" opacity=".9"/>
  ${connector(422, false).replace(/226|238|232|236\.5|252|330/g, m => ({ '226': '456', '238': '468', '232': '462', '236.5': '466.5', '252': '480', '330': '520' })[m])}
  <!-- powder-coat sheen + label -->
  <rect width="1200" height="560" fill="url(#light)"/>
  <g font-family="IBM Plex Sans Arabic, sans-serif" fill="#C9D6E3" direction="rtl">
    <text x="996" y="120" font-size="13" text-anchor="end">قائم مثقّب · ثقوب كل 50 مم</text>
    <text x="996" y="290" font-size="13" text-anchor="end">لحام روبوتي</text>
    <text x="996" y="420" font-size="13" text-anchor="end">قفل أمان</text>
  </g>
  <path d="M990 116 H984 M990 286 H870 M990 416 L900 250" stroke="#C9D6E3" stroke-width="1" stroke-dasharray="3 4" fill="none"/>
</svg>`;
}
