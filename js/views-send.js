// Everything that leaves the phone: order list, job sheet, quote, signature, payments, invoice, moisture log.

import { isBlank, num, roomGeo } from './calc.js';
import { jobSheetPdf, moisturePdf } from './job-pdf.js';
import { gotState, orderItems, orderText } from './order.js';
import { agreed, money, payState, quoteLines, quoteTotals } from './quote.js';
import { amountText, longDate, qtyText, quotePdf, quoteText } from './quote-pdf.js';
import { S, today, touch } from './state.js';
import { fromB64, uid } from './store.js';
import { ask, btn, canShare, card, changed, dropBtn, field, h, hand, icon, live, msg, nav, note, number, redraw, rows, safeName, sheet, signPad, tape, text, tick, toast, toggle } from './ui.js';

const plural = (c, one, many = `${one}s`) => `${c} ${c === 1 ? one : many}`;

function logo() {
  const l = S.settings.logo;
  try { return l ? { data: new Uint8Array(fromB64(l.b64)), w: l.w, h: l.h } : null; } catch { return null; } // a damaged logo is left off
}

async function shareText(body, close, what) {
  try { if (navigator.share) await navigator.share({ text: body }); else { await navigator.clipboard.writeText(body); toast(`${what} copied`); } close(); return true; } catch (e) { if (e.name !== 'AbortError') toast('Could not share that. Try the PDF instead.'); return false; }
}

// One sheet for every file: what it is, then the button that hands it over.
function offer({ title, blob, name, body = [], plain, what = 'File', done = () => {} }) {
  const file = new File([blob], `${name}.pdf`, { type: 'application/pdf' });
  sheet(title, (close) => [...body,
    btn(canShare(file) ? 'Share or save the PDF' : 'Save the PDF', async () => { const r = await hand(file); if (r === 'downloaded') toast('PDF saved to your downloads'); if (r !== 'cancelled') { close(); done(); } }, 'main wide', 'share'),
    plain && btn(navigator.share ? 'Send as a text message' : 'Copy as text', async () => { if (await shareText(plain, close, what)) done(); }, 'wide')].filter(Boolean));
}

/* ---------- for the supplier and the crew ---------- */

export function sendSheet(j) {
  if (!j.rooms.some((r) => roomGeo(r).area) && !orderItems(j).length) { toast('Nothing to put on it yet. Add a room first.'); return; }
  offer({ title: 'Job sheet is ready', blob: jobSheetPdf(j, S.settings.biz, logo()), name: `Job-sheet-${safeName(j.name)}`,
    body: [note('Where, when, rooms, flooring and cut list for whoever is doing the work. It has no prices, but it does have the address, phone number and your notes.')] });
}

export function sendMoisture(j) {
  offer({ title: 'Moisture log is ready', blob: moisturePdf(j, S.settings.biz, logo()), name: `Moisture-tests-${safeName(j.name)}`, body: [note(`${plural(j.moisture.length, 'test')}, with readings, limits and results.`)] });
}

const where = { on: true };

export function viewOrder(j) {
  const items = orderItems(j), states = items.map((i) => gotState(j, i)), got = states.filter((s) => s.ticked).length;
  const flip = (i, st) => { if (st.ticked) delete j.got[i.key]; else j.got[i.key] = i.qty; redraw(); };
  return {
    title: 'Order list', back: `#/job/${j.id}/materials`,
    body: [
      !items.length ? h('div', { class: 'empty' }, icon('layers'), h('b', {}, 'Nothing to order yet'), 'Measure a room and pick its flooring first.')
        : note('Tap each thing when it is ordered or on the truck. No prices are on this list.'),
      h('div', { class: 'stack' }, items.map((i, k) => tick(states[k].ticked, i.name, [h('strong', {}, i.qty), i.detail && h('span', { class: 'sub' }, i.detail),
        states[k].was && h('span', { class: 'need' }, `You ticked ${states[k].was}. The job changed since.`)], () => flip(i, states[k])))),
      items.length > 0 && card(null, toggle(where, 'on', 'Put the job address on it', 'For delivery to the site')),
    ],
    tape: items.length > 0 && tape(() => [[`${got} of ${items.length}`, 'ticked']]),
    action: items.length > 0 && [btn('Send list', () => {
      const body = orderText(j, where.on);
      sheet('Order list', (close) => [h('p', { class: 'plain' }, body), btn(navigator.share ? 'Send it' : 'Copy it', () => shareText(body, close, 'Order list'), 'main wide', 'share')]);
    }, 'main', 'share'), btn('Job sheet', () => sendSheet(j), '', 'jobs')],
  };
}

