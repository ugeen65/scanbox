// ScanBox — SPDX-License-Identifier: GPL-3.0-or-later
import * as pdfjsLib from './pdfjs/pdf.min.mjs';
import * as A from './db.js';
import { t, traduciPagina, lingua } from './testi.js';
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdfjs/pdf.worker.min.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...figli) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of figli.flat()) if (f !== null && f !== undefined) e.append(f);
  return e;
};

// ------------------------------------------------------------------ stato
let S = { cartelle: [], documenti: [], cestino: [], cartellaDefault: A.CARTELLA_DEFAULT, prossimo: 1 };
const filtro = { cartella: null, tag: new Set(), testo: '', cestino: false };
let selez = null;            // numero del documento aperto
let visibili = [];           // documenti mostrati in elenco
let fileAperto = null;       // File pronto per "Condividi" (iOS vuole il file già pronto al tocco)

const MESI = t('mesi').split(' ');
const dataBella = (s) => { const [a, m, g] = s.split('-'); return lingua === 'en' ? `${MESI[+m - 1]} ${+g}, ${a}` : `${+g} ${MESI[+m - 1]} ${a}`; };
const pad = (n) => String(n).padStart(4, '0');
const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const mobile = () => matchMedia('(max-width: 820px)').matches;
const tutti = () => [...S.documenti, ...S.cestino];
const trova = (n) => tutti().find((d) => d.numero === n);

function avviso(msg, errore = false) {
  const a = $('avviso');
  a.textContent = msg;
  a.className = 'avviso on' + (errore ? ' errore' : '');
  clearTimeout(avviso.t);
  avviso.t = setTimeout(() => (a.className = 'avviso'), errore ? 4000 : 2200);
}

async function ricarica() {
  S = await A.stato();
  if (filtro.cartella && !S.cartelle.includes(filtro.cartella)) filtro.cartella = null;
  if (filtro.cestino && !S.cestino.length) filtro.cestino = false;
  disegnaLaterale();
  disegnaLista();
  if (selez !== null) {
    const d = trova(selez);
    if (d) riempiIspettore(d); else chiudiDocumento();
  }
}

function tuttiTag() {
  const m = new Map();
  for (const d of S.documenti) for (const t of d.tag) {
    const k = t.toLowerCase();
    const v = m.get(k) || { nome: t, n: 0 };
    v.n++; m.set(k, v);
  }
  return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}

// ------------------------------------------------------------------ barra laterale
function voce({ attiva, ico, nome, conta, onclick, altro }) {
  return el('button', {
    class: 'voce' + (attiva ? ' attiva' : ''),
    onclick: (e) => { if (e.target.closest('.altro')) return; onclick(); },
  }, el('span', { class: 'ico' }, ico), el('span', { class: 'nome' }, nome), el('span', { class: 'conta' }, conta || ''),
  altro ? el('span', { class: 'altro', role: 'button', title: t('rinominaElimina'), onclick: altro }, '⋯') : null);
}

function disegnaLaterale() {
  const c = $('lateraleCorpo');
  c.replaceChildren();
  const perCartella = {};
  for (const d of S.documenti) perCartella[d.cartella] = (perCartella[d.cartella] || 0) + 1;

  c.append(voce({
    attiva: !filtro.cartella && !filtro.cestino, ico: '🗂', nome: t('tutti'), conta: S.documenti.length,
    onclick: () => { filtro.cartella = null; filtro.cestino = false; aggiornaFiltri(); },
  }));

  c.append(el('div', { class: 'sezione' }, t('cartelle'), el('button', { title: t('nuovaCartellaTitolo'), onclick: nuovaCartella }, '+')));
  for (const nome of S.cartelle) {
    const v = voce({
      attiva: filtro.cartella === nome && !filtro.cestino, ico: nome === S.cartellaDefault ? '📥' : '📁', nome, conta: perCartella[nome],
      onclick: () => { filtro.cartella = nome; filtro.cestino = false; aggiornaFiltri(); },
      altro: nome === S.cartellaDefault ? null : () => menuCartella(nome),
    });
    v.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-doc')) { e.preventDefault(); v.classList.add('bersaglio'); } });
    v.addEventListener('dragleave', () => v.classList.remove('bersaglio'));
    v.addEventListener('drop', async (e) => {
      e.preventDefault(); e.stopPropagation(); v.classList.remove('bersaglio');
      const n = +e.dataTransfer.getData('text/x-doc');
      if (n) await salva(n, { cartella: nome }, t('spostatoIn', { nome }));
    });
    c.append(v);
  }

  const tags = tuttiTag();
  $('tuttiTag').replaceChildren(...tags.map((tg) => el('option', { value: tg.nome })));
  if (tags.length) {
    c.append(el('div', { class: 'sezione' }, t('tag')));
    for (const tg of tags) {
      c.append(voce({
        attiva: [...filtro.tag].some((x) => x.toLowerCase() === tg.nome.toLowerCase()),
        ico: el('span', { class: 'pallino' }), nome: tg.nome, conta: tg.n,
        onclick: () => alternaTag(tg.nome), altro: () => menuTag(tg.nome),
      }));
    }
  }

  // piede: cestino e backup
  const p = $('lateralePiede');
  p.replaceChildren();
  const giorni = S.ultimoBackup ? Math.floor((Date.now() - new Date(S.ultimoBackup)) / 864e5) : null;
  if (S.documenti.length && (giorni === null || giorni > 30)) {
    p.append(el('div', { class: 'avvertenza' }, giorni === null ? t('maiBackup') : t('backupGiorni', { n: giorni })));
  }
  if (S.cestino.length) {
    p.append(voce({
      attiva: filtro.cestino, ico: '🗑', nome: t('cestino'), conta: S.cestino.length,
      onclick: () => { filtro.cestino = true; filtro.cartella = null; filtro.tag.clear(); aggiornaFiltri(); },
    }));
  }
  p.append(voce({ ico: '💾', nome: t('backupVoce'), onclick: apriBackup }));
}

