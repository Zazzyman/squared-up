// Names, counts and dates in plain words, shared by the screens and the PDFs.

import { KINDS, ftIn, inches, roomGeo, roomQty } from './calc.js';

const UNITS = {
  sqft: ['sq ft', 'sq ft'], sqyd: ['sq yd', 'sq yd'], lf: ['ft', 'ft'], box: ['box', 'boxes'], carton: ['carton', 'cartons'], roll: ['roll', 'rolls'], pail: ['pail', 'pails'],
  piece: ['piece', 'pieces'], tube: ['tube', 'tubes'], bag: ['bag', 'bags'], hour: ['hour', 'hours'],
};
export const n1 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const n2 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const countOf = (c, unit) => (UNITS[unit] ? `${n1(c)} ${UNITS[unit][c === 1 ? 0 : 1]}` : n1(c));
export const plural = (c, one, many = `${one}s`) => `${n2(c)} ${c === 1 ? one : many}`;

export const materialName = (m) => `${KINDS[m.kind].name}${m.name ? `, ${m.name}` : ''}`;
export const roomLabel = (r) => `${r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room')}${roomQty(r) > 1 ? ` (${roomQty(r)} alike)` : ''}`;
export function roomSize(r) {
  if (r.kind === 'stairs') return `${roomGeo(r).steps / roomQty(r)} steps, ${ftIn(inches(r.stairWid))} wide`;
  const extra = (r.pieces || []).filter((p) => inches(p.len) && inches(p.wid)).length;
  return `${ftIn(inches(r.len))} x ${ftIn(inches(r.wid))}${r.shape === 'L' ? ', L-shape' : ''}${extra ? `, ${extra} extra ${extra === 1 ? 'shape' : 'shapes'}` : ''}`;
}

const asDate = (iso) => { const [y, m, d] = String(iso || '').split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
export const longDate = (iso) => asDate(iso)?.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) || '';
export const shortDate = (iso) => asDate(iso)?.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) || '';
// 06:30 becomes 6:30 AM
export const clock = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? `${Number(m[1]) % 12 || 12}:${m[2]} ${Number(m[1]) < 12 ? 'AM' : 'PM'}` : ''; };
