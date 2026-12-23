// Lays out the customer's quote. His costs and markup never appear here, only selling prices.

import { ftIn, inches, jobTotals, roomGeo } from './calc.js';
import { Pdf, wrap } from './pdf.js';
import { UNITS, UNIT_ONE, money, quoteLines, quoteTotals } from './quote.js';

const INK = [16, 32, 43], MUTED = [81, 99, 111], BLUE = [21, 80, 184], PALE = [233, 237, 239], WHITE = [255, 255, 255];
const L = 48, R = 564, BOTTOM = 742;

export const longDate = (iso) => {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return y ? new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
};
export const addDays = (iso, days) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const n2 = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const qtyText = (l) => (l.unit === 'flat' ? '' : `${n2(l.qty)} ${l.qty === 1 ? UNIT_ONE[l.unit] : UNITS[l.unit]}`);
export const amountText = (l) => (l.state === 'priced' ? money(l.sell) : l.state === 'included' ? 'Included' : 'To be confirmed');

export function roomSize(r) {
  if (r.kind === 'stairs') return `${roomGeo(r).steps} steps, ${ftIn(inches(r.stairWid))} wide`;
  const extra = (r.pieces || []).filter((p) => inches(p.len) && inches(p.wid)).length;
  return `${ftIn(inches(r.len))} x ${ftIn(inches(r.wid))}${r.shape === 'L' ? ', L-shape' : ''}${extra ? `, ${extra} extra ${extra === 1 ? 'shape' : 'shapes'}` : ''}`;
}

