// Lets the app open with no internet. It only stores the app's code, never your money.
const V = 'money-2027-v17';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/theme.css', 'css/app.css', 'js/acc.js', 'js/accdata.js', 'js/app.js', 'js/charts.js', 'js/dates.js', 'js/engine.js', 'js/epf.js', 'js/excel.js', 'js/forms.js', 'js/fy.js', 'js/fydata.js', 'js/home.js', 'js/ink.js', 'js/invested.js', 'js/merge.js', 'js/parse.js', 'js/sample.js', 'js/starter.js', 'js/sheetscript.js', 'js/store.js', 'js/sync.js', 'js/syncform.js', 'js/two.js', 'js/ui.js', 'js/views.js', 'js/voice.js', 'js/water.js', 'js/year.js', 'js/yeardata.js', 'vendor/exceljs.min.js', 'fonts/anek-latin.woff2', 'fonts/anek-rupee.woff2', 'fonts/playfair-italic.woff2', 'fonts/playfair-rupee.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('money-2027') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { // newest version when online, saved copy when not
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const slow = new Promise((_, no) => setTimeout(no, 3000)), net = fetch(e.request); net.catch(() => {});
  e.respondWith(Promise.race([net, slow]).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : net))));
});
