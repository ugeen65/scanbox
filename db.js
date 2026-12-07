// ScanBox — SPDX-License-Identifier: GPL-3.0-or-later
// Archivio locale: tutto resta sull'iPhone (IndexedDB del browser).
// Documenti: { numero, data, cartella, titolo, tag[], aggiunto, dimensione, miniatura?, cestino? }
// Nome del file: AAAA-MM-GG_NNNN.pdf  (data del documento + numero progressivo mai riusato)

import { t as tr } from './testi.js';

// nome della cartella predefinita: scelto alla prima apertura nella lingua del telefono, poi resta quello
export let CARTELLA_DEFAULT = tr('cartellaDefault');
const CIFRE = 4;
const NOME_RE = /^(\d{4}-\d{2}-\d{2})_(\d{4,})\.pdf$/i;

export const nomeFile = (d) => `${d.data}_${String(d.numero).padStart(CIFRE, '0')}.pdf`;
export const oggi = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00'));
const pulisciCartella = (s) => String(s || '').replace(/[\\/\x00-\x1f]/g, '').replace(/^\.+/, '').trim().slice(0, 80);
function pulisciTag(tags) {
  const visti = new Set(), out = [];
  for (let t of tags || []) {
    t = String(t).replace(/\s+/g, ' ').trim().replace(/^#/, '').slice(0, 40);
    if (t && !visti.has(t.toLowerCase())) { visti.add(t.toLowerCase()); out.push(t); }
  }
  return out;
}

// ------------------------------------------------------------------ IndexedDB
let dbp = null;
function apriDb() {
  if (dbp) return dbp;
  dbp = new Promise((ok, ko) => {
    const r = indexedDB.open('pdfarchivio', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('documenti', { keyPath: 'numero' });
      db.createObjectStore('file');          // numero -> ArrayBuffer del PDF
      db.createObjectStore('impostazioni');  // chiave -> valore
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return dbp;
}
const req = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
async function tx(stores, modo, fn) {
  const db = await apriDb();
  return new Promise((ok, ko) => {
    const t = db.transaction(stores, modo);
    let ris;
    Promise.resolve(fn(t)).then((v) => { ris = v; }, (e) => { try { t.abort(); } catch { /* */ } ko(e); });
    t.oncomplete = () => ok(ris);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error || new Error('Transaction aborted'));
  });
}
// tutte le modifiche passano in fila, una alla volta
let fila = Promise.resolve();
const inFila = (fn) => (fila = fila.then(fn, fn));

async function imp(chiave, predefinito) {
  const v = await tx('impostazioni', 'readonly', (t) => req(t.objectStore('impostazioni').get(chiave)));
  return v === undefined ? predefinito : v;
}

export async function chiediPersistenza() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* */ }
}

// ------------------------------------------------------------------ lettura
export async function stato() {
  const def = await imp('cartellaDefault', null);
  if (def) CARTELLA_DEFAULT = def;
  else await tx('impostazioni', 'readwrite', (t) => req(t.objectStore('impostazioni').put(CARTELLA_DEFAULT, 'cartellaDefault')));
  const [docs, cartelleSalvate, prossimo, ultimoBackup] = await Promise.all([
    tx('documenti', 'readonly', (t) => req(t.objectStore('documenti').getAll())),
    imp('cartelle', []), imp('prossimo', 1), imp('ultimoBackup', null),
  ]);
  const cartelle = new Set([CARTELLA_DEFAULT, ...cartelleSalvate]);
  for (const d of docs) if (!d.cestino) cartelle.add(d.cartella);
  const ordina = (a, b) => (b.data.localeCompare(a.data)) || (b.numero - a.numero);
  const conNome = (d) => ({ ...d, file: nomeFile(d) });
  return {
    cartellaDefault: CARTELLA_DEFAULT,
    cartelle: [...cartelle].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })),
    documenti: docs.filter((d) => !d.cestino).sort(ordina).map(conNome),
    cestino: docs.filter((d) => d.cestino).sort(ordina).map(conNome),
    prossimo, ultimoBackup,
  };
}

