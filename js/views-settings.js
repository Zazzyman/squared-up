// Backup and restore, a few settings, and where the numbers come from.

import { S, countChange, flush, forgetPhotoUrls, load, save, tellOthers, today } from './state.js';
import { eraseAll, makeBackup, readBackup, restore } from './store.js';
import { ask, btn, canShare, card, h, hand, icon, msg, nav, note, pickList, rows, sheet, toast } from './ui.js';
import { SOURCES } from './sources.js';
import { tour } from './scenes.js';

export const VERSION = '3.5.1';
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const keepSettings = () => { save('meta', S.settings); countChange(); };
const plural = (c, w) => `${c} ${c === 1 ? w : w === 'match' ? 'matches' : `${w}s`}`;

const steps = () => h('ol', { class: 'stack' }, (iPhone
  ? ['1. Tap the Share button in Safari. On newer iPhones it is behind the ••• button.', '2. Tap Add to Home Screen, then Add.', '3. Open Squared Up from the new icon and work there.']
  : ['1. Open the browser menu.', '2. Tap Install app or Add to Home screen.', '3. Open Squared Up from the new icon and work there.']).map((t) => h('li', {}, t)));

export function installCard() {
  if (installed() || S.settings.hideInstall) return null;
  return h('button', { type: 'button', class: 'tap call', onclick: () => sheet('Put this on your home screen first', (close) => [steps(),
    msg('warn', 'Do this before you add jobs or hours. The home screen app keeps its own storage, so what you type in the browser will not show up there. It also protects your work from being cleared after a week without use.'),
    btn('I did this. Hide it', () => { S.settings.hideInstall = true; keepSettings(); close(); nav.render(); }, 'wide')]) },
  icon('pin'), h('span', { class: 'grow' }, h('b', {}, 'Put this on your home screen first'), h('span', { class: 'sub' }, 'Do it before you add jobs. Tap to see how.')), icon('next'));
}

export function backupNudge() {
  const b = S.backup, week = 7 * 864e5;
  const since = b.at || Math.min(...S.jobs.map((j) => j.created), ...S.hours.list.map((e) => e.at || Infinity), Infinity);
  if (!(S.jobs.length || S.hours.list.length) || !b.changes || Date.now() - since < (b.at ? week : 864e5)) return null;
  return h('a', { class: 'tap', href: '#/settings/backup' }, icon('share'), h('span', { class: 'grow' }, h('b', {}, b.at ? 'Time for a backup' : 'Make your first backup'), h('span', { class: 'sub' }, b.at ? `Last one was ${Math.floor((Date.now() - b.at) / 864e5)} days ago.` : 'Your jobs and hours are only on this phone.')), icon('next'));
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
    h('p', {}, `${plural(b.jobs, 'job')}, ${plural(b.photos, 'photo')}, ${plural(S.hours.list.length, 'day')} of hours, ${plural(b.matches, 'match')}. ${size(file.size)}.`),
    note('Save it to Files, iCloud Drive or email, not just this phone. It holds addresses, phone numbers, photos and your hours, so keep it private.'),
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
    const any = S.jobs.length || S.matches.length || S.hours.list.length || S.site.punch.length || S.site.air.length || Object.keys(S.skills.quiz).length || S.kit.list || S.night.names.length || S.live.cfg || Object.keys({ ...S.record.kept, ...S.record.jobs }).length;
    if (replace && any && !(await ask('Replace everything on this phone?', `${plural(S.jobs.length, 'job')}, ${plural(S.hours.list.length, 'day')} of hours, ${plural(S.matches.length, 'match')}, and your lessons and lists here now will be erased and swapped for the backup. This cannot be undone.`, 'Replace everything'))) return;
    try {
      await flush();
      await restore(b, replace, S);
      tellOthers();
      forgetPhotoUrls();
      await load();
      if (replace) { S.backup.at = Date.parse(b.created) || 0; save('meta', S.backup); }
      close();
      nav.render();
      toast('Backup restored');
    } catch { toast('The restore did not finish, so nothing was changed. Free up space on the phone and try again.'); }
  };
  sheet('Restore this backup?', (close) => [
    rows([['Made', made], ['Jobs', String(b.jobs.length)], ['Photos', String(b.photos.length)], ['Days of hours', String(b.meta.find((m) => m.id === 'hours')?.list?.length || 0)], ['Pickleball matches', String(b.matches.length)]]),
    btn('Add to what is here', () => run(false, close), 'main wide'), note('Keeps your current jobs, hours and lessons. If something is in both, the newer copy wins.'),
    btn('Replace everything', () => run(true, close), 'bad wide')]);
}

function backupCard() {
  const b = S.backup;
  const kept = h('p', { class: 'note' }, '');
  navigator.storage?.persisted?.().then((ok) => { kept.textContent = ok ? 'This phone has agreed not to clear your jobs on its own. Deleting the app still erases them.' : 'This phone may clear saved website data when it runs low on space, so back up often.'; });
  return h('section', { class: 'card', id: 'backup' }, h('h2', {}, 'Backup'),
    h('p', {}, b.at ? `Last backup: ${new Date(b.at).toLocaleDateString('en-US', { dateStyle: 'long' })}.${b.changes ? ' You have changed things since.' : ' Nothing has changed since.'}` : 'No backup yet. Your jobs and hours are only on this phone.'),
    btn('Back up now', backUp, 'main wide', 'share'),
    h('label', { class: 'btn quiet wide' }, icon('undo'), 'Restore from a backup', h('input', { type: 'file', class: 'sr', accept: '.json,application/json', onchange: pickBackup })), kept);
}

/* ---------- settings ---------- */

export function viewSettings() {
  const st = S.settings;
  st.weekStart = String(st.weekStart ?? 0);
  st.opening ||= 'day';
  return {
    title: 'Settings', back: '#/today',
    body: [
      backupCard(),
      card('Hours', pickList(st, 'weekStart', 'The work week starts on', ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => [String(i), d]), () => { keepSettings(); if (Object.keys(S.hours.ok).length) toast('Your weeks are cut in new places now. Check them against your pay stubs again.'); }), note('Ask your employer. Overtime counts from this day.')),
      card('Opening', pickList(st, 'opening', 'Play the opening', [['day', 'Once a day'], ['always', 'Every time'], ['off', 'Never']], keepSettings), btn('Watch the tour', () => tour('Done'), 'quiet wide', 'next')),
      !installed() && card('Home screen', steps()),
      card('About', h('a', { class: 'btn quiet wide', href: '#/settings/sources' }, 'Where the numbers come from'), h('a', { class: 'btn quiet wide', href: 'tests/index.html' }, 'Worked examples'), note(`Squared Up ${VERSION}. Works with no signal. Nothing you type is sent anywhere unless you share it. Directions opens the address in Maps.`)),
      btn('Erase everything', async () => {
        if (await ask('Erase everything?', 'Every job, photo, match, lesson and all your hours on this phone will be gone for good. Make a backup first if you might want any of it.', 'Erase everything')) { await flush(); await eraseAll(); tellOthers(); location.hash = '#/today'; location.reload(); }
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