function alternaTag(nome) {
  const k = [...filtro.tag].find((x) => x.toLowerCase() === nome.toLowerCase());
  if (k) filtro.tag.delete(k); else filtro.tag.add(nome);
  filtro.cestino = false;
  aggiornaFiltri();
}

function aggiornaFiltri() {
  disegnaLaterale();
  disegnaLista();
  if (mobile()) { document.body.classList.remove('menu'); if (selez !== null) chiudiDocumento(); }
}

async function nuovaCartella() {
  const nome = prompt(t('chiediNuovaCartella'));
  if (!nome) return;
  try {
    filtro.cartella = await A.creaCartella(nome);
    filtro.cestino = false;
    await ricarica();
  } catch (e) { avviso(e.message, true); }
}

async function menuCartella(nome) {
  const nuovo = prompt(t('chiediRinominaCartella', { nome }), nome);
  if (nuovo === null || nuovo === nome) return;
  try {
    if (nuovo.trim() === '') {
      if (!confirm(t('confermaEliminaCartella', { nome }))) return;
      await A.eliminaCartella(nome);
      avviso(t('cartellaEliminata'));
    } else {
      const r = await A.rinominaCartella(nome, nuovo);
      if (filtro.cartella === nome) filtro.cartella = r;
      avviso(t('cartellaRinominata'));
    }
    await ricarica();
  } catch (e) { avviso(e.message, true); }
}

async function menuTag(nome) {
  const nuovo = prompt(t('chiediRinominaTag', { nome }), nome);
  if (nuovo === null || nuovo === nome) return;
  if (nuovo.trim() === '' && !confirm(t('confermaTogliTag', { nome }))) return;
  try {
    await A.rinominaTag(nome, nuovo.trim());
    for (const x of [...filtro.tag]) if (x.toLowerCase() === nome.toLowerCase()) filtro.tag.delete(x);
    await ricarica();
  } catch (e) { avviso(e.message, true); }
}

// ------------------------------------------------------------------ elenco
function corrisponde(d) {
  if (!filtro.cestino) {
    if (filtro.cartella && d.cartella !== filtro.cartella) return false;
    for (const ft of filtro.tag) if (!d.tag.some((x) => x.toLowerCase() === ft.toLowerCase())) return false;
  }
  const q = filtro.testo.trim().toLowerCase();
  if (!q) return true;
  const testo = [d.titolo, d.file, d.cartella, dataBella(d.data), String(d.numero), ...d.tag].join(' ').toLowerCase();
  return q.split(/\s+/).every((p) => testo.includes(p));
}

function disegnaLista() {
  visibili = (filtro.cestino ? S.cestino : S.documenti).filter(corrisponde);
  const lista = $('lista');
  lista.replaceChildren();
  osservaMiniature.disconnect();

  disegnaBarraCartelle();
  $('filtriAttivi').replaceChildren(...(filtro.cestino
    ? [el('button', { class: 'chip', onclick: () => { filtro.cestino = false; aggiornaFiltri(); } }, '🗑 ' + t('cestino') + ' ×'),
      el('button', { class: 'chip', onclick: svuotaCestino }, t('svuotaCestino'))]
    : [...filtro.tag].map((ft) => el('button', { class: 'chip', title: t('togliFiltro'), onclick: () => alternaTag(ft) }, '# ' + ft, ' ×'))));

  if (!visibili.length) {
    lista.append(el('div', { class: 'vuoto' },
      S.documenti.length || filtro.cestino ? t('nessunRisultato') : t('archivioVuoto')));
  }
  for (const d of visibili) {
    const mini = el('div', { class: 'miniatura', 'data-n': d.numero }, 'PDF');
    const riga = el('div', {
      class: 'riga' + (d.numero === selez ? ' selez' : ''), 'data-n': d.numero,
      draggable: mobile() ? false : 'true',
      onclick: () => apriDocumento(d.numero),
    },
    mini,
    el('div', { class: 'info' },
      el('div', { class: 'titolo-riga' },
        el('span', { class: 't' }, d.titolo || d.file.replace(/\.pdf$/i, '')),
        el('span', { class: 'num' }, t('numero', { n: d.numero }))),
      el('div', { class: 'sotto' }, `${dataBella(d.data)} · ${filtro.cartella ? kb(d.dimensione) : d.cartella}`),
      d.tag.length ? el('div', { class: 'chips' }, d.tag.map((tg) => el('span', { class: 'chip' }, tg))) : null));
    riga.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-doc', String(d.numero)); e.dataTransfer.effectAllowed = 'move'; });
    lista.append(scorrevole(riga, d));
    if (d.miniatura) mini.replaceChildren(el('img', { src: d.miniatura, alt: '' }));
    else osservaMiniature.observe(mini);
  }
  const tot = filtro.cestino ? S.cestino.length : S.documenti.length;
  $('conteggio').textContent = visibili.length === tot
    ? t(filtro.cestino ? 'nCestino' : tot === 1 ? 'unDocumento' : 'nDocumenti', { n: tot })
    : t(filtro.cestino ? 'nDiTotCestino' : 'nDiTot', { n: visibili.length, tot });
}

