// Business details, saved prices, backup and restore, and where the numbers come from.

import { isBlank } from './calc.js';
import { S, countChange, flush, forgetPhotoUrls, load, save, today } from './state.js';
import { eraseAll, makeBackup, readBackup, restore, shrink, toB64 } from './store.js';
import { ask, btn, canShare, card, h, hand, icon, iconBtn, msg, nav, note, numInput, number, pickList, rows, sheet, text, toast } from './ui.js';
import { SOURCES } from './sources.js';

export const VERSION = '1.1.0';
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const keepSettings = () => { save('meta', S.settings); countChange(); };
const plural = (c, w) => `${c} ${c === 1 ? w : w === 'match' ? 'matches' : `${w}s`}`;

const steps = () => h('ol', { class: 'stack' }, (iPhone
  ? ['1. Tap the Share button in Safari. On newer iPhones it is behind the ••• button.', '2. Tap Add to Home Screen, then Add.', '3. Open Squared Up from the new icon and work there.']
  : ['1. Open the browser menu.', '2. Tap Install app or Add to Home screen.', '3. Open Squared Up from the new icon and work there.']).map((t) => h('li', {}, t)));

export function installCard() {
  if (installed() || S.settings.hideInstall) return null;
  return card('Put this on your home screen first', steps(),
    msg('warn', 'Do this before you add jobs. The home screen app keeps its own storage, so jobs typed in the browser will not show up there. It also protects your jobs from being cleared after a week without use.'),
    btn('Hide this', () => { S.settings.hideInstall = true; keepSettings(); nav.render(); }, 'quiet'));
}

export function backupNudge() {
  const b = S.backup, week = 7 * 864e5;
  const since = b.at || Math.min(...S.jobs.map((j) => j.created), Infinity);
  if (!S.jobs.length || !b.changes || Date.now() - since < (b.at ? week : 864e5)) return null;
  return h('a', { class: 'tap', href: '#/settings/backup' }, icon('share'), h('span', { class: 'grow' }, h('b', {}, b.at ? 'Time for a backup' : 'Make your first backup'), h('span', { class: 'sub' }, b.at ? `Last one was ${Math.floor((Date.now() - b.at) / 864e5)} days ago.` : 'Your jobs are only on this phone.')), icon('next'));
}

/* ---------- backup and restore ---------- */

