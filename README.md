<p align="center"><img src="icona.svg" width="96" alt="ScanBox"></p>

<h1 align="center">ScanBox</h1>

<p align="center">
  <b>Scan, name and archive your paper documents on iPhone. No server, no account, no tracking.</b><br>
  <b>Scansiona, rinomina e archivia i tuoi documenti cartacei sull'iPhone. Niente server, niente account.</b>
</p>

<p align="center">
  <a href="https://ugeen65.github.io/scanbox/"><b>▶ Open the app / Apri l'app</b></a> ·
  <a href="#english">English</a> · <a href="#italiano">Italiano</a> ·
  License: GPL-3.0
</p>

<p align="center"><img src="docs/screenshot-iphone.png" alt="ScanBox on iPhone" width="820"></p>

---

## English

ScanBox is a small, free document archive inspired by apps like *PDF Archiver*.
It is a web app that you install on the iPhone Home Screen. It works offline, and
**your documents never leave your device**.

### Features

- **Automatic file names**: every document is named after its date plus a progressive
  number that is never reused, e.g. `2026-11-21_0002.pdf`.
- **Folders and tags**, with search by title, tag, date or number.
- **Swipe** a document in the list: right to move it to a folder (or create a new one), left to delete it.
- **Photograph pages** one at a time: they become a single PDF. The *Enhance* option
  turns the photo into a clean black & white page, like a photocopy.
- **Scan with Apple Preview** (iOS 26) or the Files/Notes scanner, then pick the PDF in ScanBox (＋ → *Preview scan*): the app explains the steps.
- **Share / Save**: send a PDF by mail or messages, or save it to Files, already correctly named.
- **Trash**: deleted documents can be restored until you empty it.
- **ZIP backup** with folders and renamed PDFs, plus a small index with titles and tags.
  You can also import a ZIP of PDFs prepared on a computer: subfolders become folders.
- Works on desktop browsers too (Firefox, Chrome, Safari), with drag & drop.
- Italian and English, chosen automatically from the device language.

### Install on iPhone

1. Open **https://ugeen65.github.io/scanbox/** in your browser (Safari, Firefox, Chrome, Edge…).
2. Tap **Share → Add to Home Screen** (in Firefox and Chrome the Share button is in the menu or address bar).
3. Always open ScanBox **from the Home Screen icon**.

> **Important.** The app opened from the icon and the same page opened in the browser keep
> separate archives. If you remove the icon from the Home Screen, iOS deletes its data
> too. Make a backup (☰ → *Backup & transfer*) and keep the ZIP in iCloud Drive.
> ScanBox reminds you if your last backup is older than 30 days.

**Restore**: reinstall the app from the same address, then ☰ → *Backup & transfer* →
*Import ZIP…*. Documents that are already present are skipped.

### Privacy

ScanBox has no server and no analytics. Documents are stored in the browser's IndexedDB
on your device. The website only delivers the app code; after the first visit it also works
offline.

### Self-hosting

Everything is static: put the files on any HTTPS web server (GitHub Pages, Codeberg
Pages, your own server). There is no build step and no dependency to install.
When you change the code, bump the cache name in `sw.js` (`scanbox-v1` → `scanbox-v2`)
so that installed apps pick up the new version.

### Project structure

