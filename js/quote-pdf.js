// Lays out the customer's quote. His costs and markup never appear here, only selling prices.

import { ftIn, inches, jobTotals, num, roomGeo, roomQty } from './calc.js';
import { Flow, Pdf, wrap } from './pdf.js';
import { UNITS, UNIT_ONE, money, payState, quoteLines, quoteTotals } from './quote.js';

export const MUTED = [81, 99, 111], BLUE = [21, 80, 184], WHITE = [255, 255, 255];
const INK = [16, 32, 43], L = 48, R = 564;

export const longDate = (iso) => {
  const [y, m, d] = String(iso || '').split('-').map(Number);
  return y ? new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
};
export const addDays = (iso, days) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};
const shortDay = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
// Strokes are kept flat, x1 y1 x2 y2, to stay small. A dot is drawn as a tiny line.
export const pairs = (line) => { const out = []; for (let i = 0; i + 1 < line.length; i += 2) out.push([line[i], line[i + 1]]); return out.length === 1 ? [out[0], [out[0][0] + 1, out[0][1]]] : out; };
const n2 = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
export const qtyText = (l) => (l.unit === 'flat' ? '' : `${n2(l.qty)} ${l.qty === 1 ? UNIT_ONE[l.unit] : UNITS[l.unit]}`);
export const amountText = (l) => (l.state === 'priced' ? money(l.sell) : l.state === 'included' ? 'Included' : 'To be confirmed');

export function roomSize(r) {
  if (r.kind === 'stairs') return `${roomGeo(r).steps / roomQty(r)} steps, ${ftIn(inches(r.stairWid))} wide`;
  const extra = (r.pieces || []).filter((p) => inches(p.len) && inches(p.wid)).length;
  return `${ftIn(inches(r.len))} x ${ftIn(inches(r.wid))}${r.shape === 'L' ? ', L-shape' : ''}${extra ? `, ${extra} extra ${extra === 1 ? 'shape' : 'shapes'}` : ''}`;
}
export const roomLabel = (r) => `${r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room')}${roomQty(r) > 1 ? ` (${roomQty(r)} alike)` : ''}`;

// His business on the left, what this is on the right, and a rule underneath.
export function letterhead(flow, { biz = {}, logo = null, title, facts = [] }) {
  const { doc } = flow, y = flow.y;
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
  doc.text(title, R, y + 22, { size: 26, bold: true, color: BLUE, align: 'right' });
  let right = y + 40;
  for (const s of facts.filter(Boolean)) {
    doc.text(s, R, right, { color: MUTED, align: 'right' });
    right += 14;
  }
  flow.y = Math.max(left, right) + 12;
  doc.line(L, flow.y, R, flow.y, { width: 1.5, color: BLUE });
  flow.y += 14;
}

