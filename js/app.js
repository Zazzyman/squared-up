// Starts the app and moves between screens.

import { MARK, S, catchUp, countChange, forgetPhotoUrls, job, load, save, today, touch, whenSaveFails } from './state.js';
import { layDown } from './floors.js';
import { dayFloor, opening, picturesReady, still, tour } from './scenes.js';
import { btn, forgetEdits, forgetFolds, forgetUndo, h, icon, iconBtn, menu, nav, resetLive, toast } from './ui.js';
import { viewToday } from './views-today.js';
import { forgetRun } from './views-drills.js';
import { viewJob, viewJobs, viewMeasure, viewNewJob, viewRoom } from './views-jobs.js';
import { viewMaterial, viewMaterials } from './views-materials.js';
import { viewChecks } from './views-checks.js';
import { viewOrder } from './views-send.js';
import { hoursChanged, viewHours, viewRecord, viewShift, viewWeek } from './views-hours.js';
import { viewLearn, viewLesson } from './views-learn.js';
import { checkTimers, viewTool, viewTools } from './views-tools.js';
import { viewNight } from './views-night.js';
import { letSleep, needsScreen, viewMatch, viewPickle, viewPickleNew, viewPicklePlay } from './views-pickle.js';
import { viewSettings, viewSources } from './views-settings.js';

const top = document.getElementById('top'), view = document.getElementById('view'), dock = document.getElementById('dock');
const MAIN = [['#/today', 'Today', 'today'], ['#/jobs', 'Jobs', 'jobs'], ['#/tools', 'Tools', 'tools'], ['#/learn', 'Learn', 'book'], ['#/pickleball', 'Pickleball', 'ball']];
const SECTION = { '#/today': 'today', '#/jobs': 'jobs', '#/learn': 'learn', '#/tools': 'tools', '#/pickleball': 'ball', '#/settings': 'set' };
const TABS = [['', 'Details', 'jobs'], ['/measure', 'Measure', 'ruler'], ['/materials', 'Materials', 'layers'], ['/checks', 'Checks', 'check']];

function pick() {
  const [a, id, tab, sub] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'job' && id === 'new') return { main: '#/jobs', ...viewNewJob() };
  if (a === 'job') {
    const j = job(id);
    if (!j) return null;
    const inJob = (v, at) => ({ sub: at === '' ? '' : j.name || 'Untitled job', back: '#/jobs', job: j, at, ...v });
    if (tab === 'measure') {
      const r = sub && j.rooms.find((x) => x.id === sub);
      return r ? inJob({ ...viewRoom(j, r), nonav: true }, '/measure') : inJob(viewMeasure(j), '/measure');
    }
    if (tab === 'materials') {
      if (sub === 'check') return inJob({ ...viewOrder(j), nonav: true }, '/materials');
      const m = sub && j.materials.find((x) => x.id === sub);
      return m ? inJob({ ...viewMaterial(j, m), nonav: true }, '/materials') : inJob(viewMaterials(j), '/materials');
    }
    if (tab === 'checks') return inJob(viewChecks(j), '/checks');
    return inJob(viewJob(j), '');
  }
  if (a === 'hours') {
    const e = S.hours.list.find((x) => x.id === id);
    return { main: '#/today', ...(id === 'week' && tab ? viewWeek(tab) : id === 'record' ? viewRecord() : e ? viewShift(e) : viewHours()) };
  }
  if (a === 'learn') return { main: '#/learn', ...(id ? viewLesson(id, tab) : viewLearn()) };
  if (a === 'tools') return { main: '#/tools', ...(id ? viewTool(id) : viewTools()) };
  if (a === 'pickleball') return { main: '#/pickleball', ...(id === 'new' ? viewPickleNew() : id === 'play' ? viewPicklePlay() : id === 'night' ? viewNight(tab) : id === 'match' ? viewMatch(tab) : viewPickle()) };
  if (a === 'settings') return { main: '#/settings', ...(id === 'sources' ? viewSources() : viewSettings()), jump: id === 'backup' ? 'backup' : '' };
  return a === 'jobs' ? { main: '#/jobs', ...viewJobs() } : { main: '#/today', ...viewToday() };
}