// ------------------------------------------------------------------ swipe sulle righe
// a destra: scegli la cartella (nel cestino: ripristina) · a sinistra: elimina (nel cestino: per sempre)
const SOGLIA = 90;
function scorrevole(riga, d) {
  const nelCestino = !!d.cestino;
  const dx = el('div', { class: 'fondo dx' + (nelCestino ? ' verde' : '') }, nelCestino ? '↩ ' + t('scorriRipristina') : '📁 ' + t('scorriSposta'));
  const sx = el('div', { class: 'fondo sx' }, (nelCestino ? t('eliminaSempre') : t('scorriElimina')) + ' 🗑');
  const box = el('div', { class: 'scorri' }, dx, sx, riga);
  let x0 = 0, y0 = 0, dxx = 0, modo = null; // modo: null | 'oriz' | 'vert'
  const sposta = (v) => {
    riga.style.transform = v ? `translateX(${v}px)` : '';
    dx.hidden = v <= 0; sx.hidden = v >= 0;
    dx.classList.toggle('pronto', v > SOGLIA); sx.classList.toggle('pronto', v < -SOGLIA);
  };
  const torna = () => { riga.classList.add('anima'); sposta(0); setTimeout(() => riga.classList.remove('anima'), 220); };
  riga.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dxx = 0; modo = null;
    riga.classList.remove('anima');
  }, { passive: true });
  riga.addEventListener('touchmove', (e) => {
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (!modo) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      modo = Math.abs(mx) > Math.abs(my) * 1.2 ? 'oriz' : 'vert';
    }
    if (modo !== 'oriz') return;
    if (e.cancelable) e.preventDefault();
    dxx = Math.abs(mx) > SOGLIA ? Math.sign(mx) * (SOGLIA + (Math.abs(mx) - SOGLIA) * 0.35) : mx; // resistenza oltre la soglia
    sposta(dxx);
  }, { passive: false });
  const fine = async () => {
    if (modo !== 'oriz') { modo = null; return; }
    modo = null;
    riga._appenaScorso = true; setTimeout(() => (riga._appenaScorso = false), 350);
    const v = dxx;
    torna();
    if (v > SOGLIA) await (nelCestino ? ripristinaDoc(d.numero) : scegliCartella(d.numero));
    else if (v < -SOGLIA) await (nelCestino ? eliminaSempreDoc(d.numero) : cestinaDoc(d.numero));
  };
  riga.addEventListener('touchend', fine);
  riga.addEventListener('touchcancel', () => { modo = null; torna(); });
  riga.addEventListener('click', (e) => { if (riga._appenaScorso) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  sposta(0);
  return box;
}

// finestra con l'elenco delle cartelle; "Nuova cartella…" la crea al volo
function scegliCartella(n) {
  const d = trova(n);
  if (!d) return;
  const dlg = $('dlgSposta');
  $('spostaDoc').textContent = d.titolo || d.file;
  const fatto = async (c) => {
    dlg.close();
    if (!c || c === d.cartella) return;
    if (filtro.cartella && filtro.cartella !== d.cartella) filtro.cartella = c;
    await salva(n, { cartella: c }, t('spostatoIn', { nome: c }));
  };
  $('sceltaCartelle').replaceChildren(
    ...S.cartelle.map((c) => el('button', { type: 'button', class: c === d.cartella ? 'attuale' : '', onclick: () => fatto(c) },
      c === S.cartellaDefault ? '📥' : '📁', c, c === d.cartella ? ' ✓' : '')),
    el('button', { type: 'button', class: 'nuova', onclick: () => {
      const c = (prompt(t('chiediNuovaCartella')) || '').trim();
      if (c) fatto(c);
    } }, '＋', t('nuovaCartellaOpzione')));
  dlg.showModal();
}

async function cestinaDoc(n) {
  const d = trova(n);
  if (!d || !confirm(t('confermaCestino', { nome: d.titolo || d.file }))) return;
  await A.modifica(n, { cestino: true });
  if (selez === n) chiudiDocumento();
  avviso(t('spostatoCestino'));
  await ricarica();
}
async function ripristinaDoc(n) {
  await A.modifica(n, { cestino: false });
  avviso(t('ripristinato'));
  await ricarica();
}
async function eliminaSempreDoc(n) {
  const d = trova(n);
  if (!d || !confirm(t('confermaEliminaSempre', { nome: d.titolo || d.file }))) return;
  await A.eliminaDefinitivo([n]);
  if (selez === n) chiudiDocumento();
  avviso(t('eliminato'));
  await ricarica();
}

// barra delle cartelle (iPhone): sempre visibile sopra l'elenco
function disegnaBarraCartelle() {
  const conta = {};
  for (const d of S.documenti) conta[d.cartella] = (conta[d.cartella] || 0) + 1;
  const chip = (nome, n, attiva, onclick, classe = '') =>
    el('button', { class: 'cart' + (attiva ? ' attiva' : '') + classe, onclick }, nome, n !== null ? el('span', { class: 'n' }, n) : null);
  const b = $('barraCartelle');
  b.replaceChildren(
    chip('🗂 ' + t('tutti'), S.documenti.length, !filtro.cartella && !filtro.cestino, () => { filtro.cartella = null; filtro.cestino = false; aggiornaFiltri(); }),
    ...S.cartelle.map((c) => chip((c === S.cartellaDefault ? '📥 ' : '📁 ') + c, conta[c] || 0, filtro.cartella === c && !filtro.cestino,
      () => { filtro.cartella = c; filtro.cestino = false; aggiornaFiltri(); })),
    chip('＋ ' + t('nuova'), null, false, nuovaCartella, ' nuova'));
  b.querySelector('.attiva')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// miniatura della prima pagina: creata una volta sola e salvata
let codaMini = Promise.resolve();
const osservaMiniature = new IntersectionObserver((voci) => {
  for (const v of voci) {
    if (!v.isIntersecting) continue;
    osservaMiniature.unobserve(v.target);
    const n = +v.target.dataset.n;
    codaMini = codaMini.then(() => creaMini(n, v.target)).catch(() => {});
  }
}, { rootMargin: '200px' });

async function creaMini(n, box) {
  const d = trova(n);
  if (!d || d.miniatura) return;
  const buf = await A.leggiFile(n);
  if (!buf) return;
  const task = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  try {
    const pdf = await task.promise;
    const pag = await pdf.getPage(1);
    const v1 = pag.getViewport({ scale: 1 });
    const vp = pag.getViewport({ scale: 132 / v1.width });
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
    await pag.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    const url = cv.toDataURL('image/jpeg', 0.7);
    d.miniatura = url;
    if (box.isConnected) box.replaceChildren(el('img', { src: url, alt: '' }));
    await A.modifica(n, { miniatura: url });
  } finally { task.destroy(); }
}

// ------------------------------------------------------------------ documento aperto
let docPdf = null, taskPdf = null, zoom = 1, rotazione = 0, generazione = 0;

function chiudiDocumento() {
  selez = null; fileAperto = null;
  $('pannello').hidden = true;
  $('segnaposto').hidden = false;
  document.body.classList.remove('vista-doc');
  generazione++;
  if (taskPdf) { taskPdf.destroy(); taskPdf = null; docPdf = null; }
  $('visore').replaceChildren();
  for (const r of document.querySelectorAll('.riga.selez')) r.classList.remove('selez');
}

async function apriDocumento(n) {
  const d = trova(n);
  if (!d) return;
  selez = n;
  for (const r of document.querySelectorAll('.riga')) r.classList.toggle('selez', +r.dataset.n === n);
  $('segnaposto').hidden = true;
  $('pannello').hidden = false;
  document.body.classList.add('vista-doc');
  if (mobile()) $('ispettore').classList.add('chiuso');
  riempiIspettore(d);
  zoom = 1; rotazione = 0;
  await caricaPdf(d);
}

function riempiIspettore(d) {
  const nelCestino = !!d.cestino;
  $('fTitolo').value = d.titolo;
  $('fNome').textContent = `${d.cartella}/${d.file} · ${kb(d.dimensione)}`;
  $('fData').value = d.data;
  $('fAggiunto').textContent = d.aggiunto ? t('archiviatoIl', { data: dataBella(d.aggiunto) }) : '';
  const sel = $('fCartella');
  const cartelle = S.cartelle.includes(d.cartella) ? S.cartelle : [...S.cartelle, d.cartella];
  sel.replaceChildren(...cartelle.map((c) => el('option', { value: c, selected: c === d.cartella }, c)),
    el('option', { value: '__nuova__' }, t('nuovaCartellaOpzione')));
  editorDettaglio.imposta(d.tag);
  $('spostaNome').textContent = d.cartella;
  $('spostaSel').replaceChildren(...[...sel.options].map((o) => el('option', { value: o.value, selected: o.selected }, o.textContent)));
  $('sposta').hidden = nelCestino;
  for (const id of ['fTitolo', 'fData', 'fCartella']) $(id).disabled = nelCestino;
  $('fTag').style.pointerEvents = nelCestino ? 'none' : '';
  $('azioniNormali').hidden = nelCestino;
  $('azioniCestino').hidden = !nelCestino;
  $('fCestinato').textContent = nelCestino ? t('nelCestinoDal', { data: dataBella(d.cestinatoIl || A.oggi()) }) : '';
  if (fileAperto && fileAperto._n === d.numero && fileAperto.name !== d.file) preparaFile(d);
}

async function preparaFile(d, buf) {
  buf = buf || await A.leggiFile(d.numero);
  if (!buf) return;
  fileAperto = new File([buf], d.file, { type: 'application/pdf' });
  fileAperto._n = d.numero;
}

async function caricaPdf(d) {
  const mia = ++generazione;
  if (taskPdf) taskPdf.destroy();
  $('visore').replaceChildren();
  $('pagInfo').textContent = '';
  fileAperto = null;
  const buf = await A.leggiFile(d.numero);
  if (mia !== generazione) return;
  if (!buf) { $('visore').replaceChildren(el('div', { class: 'segnaposto' }, t('fileMancante'))); return; }
  await preparaFile(d, buf);
  taskPdf = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) });
  try {
    docPdf = await taskPdf.promise;
  } catch (e) {
    if (mia === generazione) $('visore').replaceChildren(el('div', { class: 'segnaposto' }, t('nonApribile', { err: e.message })));
    return;
  }
  if (mia !== generazione) return;
  await impagina();
}