/* ---------- quote ---------- */

// The newest signature, but only while the quote still says what was signed.
const signedNow = (j) => { const a = j.approvals.at(-1); return a && a.key === agreed(j) ? a : null; };

export function sendQuote(j) {
  if (!quoteLines(j).some((l) => l.state !== 'off')) { toast('Nothing to quote yet. Add a room and its flooring first.'); return; }
  const t = quoteTotals(j), biz = S.settings.biz, signed = signedNow(j);
  offer({
    title: signed ? 'Signed quote is ready' : 'Quote is ready', name: `Quote-${j.quote.number || '1'}-${j.name ? safeName(j.name) : 'customer'}`,
    blob: quotePdf(j, biz, logo(), { signed }), plain: quoteText(j, biz), what: 'Quote', done: () => { j.quote.sent = today(); touch(j); },
    body: [
      t.missing.length > 0 && msg('warn', `${plural(t.missing.length, 'line')} without a price will say "To be confirmed" and ${t.missing.length === 1 ? 'is' : 'are'} not in the total.`),
      rows([[t.missing.length ? 'Total so far' : 'Total', money(t.total), true], ...t.missing.slice(0, 5).map((l) => [l.label, amountText(l)])]),
      signed && note(`Signed by ${signed.name} on ${longDate(signed.date)}.`),
    ].filter(Boolean),
  });
}

/* ---------- the customer signs ---------- */

// He hands the phone over on this screen, so it shows only what the customer's copy shows. No cost, no markup, no tabs.
export function viewSign(j) {
  const q = j.quote, t = quoteTotals(j), biz = S.settings.biz, back = `#/job/${j.id}/quote/paid`;
  const lines = quoteLines(j).filter((l) => l.state !== 'off');
  if (!lines.length || t.missing.length) {
    return { title: 'Not ready to sign', back,
      body: [msg('warn', lines.length ? `Price these first, or leave them off: ${t.missing.map((l) => l.label).join(', ')}.` : 'There is nothing on this quote yet.'), note('A customer should never sign for a line that has no price.')],
      action: [btn('Go to the quote', () => nav.go(`#/job/${j.id}/quote`), 'main')] };
  }
  const who = { name: '' };
  const pad = signPad(() => {});
  const part = (key, title) => { const l = lines.filter((x) => (x.change ? 'new' : x.cls) === key); return l.length > 0 && card(title, q.detail === 'totals' ? h('ul', { class: 'stack' }, l.map((x) => h('li', {}, x.label))) : rows(l.map((x) => [h('span', {}, x.label, qtyText(x) && h('small', { class: 'sub' }, ` ${qtyText(x)}`)), amountText(x)]))); };
  const accept = () => {
    if (!who.name.trim()) { toast('Type the name of the person signing.'); return; }
    if (pad.empty()) { toast('Sign in the white box first.'); return; }
    const { type, name, address, areas, rooms } = j;
    // A frozen copy, so what was signed can always be printed again exactly as it was.
    j.approvals.push({ id: uid(), date: today(), at: Date.now(), name: who.name.trim(), ink: pad.ink(), key: agreed(j), lines, totals: t, biz: { ...biz },
      job: structuredClone({ type, name, address, areas, rooms: q.showRooms ? rooms.map((r) => ({ ...r, photos: [], notes: '' })) : [], quote: q }) });
    const moved = j.status === 'quoted';
    if (moved) j.status = 'scheduled';
    touch(j);
    nav.go(back);
    toast(moved ? 'Signed. The job is now Scheduled.' : 'Signed');
  };
  return {
    title: `Quote for ${j.name || 'you'}`, sub: biz.name || '', back,
    body: [
      (q.scope || j.address) && card(null, j.address && h('p', {}, j.address), q.scope && h('p', { class: 'plain' }, q.scope)),
      part('mat', 'Materials'), part('lab', 'Labor'), part('new', 'Changes to the first quote'),
      card('Total', rows([t.tax > 0 && ['Subtotal', money(t.subtotal)], t.tax > 0 && ['Sales tax', money(t.tax)], ['Total', money(t.total), true], t.deposit > 0 && ['Deposit to start', money(t.deposit)], t.deposit > 0 && ['Balance when done', money(t.balance)]])),
      q.terms && card('Terms', h('p', { class: 'plain' }, q.terms)),
      card('Sign here', text(who, 'name', 'Your name', { caps: 'words', max: 80 }), pad.pad,
        h('div', { class: 'row' }, h('p', { class: 'note grow' }, `Signing accepts this quote for ${money(t.total)}${q.terms ? ' and the terms above' : ''}.`), btn('Clear', () => pad.clear(), 'quiet'))),
    ],
    action: [btn('Accept and sign', accept, 'main', 'pen')],
  };
}

