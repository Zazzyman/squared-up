// Keeps a full copy of the app on the phone, so it opens with no signal.
// Change VERSION whenever any file below changes. That is what tells phones to update.

const VERSION = '3.5.1';
const CACHE = `squared-up-${VERSION}`;
const FILES = [
  'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/cut.ttf',
  'js/app.js', 'js/calc.js', 'js/floors.js', 'js/gear.js', 'js/gl.js', 'js/hours.js', 'js/job-pdf.js', 'js/learn.js', 'js/order.js', 'js/pdf.js', 'js/pickle.js', 'js/quiz.js', 'js/record.js', 'js/scenes.js', 'js/sketch.js', 'js/sources.js', 'js/state.js', 'js/store.js', 'js/tape.js',
  'js/ui.js', 'js/views-checks.js', 'js/views-drills.js', 'js/views-hours.js', 'js/views-jobs.js', 'js/views-learn.js', 'js/views-materials.js', 'js/views-pickle.js', 'js/views-send.js', 'js/views-settings.js', 'js/views-site.js', 'js/views-today.js', 'js/views-tools.js', 'js/spanish.js', 'js/views-night.js', 'js/words.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'tests/index.html', 'tests/tests.js',
];

const fill = () => caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))));
// Other apps at the same web address share this storage, and one of them could empty it. If files are missing, get them again.
const heal = () => caches.open(CACHE).then((c) => c.keys()).then((k) => (k.length < FILES.length ? fill() : null)).catch(() => {});
self.addEventListener('install', (e) => { e.waitUntil(fill()); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('squared-up-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(home)) return;
  if (e.request.mode === 'navigate') e.waitUntil(heal());
  const path = url.pathname.slice(home.length);
  const want = path === '' ? 'index.html' : path.endsWith('/') ? `${path}index.html` : path;
  e.respondWith(caches.open(CACHE).then((c) => c.match(want)).then((hit) => hit || fetch(e.request)));
});