async function impagina() {
  if (!docPdf) return;
  const mia = generazione;
  const visore = $('visore');
  const scorrimento = visore.scrollTop / Math.max(1, visore.scrollHeight);
  visore.replaceChildren();
  osservaPagine.disconnect();
  const larghezza = visore.clientWidth - (mobile() ? 16 : 32);
  for (let i = 1; i <= docPdf.numPages; i++) {
    const pag = await docPdf.getPage(i);
    if (mia !== generazione) return;
    const rot = (pag.rotate + rotazione) % 360;
    const v1 = pag.getViewport({ scale: 1, rotation: rot });
    const vp = pag.getViewport({ scale: (Math.min(larghezza, 1100) / v1.width) * zoom, rotation: rot });
    const box = el('div', { class: 'pagina', 'data-p': i });
    box.style.width = Math.floor(vp.width) + 'px';
    box.style.height = Math.floor(vp.height) + 'px';
    box._pag = pag; box._vp = vp; box._gen = mia;
    visore.append(box);
    osservaPagine.observe(box);
  }
  visore.scrollTop = scorrimento * visore.scrollHeight;
  aggiornaNumeroPagina();
}

const osservaPagine = new IntersectionObserver((voci) => {
  for (const v of voci) if (v.isIntersecting) disegnaPagina(v.target);
}, { rootMargin: '600px 0px' });

