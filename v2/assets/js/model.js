/* نموذج السعة المبدئي: طبلية 1.2 × 1.0 م، حمولة 1.5 م.
   يُستخدم في الحاسبة ثلاثية الأبعاد. أرقامه تقدير يراجعه مهندس رفوفكو. */
export const SYSTEMS = {
  selective: { name: 'رفوف انتقائية', deep: 1, unit: 1.15, spine: 0.1, aisle: 3.2, pitch: 1.25, maxH: 12.5, levelAdj: 0 },
  double:    { name: 'انتقائية مزدوجة العمق', deep: 2, unit: 1.15, spine: 0.1, aisle: 3.4, pitch: 1.25, maxH: 11.5, levelAdj: 0 },
  vna:       { name: 'ممرات ضيقة VNA', deep: 1, unit: 1.15, spine: 0.1, aisle: 1.9, pitch: 1.25, maxH: 17, levelAdj: 0 },
  drivein:   { name: 'درايف إن', deep: 7, unit: 1.25, spine: 0.1, aisle: 3.6, pitch: 1.45, maxH: 11, levelAdj: -1, flex: true },
  shuttle:   { name: 'شاتل رباعي الاتجاهات', deep: 10, unit: 1.25, spine: 0.1, aisle: 1.5, rail: true, pitch: 1.35, maxH: 40, levelAdj: 0, alongLoss: 3, flex: true, levelPitch: 1.65, topGap: 0.5 },
};
export const DOCK = 6, WALL = 0.5, LEVEL = 1.75;

export function layout(key, L, W, H) {
  const sys = SYSTEMS[key];
  const end = W - WALL;
  const rack = n => n * sys.unit;
  const b2b = rack(sys.deep) * 2 + sys.spine;
  const strips = [];
  let y = WALL;
  if (y + rack(sys.deep) <= end) { strips.push({ type: 'rack', y, h: rack(sys.deep), deep: sys.deep }); y += rack(sys.deep); }
  while (y + sys.aisle + rack(sys.deep) <= end) {
    strips.push({ type: sys.rail ? 'rail' : 'aisle', y, h: sys.aisle }); y += sys.aisle;
    if (y + b2b <= end) { strips.push({ type: 'rack', y, h: b2b, deep: sys.deep * 2, b2b: true }); y += b2b; continue; }
    strips.push({ type: 'rack', y, h: rack(sys.deep), deep: sys.deep }); y += rack(sys.deep);
    break;
  }
  if (sys.flex) {
    const last = strips[strips.length - 1];
    const extra = Math.floor((end - y) / sys.unit);
    if (last && last.type === 'rack' && extra > 0) { last.h += extra * sys.unit; last.deep += extra; }
  }
  const usableL = L - DOCK - WALL - (sys.alongLoss || 0);
  const along = Math.max(0, Math.floor(usableL / sys.pitch));
  const effH = Math.min(H, sys.maxH);
  const levelPitch = sys.levelPitch || LEVEL;
  const levels = Math.max(1, Math.floor((effH - (sys.topGap || 0.3)) / levelPitch) + sys.levelAdj);
  const deepTotal = strips.filter(s => s.type === 'rack').reduce((a, s) => a + s.deep, 0);
  return { sys, strips, along, levels, levelPitch, total: deepTotal * along * levels, capped: H > sys.maxH };
}