export const leggiFile = (n) => tx('file', 'readonly', (t) => req(t.objectStore('file').get(n)));

// ------------------------------------------------------------------ scrittura
async function salvaCartelle(t, extra) {
  const s = t.objectStore('impostazioni');
  const c = new Set((await req(s.get('cartelle'))) || []);
  let cambiato = false;
  for (const x of extra) if (x && !c.has(x)) { c.add(x); cambiato = true; }
  if (cambiato) await req(s.put([...c], 'cartelle'));
}

export function aggiungi(buffer, meta, numeroVoluto) {
  return inFila(() => {
    const b = new Uint8Array(buffer);
    if (!(b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46)) throw new Error(tr('errNonPdf'));
    return tx(['documenti', 'file', 'impostazioni'], 'readwrite', async (t) => {
      const s = t.objectStore('impostazioni');
      let prossimo = (await req(s.get('prossimo'))) || 1;
      let numero = numeroVoluto;
      if (!numero || await req(t.objectStore('documenti').get(numero))) numero = prossimo;
      await req(s.put(Math.max(prossimo, numero + 1), 'prossimo'));
      const doc = {
        numero,
        data: dataValida(meta.data) ? meta.data : oggi(),
        cartella: pulisciCartella(meta.cartella) || CARTELLA_DEFAULT,
        titolo: String(meta.titolo || '').trim().slice(0, 200),
        tag: pulisciTag(meta.tag),
        aggiunto: meta.aggiunto && dataValida(meta.aggiunto) ? meta.aggiunto : oggi(),
        dimensione: b.byteLength,
      };
      await req(t.objectStore('file').put(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), numero));
      await req(t.objectStore('documenti').put(doc));
      await salvaCartelle(t, [doc.cartella]);
      return doc;
    });
  });
}

export function modifica(n, campi) {
  return inFila(() => tx(['documenti', 'impostazioni'], 'readwrite', async (t) => {
    const s = t.objectStore('documenti');
    const d = await req(s.get(n));
    if (!d) throw new Error(tr('errNonTrovato'));
    if ('cartella' in campi) {
      const c = pulisciCartella(campi.cartella);
      if (!c) throw new Error(tr('errCartellaNonValida'));
      d.cartella = c;
      await salvaCartelle(t, [c]);
    }
    if ('data' in campi) {
      if (!dataValida(campi.data)) throw new Error(tr('errDataNonValida'));
      d.data = campi.data;
    }
    if ('titolo' in campi) d.titolo = String(campi.titolo).trim().slice(0, 200);
    if ('tag' in campi) d.tag = pulisciTag(campi.tag);
    if ('miniatura' in campi) d.miniatura = campi.miniatura;
    if ('cestino' in campi) {
      if (campi.cestino) { d.cestino = true; d.cestinatoIl = oggi(); } else { delete d.cestino; delete d.cestinatoIl; await salvaCartelle(t, [d.cartella]); }
    }
    await req(s.put(d));
    return d;
  }));
}

export function eliminaDefinitivo(numeri) {
  return inFila(() => tx(['documenti', 'file'], 'readwrite', async (t) => {
    for (const n of numeri) {
      await req(t.objectStore('documenti').delete(n));
      await req(t.objectStore('file').delete(n));
    }
  }));
}

export function creaCartella(nome) {
  return inFila(() => tx('impostazioni', 'readwrite', async (t) => {
    const c = pulisciCartella(nome);
    if (!c) throw new Error(tr('errCartellaNonValida'));
    await salvaCartelle(t, [c]);
    return c;
  }));
}

export function rinominaCartella(vecchio, nuovo) {
  return inFila(() => tx(['documenti', 'impostazioni'], 'readwrite', async (t) => {
    nuovo = pulisciCartella(nuovo);
    if (!nuovo) throw new Error(tr('errCartellaNonValida'));
    const s = t.objectStore('documenti');
    const docs = await req(s.getAll());
    const esistenti = new Set([...(await req(t.objectStore('impostazioni').get('cartelle')) || []), ...docs.map((d) => d.cartella)]);
    if (esistenti.has(nuovo)) throw new Error(tr('errCartellaEsiste'));
    for (const d of docs) if (d.cartella === vecchio) { d.cartella = nuovo; await req(s.put(d)); }
    const c = ((await req(t.objectStore('impostazioni').get('cartelle'))) || []).map((x) => (x === vecchio ? nuovo : x));
    if (!c.includes(nuovo)) c.push(nuovo);
    await req(t.objectStore('impostazioni').put(c, 'cartelle'));
    return nuovo;
  }));
}

