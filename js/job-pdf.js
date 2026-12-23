// The job sheet for the crew and the moisture log for the general contractor. No prices on either one.

import { PATTERNS, cutGroups, ftIn, inches, isBlank, jobTotals, materialResult, moistureStatus, num, roomGeo, testsNeeded } from './calc.js';
import { orderItems } from './order.js';
import { Flow, Pdf, textWidth, wrap } from './pdf.js';
import { MUTED, letterhead, longDate, roomLabel, roomSize } from './quote-pdf.js';
import { UNITS, UNIT_ONE, materialName, tearSqft } from './quote.js';
import { roomShape } from './sketch.js';

const L = 48, R = 564, BLUE = [21, 80, 184], SOFT = [223, 233, 251], HAIR = [210, 219, 224], INK = [16, 32, 43];
const n1 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const METHODS = { rh: ['RH probe (ASTM F2170)', '% RH'], cacl: ['Calcium chloride (ASTM F1869)', 'lb'], ph: ['Surface pH (ASTM F710)', 'pH'], meter: ['Handheld meter', '%'] };

// Fits a room sketch into a box. Sizes are printed on it, since it is not at a scale anyone could measure.
const scale = (g) => Math.min(150 / (g.maxX - g.minX), 96 / g.maxY);
function drawRoom(doc, g, x, y) {
  const k = scale(g);
  const at = ([a, b]) => [x + (a - g.minX) * k, y + 12 + b * k];
  doc.poly(g.outline.map(at), { fill: [247, 249, 250], width: 1.2 });
  for (const [a, b, p, q] of g.add) doc.poly([[a, b], [a + p, b], [a + p, b + q], [a, b + q]].map(at), { fill: SOFT, width: 0.8 });
  for (const c of g.cut) doc.poly(c.map(at), { fill: [225, 231, 235], stroke: MUTED, width: 0.8, dash: [3, 2] });
  for (const line of g.seams) doc.poly(line.map(at), { stroke: BLUE, width: 1.6, dash: [5, 3] });
  const top = ftIn(g.L - g.nl), side = ftIn(g.W - g.nw);
  const [mx] = at([(g.L - g.nl) / 2, 0]), [ex, ey] = at([g.L, (g.W + g.nw) / 2]);
  doc.text(top, Math.max(x, mx - textWidth(top, 8, true) / 2), y + 8, { size: 8, bold: true });
  doc.text(side, ex + 3, ey + 3, { size: 8, bold: true });
}

// The sizes behind the sketch: missing corner, closets, cutouts and doorways.
function shapeText(r) {
  const size = (a, b) => `${ftIn(inches(a))} x ${ftIn(inches(b))}`, place = { middle: 'in the middle', wall: 'on a wall', corner: 'in a corner', angle: 'angled corner' };
  const out = [];
  if (r.shape === 'L' && inches(r.notchLen) && inches(r.notchWid)) out.push(`Missing corner ${size(r.notchLen, r.notchWid)}`);
  for (const p of r.pieces || []) if (inches(p.len) && inches(p.wid)) out.push(`${p.type === 'closet' ? 'Closet' : p.type === 'section' ? 'Extra section' : `Cutout ${place[p.place] || ''}`.trim()} ${size(p.len, p.wid)}`);
  for (const d of r.doors || []) if (inches(d.width)) out.push(`Doorway ${ftIn(inches(d.width))}${num(d.count) > 1 ? ` (${num(d.count)})` : ''}`);
  return out.join('. ');
}

function jobHead(job, biz, logo, title, facts) {
  const doc = new Pdf({ title: `${title} ${job.name || ''}`.trim() }), flow = new Flow(doc);
  letterhead(flow, { biz, logo, title, facts });
  flow.para(job.name || 'Job', { size: 13, bold: true, gap: 17 });
  if (job.address) flow.para(job.address, { color: MUTED });
  return { doc, flow };
}

