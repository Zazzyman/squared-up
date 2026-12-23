// Everything that leaves the phone: questions, hours, the material check, the job sheet and the moisture log.

import { roomGeo } from './calc.js';
import { jobSheetPdf, moisturePdf } from './job-pdf.js';
import { gotState, orderItems, orderText } from './order.js';
import { btn, canShare, h, hand, icon, nav, note, redraw, safeName, sheet, tape, tick, toast } from './ui.js';
import { plural } from './words.js';

async function shareText(body, close, what) {
  try { if (navigator.share) await navigator.share({ text: body }); else { await navigator.clipboard.writeText(body); toast(`${what} copied`); } close(); } catch (e) { if (e.name !== 'AbortError') toast('Could not share that. Try again.'); }
}
// Shows the words first, so he sees what he is sending.
export const shareSheet = (title, body, what = title) => sheet(title, (close) => [h('p', { class: 'plain' }, body), btn(navigator.share ? 'Send it' : 'Copy it', () => shareText(body, close, what), 'main wide', 'share')]);

function offer(title, blob, name, about) {
  const file = new File([blob], `${name}.pdf`, { type: 'application/pdf' });
  sheet(title, (close) => [note(about),
    btn(canShare(file) ? 'Share or save the PDF' : 'Save the PDF', async () => { const r = await hand(file); if (r === 'downloaded') toast('PDF saved to your downloads'); if (r !== 'cancelled') close(); }, 'main wide', 'share')]);
}

export const sendAsks = (j) => shareSheet('Questions', [`Questions about ${j.name || 'the job'}:`, ...j.asks.filter((x) => !x.done).map((x) => `- ${x.text}`)].join('\n'));

export function sendSheet(j) {
  if (!j.rooms.some((r) => roomGeo(r).area) && !orderItems(j).length) { toast('Nothing to put on it yet. Add a room first.'); return; }
  offer('Job sheet is ready', jobSheetPdf(j), `Job-sheet-${safeName(j.name)}`, 'Rooms, sketches, materials, cuts and your open questions. It also has the address, your lead\'s number and your notes.');
}

export const sendMoisture = (j) => offer('Moisture log is ready', moisturePdf(j), `Moisture-tests-${safeName(j.name)}`, `${plural(j.moisture.length, 'test')}, with readings, limits and results.`);

export function viewOrder(j) {
  const items = orderItems(j), states = items.map((i) => gotState(j, i)), got = states.filter((s) => s.ticked).length;
  const flip = (i, st) => { if (st.ticked) delete j.got[i.key]; else j.got[i.key] = i.qty; redraw(); };
  return {
    title: 'Material check', back: `#/job/${j.id}/materials`,
    body: [
      !items.length ? h('div', { class: 'empty' }, icon('layers'), h('b', {}, 'Nothing to check yet'), 'Measure a room and pick its flooring first.')
        : note('What the job needs by your numbers. Count what is on site and tick it off. If the count or the lot numbers are off, tell your lead before anyone opens a carton.'),
      h('div', { class: 'stack' }, items.map((i, k) => tick(states[k].ticked, i.name, [h('strong', {}, i.qty), i.detail && h('span', { class: 'sub' }, i.detail),
        states[k].was && h('span', { class: 'need' }, `You ticked ${states[k].was}. The numbers changed since.`)], () => flip(i, states[k])))),
    ],
    tape: items.length > 0 && tape(() => [[`${got} of ${items.length}`, 'here']]),
    action: items.length ? [btn('Send list', () => shareSheet('Material list', orderText(j)), 'main', 'share'), btn('Job sheet', () => sendSheet(j), '', 'jobs')] : null,
  };
}