// signed: { name, date, ink } puts the signature on. invoice: true asks for what is still owed.
// lines and totals can be passed in, so a signed copy always prints exactly what was agreed.
export function quotePdf(job, biz = {}, logo = null, { invoice = false, signed = null, pay = '', lines: saved, totals } = {}) {
  const q = job.quote || {}, inv = job.invoice || {};
  const number = invoice ? inv.number || q.number : q.number;
  const doc = new Pdf({ title: `${invoice ? 'Invoice' : 'Quote'} ${number || ''}`.trim() });
  const flow = new Flow(doc);
  const para = (...a) => flow.para(...a), room = (h) => flow.room(h);
  letterhead(flow, { biz, logo, title: invoice ? 'Invoice' : 'Quote', facts: [number && `No. ${number}`, longDate(invoice ? inv.date : q.date),
    invoice ? inv.due && `Due ${longDate(inv.due)}` : Number(q.valid) > 0 && q.date && `Good through ${longDate(addDays(q.date, Math.floor(Number(q.valid))))}`] });

  para(job.name || 'Customer', { size: 13, bold: true, gap: 17 });
  if (job.address) para(job.address, { color: MUTED });
  if (q.scope) { flow.y += 8; para(q.scope); }
  flow.y += 12;

  const totalsOnly = q.detail === 'totals';
  const all = (saved || quoteLines(job)).filter((l) => l.state !== 'off');
  const t = totals || quoteTotals(job);
  const owed = payState(job, t.total), paid = invoice ? (job.payments || []).filter((p) => num(p.amount)) : [];
  for (const [cls, title] of [['mat', 'Materials'], ['lab', 'Labor'], ['new', 'Changes to the first quote']]) {
    const lines = all.filter((l) => (l.change ? 'new' : l.cls) === cls);
    if (!lines.length) continue;
    flow.band(title);
    if (!totalsOnly) doc.text('Amount', R - 8, flow.y - 12, { size: 9, color: MUTED, align: 'right' });
    for (const l of lines) {
      const rows = wrap(l.detail ? `${l.label} (${l.detail})` : l.label, 10, false, 285);
      room(rows.length * 13 + 8);
      if (!totalsOnly) {
        doc.text(qtyText(l), 440, flow.y + 10, { color: MUTED, align: 'right' });
        doc.text(amountText(l), R - 8, flow.y + 10, { align: 'right', color: l.state === 'priced' ? INK : MUTED });
      }
      for (const s of rows) { doc.text(s, L + 8, flow.y + 10); flow.y += 13; }
      flow.y += 3;
      doc.line(L, flow.y, R, flow.y, { width: 0.4, color: [210, 219, 224] });
      flow.y += 4;
    }
    flow.y += 8;
  }

  const rows = [];
  if (t.mat && t.lab) rows.push(['Materials', money(t.mat)], ['Labor', money(t.lab)]);
  if (t.tax) rows.push(['Subtotal', money(t.subtotal)], ['Sales tax', money(t.tax)]);
  if (invoice && paid.length) rows.push(['Total', money(t.total)]);
  room((rows.length + paid.length) * 16 + (t.deposit && !invoice ? 66 : 32));
  for (const [a, b] of rows) {
    doc.text(a, 380, flow.y + 10, { color: MUTED });
    doc.text(b, R - 8, flow.y + 10, { align: 'right' });
    flow.y += 16;
  }
  for (const p of paid) {
    doc.text(wrap(`Paid${p.date ? ` ${shortDay(p.date)}` : ''}${p.how ? `, ${p.how}` : ''}`, 10, false, 170)[0], 300, flow.y + 10, { color: MUTED });
    doc.text(`-${money(Math.round(num(p.amount) * 100 + 1e-6))}`, R - 8, flow.y + 10, { align: 'right' });
    flow.y += 16;
  }
  flow.y += 4;
  doc.rect(368, flow.y, R - 368, 28, BLUE);
  doc.text(invoice ? (owed.due || t.missing.length ? 'Balance due' : 'Paid in full') : t.missing.length ? 'Total so far' : 'Total', 380, flow.y + 18.5, { size: 12, bold: true, color: WHITE });
  doc.text(money(invoice ? owed.due : t.total), R - 8, flow.y + 18.5, { size: 13, bold: true, color: WHITE, align: 'right' });
  flow.y += 40;
  if (invoice && owed.over) para(`Paid ${money(owed.over)} more than the total.`, { size: 9, color: MUTED });
  if (t.deposit && !invoice) {
    for (const [a, b] of [['Deposit to start', t.deposit], ['Balance when done', t.balance]]) {
      doc.text(a, 380, flow.y + 6, { color: MUTED });
      doc.text(money(b), R - 8, flow.y + 6, { align: 'right' });
      flow.y += 16;
    }
  }
  if (t.missing.length) para(`${t.missing.length} ${t.missing.length === 1 ? 'item is' : 'items are'} still to be priced and not in this total.`, { size: 9, color: MUTED });

  if (q.showRooms) {
    flow.y += 10;
    flow.band('Measurements', 70);
    const grouped = job.type === 'commercial' && job.areas?.length;
    for (const a of grouped ? [...job.areas, { id: '', name: 'Other areas' }] : [{ id: null }]) {
      const list = (job.rooms || []).filter((r) => (a.id === null || (r.areaId || '') === a.id) && roomGeo(r).area);
      if (!list.length) continue;
      if (a.id !== null) {
        room(34);
        doc.text(a.name || 'Area', L + 8, flow.y + 10, { bold: true });
        doc.text(`${n2(jobTotals(job, a.id).sqft)} sq ft`, R - 8, flow.y + 10, { bold: true, align: 'right' });
        flow.y += 17;
      }
      for (const r of list) {
        room(16);
        doc.text(wrap(roomLabel(r), 10, false, 180)[0], L + 8, flow.y + 10);
        doc.text(roomSize(r), 250, flow.y + 10, { color: MUTED });
        doc.text(`${n2(roomGeo(r).sqft)} sq ft`, R - 8, flow.y + 10, { align: 'right' });
        flow.y += 16;
      }
    }
  }
  if (q.terms) {
    flow.y += 14;
    room(40);
    para('Terms', { bold: true, gap: 16 });
    para(q.terms, { size: 9.5, color: MUTED, gap: 13 });
  }

  if (invoice && pay && owed.due) {
    flow.y += 14;
    room(40);
    para('How to pay', { bold: true, gap: 16 });
    para(pay);
  }

  if (!invoice) {
    const page = doc.pages.length;
    room(68);
    // A signature that lands on a page of its own still says what it is for.
    if (doc.pages.length > page) para(`Quote ${number ? `no. ${number} ` : ''}for ${job.name || 'customer'}, ${t.missing.length ? 'total so far' : 'total'} ${money(t.total)}`, { bold: true });
    flow.y += 44;
    if (signed) {
      const k = Math.min(260 / signed.ink.w, 46 / signed.ink.h);
      for (const line of signed.ink.lines) doc.poly(pairs(line).map(([x, y]) => [L + 6 + x * k, flow.y - 2 - (signed.ink.h - y) * k]), { width: 1.2 });
      doc.text(longDate(signed.date), 376, flow.y - 5);
    }
    doc.line(L, flow.y, 330, flow.y);
    doc.line(370, flow.y, R, flow.y);
    doc.text(signed?.name ? `Accepted by ${signed.name}` : 'Accepted by', L, flow.y + 13, { size: 9, color: MUTED });
    doc.text('Date', 370, flow.y + 13, { size: 9, color: MUTED });
  }

  flow.footer(biz.name, MUTED);
  return doc.build();
}