const size = (b) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${(b / 1e6).toFixed(1)} MB`);

async function backUp() {
  toast('Packing up your jobs…', null, null, true);
  let b;
  try { await flush(); b = await makeBackup(); } catch { toast('Could not read everything, so no backup was made. Close the app, open it and try again.'); return; }
  toast('');
  document.getElementById('toast').replaceChildren();
  const file = new File([b.blob], `squared-up-backup-${today()}.json`, { type: 'application/json' });
  const seen = S.backup.changes;
  sheet('Backup is ready', (close) => [
    h('p', {}, `${plural(b.jobs, 'job')}, ${plural(b.photos, 'photo')}, ${plural(b.matches, 'match')}. ${size(file.size)}.`),
    note('Save it to Files, iCloud Drive or email, not just this phone. It holds customer names, addresses and prices, so keep it private.'),
    btn(canShare(file) ? 'Save or send the backup' : 'Save the backup', async () => {
      const r = await hand(file);
      if (r === 'cancelled') return;
      S.backup.at = Date.now();
      S.backup.changes = Math.max(0, S.backup.changes - seen);
      save('meta', S.backup);
      close();
      nav.render();
      toast(r === 'shared' ? 'Backup handed off. Check that it landed where you sent it.' : 'Backup saved to your downloads');
    }, 'main wide', 'share')]);
}

async function pickBackup(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let b;
  try { b = readBackup(await file.text()); } catch (err) { sheet('Could not use that file', () => h('p', {}, err.message)); return; }
  const made = b.created && !Number.isNaN(Date.parse(b.created)) ? new Date(b.created).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' }) : 'an unknown date';
  const run = async (replace, close) => {
    if (replace && (S.jobs.length || S.matches.length) && !(await ask('Replace everything on this phone?', `${plural(S.jobs.length, 'job')} and ${plural(S.matches.length, 'match')} here now will be erased and swapped for the backup. This cannot be undone.`, 'Replace everything'))) return;
    try {
      await flush();
      await restore(b, replace, S.jobs);
      forgetPhotoUrls();
      await load();
      close();
      nav.render();
      toast('Backup restored');
    } catch { toast('The restore did not finish, so nothing was changed. Free up space on the phone and try again.'); }
  };
  sheet('Restore this backup?', (close) => [
    rows([['Made', made], ['Jobs', String(b.jobs.length)], ['Photos', String(b.photos.length)], ['Pickleball matches', String(b.matches.length)]]),
    btn('Add to what is here', () => run(false, close), 'main wide'), note('Keeps your current jobs. If a job is in both, the newer copy wins.'),
    btn('Replace everything', () => run(true, close), 'bad wide')]);
}

function backupCard() {
  const b = S.backup;
  const kept = h('p', { class: 'note' }, '');
  navigator.storage?.persisted?.().then((ok) => { kept.textContent = ok ? 'This phone has agreed not to clear your jobs on its own. Deleting the app still erases them.' : 'This phone may clear saved website data when it runs low on space, so back up often.'; });
  return h('section', { class: 'card', id: 'backup' }, h('h2', {}, 'Backup'),
    h('p', {}, b.at ? `Last backup: ${new Date(b.at).toLocaleDateString('en-US', { dateStyle: 'long' })}.${b.changes ? ' You have changed things since.' : ' Nothing has changed since.'}` : 'No backup yet. Your jobs are only on this phone.'),
    btn('Back up now', backUp, 'main wide', 'share'),
    h('label', { class: 'btn quiet wide' }, icon('undo'), 'Restore from a backup', h('input', { type: 'file', class: 'sr', accept: '.json,application/json', onchange: pickBackup })), kept);
}

/* ---------- settings ---------- */

export function viewSettings() {
  const st = S.settings, biz = st.biz, x = { after: keepSettings };
  const prices = Object.entries(S.book.prices);
  const logo = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { const p = await shrink(file, 700, 0.9); st.logo = { b64: await toB64(p.data), w: p.w, h: p.h }; keepSettings(); nav.render(); } catch { toast('That picture could not be read. Try a JPEG or PNG.'); }
  };
  return {
    title: 'Settings',
    body: [
      backupCard(),
      card('Your business', note('This goes at the top of every quote. It stays on this phone.'), text(biz, 'name', 'Business name', { ...x, caps: 'words' }), text(biz, 'phone', 'Phone', { ...x, type: 'tel' }), text(biz, 'email', 'Email', { ...x, type: 'email' }), text(biz, 'address', 'Address', { ...x, caps: 'words' }), text(biz, 'license', 'License number', x),
        st.logo && h('div', { class: 'photos' }, h('div', {}, h('img', { alt: 'Your logo', src: `data:image/jpeg;base64,${st.logo.b64}` }))),
        h('div', { class: 'two' }, h('label', { class: 'btn' }, icon('camera'), st.logo ? 'Change logo' : 'Add logo', h('input', { type: 'file', class: 'sr', accept: 'image/*', onchange: logo })), st.logo && btn('Remove logo', () => { delete st.logo; keepSettings(); nav.render(); }, 'quiet'))),
      card('New quotes start with', note('Leave any of these blank. You can change them on each quote.'),
        h('div', { class: 'two' }, number(st, 'markup', 'Markup', { ...x, unit: '%' }), pickList(st, 'markupOn', 'Applies to', [['mat', 'Materials'], ['all', 'Everything']], keepSettings), number(st, 'tax', 'Sales tax', { ...x, unit: '%' }), pickList(st, 'taxOn', 'Charged on', [['mat', 'Materials'], ['all', 'Everything'], ['none', 'Nothing']], keepSettings), number(st, 'dep', 'Deposit', { ...x, unit: '%' }), number(st, 'valid', 'Good for', { ...x, unit: 'days', whole: true })),
        text(st, 'terms', 'Terms', { ...x, area: true }), text(st, 'pay', 'How customers pay you', { ...x, area: true, ph: 'Checks payable to, card, bank app', hint: 'Printed on invoices.' })),
      card('Your saved prices', prices.length ? h('div', { class: 'stack' }, prices.sort((a, b) => a[1].label.localeCompare(b[1].label)).map(([k, p]) => h('div', { class: 'row' }, h('span', { class: 'grow' }, p.label), h('span', { class: 'price' }, numInput(p, 'price', { unit: '$', pre: true, label: `Price for ${p.label}`, after: () => { if (isBlank(p.price)) { delete S.book.prices[k]; nav.render(); } save('meta', S.book); countChange(); } })), iconBtn('trash', `Forget the price for ${p.label}`, () => { delete S.book.prices[k]; save('meta', S.book); countChange(); nav.render(); }, 'del'))))
        : note('None yet. When you type a price on a quote it is saved here and offered next time. It is never filled in without you tapping it.'), prices.length > 0 && note('Changing a price here does not change quotes you already made.')),
      !installed() && card('Home screen', steps()),
      card('About', h('a', { class: 'btn quiet wide', href: '#/settings/sources' }, 'Where the numbers come from'), h('a', { class: 'btn quiet wide', href: 'tests/index.html' }, 'Worked examples'), note(`Squared Up ${VERSION}. Works with no signal. Nothing you type is sent anywhere unless you share it. Directions opens the address in Maps.`)),
      btn('Erase everything', async () => {
        if (await ask('Erase everything?', 'Every job, photo, price and match on this phone will be gone for good. Make a backup first if you might want any of it.', 'Erase everything')) { await flush(); await eraseAll(); location.hash = '#/jobs'; location.reload(); }
      }, 'bad wide', 'trash'),
    ],
  };
}

export function viewSources() {
  return {
    title: 'Where the numbers come from', back: '#/settings',
    body: [
      note('Starting points only. The label, the maker\'s instructions and the job spec win every time.'),
      SOURCES.map(([title, list]) => card(title, h('ul', { class: 'src' }, list.map(([what, name, url]) => h('li', {}, h('span', {}, what), url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, name) : h('span', { class: 'note' }, name)))))),
    ],
    action: [btn('Done', () => nav.go('#/settings'), 'main', 'check')],
  };
}