function draw() {
  const [a, id] = location.hash.replace(/^#\/?/, '').split('/');
  const j = a === 'job' ? job(id) : null;
  resetLive(j ? () => touch(j) : a === 'hours' ? () => hoursChanged(id) : a === 'tools' ? () => { save('meta', id === 'kit' ? S.kit : S.tools); if (id === 'punch' || id === 'air') save('meta', S.site); if (['kit', 'punch', 'air'].includes(id)) countChange(); } : undefined);
  let v;
  try { v = pick(); } catch (e) {
    console.error(e);
    v = { title: 'That screen did not open', main: '#/today', body: [h('p', {}, 'Your saved jobs are not affected. Go back to the list, or make a backup in Settings.')], action: [btn('Back to today', () => nav.go('#/today'), 'main')] };
  }
  if (!v) { location.replace('#/jobs'); return; }
  document.title = v.title === 'Squared Up' ? v.title : `${v.title} - Squared Up`;
  document.body.dataset.sec = v.sec || (v.job ? 'jobs' : SECTION[v.main] || 'today');
  top.className = v.job || v.back ? '' : 'main';
  top.replaceChildren(...[v.back && h('a', { class: 'icon back', href: v.back, 'aria-label': 'Back' }, icon('back')),
    h('h1', { tabindex: '-1' }, v.title, v.sub && h('small', {}, v.sub)),
    v.finish && h('a', { class: 'finish', href: v.finish }, 'Done'),
    v.menu && iconBtn('more', 'More', () => menu(v.menu[0], v.menu[1]), 'dots'),
    !v.job && !v.back && v.main !== '#/settings' && h('a', { class: 'icon', href: '#/settings', 'aria-label': 'Settings' }, icon('gear'))].filter(Boolean));
  view.replaceChildren(...v.body.flat(Infinity).filter(Boolean));
  document.body.classList.toggle('staged', !!view.firstElementChild?.classList.contains('hero')); // the picture runs up behind the title
  const links = v.nonav ? null : h('nav', { id: 'nav', 'aria-label': v.job ? 'Job' : 'Main' },
    v.job ? TABS.map(([p, t, i]) => h('a', { href: `#/job/${v.job.id}${p}`, 'aria-current': v.at === p ? 'page' : null }, icon(i), t))
      : MAIN.map(([p, t, i]) => h('a', { href: p, 'aria-current': v.main === p ? 'page' : null }, icon(i), t)));
  dock.replaceChildren(...[v.tape, v.action?.filter(Boolean).length && h('div', { class: 'act' }, v.action), links].filter(Boolean));
  dock.classList.toggle('last', !links);
  return v;
}

const spots = new Map();
let here = '';
function go() {
  if (here && here !== location.hash) spots.set(here, scrollY);
  const sameJob = here.split('/')[2] === location.hash.split('/')[2];
  if (!sameJob) forgetPhotoUrls();
  forgetUndo();
  forgetEdits();
  if (!/^#\/learn\/(.+\/quiz|lay)$/.test(location.hash)) forgetRun();
  if (!sameJob) forgetFolds();
  if (!needsScreen()) letSleep();
  document.querySelectorAll('dialog').forEach((d) => d.close());
  here = location.hash;
  document.body.classList.add('fresh');
  const v = draw();
  if (!v) return;
  layDown(view);
  const listPage = /^#\/(today|jobs|hours|learn|tools|pickleball)?$|\/(measure|materials)$/.test(here);
  if (v.jump) document.getElementById(v.jump)?.scrollIntoView();
  else scrollTo(0, listPage ? spots.get(here) || 0 : 0);
  top.querySelector('h1').focus({ preventScroll: true });
}
nav.go = (hash) => { if (location.hash === hash) go(); else location.hash = hash; };
nav.swap = (hash) => location.replace(hash); // the back button then skips the screen he just left
nav.render = () => { const y = scrollY; document.body.classList.remove('fresh'); draw(); scrollTo(0, y); };

for (const [el, name] of [[dock, '--dock'], [top, '--bar']]) new ResizeObserver(() => document.documentElement.style.setProperty(name, `${el.offsetHeight}px`)).observe(el);
const scrolled = () => { document.body.classList.toggle('down', scrollY > 8); document.body.classList.toggle('past', scrollY > 96); };
addEventListener('scroll', scrolled, { passive: true });
whenSaveFails(() => toast('Not saved. The phone may be out of space.', 'Back up', () => nav.go('#/settings/backup'), true));

const lift = () => document.getElementById('splash')?.classList.add('out');
// A short film on the way in: the tour the first time, then the floor going down once a day.
let playing = false;
async function welcome() {
  const st = S.settings, first = !st.toured, when = st.opening || 'day';
  if (playing || !(first || (!still() && (when === 'always' || (when === 'day' && st.opened !== today()))))) return;
  playing = true;
  if (!(await picturesReady(4000)) && !first) { playing = false; return; }
  Object.assign(st, { toured: true, opened: today() });
  save('meta', st);
  const film = first ? tour() : opening(dayFloor(today()));
  lift();
  await film;
  playing = false;
}

try {
  await load();
  await Promise.race([document.fonts?.load('20px Cut', '0'), new Promise((ok) => { setTimeout(ok, 900); })]).catch(() => {}); // the drawn tape needs the numbers ready
  addEventListener('hashchange', go);
  // The other window saved something. While he is typing in a box, the screen waits until he is done with it.
  let typing = null;
  const show = () => {
    const at = document.activeElement;
    if (!view.contains(at) || !at.matches('input:not([type=file], [type=checkbox], [type=radio]), textarea, select')) { typing = null; nav.render(); return; }
    if (typing !== at) { typing = at; at.addEventListener('blur', () => setTimeout(() => { if (typing === at) { typing = null; show(); } }, 400), { once: true }); }
  };
  const sync = async (told) => { if (await catchUp(told).catch(() => false)) show(); };
  addEventListener('storage', (e) => { if (e.key === MARK) sync(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(false); });
  picturesReady(0); // starts building them
  go();
  welcome().finally(lift);
  setInterval(checkTimers, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkTimers(); if (/^(#\/?(today)?)?$/.test(location.hash)) { nav.render(); if (!document.querySelector('dialog') && (S.settings.opening || 'day') === 'day') welcome(); } } });
  if (S.jobs.length) navigator.storage?.persist?.().catch(() => {});
  addEventListener('hashchange', () => { if (S.jobs.length === 1 || S.hours.list.length === 1) navigator.storage?.persist?.().catch(() => {}); });
} catch (e) {
  console.error(e);
  document.getElementById('splash')?.remove();
  view.replaceChildren(h('div', { class: 'empty' }, h('b', {}, 'Saved jobs could not be opened'), 'If this is a private browsing tab, open the app in a normal one. Otherwise close the app and open it again.', btn('Try again', () => location.reload(), 'main')));
}

if ('serviceWorker' in navigator) {
  const reg = await navigator.serviceWorker.register('sw.js').catch(() => null);
  let ready = null; // offered again on the next screen if another message took its place
  addEventListener('hashchange', () => { if (ready && !document.getElementById('toast')?.childElementCount) offer(ready); });
  const offer = (w) => { ready = w; toast('A new version is ready.', 'Update', () => {
    if (w.state !== 'installed') { location.reload(); return; } // another window already updated
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    w.postMessage('go');
  }, true); };
  if (reg?.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  // A phone can keep the app open for days, so look for a new version when he comes back to it.
  let looked = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - looked > 36e5) { looked = Date.now(); reg?.update().catch(() => {}); } });
  reg?.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
}
