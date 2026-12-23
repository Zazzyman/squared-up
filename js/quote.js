// Quote math. Every price starts blank; nothing here supplies one.
// Money is added up in whole cents so the lines always match the total.

import { KINDS, isBlank, jobTotals, materialResult, num, roomGeo, testsNeeded, trimResult } from './calc.js';

export const UNITS = {
  sqft: 'sq ft', sqyd: 'sq yd', lf: 'ft', box: 'boxes', roll: 'rolls', pail: 'pails', piece: 'pieces', tube: 'tubes',
  carton: 'cartons', each: 'each', hour: 'hours', step: 'steps', room: 'rooms', load: 'loads', test: 'tests', bag: 'bags', flat: 'flat price',
};
export const UNIT_ONE = {
  sqft: 'sq ft', sqyd: 'sq yd', lf: 'ft', box: 'box', roll: 'roll', pail: 'pail', piece: 'piece', tube: 'tube',
  carton: 'carton', each: 'each', hour: 'hour', step: 'step', room: 'room', load: 'load', test: 'test', bag: 'bag', flat: 'job',
};

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const cents = (n) => Math.round(n * 100 + 1e-6);
export const materialName = (m) => `${KINDS[m.kind].name}${m.name ? `, ${m.name}` : ''}`;

const inWords = (kind) => (/^[A-Z]{3}$/.test(KINDS[kind].name) ? KINDS[kind].name : KINDS[kind].name.toLowerCase()); // LVP stays LVP

export const tearSqft = (job) =>
  isBlank(job.extras?.tearSqft) ? (job.rooms || []).reduce((t, r) => t + roomGeo(r).sqft, 0) : num(job.extras.tearSqft);

export const testCount = (job) => Math.max((job.moisture || []).length, testsNeeded(isBlank(job.extras?.slab) ? jobTotals(job).sqft : num(job.extras.slab)));

function rawLines(job) {
  const out = [];
  const add = (key, cls, label, units, book, detail = '') => out.push({ key, cls, label, units, book, detail });

  for (const m of job.materials || []) {
    const r = materialResult(m, job);
    if (!r.netSqft) continue;
    const id = `m:${m.id}`, nm = materialName(m), yards = r.kind.roll;
    if (yards) {
      add(id, 'mat', nm, [['sqyd', r.plan.orderSqyd], ['sqft', r.plan.orderSqft], ['lf', r.plan.lengthIn / 12], ['roll', r.plan.rolls]], `${m.kind}/${m.name}`);
    } else {
      add(id, 'mat', nm, [['sqft', r.orderSqft], ['box', r.boxes], ['sqyd', r.orderSqft / 9]], `${m.kind}/${m.name}`);
    }
    if (r.under) add(`${id}:u`, 'mat', m.under.name || 'Underlayment', [['roll', r.under.rolls], ['sqft', r.under.wantSqft], ['sqyd', r.under.wantSqft / 9]], `under/${m.under.name}`);
    if (r.adh) add(`${id}:a`, 'mat', m.adh.name || 'Adhesive', [[{ bag: 'bag', tube: 'tube' }[m.adh.unit] || 'pail', r.adh.packs], ['sqft', r.netSqft], ['flat', 1]], `adh/${m.adh.name}`);
    for (const t of r.trans) add(`${id}:t:${t.name}`, 'mat', t.name, [['piece', t.sticks], ['lf', t.lf], ['each', t.count]], `trans/${t.name}`);
    if (r.floorSqft) {
      const area = [['sqft', r.floorSqft], ['sqyd', r.floorSqft / 9]];
      add(`l:${m.id}`, 'lab', `Install ${inWords(m.kind)}${m.name ? `, ${m.name}` : ''}`, [...(yards ? area.reverse() : area), ['flat', 1]], `install/${m.kind}`);
    }
    if (r.steps) add(`l:${m.id}:s`, 'lab', `Install stairs, ${inWords(m.kind)}`, [['step', r.steps], ['flat', 1]], `stairs/${m.kind}`);
  }
  for (const t of job.trims || []) {
    const r = trimResult(t, job), nm = t.name || 'Trim';
    if (!r.lf) continue;
    add(`b:${t.id}`, 'mat', nm, [['lf', r.want], ['carton', r.packs], ['flat', 1]], `trim/${nm}`);
    if (r.tubes) add(`b:${t.id}:a`, 'mat', `${nm} adhesive`, [['tube', r.tubes], ['flat', 1]], `trimadh/${nm}`);
    add(`bl:${t.id}`, 'lab', `Install ${nm.toLowerCase()}`, [['lf', r.lf], ['flat', 1]], `triminst/${nm}`);
  }
  const x = job.extras || {};
  if (job.type === 'residential') {
    if (x.furnOn) add('x:furn', 'lab', 'Move furniture', [['room', num(x.furnRooms)], ['flat', 1]], 'furn', x.furnNote);
    if (x.tearOn) {
      const sf = tearSqft(job);
      add('x:tear', 'lab', `Tear out ${(x.tearWhat || 'old floor').toLowerCase()}`, [['sqft', sf], ['sqyd', sf / 9], ['flat', 1]], `tear/${x.tearWhat}`);
      if (x.haulOn) add('x:haul', 'lab', 'Haul away and disposal', [['load', num(x.haulLoads)], ['flat', 1], ['sqft', sf]], 'haul');
    }
  } else {
    for (const p of x.prep || []) add(`x:prep:${p.id}`, p.cls === 'mat' ? 'mat' : 'lab', p.name || 'Floor prep', [[p.unit || 'sqft', p.unit === 'flat' ? 1 : num(p.qty)], ['flat', 1]], `prep/${p.name}`);
    if (x.moistOn) add('x:moist', 'lab', 'Concrete moisture tests', [['test', testCount(job)], ['flat', 1]], 'moist');
    for (const a of x.after || []) add(`x:ah:${a.id}`, 'lab', a.name || 'After-hours labor', [['hour', num(a.people) * num(a.hours)], ['flat', 1]], 'afterhours', a.when);
  }
  for (const c of job.custom || []) {
    add(`c:${c.id}`, c.cls === 'mat' ? 'mat' : 'lab', c.name || 'Other', [[c.unit || 'flat', !c.unit || c.unit === 'flat' ? 1 : num(c.qty)]], `custom/${c.name}`);
    if (c.change) out.at(-1).change = true;
  }
  return out;
}