export function quotePdf(job, biz = {}, logo = null) {
  const q = job.quote || {};
  const doc = new Pdf({ title: `Quote ${q.number || ''}`.trim() });
  let y = 48;
  const room = (h) => { if (y + h > BOTTOM) { doc.page(); y = 56; } };
  const para = (text, { size = 10, bold = false, color = INK, gap = 14 } = {}) => {
    for (const line of wrap(text, size, bold, R - L)) {
      room(gap);
      doc.text(line, L, y + size, { size, bold, color });
      y += gap;
    }
  };

  // Business on the left, quote facts on the right
  let left = y;
  if (logo) {
    const k = Math.min(170 / logo.w, 64 / logo.h, 1);
    doc.jpeg(logo, L, y, logo.w * k, logo.h * k);
    left += logo.h * k + 10;
  }
  if (biz.name) for (const line of wrap(biz.name, 16, true, 300)) { doc.text(line, L, left + 14, { size: 16, bold: true }); left += 20; }
  for (const line of [biz.address, [biz.phone, biz.email].filter(Boolean).join('  |  '), biz.license && `License ${biz.license}`].filter(Boolean)) {
    for (const s of wrap(line, 9.5, false, 300)) { doc.text(s, L, left + 10, { size: 9.5, color: MUTED }); left += 13; }
  }
  doc.text('Quote', R, y + 22, { size: 26, bold: true, color: BLUE, align: 'right' });
  let right = y + 40;
  for (const s of [q.number && `No. ${q.number}`, longDate(q.date), Number(q.valid) > 0 && q.date && `Good through ${longDate(addDays(q.date, Math.floor(Number(q.valid))))}`].filter(Boolean)) {
    doc.text(s, R, right, { color: MUTED, align: 'right' });
    right += 14;
  }
  y = Math.max(left, right) + 12;
  doc.line(L, y, R, y, { width: 1.5, color: BLUE });
  y += 14;

  para(job.name || 'Customer', { size: 13, bold: true, gap: 17 });
  if (job.address) para(job.address, { color: MUTED });
  if (q.scope) { y += 8; para(q.scope); }
  y += 12;

  const totalsOnly = q.detail === 'totals';
  const all = quoteLines(job).filter((l) => l.state !== 'off');
  const t = quoteTotals(job);
  for (const [cls, title] of [['mat', 'Materials'], ['lab', 'Labor']]) {
    const lines = all.filter((l) => l.cls === cls);
    if (!lines.length) continue;
    room(60);
    doc.rect(L, y, R - L, 20, PALE);
    doc.text(title, L + 8, y + 14, { bold: true });
    if (!totalsOnly) doc.text('Amount', R - 8, y + 14, { size: 9, color: MUTED, align: 'right' });
    y += 26;
    for (const l of lines) {
      const rows = wrap(l.detail ? `${l.label} (${l.detail})` : l.label, 10, false, 285);
      room(rows.length * 13 + 8);
      if (!totalsOnly) {
        doc.text(qtyText(l), 440, y + 10, { color: MUTED, align: 'right' });
        doc.text(amountText(l), R - 8, y + 10, { align: 'right', color: l.state === 'priced' ? INK : MUTED });
      }
      for (const s of rows) { doc.text(s, L + 8, y + 10); y += 13; }
      y += 3;
      doc.line(L, y, R, y, { width: 0.4, color: [210, 219, 224] });
      y += 4;
    }
    y += 8;
  }

  const rows = [];
  if (t.mat && t.lab) rows.push(['Materials', money(t.mat)], ['Labor', money(t.lab)]);
  if (t.tax) rows.push(['Subtotal', money(t.subtotal)], ['Sales tax', money(t.tax)]);
  room(rows.length * 16 + (t.deposit ? 66 : 32));
  for (const [a, b] of rows) {
    doc.text(a, 380, y + 10, { color: MUTED });
    doc.text(b, R - 8, y + 10, { align: 'right' });
    y += 16;
  }
  y += 4;
  doc.rect(368, y, R - 368, 28, BLUE);
  doc.text(t.missing.length ? 'Total so far' : 'Total', 380, y + 18.5, { size: 12, bold: true, color: WHITE });
  doc.text(money(t.total), R - 8, y + 18.5, { size: 13, bold: true, color: WHITE, align: 'right' });
  y += 40;
  if (t.deposit) {
    for (const [a, b] of [['Deposit to start', t.deposit], ['Balance when done', t.balance]]) {
      doc.text(a, 380, y + 6, { color: MUTED });
      doc.text(money(b), R - 8, y + 6, { align: 'right' });
      y += 16;
    }
  }
  if (t.missing.length) para(`${t.missing.length} ${t.missing.length === 1 ? 'item is' : 'items are'} still to be priced and not in this total.`, { size: 9, color: MUTED });

  if (q.showRooms) {
    y += 10;
    room(70);
    doc.rect(L, y, R - L, 20, PALE);
    doc.text('Measurements', L + 8, y + 14, { bold: true });
    y += 26;
    const grouped = job.type === 'commercial' && job.areas?.length;
    for (const a of grouped ? [...job.areas, { id: '', name: 'Other areas' }] : [{ id: null }]) {
      const list = (job.rooms || []).filter((r) => (a.id === null || (r.areaId || '') === a.id) && roomGeo(r).area);
      if (!list.length) continue;
      if (a.id !== null) {
        room(34);
        doc.text(a.name || 'Area', L + 8, y + 10, { bold: true });
        doc.text(`${n2(jobTotals(job, a.id).sqft)} sq ft`, R - 8, y + 10, { bold: true, align: 'right' });
        y += 17;
      }
      for (const r of list) {
        room(16);
        doc.text(wrap(r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room'), 10, false, 180)[0], L + 8, y + 10);
        doc.text(roomSize(r), 250, y + 10, { color: MUTED });
        doc.text(`${n2(roomGeo(r).sqft)} sq ft`, R - 8, y + 10, { align: 'right' });
        y += 16;
      }
    }
  }
  if (q.terms) {
    y += 14;
    room(40);
    para('Terms', { bold: true, gap: 16 });
    para(q.terms, { size: 9.5, color: MUTED, gap: 13 });
  }

  room(68);
  y += 44;
  doc.line(L, y, 330, y);
  doc.line(370, y, R, y);
  doc.text('Accepted by', L, y + 13, { size: 9, color: MUTED });
  doc.text('Date', 370, y + 13, { size: 9, color: MUTED });

  const count = doc.pages.length;
  doc.pages.forEach((ops, i) => {
    doc.ops = ops;
    if (count > 1) doc.text(`Page ${i + 1} of ${count}`, R, 764, { size: 8.5, color: MUTED, align: 'right' });
    if (biz.name) doc.text(biz.name, L, 764, { size: 8.5, color: MUTED });
  });
  return doc.build();
}

export function quoteText(job, biz = {}) {
  const q = job.quote || {}, t = quoteTotals(job);
  const out = [biz.name || '', `Quote ${q.number ? `no. ${q.number} ` : ''}for ${job.name || 'customer'}`, job.address || '', ''];
  if (q.scope) out.push(q.scope, '');
  if (q.detail !== 'totals') {
    const lines = quoteLines(job).filter((x) => x.state !== 'off');
    for (const l of [...lines.filter((x) => x.cls === 'mat'), ...lines.filter((x) => x.cls === 'lab')]) out.push(`${l.label}${qtyText(l) ? `, ${qtyText(l)}` : ''}: ${amountText(l)}`);
    out.push('');
  }
  if (t.tax) out.push(`Subtotal: ${money(t.subtotal)}`, `Sales tax: ${money(t.tax)}`);
  out.push(`${t.missing.length ? 'Total so far' : 'Total'}: ${money(t.total)}`);
  if (t.deposit) out.push(`Deposit to start: ${money(t.deposit)}`, `Balance when done: ${money(t.balance)}`);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
