// What to buy and bring, with no prices, for the supplier and the crew.

import { ftIn, inches, materialResult, num, trimResult } from './calc.js';
import { UNITS, UNIT_ONE, materialName } from './quote.js';

const n1 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 1 }), n2 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
const count = (c, unit) => `${n1(c)} ${c === 1 ? UNIT_ONE[unit] : UNITS[unit]}`;

export function orderItems(job) {
  const out = [];
  const add = (key, name, qty, detail = '') => out.push({ key, name, qty, detail });
  for (const m of job.materials || []) {
    const r = materialResult(m, job), id = `m:${m.id}`;
    if (!r.netSqft) continue;
    if (r.plan) {
      const p = r.plan;
      add(id, materialName(m), p.rolls ? count(p.rolls, 'roll') : `${ftIn(p.R)} x ${ftIn(p.lengthIn)}`,
        `${p.rolls ? `${ftIn(p.R)} wide, ${ftIn(inches(m.rollLen))} long. ${ftIn(p.lengthIn)} gets used` : `${n1(p.orderSqyd)} sq yd, ${n1(p.orderSqft)} sq ft`}`);
    } else {
      add(id, materialName(m), r.boxes ? count(r.boxes, m.kind === 'vct' ? 'carton' : 'box') : `${n1(r.orderSqft)} sq ft`,
        r.boxes ? `${n1(r.orderSqft)} sq ft, at ${n2(r.box)} sq ft each` : 'Box size not typed yet');
    }
    if (r.under) add(`${id}:u`, m.under.name || 'Underlayment', r.under.rolls ? count(r.under.rolls, 'roll') : `${n1(r.under.wantSqft)} sq ft`, r.under.rolls ? `${n1(r.under.wantSqft)} sq ft, at ${n2(r.under.cover)} sq ft each` : '');
    if (r.adh) {
      const unit = { bag: 'bag', tube: 'tube' }[m.adh.unit] || 'pail';
      add(`${id}:a`, m.adh.name || 'Adhesive', r.adh.packs ? count(r.adh.packs, unit) : `For ${n1(r.netSqft)} sq ft`,
        unit === 'pail' && r.adh.packs ? `${n1(r.adh.size)} gallons each. ${n1(r.adh.amount)} gallons gets used` : r.adh.packs ? '' : 'Coverage not typed yet');
    }
    for (const t of r.trans) add(`${id}:t:${t.name}`, t.name, t.sticks ? count(t.sticks, 'piece') : `${n1(t.lf)} ft`, t.sticks ? `${ftIn(inches(m.stick))} each, for ${n1(t.lf)} ft` : `${t.count} ${t.count === 1 ? 'piece' : 'pieces'} cut to size`);
  }
  for (const t of job.trims || []) {
    const r = trimResult(t, job), name = t.name || 'Trim';
    if (!r.lf) continue;
    add(`b:${t.id}`, name, r.packs ? count(r.packs, /cove|rubber/i.test(name) ? 'carton' : 'piece') : `${n1(r.want)} ft`, r.packs ? `${n2(num(t.pack))} ft each, for ${n1(r.want)} ft` : '');
    if (r.tubes) add(`b:${t.id}:a`, `${name} adhesive`, count(r.tubes, 'tube'));
  }
  if (job.type === 'commercial') {
    for (const p of job.extras?.prep || []) {
      if (p.cls === 'mat') add(`x:prep:${p.id}`, p.name || 'Floor prep', p.unit === 'flat' ? 'For the job' : num(p.qty) ? (p.unit === 'each' ? n1(num(p.qty)) : count(num(p.qty), p.unit)) : 'How much not typed yet');
    }
  }
  return out;
}

// A tick remembers how much was ordered, so a room added later does not hide behind it.
export const gotState = (job, item) => {
  const had = job.got?.[item.key];
  return !had ? { ticked: false } : { ticked: had === item.qty, was: had === item.qty ? '' : had };
};

export function orderText(job, where = true) {
  const list = orderItems(job);
  return [`Material list${job.name ? ` for ${job.name}` : ''}`, where ? job.address : '', '',
    ...list.map((i) => `${i.name}: ${i.qty}${i.detail ? ` (${i.detail})` : ''}`)].join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