export function quoteLines(job) {
  const q = job.quote || {};
  return rawLines(job).map((l) => {
    const p = job.prices?.[l.key] || {};
    const units = l.units.map(([u, qty]) => ({ u, qty: r2(qty) })).filter((o, i, a) => o.qty > 0 && a.findIndex((b) => b.u === o.u) === i);
    const pick = units.find((o) => o.u === p.unit) || units[0] || { u: l.units[0][0], qty: 0 };
    // A price typed per box is never used per square foot, and a blank count is never quoted as zero dollars.
    const stale = !!p.unit && p.unit !== pick.u;
    const state = p.off ? 'off' : p.incl ? 'included' : isBlank(p.price) || stale || !pick.qty ? 'missing' : 'priced';
    const cost = state === 'priced' ? cents(pick.qty * num(p.price)) : 0;
    const marked = l.cls === 'mat' || q.markupOn === 'all';
    const sell = marked ? Math.round(cost * (1 + num(q.markup) / 100) + 1e-6) : cost;
    return { ...l, units, unit: pick.u, qty: pick.qty, state, cost, sell };
  });
}

export function quoteTotals(job, lines = quoteLines(job)) {
  const q = job.quote || {};
  const sum = (cls, f) => lines.filter((l) => l.cls === cls && l.state === 'priced').reduce((t, l) => t + l[f], 0);
  const mat = sum('mat', 'sell'), lab = sum('lab', 'sell');
  const cost = sum('mat', 'cost') + sum('lab', 'cost');
  const subtotal = mat + lab;
  const taxable = q.taxOn === 'none' ? 0 : q.taxOn === 'all' ? subtotal : mat;
  const tax = Math.round((taxable * num(q.tax)) / 100 + 1e-6);
  const total = subtotal + tax;
  const deposit = Math.min(total, q.depMode === 'amt' ? cents(num(q.dep)) : Math.round((total * num(q.dep)) / 100 + 1e-6));
  return {
    mat, lab, cost, subtotal, markup: subtotal - cost, taxable, tax, total, deposit, balance: total - deposit,
    missing: lines.filter((l) => l.state === 'missing'),
  };
}

export const money = (c) =>
  `$${(Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ---------- approval, payments and the invoice ---------- */

export function payState(job, total = quoteTotals(job).total) {
  const paid = (job.payments || []).reduce((t, p) => t + cents(num(p.amount)), 0);
  return { total, paid, due: Math.max(0, total - paid), over: Math.max(0, paid - total) };
}

// Everything the customer agrees to. If any of it changes later, the signature no longer applies to the new version.
export function agreed(job) {
  const q = job.quote || {}, t = quoteTotals(job);
  return JSON.stringify([
    quoteLines(job).filter((l) => l.state !== 'off').map((l) => [l.label, l.detail, l.unit, l.qty, l.state, l.sell]),
    t.total, t.deposit, q.scope || '', q.terms || '',
  ]);
}
