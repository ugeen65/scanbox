// ScanBox — SPDX-License-Identifier: GPL-3.0-or-later
// Fa funzionare l'app anche senza Internet: tiene in memoria i suoi file.
// Quando pubblichi una nuova versione, cambia il numero qui sotto (scanbox-v1 -> scanbox-v2).
const CACHE = 'scanbox-v4';
const FILE = [
  './', './index.html', './app.js', './db.js', './testi.js', './manifest.webmanifest',
  './icona.svg', './icona-180.png', './icona-192.png', './icona-512.png',
  './pdfjs/pdf.min.mjs', './pdfjs/pdf.worker.min.mjs',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});
// prima la copia locale (immediata e offline), intanto aggiorna in sottofondo
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const salvato = await c.match(r, { ignoreSearch: true });
    const rete = fetch(r).then((risp) => { if (risp.ok) c.put(r, risp.clone()); return risp; }).catch(() => salvato);
    return salvato || rete;
  }));
});
