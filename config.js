// Zentrale Einstellungen für alle, die das Spiel öffnen.
// Pl@ntNet: Trag hier deinen API-Schlüssel ein, dann muss niemand ihn selbst eingeben.
// Wichtig: Nur auf deinem eigenen Webspace eintragen, und in deinem Pl@ntNet-Konto die Adresse des Spiels
// unter „Authorized domains“ freigeben. Dann funktioniert der Schlüssel nur auf deiner Seite.
// Variante mit eigenem Server (Schlüssel bleibt geheim): key leer lassen und server setzen, siehe ANLEITUNG.md.
window.INSEL_CONFIG = {
  plantnet: {
    key: '2b10lf9z4VwnBwxc8ty54N0Du',            // z. B. '2b10abc…'
    projekt: 'weurope', // 'weurope' = Westeuropa, 'all' = weltweit
    server: ''          // z. B. 'https://inselspiel-erkennung.deinname.workers.dev'
  }
};