async function disegnaPagina(box) {
  if (box._fatto || box._gen !== generazione) return;
  box._fatto = true;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  let vp = box._pag.getViewport({ scale: box._vp.scale * dpr, rotation: box._vp.rotation });
  const area = vp.width * vp.height, max = 16e6; // limite del canvas su iPhone
  if (area > max) vp = box._pag.getViewport({ scale: box._vp.scale * dpr * Math.sqrt(max / area), rotation: box._vp.rotation });
  const cv = document.createElement('canvas');
  cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
  box.append(cv);
  try { await box._pag.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; } catch { /* */ }
}

function aggiornaNumeroPagina() {
  if (!docPdf) return;
  const visore = $('visore');
  const centro = visore.scrollTop + visore.clientHeight / 3;
  let p = 1;
  for (const b of visore.children) { if (b.offsetTop <= centro) p = +b.dataset.p || p; }
  $('pagInfo').textContent = `${p} / ${docPdf.numPages}`;
}
$('visore').addEventListener('scroll', aggiornaNumeroPagina, { passive: true });

$('zoomPiu').onclick = () => { zoom = Math.min(zoom * 1.25, 5); impagina(); };
$('zoomMeno').onclick = () => { zoom = Math.max(zoom / 1.25, 0.25); impagina(); };
$('zoomAdatta').onclick = () => { zoom = 1; impagina(); };
$('ruota').onclick = () => { rotazione = (rotazione + 90) % 360; impagina(); };
let tRidim, larghezzaPrima = 0;
new ResizeObserver(() => {
  const w = $('visore').clientWidth;
  if (Math.abs(w - larghezzaPrima) < 4) return;
  larghezzaPrima = w;
  clearTimeout(tRidim); tRidim = setTimeout(impagina, 200);
}).observe($('visore'));

