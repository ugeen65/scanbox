// ScanBox — SPDX-License-Identifier: GPL-3.0-or-later
// Testi dell'interfaccia. Lingua scelta in automatico da quella del telefono/browser.
// Per aggiungere una lingua: copia il blocco "en", traducilo e aggiungilo qui sotto.

const TESTI = {
  it: {
    nomeApp: 'ScanBox',
    cartellaDefault: 'Da smistare',
    mesi: 'gen feb mar apr mag giu lug ago set ott nov dic',
    // barra laterale
    tutti: 'Tutti i documenti', cartelle: 'Cartelle', tag: 'Tag', nuovaCartellaTitolo: 'Nuova cartella',
    rinominaElimina: 'Rinomina o elimina', cestino: 'Cestino', backupVoce: 'Backup e trasferimento',
    maiBackup: 'Non hai ancora fatto un backup', backupGiorni: 'Ultimo backup {n} giorni fa',
    menuTitolo: 'Cartelle e tag', aggiungiTitolo: 'Aggiungi documenti',
    cerca: 'Cerca titolo, tag, data, numero…',
    // prompt
    chiediNuovaCartella: 'Nome della nuova cartella:',
    chiediRinominaCartella: 'Rinomina “{nome}”.\nLascia vuoto per eliminarla (solo se è vuota).',
    confermaEliminaCartella: 'Eliminare la cartella “{nome}”?',
    cartellaEliminata: 'Cartella eliminata', cartellaRinominata: 'Cartella rinominata',
    chiediRinominaTag: 'Rinomina il tag “{nome}” in tutti i documenti.\nLascia vuoto per toglierlo da tutti.',
    confermaTogliTag: 'Togliere il tag “{nome}” da tutti i documenti?',
    // elenco
    togliFiltro: 'Togli filtro', svuotaCestino: 'Svuota cestino',
    nessunRisultato: 'Nessun documento corrisponde.',
    archivioVuoto: 'L’archivio è vuoto.\nPremi ＋ per aggiungere il primo documento.',
    unDocumento: '1 documento', nDocumenti: '{n} documenti', nDiTot: '{n} di {tot} documenti',
    nCestino: '{n} nel cestino', nDiTotCestino: '{n} di {tot} nel cestino',
    numero: 'n. {n}',
    // dettaglio
    seleziona: 'Seleziona un documento<br>oppure premi ＋ per archiviarne uno nuovo.',
    indietro: '‹ Elenco', dettagli: 'Dettagli', senzaTitolo: 'Senza titolo',
    file: 'File', data: 'Data', cartella: 'Cartella', titolo: 'Titolo',
    archiviatoIl: 'archiviato il {data}', nelCestinoDal: 'nel cestino dal {data}',
    condividi: 'Condividi / Salva…', elimina: 'Elimina', ripristina: 'Ripristina', eliminaSempre: 'Elimina per sempre',
    riduci: 'Riduci', adatta: 'Adatta alla larghezza', ingrandisci: 'Ingrandisci', ruota: 'Ruota visualizzazione',
    fileMancante: 'File mancante', nonApribile: 'Impossibile aprire il PDF: {err}',
    attendiFile: 'Un attimo, il file si sta ancora caricando',
    salvato: 'Salvato', dataCambiata: 'Data cambiata: nome del file aggiornato', spostatoIn: 'Spostato in “{nome}”',
    nuovaCartellaOpzione: 'Nuova cartella…', spostaIn: 'Sposta in un’altra cartella', scorriSposta: 'Sposta', scorriElimina: 'Elimina', scorriRipristina: 'Ripristina', nuova: 'Nuova',
    confermaCestino: 'Spostare “{nome}” nel cestino?', spostatoCestino: 'Spostato nel cestino',
    ripristinato: 'Documento ripristinato',
    confermaEliminaSempre: 'Eliminare per sempre “{nome}”? Non si potrà recuperare.', eliminato: 'Eliminato',
    confermaSvuota: 'Eliminare per sempre {n} documenti dal cestino?', cestinoSvuotato: 'Cestino svuotato',
    aggiungiTag: 'aggiungi tag…', togli: 'Togli',
    // nuovo documento
    archiviaTitolo: 'Archivia documenti',
    fotografa: 'Fotografa pagina', fotografaSotto: 'una pagina per scatto',
    scegli: 'Scegli PDF o foto', scegliSotto: 'da File o da Foto',
    migliora: 'Migliora le foto (bianco e nero, più contrasto)',
    esempioTitolo: 'es. Bolletta luce novembre',
    annulla: 'Annulla', archivia: 'Archivia', archiviaN: 'Archivia {n}',
    pagina: 'Pagina {n}', unPdf: '1 PDF', nPdf: '{n} PDF', unaFoto: '1 foto → 1 PDF', nFoto: '{n} foto → 1 PDF',
    prossimoNumero: 'n. {n}', suggerimentoFoto: 'Fotografa le pagine una alla volta',
    salvoN: 'Salvo {n}…', preparoFoto: 'Preparo le foto…',
    documentiArchiviati: 'Documenti archiviati', archiviatoCome: 'Archiviato come {file}',
    fotoNonLeggibile: 'Foto non leggibile: {nome}', conversioneFallita: 'Conversione foto non riuscita',
    rilascia: 'Rilascia i PDF per archiviarli',
    // backup
    backupTitolo: 'Backup e trasferimento',
    backupSpiega: 'I documenti sono salvati <b>solo in questo dispositivo</b>, dentro l’app. Fai un backup ogni tanto: crea uno ZIP con le cartelle e i PDF già rinominati, da salvare in File, iCloud Drive o da mandare al PC.',
    backupCrea: 'Crea backup ZIP', backupSalva: 'Salva / condividi lo ZIP…',
    importaSpiega: 'Ripristina un backup, oppure importa uno ZIP di PDF fatto sul PC (le sottocartelle diventano cartelle; i documenti già presenti vengono saltati).',
    importaZip: 'Importa ZIP…', chiudi: 'Chiudi',
    backupInfo: '{n} documenti, {dim}', spazioLibero: ' · spazio libero per l’app: {dim}',
    ultimoBackup: 'Ultimo backup: {data}.', nessunBackup: 'Nessun backup ancora.',
    preparoN: 'Preparo {i}/{n}…', zipPronto: 'Pronto: {nome} ({dim}). Tocca “Salva / condividi” e scegli “Salva in File”.',
    backupSalvato: 'Backup salvato.', backupNomeCondividi: 'Backup ScanBox',
    letturaZip: 'Lettura dello ZIP…', importoN: 'Importo {i}/{n}…',
    importati: 'Importati {n} documenti', saltati: ', {n} saltati (già presenti o non validi).',
    erroreApertura: 'Errore nell’apertura dell’archivio: {err}',
    // errori dall'archivio
    errNonPdf: 'Il file non sembra un PDF', errNonTrovato: 'Documento non trovato',
    errCartellaNonValida: 'Nome cartella non valido', errDataNonValida: 'Data non valida',
    errCartellaEsiste: 'Esiste già una cartella con quel nome', errCartellaDefault: 'Questa cartella non si può eliminare',
    errCartellaPiena: 'La cartella non è vuota', errNonZip: 'Non è un file ZIP valido',
    errCompressione: 'Compressione ZIP non supportata', errJpeg: 'Immagine non JPEG valida',
  },
  en: {
    nomeApp: 'ScanBox',
    cartellaDefault: 'Inbox',
    mesi: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
    tutti: 'All documents', cartelle: 'Folders', tag: 'Tags', nuovaCartellaTitolo: 'New folder',
    rinominaElimina: 'Rename or delete', cestino: 'Trash', backupVoce: 'Backup & transfer',
    maiBackup: 'You haven’t made a backup yet', backupGiorni: 'Last backup {n} days ago',
    menuTitolo: 'Folders and tags', aggiungiTitolo: 'Add documents',
    cerca: 'Search title, tag, date, number…',
    chiediNuovaCartella: 'Name of the new folder:',
    chiediRinominaCartella: 'Rename “{nome}”.\nLeave empty to delete it (only if empty).',
    confermaEliminaCartella: 'Delete the folder “{nome}”?',
    cartellaEliminata: 'Folder deleted', cartellaRinominata: 'Folder renamed',
    chiediRinominaTag: 'Rename the tag “{nome}” in all documents.\nLeave empty to remove it everywhere.',
    confermaTogliTag: 'Remove the tag “{nome}” from all documents?',
    togliFiltro: 'Remove filter', svuotaCestino: 'Empty trash',
    nessunRisultato: 'No matching documents.',
    archivioVuoto: 'The archive is empty.\nTap ＋ to add your first document.',
    unDocumento: '1 document', nDocumenti: '{n} documents', nDiTot: '{n} of {tot} documents',
    nCestino: '{n} in trash', nDiTotCestino: '{n} of {tot} in trash',
    numero: 'no. {n}',
    seleziona: 'Select a document<br>or tap ＋ to archive a new one.',
    indietro: '‹ List', dettagli: 'Details', senzaTitolo: 'Untitled',
    file: 'File', data: 'Date', cartella: 'Folder', titolo: 'Title',
    archiviatoIl: 'archived on {data}', nelCestinoDal: 'in trash since {data}',
    condividi: 'Share / Save…', elimina: 'Delete', ripristina: 'Restore', eliminaSempre: 'Delete forever',
    riduci: 'Zoom out', adatta: 'Fit width', ingrandisci: 'Zoom in', ruota: 'Rotate view',
    fileMancante: 'File missing', nonApribile: 'Cannot open the PDF: {err}',
    attendiFile: 'One moment, the file is still loading',
    salvato: 'Saved', dataCambiata: 'Date changed: file name updated', spostatoIn: 'Moved to “{nome}”',
    nuovaCartellaOpzione: 'New folder…', spostaIn: 'Move to another folder', scorriSposta: 'Move', scorriElimina: 'Delete', scorriRipristina: 'Restore', nuova: 'New',
    confermaCestino: 'Move “{nome}” to the trash?', spostatoCestino: 'Moved to trash',
    ripristinato: 'Document restored',
    confermaEliminaSempre: 'Delete “{nome}” forever? It cannot be recovered.', eliminato: 'Deleted',
    confermaSvuota: 'Permanently delete {n} documents from the trash?', cestinoSvuotato: 'Trash emptied',
    aggiungiTag: 'add tag…', togli: 'Remove',
    archiviaTitolo: 'Archive documents',
    fotografa: 'Photograph page', fotografaSotto: 'one page per shot',
    scegli: 'Choose PDF or photos', scegliSotto: 'from Files or Photos',
    migliora: 'Enhance photos (black & white, more contrast)',
    esempioTitolo: 'e.g. Electricity bill November',
    annulla: 'Cancel', archivia: 'Archive', archiviaN: 'Archive {n}',
    pagina: 'Page {n}', unPdf: '1 PDF', nPdf: '{n} PDFs', unaFoto: '1 photo → 1 PDF', nFoto: '{n} photos → 1 PDF',
    prossimoNumero: 'no. {n}', suggerimentoFoto: 'Photograph the pages one at a time',
    salvoN: 'Saving {n}…', preparoFoto: 'Preparing photos…',
    documentiArchiviati: 'Documents archived', archiviatoCome: 'Archived as {file}',
    fotoNonLeggibile: 'Cannot read photo: {nome}', conversioneFallita: 'Photo conversion failed',
    rilascia: 'Drop PDFs to archive them',
    backupTitolo: 'Backup & transfer',
    backupSpiega: 'Your documents are stored <b>only on this device</b>, inside the app. Make a backup now and then: it creates a ZIP with folders and already-renamed PDFs, to save in Files, iCloud Drive or send to your computer.',
    backupCrea: 'Create ZIP backup', backupSalva: 'Save / share the ZIP…',
    importaSpiega: 'Restore a backup, or import a ZIP of PDFs made on a computer (subfolders become folders; documents already present are skipped).',
    importaZip: 'Import ZIP…', chiudi: 'Close',
    backupInfo: '{n} documents, {dim}', spazioLibero: ' · free space for the app: {dim}',
    ultimoBackup: 'Last backup: {data}.', nessunBackup: 'No backup yet.',
    preparoN: 'Preparing {i}/{n}…', zipPronto: 'Ready: {nome} ({dim}). Tap “Save / share” and choose “Save to Files”.',
    backupSalvato: 'Backup saved.', backupNomeCondividi: 'ScanBox backup',
    letturaZip: 'Reading the ZIP…', importoN: 'Importing {i}/{n}…',
    importati: 'Imported {n} documents', saltati: ', {n} skipped (already present or invalid).',
    erroreApertura: 'Error opening the archive: {err}',
    errNonPdf: 'This file does not look like a PDF', errNonTrovato: 'Document not found',
    errCartellaNonValida: 'Invalid folder name', errDataNonValida: 'Invalid date',
    errCartellaEsiste: 'A folder with that name already exists', errCartellaDefault: 'This folder cannot be deleted',
    errCartellaPiena: 'The folder is not empty', errNonZip: 'Not a valid ZIP file',
    errCompressione: 'Unsupported ZIP compression', errJpeg: 'Invalid JPEG image',
  },
};

export const lingua = (navigator.languages || [navigator.language || 'it'])
  .map((l) => l.slice(0, 2).toLowerCase()).find((l) => TESTI[l]) || 'en';

export function t(chiave, valori = {}) {
  const s = TESTI[lingua][chiave] ?? TESTI.it[chiave] ?? chiave;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in valori ? valori[k] : `{${k}}`));
}

/** Traduce gli elementi della pagina con data-t (testo), data-t-html, data-t-ph (placeholder), data-t-title. */
export function traduciPagina(radice = document) {
  document.documentElement.lang = lingua;
  for (const e of radice.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of radice.querySelectorAll('[data-t-html]')) e.innerHTML = t(e.dataset.tHtml);
  for (const e of radice.querySelectorAll('[data-t-ph]')) e.placeholder = t(e.dataset.tPh);
  for (const e of radice.querySelectorAll('[data-t-title]')) e.title = t(e.dataset.tTitle);
}
