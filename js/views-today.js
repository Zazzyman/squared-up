// The first screen: what is on for today, the clock, one question and one word.

import { dayFloor, roomScene } from './scenes.js';
import { GUIDES, STOPS } from './learn.js';
import { dayQuestion, dayWord } from './quiz.js';
import { jobProgress, record, todaysJobs } from './record.js';
import { S, createJob, save, today } from './state.js';
import { btn, card, h, hero, icon, msg, n, nav, tile } from './ui.js';
import { clockAction, punchClock } from './views-hours.js';
import { answerList } from './views-drills.js';
import { blocked, dayName, floorOf, jobRow, reach } from './views-jobs.js';
import { backupNudge, installCard } from './views-settings.js';
import { clock } from './words.js';

export function viewToday() {
  const iso = today(), { now, more, next } = todaysJobs(S.jobs, iso), date = new Date();
  const p = now && jobProgress(now), bag = S.kit.list?.filter((x) => !x.done).length, r = record(S.jobs, S.hours.list, S.record.kept);
  const line = now ? `${now.name || 'Untitled job'}${now.time && now.date === iso ? `, ${clock(now.time)}` : ''}` : next ? `Nothing today. Next is ${next.name || 'a job'}, ${dayName(next.date)}.` : 'No job set for today.';
  return {
    title: 'Squared Up', sec: 'today',
    body: [
      hero(date.toLocaleDateString('en-US', { weekday: 'long' }), `${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}. ${line}`, roomScene(now ? floorOf(now) : dayFloor(iso), now ? p.laid : 1, { shift: -0.24 })),
      punchClock(),
      installCard(), backupNudge(),
      now && [h('h2', { class: 'sect' }, now.date === iso || !now.date ? 'Today\'s job' : 'You are on'),
        blocked(now) && msg('bad', 'Old floor here. Do not touch it until your lead says it was tested.'),
        h('div', { class: 'stack' }, jobRow(now), more.map(jobRow)), reach(now)],
      !now && next && [h('h2', { class: 'sect' }, 'Coming up'), jobRow(next)],
      !now && !next && h('div', { class: 'empty' }, h('b', {}, S.jobs.length ? 'Nothing booked' : 'Add your first job'), 'Put in the site, the start time and who your lead is. It shows up here on the day.', btn('New job', () => nav.go(`#/job/${createJob().id}`), 'main', 'plus')),
      h('div', { class: 'tiles' },
        tile('#/tools/kit', null, bag === undefined ? 'Pack' : String(bag), bag === undefined ? 'Set up my bag' : bag ? 'left to pack in my bag' : 'left to pack. Good to go.', 'solid'),
        tile('#/hours/record', null, r.sqft ? n(r.sqft, 0) : r.days ? String(r.days) : 'New', r.sqft ? 'sq ft of floor so far' : r.days ? `${r.days === 1 ? 'day' : 'days'} on the job so far` : 'My record starts here', 'solid')),
      question(iso), word(iso),
    ],
    action: clockAction(now),
  };
}

function question(iso) {
  const q = dayQuestion(iso), was = S.skills.day?.date === iso ? S.skills.day.pick : null;
  const from = STOPS.find((x) => x.id === q.id)?.title || GUIDES.find((x) => x.id === q.id)?.title || { patterns: 'Carpet tile patterns', 'new-jersey': 'Your pay and your rights' }[q.id];
  return [h('h2', { class: 'sect' }, 'Question of the day'), card(null, h('p', { class: 'ask' }, q.ask),
    answerList(q, was, (pick) => { S.skills.day = { date: iso, pick }; save('meta', S.skills); nav.render(); }),
    was !== null && [msg(was === q.right ? 'ok' : 'bad', `${was === q.right ? 'Right.' : `It is: ${q.right}.`} ${q.why}`), h('a', { class: 'btn quiet wide', href: `#/learn/${q.id}` }, icon('book'), from)])];
}
function word(iso) {
  const [w, means] = dayWord(iso);
  return [h('h2', { class: 'sect' }, 'Word of the day'), card(null, h('dl', { class: 'words' }, h('div', {}, h('dt', {}, w), h('dd', {}, means))), h('a', { class: 'btn quiet wide', href: '#/learn/words' }, 'All the words'))];
}