/* ---------- payments and the invoice ---------- */

const total = (a) => a.totals.total;

export function viewMoney(j) {
  const last = j.approvals.at(-1), current = signedNow(j), inv = j.invoice;
  const pay = (amount) => { j.payments.push({ id: uid(), date: today(), amount, how: '' }); redraw(); };
  const plain = (cents) => (cents / 100).toFixed(2);
  const signedCopy = (a) => offer({ title: 'Signed copy', name: `Signed-quote-${a.job.quote.number || '1'}-${safeName(a.job.name)}`, blob: quotePdf(a.job, a.biz, logo(), { signed: a, lines: a.lines, totals: a.totals }), body: [note(`Exactly what ${a.name} signed on ${longDate(a.date)}, for ${money(total(a))}.`)] });
  const p0 = payState(j), t0 = quoteTotals(j);
  return {
    title: 'Approval and payments', back: `#/job/${j.id}/quote`,
    body: [
      card('Customer approval',
        !last && note('Hand over the phone and the customer signs with a finger. A copy of exactly what was signed is kept.'),
        last && !current && msg('warn', `The quote changed after it was signed for ${money(total(last))}. It is now ${money(t0.total)}. The signature stays with the signed copy only.`),
        j.approvals.map((a) => h('div', { class: 'row' }, h('button', { type: 'button', class: 'tap grow', onclick: () => signedCopy(a) }, icon('pen'), h('span', { class: 'grow' }, h('b', {}, `${a.name}, ${money(total(a))}`), h('span', { class: 'sub' }, `Signed ${longDate(a.date)}`)), icon('share')),
          h('button', { type: 'button', class: 'icon del', 'aria-label': `Delete the signature from ${a.name}`, onclick: async () => { if (await ask('Delete this signature?', 'The signed copy will be gone. This cannot be undone.', 'Delete')) { j.approvals = j.approvals.filter((x) => x !== a); redraw(); } } }, icon('trash')))),
        !current && btn(last ? 'Have the new version signed' : 'Have the customer sign', () => nav.go(`#/job/${j.id}/quote/sign`), last ? 'wide' : 'main wide', 'pen')),
      card('Payments',
        live(() => { const s = payState(j), miss = quoteTotals(j).missing.length; return [rows([[miss ? 'Total so far' : 'Total', money(s.total)], ['Paid', money(s.paid)], ['Still owed', money(s.due), true], s.over > 0 && ['Paid over the total', money(s.over)]]), miss > 0 && msg('warn', `${plural(miss, 'line')} on the quote still ${miss === 1 ? 'needs' : 'need'} a price.`)]; }, 'div', 'stack'),
        j.payments.map((p) => h('div', { class: 'stack' }, h('div', { class: 'two' }, number(p, 'amount', 'Amount', { unit: '$', pre: true }), field('Date', h('input', { type: 'date', value: p.date || '', onchange: (e) => { p.date = e.target.value; changed(); } }))),
          h('div', { class: 'row' }, h('div', { class: 'grow' }, text(p, 'how', 'How', { ph: 'Check 1024, cash, card', max: 60 })), dropBtn(j, 'payments', p, 'Payment')), h('hr'))),
        h('div', { class: 'chips' },
          !j.payments.length && t0.deposit > 0 && t0.deposit < t0.total && btn(`Deposit, ${money(t0.deposit)}`, () => pay(plain(t0.deposit)), '', 'plus'),
          p0.due > 0 && btn(`${p0.paid ? 'Balance' : 'All of it'}, ${money(p0.due)}`, () => pay(plain(p0.due)), '', 'plus'),
          btn('Another amount', () => pay(''), 'quiet', 'plus'))),
      card('Invoice', h('div', { class: 'two' }, text(inv, 'number', 'Invoice number', { ph: j.quote.number || '1', max: 30 }), field('Date', h('input', { type: 'date', value: inv.date || '', onchange: (e) => { inv.date = e.target.value; changed(); } })),
        field('Due', h('input', { type: 'date', value: inv.due || '', onchange: (e) => { inv.due = e.target.value; changed(); } }))),
        note('It has the same lines as the quote, less what has been paid. Leave the number blank to use the quote number, and the date blank to use today.'),
        S.settings.pay ? note(`How to pay: ${S.settings.pay}`) : h('a', { class: 'btn quiet wide', href: '#/settings' }, 'Add how customers pay you'),
        inv.sent && note(`Last sent ${longDate(inv.sent)}.`)),
    ],
    tape: tape(() => { const s = payState(j); return [[money(s.due), 'still owed'], [money(s.paid), 'paid']]; }),
    action: [btn('Send or save invoice', () => sendInvoice(j), 'main', 'share')],
  };
}