export function quoteText(job, biz = {}, invoice = false) {
  const q = job.quote || {}, t = quoteTotals(job), owed = payState(job, t.total);
  const number = invoice ? job.invoice?.number || q.number : q.number;
  const out = [biz.name || '', `${invoice ? 'Invoice' : 'Quote'} ${number ? `no. ${number} ` : ''}for ${job.name || 'customer'}`, job.address || '', ''];
  if (q.scope) out.push(q.scope, '');
  if (q.detail !== 'totals') {
    const lines = quoteLines(job).filter((x) => x.state !== 'off');
    for (const l of ['mat', 'lab', 'new'].flatMap((c) => lines.filter((x) => (x.change ? 'new' : x.cls) === c))) out.push(`${l.label}${qtyText(l) ? `, ${qtyText(l)}` : ''}: ${amountText(l)}`);
    out.push('');
  }
  if (t.tax) out.push(`Subtotal: ${money(t.subtotal)}`, `Sales tax: ${money(t.tax)}`);
  out.push(`${t.missing.length ? 'Total so far' : 'Total'}: ${money(t.total)}`);
  if (invoice) out.push(...(owed.paid ? [`Paid: ${money(owed.paid)}`] : []), `Balance due: ${money(owed.due)}`);
  else if (t.deposit) out.push(`Deposit to start: ${money(t.deposit)}`, `Balance when done: ${money(t.balance)}`);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