// ------------------------------------------------------------------ condividi / salva
async function condividiFile(file, titolo) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: titolo || file.name }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  // alternativa: scarica il file
  const url = URL.createObjectURL(file);
  const a = el('a', { href: url, download: file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

$('fCondividi').onclick = () => {
  const d = trova(selez);
  if (!fileAperto || !d) { avviso(t('attendiFile')); return; }
  condividiFile(fileAperto, d.titolo || d.file);
};

// ------------------------------------------------------------------ modifica metadati
async function salva(n, campi, messaggio = t('salvato')) {
  try {
    await A.modifica(n, campi);
    await ricarica();
    if (messaggio) avviso(messaggio);
  } catch (e) { avviso(e.message, true); await ricarica(); }
}

$('fTitolo').addEventListener('change', (e) => salva(selez, { titolo: e.target.value }));
$('fTitolo').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('fData').addEventListener('change', (e) => { if (e.target.value) salva(selez, { data: e.target.value }, t('dataCambiata')); });
async function cambiaCartella(e) {
  let c = e.target.value;
  if (c === '__nuova__') {
    c = prompt(t('chiediNuovaCartella'));
    if (!c || !c.trim()) { riempiIspettore(trova(selez)); return; }
  }
  if (filtro.cartella && filtro.cartella !== c.trim()) filtro.cartella = c.trim(); // segui il documento nella nuova cartella
  await salva(selez, { cartella: c.trim() }, t('spostatoIn', { nome: c.trim() }));
}
$('fCartella').addEventListener('change', cambiaCartella);
$('spostaSel').addEventListener('change', cambiaCartella);

function prossimoDopo(n) {
  const i = visibili.findIndex((x) => x.numero === n);
  return visibili[i + 1] || visibili[i - 1];
}
async function dopoRimozione(prossimo) {
  selez = null;
  await ricarica();
  if (prossimo && !mobile()) apriDocumento(prossimo.numero); else chiudiDocumento();
}
$('fElimina').onclick = async () => {
  const d = trova(selez);
  if (!d || !confirm(t('confermaCestino', { nome: d.titolo || d.file }))) return;
  const p = prossimoDopo(selez);
  await A.modifica(selez, { cestino: true });
  avviso(t('spostatoCestino'));
  await dopoRimozione(p);
};
$('fRipristina').onclick = async () => {
  const p = prossimoDopo(selez);
  await A.modifica(selez, { cestino: false });
  avviso(t('ripristinato'));
  await dopoRimozione(p);
};
$('fEliminaSempre').onclick = async () => {
  const d = trova(selez);
  if (!d || !confirm(t('confermaEliminaSempre', { nome: d.titolo || d.file }))) return;
  const p = prossimoDopo(selez);
  await A.eliminaDefinitivo([selez]);
  avviso(t('eliminato'));
  await dopoRimozione(p);
};
async function svuotaCestino() {
  if (!confirm(t('confermaSvuota', { n: S.cestino.length }))) return;
  await A.eliminaDefinitivo(S.cestino.map((d) => d.numero));
  filtro.cestino = false;
  chiudiDocumento();
  await ricarica();
  avviso(t('cestinoSvuotato'));
}
$('indietro').onclick = chiudiDocumento;
$('mostraInfo').onclick = () => $('ispettore').classList.toggle('chiuso');

// ------------------------------------------------------------------ editor dei tag
function creaEditorTag(box, onCambia) {
  let tag = [];
  const input = el('input', { list: 'tuttiTag', placeholder: t('aggiungiTag'), enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'none' });
  const cambia = () => { disegna(); onCambia && onCambia(tag); };
  const disegna = () => {
    box.replaceChildren(...tag.map((tg) => el('span', { class: 'chip' }, tg,
      el('button', { type: 'button', class: 'x', title: t('togli'), onclick: () => { tag = tag.filter((x) => x !== tg); cambia(); } }, '×'))), input);
  };
  const aggiungi = () => {
    const nuovi = input.value.split(',').map((s) => s.trim().replace(/^#/, '')).filter(Boolean);
    input.value = '';
    let cambiato = false;
    for (const nt of nuovi) if (!tag.some((x) => x.toLowerCase() === nt.toLowerCase())) { tag.push(nt); cambiato = true; }
    if (cambiato) { cambia(); input.focus(); }
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); aggiungi(); }
    else if (e.key === 'Backspace' && !input.value && tag.length) { tag.pop(); cambia(); input.focus(); }
  });
  input.addEventListener('change', aggiungi);
  input.addEventListener('blur', aggiungi);
  box.addEventListener('click', (e) => { if (e.target === box) input.focus(); });
  disegna();
  return {
    imposta(nuovi) { if (nuovi.join('\n') === tag.join('\n')) return; tag = [...nuovi]; disegna(); },
    valore() { aggiungi(); return [...tag]; },
  };
}
const editorDettaglio = creaEditorTag($('fTag'), (tg) => salva(selez, { tag: tg }, null));
const editorImporta = creaEditorTag($('dTag'));

// ------------------------------------------------------------------ nuovo documento
let coda = [];   // {tipo:'pdf'|'foto', file, anteprima?}

function apriImporta(fileIniziali = []) {
  coda = [];
  $('dData').value = A.oggi();
  $('dTitolo').value = '';
  editorImporta.imposta([...filtro.tag]);
  const pref = filtro.cartella || S.cartellaDefault;
  $('dCartella').replaceChildren(...S.cartelle.map((c) => el('option', { value: c, selected: c === pref }, c)),
    el('option', { value: '__nuova__' }, t('nuovaCartellaOpzione')));
  aggiungiAllaCoda(fileIniziali);
  $('dlg').showModal();
}

function aggiungiAllaCoda(files) {
  for (const f of files) {
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) coda.push({ tipo: 'pdf', file: f });
    else if (f.type.startsWith('image/') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name)) coda.push({ tipo: 'foto', file: f, anteprima: URL.createObjectURL(f) });
  }
  disegnaCoda();
}