function sendInvoice(j) {
  if (!quoteLines(j).some((l) => l.state !== 'off')) { toast('Nothing to invoice yet. Price the quote first.'); return; }
  const t = quoteTotals(j), s = payState(j, t.total), biz = S.settings.biz;
  if (isBlank(j.invoice.date)) j.invoice.date = today();
  const blankPay = j.payments.filter((p) => !num(p.amount)).length;
  offer({
    title: 'Invoice is ready', name: `Invoice-${j.invoice.number || j.quote.number || '1'}-${j.name ? safeName(j.name) : 'customer'}`,
    blob: quotePdf(j, biz, logo(), { invoice: true, pay: S.settings.pay || '' }), plain: quoteText(j, biz, true), what: 'Invoice',
    done: () => { j.invoice.sent = today(); touch(j); nav.render(); },
    body: [
      t.missing.length > 0 && msg('bad', `${plural(t.missing.length, 'line')} ${t.missing.length === 1 ? 'has' : 'have'} no price, so ${t.missing.length === 1 ? 'it is' : 'they are'} not in the balance: ${t.missing.map((l) => l.label).join(', ')}.`),
      blankPay > 0 && msg('warn', `${plural(blankPay, 'payment')} with no amount ${blankPay === 1 ? 'is' : 'are'} left off.`),
      rows([['Total', money(t.total)], ['Paid', money(s.paid)], ['Balance due', money(s.due), true]]),
    ].filter(Boolean),
  });
}