export function eliminaCartella(nome) {
  return inFila(() => tx(['documenti', 'impostazioni'], 'readwrite', async (t) => {
    if (nome === CARTELLA_DEFAULT) throw new Error(tr('errCartellaDefault'));
    const docs = await req(t.objectStore('documenti').getAll());
    if (docs.some((d) => !d.cestino && d.cartella === nome)) throw new Error(tr('errCartellaPiena'));
    const c = ((await req(t.objectStore('impostazioni').get('cartelle'))) || []).filter((x) => x !== nome);
    await req(t.objectStore('impostazioni').put(c, 'cartelle'));
  }));
}

export function rinominaTag(vecchio, nuovo) {
  return inFila(() => tx('documenti', 'readwrite', async (t) => {
    const s = t.objectStore('documenti');
    const v = vecchio.toLowerCase();
    for (const d of await req(s.getAll())) {
      if (!d.tag.some((x) => x.toLowerCase() === v)) continue;
      d.tag = pulisciTag(nuovo ? d.tag.map((x) => (x.toLowerCase() === v ? nuovo : x)) : d.tag.filter((x) => x.toLowerCase() !== v));
      await req(s.put(d));
    }
  }));
}

export const segnaBackup = () => inFila(() => tx('impostazioni', 'readwrite', (t) => req(t.objectStore('impostazioni').put(new Date().toISOString(), 'ultimoBackup'))));

// ------------------------------------------------------------------ foto -> PDF
function dimensioniJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error(tr('errJpeg'));
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    const lung = (b[i + 2] << 8) | b[i + 3];
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(m)) {
      return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], comp: b[i + 9] };
    }
    i += 2 + lung;
  }
  throw new Error(tr('errJpeg'));
}