function disegnaCoda() {
  const foto = coda.filter((c) => c.tipo === 'foto').length;
  const pdf = coda.filter((c) => c.tipo === 'pdf').length;
  let nFoto = 0;
  $('coda').replaceChildren(...coda.map((c, i) => el('div', {},
    c.tipo === 'foto' ? el('img', { src: c.anteprima, alt: '' }) : el('span', { style: 'flex:none' }, '📄'),
    el('span', {}, c.tipo === 'foto' ? t('pagina', { n: ++nFoto }) : c.file.name),
    el('button', { type: 'button', class: 'btn-ico', title: t('togli'), onclick: () => { coda.splice(i, 1); disegnaCoda(); } }, '×'))));
  const parti = [];
  if (pdf) parti.push(pdf === 1 ? t('unPdf') : t('nPdf', { n: pdf }));
  if (foto) parti.push(foto === 1 ? t('unaFoto') : t('nFoto', { n: foto }));
  const docs = pdf + (foto ? 1 : 0);
  $('dNota').textContent = parti.length ? parti.join(' + ') + ' · ' + t('prossimoNumero', { n: pad(S.prossimo) }) : t('suggerimentoFoto');
  $('rigaMigliora').hidden = !foto;
  $('dOk').disabled = docs === 0;
  $('dOk').textContent = docs > 1 ? t('archiviaN', { n: docs }) : t('archivia');
}

$('inPdf').addEventListener('change', (e) => { aggiungiAllaCoda([...e.target.files]); e.target.value = ''; });
$('inFoto').addEventListener('change', (e) => { aggiungiAllaCoda([...e.target.files]); e.target.value = ''; });
$('inAnteprima').addEventListener('change', (e) => { aggiungiAllaCoda([...e.target.files]); e.target.value = ''; });
$('apriImporta').onclick = () => apriImporta();
$('dCartella').addEventListener('change', (e) => {
  if (e.target.value !== '__nuova__') return;
  const c = (prompt(t('chiediNuovaCartella')) || '').trim();
  const sel = e.target;
  if (!c) { sel.value = filtro.cartella || S.cartellaDefault; return; }
  if (![...sel.options].some((o) => o.value === c)) sel.insertBefore(el('option', { value: c }, c), sel.lastElementChild);
  sel.value = c;
});

$('dlgForm').addEventListener('submit', async (e) => {
  if (e.submitter?.value !== 'ok') { coda = []; return; }
  e.preventDefault();
  const meta = { cartella: $('dCartella').value, data: $('dData').value || A.oggi(), titolo: $('dTitolo').value.trim(), tag: editorImporta.valore() };
  const btn = $('dOk');
  btn.disabled = true;
  let ultimo = null, fatti = 0;
  try {
    const pdfs = coda.filter((c) => c.tipo === 'pdf');
    const foto = coda.filter((c) => c.tipo === 'foto');
    for (const c of pdfs) {
      btn.textContent = t('salvoN', { n: ++fatti });
      const nomeOrig = c.file.name.replace(/\.pdf$/i, '');
      const titolo = meta.titolo ? (pdfs.length > 1 ? `${meta.titolo} (${fatti})` : meta.titolo) : (pdfs.length > 1 || foto.length ? nomeOrig : '');
      ultimo = await A.aggiungi(await c.file.arrayBuffer(), { ...meta, titolo });
    }
    if (foto.length) {
      btn.textContent = t('preparoFoto');
      const migliora = $('dMigliora').checked;
      const jpeg = [];
      for (const c of foto) jpeg.push(await fotoInJpeg(c.file, migliora));
      const pdf = A.jpegInPdf(jpeg);
      ultimo = await A.aggiungi(await pdf.arrayBuffer(), meta);
    }
    $('dlg').close();
    for (const c of coda) if (c.anteprima) URL.revokeObjectURL(c.anteprima);
    coda = [];
    avviso(fatti + (foto.length ? 1 : 0) > 1 ? t('documentiArchiviati') : t('archiviatoCome', { file: A.nomeFile(ultimo) }));
    filtro.testo = ''; $('cerca').value = ''; filtro.cestino = false;
    if (filtro.cartella && filtro.cartella !== meta.cartella) filtro.cartella = meta.cartella;
    await ricarica();
    if (ultimo) apriDocumento(ultimo.numero);
  } catch (err) {
    avviso(err.message, true);
    await ricarica();
  } finally {
    btn.disabled = false; disegnaCoda();
  }
});

// riduce la foto (lato lungo max 2200 px), opzionalmente la rende un "documento" in bianco e nero
function fotoInJpeg(file, migliora) {
  return new Promise((ok, ko) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k);
      cv.height = Math.round(img.naturalHeight * k);
      const ctx = cv.getContext('2d', { willReadFrequently: migliora });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      if (migliora) miglioraDocumento(ctx, cv.width, cv.height);
      cv.toBlob(async (b) => {
        if (!b) return ko(new Error(t('conversioneFallita')));
        ok(new Uint8Array(await b.arrayBuffer()));
      }, 'image/jpeg', migliora ? 0.75 : 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error(t('fotoNonLeggibile', { nome: file.name }))); };
    img.src = url;
  });
}