export function jobSheetPdf(job, biz = {}, logo = null) {
  const { doc, flow } = jobHead(job, biz, logo, 'Job sheet', [job.date && longDate(job.date), job.dateEnd && job.dateEnd > job.date && `to ${longDate(job.dateEnd)}`]);
  if (job.phone) flow.para(job.phone, { color: MUTED });
  if (job.quote?.scope) { flow.y += 8; flow.para(job.quote.scope); }
  if (job.notes.trim()) { flow.y += 8; flow.para(job.notes); }
  flow.y += 12;

  const todo = (job.todo || []).filter((t) => t.text && !t.done);
  if (todo.length) {
    flow.band('To do');
    for (const t of todo) {
      const rows = wrap(t.text, 10, false, R - L - 34);
      flow.room(rows.length * 14 + 4);
      doc.poly([[L + 8, flow.y + 2], [L + 17, flow.y + 2], [L + 17, flow.y + 11], [L + 8, flow.y + 11]], { closed: true, width: 0.8 });
      for (const row of rows) { doc.text(row, L + 26, flow.y + 10); flow.y += 14; }
      flow.y += 3;
    }
    flow.y += 8;
  }

  const items = orderItems(job);
  if (items.length) {
    flow.band('Materials');
    for (const i of items) {
      const names = wrap(i.name, 10, true, 210), about = wrap(i.detail, 9, false, 180);
      const tall = Math.max(names.length, i.detail ? about.length : 1) * 13;
      flow.room(tall + 8);
      names.forEach((t, k) => doc.text(t, L + 8, flow.y + 10 + k * 13, { bold: true }));
      doc.text(i.qty, 278, flow.y + 10);
      if (i.detail) about.forEach((t, k) => doc.text(t, 384, flow.y + 10 + k * 13, { size: 9, color: MUTED }));
      flow.y += tall + 3;
      doc.line(L, flow.y, R, flow.y, { width: 0.4, color: HAIR });
      flow.y += 4;
    }
    flow.y += 8;
  }

  const x = job.extras || {}, more = [];
  if (job.type === 'residential') {
    if (x.furnOn) more.push(`Move furniture${num(x.furnRooms) ? `, ${n1(num(x.furnRooms))} rooms` : ''}${x.furnNote ? `: ${x.furnNote}` : ''}`);
    if (x.tearOn) more.push(`Tear out ${(x.tearWhat || 'old floor').toLowerCase()}, ${n1(tearSqft(job))} sq ft`);
    if (x.tearOn && x.haulOn) more.push('Haul away and dispose of it');
  } else {
    for (const p of x.prep || []) if (p.cls !== 'mat') more.push(`${p.name || 'Floor prep'}${p.unit !== 'flat' && num(p.qty) ? `, ${n1(num(p.qty))} ${num(p.qty) === 1 ? UNIT_ONE[p.unit] : UNITS[p.unit]}` : ''}`);
    for (const a of x.after || []) more.push(`After hours${a.when ? `: ${a.when}` : ''}${num(a.people) && num(a.hours) ? `, ${n1(num(a.people))} people, ${n1(num(a.hours))} hours each` : ''}`);
  }
  for (const c of job.custom || []) if (c.name) more.push(c.name);
  if (more.length) {
    flow.band('Also on this job');
    for (const t of more) { flow.para(t, { x: L + 8, width: R - L - 16 }); flow.y += 3; }
    flow.y += 8;
  }

  const results = (job.materials || []).map((m) => ({ m, r: materialResult(m, job) }));
  const rooms = (job.rooms || []).filter((r) => roomGeo(r).area);
  if (rooms.length) {
    const byArea = job.type === 'commercial' && job.areas?.length;
    flow.band('Rooms', 130);
    for (const a of byArea ? [...job.areas, { id: '', name: 'Other areas' }] : [{ id: null }]) {
      const list = rooms.filter((r) => a.id === null || (r.areaId || '') === a.id);
      if (!list.length) continue;
      if (a.id !== null) { flow.room(120); doc.text(`${a.name || 'Area'}, ${n1(jobTotals(job, a.id).sqft)} sq ft`, L + 8, flow.y + 10, { bold: true, size: 11 }); flow.y += 20; }
      for (const r of list) {
        const g = roomGeo(r), stairs = r.kind === 'stairs', on = results.find((x) => x.m.id === r.matId);
        const shape = stairs ? null : roomShape(r, on?.r.plan?.perRoom[r.id]);
        const x = shape ? 226 : L + 8, width = R - x - 8;
        const extra = stairs ? '' : shapeText(r);
        const facts = [stairs ? `${roomSize(r)}, ${ftIn(inches(r.tread))} treads, ${ftIn(inches(r.riser))} risers` : `${ftIn(inches(r.len))} x ${ftIn(inches(r.wid))}`, extra, stairs ? `${n1(g.sqft)} sq ft` : `${n1(g.sqft)} sq ft${g.qty > 1 ? ` in all, ${n1(g.oneSqft)} each` : ''}. ${n1(g.baseLF)} ft of base`,
          on ? `${materialName(on.m)}${on.m.pattern && on.m.pattern !== 'straight' && !on.r.plan ? `, ${PATTERNS[on.m.pattern]?.name.toLowerCase()}` : ''}` : 'No flooring picked'].filter(Boolean);
        const text = [...facts.flatMap((t) => wrap(t, 10, false, width)), ...(r.notes ? wrap(r.notes, 9.5, false, width) : [])];
        const tall = Math.min(Math.max(shape ? 18 + shape.maxY * scale(shape) : 0, 18 + text.length * 13), 560);
        flow.room(tall + 10);
        if (shape) drawRoom(doc, shape, L + 8, flow.y);
        doc.text(wrap(roomLabel(r), 11, true, width)[0], x, flow.y + 11, { bold: true, size: 11 });
        text.slice(0, 41).forEach((t, k) => doc.text(t, x, flow.y + 26 + k * 13, { color: k ? MUTED : INK }));
        flow.y += tall + 4;
        doc.line(L, flow.y, R, flow.y, { width: 0.4, color: HAIR });
        flow.y += 6;
      }
    }
    if (rooms.some((r) => (r.pieces || []).length)) flow.para('Where closets and cutouts sit along a wall is a guess. The sizes are what was typed.', { size: 8.5, color: MUTED, gap: 13 });
    flow.y += 8;
  }

  for (const { m, r } of results) {
    if (!r.plan || !r.netSqft) continue;
    const p = r.plan, longest = Math.max(...p.shelves.map((s) => s.l), 1), k = Math.min(200 / longest, 60 / p.R);
    flow.band(`Cut list: ${materialName(m)}`, 110);
    for (const c of cutGroups(p.shelves)) {
      const what = wrap(c.what, 9, false, 270), tall = Math.max(p.R * k + 6, 16 + what.length * 12);
      flow.room(Math.min(tall + 8, 640));
      let y = flow.y;
      for (const col of c.shelf.cols) {
        let x = L + 8;
        for (const q of col.items) { doc.poly([[x, y], [x + q.l * k, y], [x + q.l * k, y + q.w * k], [x, y + q.w * k]], { fill: SOFT, stroke: BLUE, width: 0.8 }); x += q.l * k; }
        y += col.w * k;
      }
      doc.text(`${c.to > c.from ? `Cuts ${c.from} to ${c.to}, each` : `Cut ${c.from}:`} ${ftIn(p.R)} x ${ftIn(c.shelf.l)}`, 270, flow.y + 9, { bold: true });
      what.slice(0, 50).forEach((t, i) => doc.text(t, 270, flow.y + 22 + i * 12, { size: 9, color: MUTED }));
      flow.y += tall + 8;
    }
    flow.para('Pieces are not turned, so the pile runs one way. Blue dashes on the room sketches are seams.', { size: 8.5, color: MUTED, gap: 13 });
    flow.y += 8;
  }

  flow.footer(biz.name, MUTED);
  return doc.build();
}