/** Un PDF con una pagina per immagine JPEG (larghezza A4, altezza proporzionale). */
export function jpegInPdf(immagini) {
  const enc = new TextEncoder();
  const oggetti = [];
  const nuovo = (parti) => { oggetti.push(parti); return oggetti.length; };
  const catalogo = nuovo(null), pagine = nuovo(null), figli = [];
  immagini.forEach((jpg, k) => {
    const { w, h, comp } = dimensioniJpeg(jpg);
    const spazio = comp === 1 ? '/DeviceGray' : comp === 4 ? '/DeviceCMYK' : '/DeviceRGB';
    const img = nuovo([enc.encode(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace ${spazio} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`), jpg, enc.encode('\nendstream')]);
    const pw = 595.28, ph = +(pw * h / w).toFixed(2);
    const flusso = `q ${pw.toFixed(2)} 0 0 ${ph.toFixed(2)} 0 0 cm /Im${k} Do Q`;
    const cont = nuovo([enc.encode(`<< /Length ${flusso.length} >>\nstream\n${flusso}\nendstream`)]);
    figli.push(nuovo([enc.encode(`<< /Type /Page /Parent ${pagine} 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] /Resources << /XObject << /Im${k} ${img} 0 R >> >> /Contents ${cont} 0 R >>`)]));
  });
  oggetti[catalogo - 1] = [enc.encode(`<< /Type /Catalog /Pages ${pagine} 0 R >>`)];
  oggetti[pagine - 1] = [enc.encode(`<< /Type /Pages /Kids [${figli.map((f) => f + ' 0 R').join(' ')}] /Count ${figli.length} >>`)];

  const parti = [enc.encode('%PDF-1.4\n%âãÏÓ\n')];
  let pos = parti[0].length;
  const posizioni = [];
  oggetti.forEach((o, i) => {
    posizioni.push(pos);
    for (const p of [enc.encode(`${i + 1} 0 obj\n`), ...o, enc.encode('\nendobj\n')]) { parti.push(p); pos += p.length; }
  });
  let xref = `xref\n0 ${oggetti.length + 1}\n0000000000 65535 f \n`;
  for (const p of posizioni) xref += String(p).padStart(10, '0') + ' 00000 n \n';
  xref += `trailer\n<< /Size ${oggetti.length + 1} /Root ${catalogo} 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  parti.push(enc.encode(xref));
  return new Blob(parti, { type: 'application/pdf' });
}

// ------------------------------------------------------------------ ZIP (backup)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function dataDos(d) {
  return {
    ora: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    giorno: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

/** Crea uno ZIP (senza compressione: i PDF sono già compressi). voci: [{nome, dati:Uint8Array, data?:Date}] */
function creaZip(voci) {
  const enc = new TextEncoder();
  const parti = [], centrale = [];
  let pos = 0;
  for (const v of voci) {
    const nome = enc.encode(v.nome), crc = crc32(v.dati), { ora, giorno } = dataDos(v.data || new Date());
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
    loc.setUint16(8, 0, true); loc.setUint16(10, ora, true); loc.setUint16(12, giorno, true);
    loc.setUint32(14, crc, true); loc.setUint32(18, v.dati.length, true); loc.setUint32(22, v.dati.length, true);
    loc.setUint16(26, nome.length, true); loc.setUint16(28, 0, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true); cen.setUint16(12, ora, true); cen.setUint16(14, giorno, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, v.dati.length, true); cen.setUint32(24, v.dati.length, true);
    cen.setUint16(28, nome.length, true); cen.setUint32(42, pos, true);
    parti.push(loc.buffer, nome, v.dati);
    centrale.push(cen.buffer, nome);
    pos += 30 + nome.length + v.dati.length;
  }
  const dimCentrale = centrale.reduce((s, p) => s + (p.byteLength ?? p.length), 0);
  const fine = new DataView(new ArrayBuffer(22));
  fine.setUint32(0, 0x06054b50, true); fine.setUint16(8, voci.length, true); fine.setUint16(10, voci.length, true);
  fine.setUint32(12, dimCentrale, true); fine.setUint32(16, pos, true);
  return new Blob([...parti, ...centrale, fine.buffer], { type: 'application/zip' });
}

/** Legge le voci di uno ZIP (memorizzate o compresse "deflate"). */
async function leggiZip(file) {
  const coda = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer());
  let e = -1;
  for (let i = coda.byteLength - 22; i >= 0; i--) if (coda.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error(tr('errNonZip'));
  const n = coda.getUint16(e + 10, true), dim = coda.getUint32(e + 12, true), inizio = coda.getUint32(e + 16, true);
  const cd = new DataView(await file.slice(inizio, inizio + dim).arrayBuffer());
  const dec = new TextDecoder();
  const voci = [];
  let p = 0;
  for (let k = 0; k < n; k++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const metodo = cd.getUint16(p + 10, true), ora = cd.getUint16(p + 12, true), giorno = cd.getUint16(p + 14, true);
    const comp = cd.getUint32(p + 20, true), lnome = cd.getUint16(p + 28, true), lextra = cd.getUint16(p + 30, true), lcomm = cd.getUint16(p + 32, true);
    const off = cd.getUint32(p + 42, true);
    const nome = dec.decode(new Uint8Array(cd.buffer, p + 46, lnome));
    const data = new Date(1980 + (giorno >> 9), ((giorno >> 5) & 15) - 1, giorno & 31, ora >> 11, (ora >> 5) & 63);
    voci.push({ nome, metodo, comp, off, data });
    p += 46 + lnome + lextra + lcomm;
  }
  const estrai = async (v) => {
    const h = new DataView(await file.slice(v.off, v.off + 30).arrayBuffer());
    const da = v.off + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const blob = file.slice(da, da + v.comp);
    if (v.metodo === 0) return new Uint8Array(await blob.arrayBuffer());
    if (v.metodo === 8 && 'DecompressionStream' in window) {
      return new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    }
    throw new Error(tr('errCompressione'));
  };
  return { voci, estrai };
}

export async function esportaZip(avanzamento = () => {}) {
  const s = await stato();
  const voci = [], indice = [];
  let i = 0;
  for (const d of s.documenti) {
    avanzamento(++i, s.documenti.length);
    const buf = await leggiFile(d.numero);
    if (!buf) continue;
    voci.push({ nome: `ScanBox/${d.cartella}/${d.file}`, dati: new Uint8Array(buf), data: new Date(d.data + 'T12:00:00') });
    indice.push({ file: `${d.cartella}/${d.file}`, numero: d.numero, data: d.data, cartella: d.cartella, titolo: d.titolo, tag: d.tag, aggiunto: d.aggiunto });
  }
  const json = new TextEncoder().encode(JSON.stringify({ versione: 1, esportato: new Date().toISOString(), prossimo: s.prossimo, cartelle: s.cartelle, documenti: indice }, null, 1));
  voci.push({ nome: 'ScanBox/scanbox-index.json', dati: json });
  return creaZip(voci);
}

/**
 * Importa uno ZIP: un backup di questa app, oppure una qualsiasi cartella di PDF zippata sul PC.
 * - sottocartelle -> cartelle dell'archivio
 * - file già nel formato AAAA-MM-GG_NNNN.pdf mantengono data e numero (se il numero è libero)
 * - gli altri PDF ricevono un nuovo numero; la data è quella del file nello ZIP
 */
export async function importaZip(file, avanzamento = () => {}) {
  const { voci, estrai } = await leggiZip(file);
  const s = await stato();
  const presenti = new Map([...s.documenti, ...s.cestino].map((d) => [d.numero, d]));
  let indice = new Map();
  const vj = voci.find((v) => /(^|\/)(scanbox-index|archivio-indice)\.json$/.test(v.nome));
  if (vj) {
    try {
      const j = JSON.parse(new TextDecoder().decode(await estrai(vj)));
      indice = new Map(j.documenti.map((d) => [d.numero, d]));
      if (j.cartelle) for (const c of j.cartelle) await creaCartella(c);
      // la numerazione riparte da dove era arrivata, anche se gli ultimi documenti erano stati eliminati
      if (j.prossimo) await inFila(() => tx('impostazioni', 'readwrite', async (t) => {
        const s = t.objectStore('impostazioni');
        await req(s.put(Math.max((await req(s.get('prossimo'))) || 1, j.prossimo), 'prossimo'));
      }));
    } catch { /* indice illeggibile: si va avanti con i soli file */ }
  }
  const pdf = voci.filter((v) => /\.pdf$/i.test(v.nome) && !/(^|\/)(__MACOSX|\.)/.test(v.nome));
  let aggiunti = 0, saltati = 0, i = 0;
  for (const v of pdf) {
    avanzamento(++i, pdf.length);
    const parti = v.nome.split('/');
    const nomeF = parti.pop();
    let cartella = parti.pop();
    if (!cartella || cartella === 'ScanBox' || cartella === 'ArchivioPDF') cartella = CARTELLA_DEFAULT;
    const m = nomeF.match(NOME_RE);
    let meta, numero;
    if (m) {
      numero = +m[2];
      const ex = presenti.get(numero);
      if (ex && ex.data === m[1]) { saltati++; continue; }   // già presente
      const info = indice.get(numero) || {};
      meta = { data: m[1], cartella: info.cartella || cartella, titolo: info.titolo || '', tag: info.tag || [], aggiunto: info.aggiunto };
    } else {
      const dd = v.data && !isNaN(v.data) ? new Date(v.data.getTime() - v.data.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : oggi();
      meta = { data: dd, cartella, titolo: nomeF.replace(/\.pdf$/i, ''), tag: [] };
    }
    try {
      const doc = await aggiungi(await estrai(v), meta, numero);
      presenti.set(doc.numero, doc);
      aggiunti++;
    } catch { saltati++; }
  }
  return { aggiunti, saltati };
}