| File | What it does |
|---|---|
| `index.html` | layout and styles |
| `app.js` | user interface |
| `db.js` | local archive (IndexedDB), photos → PDF, ZIP backup and import |
| `testi.js` | translations (add a language by copying the `en` block) |
| `sw.js` | offline support |
| `pdfjs/` | [Mozilla pdf.js](https://mozilla.github.io/pdf.js/) 4.10, Apache-2.0 |

The code is written in plain JavaScript with no framework. Identifiers and comments are
in Italian; contributions in English are welcome.

### Contributing

Issues and pull requests are welcome. Ideas on the roadmap:
OCR to search the text of scans, automatic page cropping and perspective correction,
more languages.

---

## Italiano

ScanBox è un piccolo archivio di documenti, gratuito, ispirato ad app come *PDF Archiver*.
È una web app che si installa nella schermata Home dell'iPhone. Funziona anche senza
Internet e **i tuoi documenti non escono mai dal telefono**.

### Cosa fa

- **Nomi automatici**: ogni documento prende come nome la sua data più un numero
  progressivo che non si ripete mai, per esempio `2026-11-21_0002.pdf`.
- **Cartelle e tag**, con ricerca per titolo, tag, data o numero.
- **Scorri** un documento nell'elenco: verso destra per spostarlo in una cartella (o crearne una nuova), verso sinistra per eliminarlo.
- **Fotografi le pagine** una alla volta e diventano un unico PDF. L'opzione *Migliora*
  rende la foto una pagina pulita in bianco e nero, come una fotocopia.
- **Scansioni con Anteprima** (iOS 26) o con lo scanner di File/Note, poi scegli il PDF in ScanBox (＋ → *Scansione di Anteprima*): l'app ti spiega i passi.
- **Condividi / Salva**: mandi il PDF per mail o messaggio, o lo salvi in File, già col nome giusto.
- **Cestino**: i documenti eliminati si recuperano finché non lo svuoti.
- **Backup in ZIP** con le cartelle e i PDF rinominati, più un indice con titoli e tag.
  Puoi anche importare uno ZIP di PDF preparato sul PC: le sottocartelle diventano cartelle.
- Funziona anche nel browser del computer (Firefox, Chrome, Safari), con il trascinamento dei file.
- In italiano e in inglese, secondo la lingua del dispositivo.

### Installazione sull'iPhone

1. Apri **https://ugeen65.github.io/scanbox/** nel tuo browser (Firefox, Chrome, Safari, Edge…).
2. Tocca **Condividi → Aggiungi alla schermata Home** (in Firefox e Chrome il pulsante Condividi è nel menu o nella barra dell'indirizzo).
3. Apri ScanBox **sempre dall'icona**.

> **Importante.** L'app aperta dall'icona e la stessa pagina aperta nel browser hanno
> archivi separati. Se elimini l'icona dalla schermata Home, iOS cancella anche i suoi dati.
> Fai il backup (☰ → *Backup e trasferimento*) e tieni lo ZIP in iCloud Drive.
> ScanBox te lo ricorda se l'ultimo backup ha più di 30 giorni.

**Ripristino**: reinstalla l'app dallo stesso indirizzo, poi ☰ → *Backup e trasferimento*
→ *Importa ZIP…*. I documenti già presenti vengono saltati.

### Privacy

ScanBox non ha server né statistiche. I documenti stanno nell'IndexedDB del browser,
sul tuo dispositivo. Il sito fornisce solo il codice dell'app; dopo la prima apertura
funziona anche offline.

### Ospitarla altrove

È tutto statico: basta mettere i file su un qualsiasi server web HTTPS (GitHub Pages,
Codeberg Pages, un tuo server). Non c'è nulla da compilare né da installare.
Quando modifichi il codice, cambia il nome della cache in `sw.js`
(`scanbox-v1` → `scanbox-v2`) perché le app installate prendano la nuova versione.

### Contribuire

Segnalazioni e proposte di modifica sono benvenute. Idee per il futuro:
OCR per cercare nel testo delle scansioni, ritaglio automatico della pagina,
altre lingue.

---

## License / Licenza

ScanBox — Copyright © 2026 ugeen65

This program is free software: you can redistribute it and/or modify it under the terms of
the GNU General Public License as published by the Free Software Foundation, either
version 3 of the License, or (at your option) any later version. See [LICENSE](LICENSE).

Questo programma è software libero, distribuito secondo la GNU General Public License
versione 3 o successiva. Vedi [LICENSE](LICENSE).

The `pdfjs/` folder contains Mozilla pdf.js, distributed under the Apache License 2.0
(see [pdfjs/LICENSE](pdfjs/LICENSE)).