export function moisturePdf(job, biz = {}, logo = null) {
  const slab = isBlank(job.extras?.slab) ? jobTotals(job).sqft : num(job.extras.slab), need = testsNeeded(slab), have = job.moisture.length;
  const { doc, flow } = jobHead(job, biz, logo, 'Moisture tests', [longDate(new Date().toLocaleDateString('en-CA'))]);
  flow.y += 6;
  flow.para(`${n1(slab)} sq ft of concrete. ${need} ${need === 1 ? 'test' : 'tests'} called for at three for the first 1,000 sq ft and one for each additional 1,000. ${have} logged.`);
  flow.y += 10;
  const cols = [['Date', L + 8], ['Where', 118], ['Test', 226], ['Reading', 372], ['Limit', 434], ['Result', 496]];
  const head = () => {
    doc.rect(L, flow.y, R - L, 20, flow.pale);
    cols.forEach(([t, x]) => doc.text(t, x, flow.y + 14, { bold: true, size: 9 }));
    flow.y += 26;
  };
  flow.room(60);
  head();
  for (const e of job.moisture) {
    const [name, unit] = METHODS[e.method] || METHODS.rh, st = moistureStatus(e);
    const where = wrap(e.place || '', 9, false, 102), how = wrap(name, 9, false, 140);
    const under = [e.temp && `Air ${e.temp} °F`, e.humid && `room humidity ${e.humid}%`, e.note].filter(Boolean).join(', ');
    const notes = under ? wrap(under, 8.5, false, R - 126) : [];
    const tall = Math.max(where.length, how.length) * 12 + notes.length * 11 + 6, page = doc.pages.length;
    flow.room(tall + 6);
    if (doc.pages.length > page) head();
    const row = (t, x, o = {}) => doc.text(t, x, flow.y + 10, { size: 9, ...o });
    row(e.date ? new Date(`${e.date}T12:00:00`).toLocaleDateString('en-US') : '', L + 8);
    where.forEach((t, i) => doc.text(t, 118, flow.y + 10 + i * 12, { size: 9 }));
    how.forEach((t, i) => doc.text(t, 226, flow.y + 10 + i * 12, { size: 9 }));
    row(isBlank(e.value) ? '' : `${e.value} ${unit}`, 372);
    row(isBlank(e.limit) ? '' : `${e.limit} ${unit}`, 434);
    row({ pass: 'Pass', fail: 'Over limit', open: 'Not judged' }[st], 496, { bold: true, color: st === 'fail' ? [171, 32, 23] : st === 'pass' ? [23, 113, 61] : MUTED });
    const y = flow.y + Math.max(where.length, how.length) * 12;
    notes.forEach((t, i) => doc.text(t, 118, y + 10 + i * 11, { size: 8.5, color: MUTED }));
    flow.y += tall;
    doc.line(L, flow.y, R, flow.y, { width: 0.4, color: HAIR });
    flow.y += 4;
  }
  flow.y += 8;
  flow.para('Limits come from the flooring or adhesive maker.', { size: 9, color: MUTED });
  flow.footer(biz.name, MUTED);
  return doc.build();
}
