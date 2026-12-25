// The first screen: the clock, today's job, the tools, and one small card to learn from.

import { dayFloor, roomScene } from './scenes.js';
import { GUIDES, STOPS } from './learn.js';
import { dayQuestion, dayWord } from './quiz.js';
import { jobProgress, todaysJobs } from './record.js';
import { S, save, today } from './state.js';
import { btn, foldAs, h, hero, msg, nav, stack } from './ui.js';
import { punchClock } from './views-hours.js';
import { answerList } from './views-drills.js';
import { blocked, floorOf, jobRow, reach } from './views-jobs.js';
import { backupNudge, installCard } from './views-settings.js';
import { quickTools } from './views-tools.js';

export function viewToday() {
  const iso = today(), { now, more, next } = todaysJobs(S.jobs, iso), date = new Date(), p = now && jobProgress(now);
  return {
    title: 'Squared Up', sec: 'today',
    body: [
      hero(date.toLocaleDateString('en-US', { weekday: 'long' }), date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), roomScene(now ? floorOf(now) : dayFloor(iso), now ? p.laid : 1, { shift: -0.24 })),
      punchClock(now),
      installCard(), backupNudge(),
      quickTools(),
      now && [h('h2', { class: 'sect' }, now.date === iso || !now.date ? 'Today\'s job' : 'You are on'),
        blocked(now) && msg('bad', 'Old floor here. Do not touch it until your lead says it was tested and you can remove it.'),
        stack(jobRow(now), more.map(jobRow)), reach(now)],
      !now && next && [h('h2', { class: 'sect' }, 'Next job'), stack(jobRow(next))],
      !now && !next && h('div', { class: 'empty' }, h('b', {}, S.jobs.length ? 'No job today' : 'Add your first job'), 'Put in the site, the day and the start time. It shows up here.', btn('New job', () => nav.go('#/job/new'), '', 'plus')),
      stack(learnToday(iso)),
    ],
  };
}

function learnToday(iso) {
  const q = dayQuestion(iso), was = S.skills.day?.date === iso ? S.skills.day.pick : null, [w, means] = dayWord(iso);
  const from = STOPS.find((x) => x.id === q.id)?.title || GUIDES.find((x) => x.id === q.id)?.title || { patterns: 'Carpet tile patterns', 'new-jersey': 'Your pay and your rights' }[q.id];
  return foldAs('learn-today', 'Learn today', was === null ? 'One question and one word' : 'Done for today', false,
    h('p', { class: 'ask' }, q.ask),
    answerList(q, was, (pick) => { S.skills.day = { date: iso, pick }; save('meta', S.skills); nav.render(); }),
    was !== null && [msg(was === q.right ? 'ok' : 'bad', `${was === q.right ? 'Right.' : `It is: ${q.right}.`} ${q.why}`), h('a', { class: 'btn quiet wide', href: `#/learn/${q.id}` }, from)],
    h('hr'),
    h('dl', { class: 'words' }, h('div', {}, h('dt', {}, w), h('dd', {}, means))));
}
