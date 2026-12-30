// Pflanzenerkennung als eigener Baustein. Das Spiel fragt nur: „Welche Art ist auf diesem Foto?“
// Welcher Dienst antwortet, steht in den Einstellungen (nur im Browser gespeichert, nie im Spielstand):
//   dienst 'aus'      – keine echte Erkennung, das Spiel zeigt die Auswahlliste
//   dienst 'plantnet' – Pl@ntNet direkt aus dem Browser mit deinem API-Schlüssel
//                       (die Adresse des Spiels muss im Pl@ntNet-Konto freigegeben sein)
//   server gesetzt    – später: ein eigener Schulserver, der den Schlüssel verwahrt und
//                       Anfragen an Pl@ntNet weiterreicht (gleiche Antwort, kein Schlüssel im Browser)
window.Erkennung = (() => {
  const SPEICHER = 'inselspiel-erkennung';
  const API = 'https://my-api.plantnet.org/v2';
  // Zentral hinterlegt (config.js auf dem eigenen Webspace): gilt für alle, niemand muss etwas eintragen
  const zentral = (window.INSEL_CONFIG && window.INSEL_CONFIG.plantnet) || {};
  const zentralAktiv = !!(zentral.key || zentral.server);
  let cfg = { dienst: zentralAktiv ? 'plantnet' : 'aus', key: '', projekt: zentral.projekt || 'weurope', server: zentral.server || '' };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(SPEICHER) || '{}')); } catch (e) { /* kein Speicher */ }
  const schluessel = () => cfg.key || zentral.key || '';

  const speichere = neu => { Object.assign(cfg, neu); try { localStorage.setItem(SPEICHER, JSON.stringify(cfg)); } catch (e) { /* kein Speicher */ } };
  const aktiv = () => cfg.dienst === 'plantnet' && (!!schluessel() || !!cfg.server);
  // Läuft das Spiel auf claude.ai? Dort blockiert der Browser Verbindungen zu fremden Servern.
  const aufClaude = () => /claude\.ai$|claudeusercontent\.com$|claude\.site$/.test(location.hostname);
  const url = (pfad, params = {}) => {
    const basis = cfg.server ? cfg.server.replace(/\/$/, '') : API;
    const q = new URLSearchParams({ lang: 'de', ...params });
    if (!cfg.server) q.set('api-key', schluessel());
    return `${basis}${pfad}?${q}`;
  };

  // Foto verkleinern und neu speichern: kleinere Datei, und dabei fallen Metadaten wie der Aufnahmeort weg
  async function vorbereiten(datei) {
    const bild = await createImageBitmap(datei);
    const s = Math.min(1, 1600 / Math.max(bild.width, bild.height));
    const c = document.createElement('canvas'); c.width = Math.round(bild.width * s); c.height = Math.round(bild.height * s);
    c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
  }

  // Fehler in verständliche Gründe übersetzen
  function fehler(status, text) {
    if (status === 0) return { ok: false, grund: 'blockiert', text: aufClaude()
      ? 'Hier auf claude.ai blockiert der Browser jede Verbindung zu Pl@ntNet. Die Erkennung funktioniert, sobald das Spiel auf eigenem Webspace liegt.'
      : `Keine Verbindung zu Pl@ntNet. Ist diese Adresse in deinem Pl@ntNet-Konto freigegeben? ${location.origin}` };
    if (status === 401 || status === 403) return { ok: false, grund: 'schluessel', text: 'Pl@ntNet lehnt den Schlüssel ab. Prüfe den API-Schlüssel und die freigegebenen Adressen in deinem Konto.' };
    if (status === 404) return { ok: false, grund: 'nichts', text: 'Pl@ntNet hat auf dem Foto keine Pflanze erkannt. Versuch es näher dran, mit einem Blatt oder einer Blüte im Mittelpunkt.' };
    if (status === 429) return { ok: false, grund: 'kontingent', text: 'Für heute sind alle kostenlosen Erkennungen aufgebraucht (500 pro Tag). Um 1 Uhr nachts (im Sommer um 2 Uhr) geht es wieder.' };
    return { ok: false, grund: 'fehler', text: `Pl@ntNet antwortet mit einem Fehler (${status}). ${text || ''}`.trim() };
  }

  // organ: 'auto', 'leaf', 'flower', 'fruit' oder 'bark'
  async function bestimme(datei, organ = 'auto') {
    let blob;
    try { blob = await vorbereiten(datei); } catch (e) { return { ok: false, grund: 'foto', text: 'Das Foto ließ sich nicht öffnen.' }; }
    const form = new FormData(); form.append('images', blob, 'pflanze.jpg'); form.append('organs', organ);
    let r;
    try { r = await fetch(url(`/identify/${cfg.projekt || 'all'}`, { 'nb-results': 5, 'include-related-images': 'false' }), { method: 'POST', body: form }); }
    catch (e) { return fehler(0); }
    if (!r.ok) { let t = ''; try { t = (await r.json()).message || ''; } catch (e) { /* leer */ } return fehler(r.status, t); }
    const d = await r.json();
    const treffer = (d.results || []).map(x => ({
      lat: x.species.scientificNameWithoutAuthor,
      gattung: (x.species.genus && x.species.genus.scientificNameWithoutAuthor) || x.species.scientificNameWithoutAuthor.split(' ')[0],
      familie: x.species.family && x.species.family.scientificNameWithoutAuthor,
      name: (x.species.commonNames || [])[0] || '',
      score: x.score
    }));
    return { ok: true, treffer, rest: d.remainingIdentificationRequests };
  }

  // Verbindung prüfen, ohne vom Tageskontingent etwas zu verbrauchen (die Projektliste zählt nicht)
  async function teste() {
    if (!schluessel() && !cfg.server) return { ok: false, text: 'Trag zuerst deinen API-Schlüssel ein.' };
    let r;
    try { r = await fetch(url('/projects')); } catch (e) { return fehler(0); }
    if (!r.ok) return fehler(r.status);
    return { ok: true, text: 'Verbindung klappt: Pl@ntNet antwortet.' };
  }

  return { get cfg() { return { ...cfg }; }, zentral: zentralAktiv, speichere, aktiv, aufClaude, bestimme, teste };
})();
