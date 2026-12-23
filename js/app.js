// Starts the app and moves between screens.

import { S, countChange, forgetPhotoUrls, job, load, save, touch, whenSaveFails } from './state.js';
import { btn, forgetUndo, h, icon, nav, resetLive, toast } from './ui.js';
import { viewJob, viewJobs, viewMeasure, viewRoom } from './views-jobs.js';
import { viewMaterial, viewMaterials } from './views-materials.js';
import { viewChecks } from './views-checks.js';
import { viewOrder } from './views-send.js';
import { hoursChanged, viewHours, viewShift, viewWeek } from './views-hours.js';
import { viewLearn, viewLesson } from './views-learn.js';
import { viewTool, viewTools } from './views-tools.js';
import { letSleep, viewMatch, viewPickle, viewPickleNew, viewPicklePlay } from './views-pickle.js';
import { viewSettings, viewSources } from './views-settings.js';

const top = document.getElementById('top'), view = document.getElementById('view'), dock = document.getElementById('dock');
const MAIN = [['#/jobs', 'Jobs', 'jobs'], ['#/hours', 'Hours', 'clock'], ['#/learn', 'Learn', 'book'], ['#/tools', 'Tools', 'tools'], ['#/pickleball', 'Pickleball', 'ball']];
const TABS = [['', 'Details', 'jobs'], ['/measure', 'Measure', 'ruler'], ['/materials', 'Materials', 'layers'], ['/checks', 'Checks', 'check']];

function pick() {
  const [a, id, tab, sub] = location.hash.replace(/^#\/?/, '').split('/');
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
    return { main: '#/hours', ...(id === 'week' && tab ? viewWeek(tab) : e ? viewShift(e) : viewHours()) };
  }
  if (a === 'learn') return { main: '#/learn', ...(id ? viewLesson(id) : viewLearn()) };
  if (a === 'tools') return { main: '#/tools', ...(id ? viewTool(id) : viewTools()) };
  if (a === 'pickleball') return { main: '#/pickleball', ...(id === 'new' ? viewPickleNew() : id === 'play' ? viewPicklePlay() : id === 'match' ? viewMatch(tab) : viewPickle()) };
  if (a === 'settings') return { main: '#/settings', ...(id === 'sources' ? viewSources() : viewSettings()), jump: id === 'backup' ? 'backup' : '' };
  return { main: '#/jobs', ...viewJobs() };
}

function draw() {
  const [a, id] = location.hash.replace(/^#\/?/, '').split('/');
  const j = a === 'job' ? job(id) : null;
  resetLive(j ? () => touch(j) : a === 'hours' ? () => hoursChanged(id) : a === 'tools' ? () => { save('meta', id === 'kit' ? S.kit : S.tools); if (id === 'kit') countChange(); } : undefined);
  let v;
  try { v = pick(); } catch (e) {
    console.error(e);
    v = { title: 'That screen did not open', main: '#/jobs', body: [h('p', {}, 'Your saved jobs are not affected. Go back to the list, or make a backup in Settings.')], action: [btn('Back to jobs', () => nav.go('#/jobs'), 'main')] };
  }
  if (!v) { location.replace('#/jobs'); return; }
  document.title = v.title === 'Squared Up' ? v.title : `${v.title} - Squared Up`;
  top.replaceChildren(...[v.back && h('a', { class: 'icon back', href: v.back, 'aria-label': 'Back' }, icon('back')),
    h('h1', { tabindex: '-1' }, v.title, v.sub && h('small', {}, v.sub)),
    !v.job && !v.back && v.main !== '#/settings' && h('a', { class: 'icon', href: '#/settings', 'aria-label': 'Settings' }, icon('gear'))].filter(Boolean));
  view.replaceChildren(...v.body.flat(Infinity).filter(Boolean));
  const links = v.nonav ? null : h('nav', { id: 'nav', 'aria-label': v.job ? 'Job' : 'Main' },
    v.job ? [h('a', { href: '#/jobs' }, icon('back'), 'All jobs'), TABS.map(([p, t, i]) => h('a', { href: `#/job/${v.job.id}${p}`, 'aria-current': v.at === p ? 'page' : null }, icon(i), t))]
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
  if (location.hash !== '#/pickleball/play') letSleep();
  document.querySelectorAll('dialog').forEach((d) => d.close());
  here = location.hash;
  const v = draw();
  if (!v) return;
  const listPage = /^#\/(jobs|hours|learn|tools|pickleball)?$|\/(measure|materials)$/.test(here);
  if (v.jump) document.getElementById(v.jump)?.scrollIntoView();
  else scrollTo(0, listPage ? spots.get(here) || 0 : 0);
  top.querySelector('h1').focus({ preventScroll: true });
}
nav.go = (hash) => { if (location.hash === hash) go(); else location.hash = hash; };
nav.render = () => { const y = scrollY; draw(); scrollTo(0, y); };

new ResizeObserver(() => document.documentElement.style.setProperty('--dock', `${dock.offsetHeight}px`)).observe(dock);
whenSaveFails(() => toast('Not saved. The phone may be out of space.', 'Back up', () => nav.go('#/settings/backup'), true));

try {
  await load();
  addEventListener('hashchange', go);
  go();
  if (S.jobs.length) navigator.storage?.persist?.().catch(() => {});
  addEventListener('hashchange', () => { if (S.jobs.length === 1 || S.hours.list.length === 1) navigator.storage?.persist?.().catch(() => {}); });
} catch (e) {
  console.error(e);
  view.replaceChildren(h('div', { class: 'empty' }, h('b', {}, 'Saved jobs could not be opened'), 'If this is a private browsing tab, open the app in a normal one. Otherwise close the app and open it again.', btn('Try again', () => location.reload(), 'main')));
}

if ('serviceWorker' in navigator) {
  const reg = await navigator.serviceWorker.register('sw.js').catch(() => null);
  const offer = (w) => toast('A new version is ready.', 'Update', () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('go'); }, true);
  if (reg?.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  // A phone can keep the app open for days, so look for a new version when he comes back to it.
  let looked = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - looked > 36e5) { looked = Date.now(); reg?.update().catch(() => {}); } });
  reg?.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
}