// scala di grigi + livelli automatici: il fondo diventa bianco, il testo più nero
function miglioraDocumento(ctx, w, h) {
  const im = ctx.getImageData(0, 0, w, h), p = im.data, n = w * h;
  const lum = new Uint8Array(n), isto = new Uint32Array(256);
  for (let i = 0, j = 0; j < n; i += 4, j++) { const l = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; lum[j] = l; isto[l]++; }
  const percentile = (q) => { let s = 0; for (let v = 0; v < 256; v++) { s += isto[v]; if (s >= n * q) return v; } return 255; };
  const bianco = Math.min(255, Math.max(60, percentile(0.6) - 8));   // il colore della carta
  const nero = Math.max(0, Math.min(percentile(0.01), bianco - 100)); // il colore dell'inchiostro
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    const x = Math.min(1, Math.max(0, (v - nero) / (bianco - nero)));
    lut[v] = Math.round(255 * Math.pow(x, 1.4));
  }
  for (let i = 0, j = 0; j < n; i += 4, j++) { const v = lut[lum[j]]; p[i] = p[i + 1] = p[i + 2] = v; }
  ctx.putImageData(im, 0, 0);
}

// sul PC: trascina i PDF nella finestra
let contaTrascina = 0;
const haFile = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', (e) => { if (haFile(e)) { contaTrascina++; document.body.classList.add('trascina'); } });
addEventListener('dragleave', (e) => { if (haFile(e) && --contaTrascina <= 0) { contaTrascina = 0; document.body.classList.remove('trascina'); } });
addEventListener('dragover', (e) => { if (haFile(e)) e.preventDefault(); });
addEventListener('drop', (e) => {
  if (!haFile(e)) return;
  e.preventDefault();
  contaTrascina = 0; document.body.classList.remove('trascina');
  const files = [...e.dataTransfer.files];
  if (!files.length) return;
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) { apriBackup(); importaZip(files[0]); return; }
  if ($('dlg').open) aggiungiAllaCoda(files); else apriImporta(files);
});

// ------------------------------------------------------------------ backup
let zipPronto = null;
async function apriBackup() {
  document.body.classList.remove('menu');
  zipPronto = null;
  $('bSalva').hidden = true;
  $('bStato').textContent = '';
  const dim = S.documenti.reduce((s, d) => s + d.dimensione, 0);
  let spazio = '';
  try {
    const st = await navigator.storage.estimate();
    if (st.quota) spazio = t('spazioLibero', { dim: kb(Math.max(0, st.quota - st.usage)) });
  } catch { /* */ }
  $('bInfo').textContent = t('backupInfo', { n: S.documenti.length, dim: kb(dim) }) + spazio + '. ' +
    (S.ultimoBackup ? t('ultimoBackup', { data: new Date(S.ultimoBackup).toLocaleDateString(lingua) }) : t('nessunBackup'));
  if (!$('dlgBackup').open) $('dlgBackup').showModal();
}

$('bCrea').onclick = async () => {
  const b = $('bCrea');
  b.disabled = true;
  try {
    const blob = await A.esportaZip((i, n) => { b.textContent = t('preparoN', { i, n }); });
    const d = new Date();
    const nome = `ScanBox-backup-${A.oggi()}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.zip`;
    zipPronto = new File([blob], nome, { type: 'application/zip' });
    $('bSalva').hidden = false;
    $('bStato').textContent = t('zipPronto', { nome, dim: kb(blob.size) });
  } catch (e) { avviso(e.message, true); }
  finally { b.disabled = false; b.textContent = t('backupCrea'); }
};
$('bSalva').onclick = async () => {
  if (!zipPronto) return;
  if (await condividiFile(zipPronto, t('backupNomeCondividi'))) {
    await A.segnaBackup();
    await ricarica();
    $('bStato').textContent = t('backupSalvato');
  }
};
$('bImporta').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) importaZip(f);
});
async function importaZip(f) {
  $('bStato').textContent = t('letturaZip');
  try {
    const r = await A.importaZip(f, (i, n) => { $('bStato').textContent = t('importoN', { i, n }); });
    $('bStato').textContent = t('importati', { n: r.aggiunti }) + (r.saltati ? t('saltati', { n: r.saltati }) : '.');
    await ricarica();
  } catch (err) { $('bStato').textContent = ''; avviso(err.message, true); }
}

// ------------------------------------------------------------------ ricerca, menu, tastiera
$('cerca').addEventListener('input', (e) => { filtro.testo = e.target.value; disegnaLista(); });
$('apriMenu').onclick = () => document.body.classList.add('menu');
$('velo').onclick = () => document.body.classList.remove('menu');

addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea, dialog')) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const i = visibili.findIndex((d) => d.numero === selez);
    const j = e.key === 'ArrowDown' ? Math.min(i + 1, visibili.length - 1) : Math.max(i - 1, 0);
    if (visibili[j]) {
      apriDocumento(visibili[j].numero);
      document.querySelector(`.riga[data-n="${visibili[j].numero}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  } else if (e.key === '/' || (e.key === 'f' && (e.ctrlKey || e.metaKey))) {
    e.preventDefault(); $('cerca').focus();
  } else if (e.key === 'n' && !e.ctrlKey && !e.metaKey) {
    e.preventDefault(); apriImporta();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selez !== null && !filtro.cestino) {
    e.preventDefault(); $('fElimina').click();
  }
});

// ------------------------------------------------------------------ avvio
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
A.chiediPersistenza();
traduciPagina();
ricarica().catch((e) => avviso(t('erroreApertura', { err: e.message }), true));
