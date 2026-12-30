// Spieldaten für den Inselspiel-Prototyp.
// Alle Werte sind Platzhalter fürs Balancing: hier ändern, nicht im Code.
// (JS statt JSON, damit die Seite auch per Doppelklick ohne Server läuft.)
window.DATA = {
  soils: ['Loser Boden', 'Bewachsener Boden', 'Humusboden', 'Reifer Boden'],
  soilXP: [0, 8, 25, 60],                 // Bodenpunkte ab denen eine Stufe erreicht ist
  soilCol: ['#a98b5f', '#8fa652', '#5f8b37', '#44702c'],
  sand: '#e4cf9c',

  res: {
    holz:      { n: 'Holz',      c: '#a0703c' },
    gras:      { n: 'Gras',      c: '#b9cc5a' },
    nahrung:   { n: 'Nahrung',   c: '#e8833a' },
    fasern:    { n: 'Fasern',    c: '#cdb57c' },
    heilstoff: { n: 'Heilstoff', c: '#4fb38a' },
    schilf:    { n: 'Schilf',    c: '#d8bf63' },
    steine:    { n: 'Steine',    c: '#9aa0a6' },
    lehm:      { n: 'Lehm',      c: '#b0703f' },
    erz:       { n: 'Erz',       c: '#8a4a3a' },
    fisch:     { n: 'Fisch',     c: '#7fb0c8' },
    gerste:    { n: 'Gerste',    c: '#e0c46c' },
    hopfen:    { n: 'Hopfen',    c: '#9cc25a' },
    bier:      { n: 'Bier',      c: '#c98a2a' },
    samen:     { n: 'Samen',     c: '#7a5a32' },
    harz:      { n: 'Harz',      c: '#d99a2b' },
    segeltuch: { n: 'Segeltuch', c: '#efe6cf' }
  },
  // Wofür die Rohstoffe aus Pflanzen gut sind (Herbarium: „Was brauche ich?“). Gebäude, die sie kosten, ergänzt das Spiel selbst.
  resUse: {
    holz: 'Balken und Bretter für fast alle Gebäude. Manche Bauten brauchen eine bestimmte Holzart.',
    gras: 'Stroh für Dächer und Matten.',
    nahrung: 'Essen für dich und die Siedler.',
    fasern: 'Seile, Stoffe und Kleidung. Aus Leinfasern wird Segeltuch.',
    heilstoff: 'Medizin und Tees: hält die Siedler gesund.',
    schilf: 'Dächer und Wände für feste Häuser.',
    harz: 'Wird zu Pech gekocht und dichtet Boote ab.',
    gerste: 'Getreide zum Bierbrauen.',
    hopfen: 'Gibt dem Bier seinen Geschmack und macht es haltbar.',
    samen: 'Zum Anpflanzen auf der Insel.'
  },
  // Holz wird nach Baumart geführt (siehe wood in species). Kosten wie 'holz:eiche' verlangen Holz genau dieser Art.

  // Vorkommen in der Landschaft: Feld antippen oder hinlaufen und sammeln. Danach braucht das Vorkommen Zeit (cd, Spielsekunden).
  deposits: {
    lehm:  { n: 'Lehmgrube',  act: 'Lehm stechen', res: 'lehm',  amount: [2, 3], cd: 45, desc: 'Fetter Lehm am Ufer. Baustoff für Fachwerk und die Brauerei.' },
    erz:   { n: 'Erzader',    act: 'Erz abbauen',  res: 'erz',   amount: [1, 2], cd: 60, desc: 'Rostrote Adern im Gestein. Die Schmiede macht daraus Werkzeug.' },
    fisch: { n: 'Fischgrund', act: 'Angeln',       res: 'fisch', amount: [1, 3], cd: 40, desc: 'Hier stehen Fische. Fisch ist Nahrung und bringt Abwechslung auf den Tisch.' }
  },

  // Klima: jedes Feld liegt in einer Klimazone (aus der Lage), dazu wechselt das Wetter.
  // Arten mögen eine Zone (likes, ×clim.like) oder meiden sie (hates, ×clim.hate). Siehe species.
  climate: {
    sonnig:   { n: 'sonnig',   desc: 'Warmer Südhang, viel Licht.' },
    schattig: { n: 'schattig', desc: 'Kühler Nordhang hinter dem Berg.' },
    windig:   { n: 'windig',   desc: 'Salziger Wind an der Küste und auf den Höhen.' },
    feucht:   { n: 'feucht',   desc: 'Mildes, feuchtes Talklima am Wasser.' },
    mild:     { n: 'mild',     desc: 'Ausgeglichen, ohne Extreme.' }
  },
  clim: { like: 1.2, hate: 0.65 },
  // Klimavorlieben je Art; dry = übersteht Trockenheit ohne Einbußen
  climPref: {
    weissklee:   { likes: 'mild' },
    loewenzahn:  { likes: 'sonnig', dry: true },
    knaeuelgras: { likes: 'windig', dry: true },
    schafgarbe:  { likes: 'sonnig', hates: 'feucht', dry: true },
    kamille:     { likes: 'sonnig', hates: 'schattig', dry: true },
    brennnessel: { likes: 'schattig', hates: 'sonnig' },
    birke:       { likes: 'sonnig', dry: true },
    lein:        { likes: 'sonnig', hates: 'windig' },
    holunder:    { likes: 'schattig' },
    schilf:      { likes: 'feucht', hates: 'schattig' },
    kiefer:      { likes: 'windig', dry: true },
    eiche:       { likes: 'mild', hates: 'windig' },
    maedesuess:  { likes: 'feucht', hates: 'sonnig' },
    weide:       { likes: 'feucht', hates: 'windig' },
    hopfen:      { likes: 'sonnig', hates: 'windig' },
    gerste:      { likes: 'sonnig', hates: 'feucht' }
  },
  // Tageszeit: ein Spieltag dauert len Spielsekunden (7200 = 2 Stunden, eine Spielstunde = 5 Minuten).
  // Ein Spieljahr hat 365 Spieltage und dauert damit etwa einen echten Monat, jede Jahreszeit gut eine Woche.
  // startDay: Tag im Jahr, an dem ein neues Spiel beginnt (59 = 1. März, Frühlingsanfang).
  // Was man draußen scannen kann, hängt weiter von der echten Natur ab, nicht vom Spieljahr.
  // Nacht: dunkel von nightFrom bis nightTo, Dämmerung jeweils dusk Stunden davor bzw. danach.
  // Schlafenszeit der Siedler: sleep [von, bis]; Nachteulen (owl) bleiben länger auf und schlafen länger.
  clock: { len: 7200, start: 7, startDay: 59, nightFrom: 22.5, nightTo: 4, dusk: 2, sleep: [23, 4.5], owlSleep: [1, 6.5] },

  // Wetter: wechselt nach dur Spielsekunden (300 = eine Spielstunde, 7200 = ein Spieltag).
  // w = Wahrscheinlichkeit je Jahreszeit: Sommer warm und trocken mit Dürreperioden, Herbst stürmisch, Winter Regen und Schnee.
  // Weil Dürre und Schnee lange dauern, sind ihre Gewichte klein: Im Sommer ist es etwa ein Drittel der Zeit dürr, im Winter schneit es gut die Hälfte der Zeit.
  // grow = Faktor aufs Wachstum, Sonderregeln in game.js (wxF)
  weather: {
    sonne:   { n: 'Sonnig',      grow: 1,    dur: [900, 2400],   w: { Frühling: 4,   Sommer: 5,   Herbst: 3,   Winter: 1.5 } },
    regen:   { n: 'Regen',       grow: 1.25, dur: [450, 1500],   w: { Frühling: 4,   Sommer: 1.2, Herbst: 4,   Winter: 3 } },
    trocken: { n: 'Dürre',       grow: 0.6,  dur: [3600, 10800], w: { Frühling: 0.1, Sommer: 0.8, Herbst: 0.15, Winter: 0 }, desc: 'Eine Dürreperiode beginnt. Nur feuchte Lagen und trockenheitsfeste Arten wachsen normal.' },
    sturm:   { n: 'Sturm',       grow: 0.8,  dur: [225, 450],    w: { Frühling: 0.6, Sommer: 0.5, Herbst: 2,   Winter: 1.2 }, desc: 'Auf windigen Feldern halbes Wachstum. Alle suchen Schutz in den Häusern.' },
    schnee:  { n: 'Schnee',      grow: 0.35, dur: [1200, 5400],  w: { Frühling: 0.15, Sommer: 0,  Herbst: 0.25, Winter: 2 }, desc: 'Pflanzen wachsen kaum. Die Siedler bleiben lieber am Ofen.' }
  },

  // Platzbedarf je Wuchsform: ein Feld hat 4 Plätze. Kräuter teilen sich ein Feld, ein Baum braucht es ganz.
  space: { herb: 1, grass: 1, reed: 2, climber: 2, shrub: 2, tree: 4 },
  slots: 4,

  habitats: { wiese: 'Wiese', hecke: 'Hecke', wald: 'Wald', feucht: 'Feuchtgebiet' },

  // Bodentypen: fest durch die Lage auf der Insel. Die Bodenstufe (Sukzession) entwickelt sich darauf.
  // improve = wie schnell sich die Bodenstufe verbessert, green = wie stark der Boden mit der Stufe ergrünt
  ground: {
    lehm:    { n: 'Lehmboden', desc: 'Fruchtbar und schwer. Gut für Eiche, Lein und Holunder.', bare: '#8f6b47', green: 1, improve: 1, walk: 1 },
    sandig:  { n: 'Sandboden', desc: 'Trocken und nährstoffarm. Pioniere, Birke und Kiefer kommen gut zurecht.', bare: '#c2a676', green: 0.8, improve: 0.7, walk: 0.9 },
    aue:     { n: 'Auenboden', desc: 'Feucht und nährstoffreich am Fluss. Hopfen, Weide und Mädesüß gedeihen hier besonders.', bare: '#6b5a3c', green: 1.05, improve: 1.3, walk: 0.9 },
    moor:    { n: 'Moorboden', desc: 'Nass und torfig. Hier wächst Schilf, Brennnesseln lieben es feucht.', bare: '#4d4532', green: 0.85, improve: 1.2, walk: 0.6 },
    geroell: { n: 'Geröll', desc: 'Steiniger Berghang. Nur zähe Arten wachsen, der Boden entwickelt sich langsam.', bare: '#9a948a', green: 0.55, improve: 0.4, walk: 0.6 },
    fels:    { n: 'Fels', desc: 'Nackter Fels am Gipfel. Hier wächst nichts, aber du kannst Steine brechen.', bare: '#8b8781', green: 0, improve: 0, walk: 0.45 },
    gipfel:  { n: 'Steilwand', desc: 'Senkrechte Felswände am Gipfel und am Grat. Hier kommt niemand hinüber.', bare: '#76716b', green: 0, improve: 0, walk: 0 }
  },

  // Standort: wie gut jede Art auf jedem Bodentyp gedeiht. Der Faktor wirkt auf Wachstum UND Ertrag
  // (0 = wächst dort nicht, 1 = normal, 1,4 = Lieblingsstandort).
  fit: {
    weissklee:   { lehm: 1,   sandig: 0.8, aue: 1,   moor: 0.5, geroell: 0.4 },
    loewenzahn:  { lehm: 1,   sandig: 0.8, aue: 1.1, moor: 0.6, geroell: 0.6 },
    knaeuelgras: { lehm: 1,   sandig: 1,   aue: 1,   moor: 0.6, geroell: 0.7 },
    schafgarbe:  { lehm: 0.8, sandig: 1.2, aue: 0.6, moor: 0,   geroell: 1.2 },
    kamille:     { lehm: 1.1, sandig: 0.9, aue: 0.7, moor: 0,   geroell: 0.5 },
    brennnessel: { lehm: 1,   sandig: 0.4, aue: 1.3, moor: 1.2, geroell: 0 },
    birke:       { lehm: 0.8, sandig: 1.1, aue: 0.9, moor: 1,   geroell: 0.7 },
    lein:        { lehm: 1.2, sandig: 0.5, aue: 0.9, moor: 0,   geroell: 0 },
    holunder:    { lehm: 1,   sandig: 0.6, aue: 1.2, moor: 0.8, geroell: 0.3 },
    schilf:      { lehm: 0,   sandig: 0,   aue: 1.2, moor: 1.4, geroell: 0 },
    kiefer:      { lehm: 0.7, sandig: 1.3, aue: 0.4, moor: 0.6, geroell: 1.1 },
    eiche:       { lehm: 1.3, sandig: 0.5, aue: 1,   moor: 0,   geroell: 0 },
    maedesuess:  { lehm: 0.5, sandig: 0,   aue: 1.3, moor: 1.4, geroell: 0 },
    weide:       { lehm: 0.6, sandig: 0.4, aue: 1.4, moor: 1.2, geroell: 0 },
    hopfen:      { lehm: 1,   sandig: 0.4, aue: 1.4, moor: 0.5, geroell: 0 },
    gerste:      { lehm: 1.3, sandig: 0.8, aue: 0.9, moor: 0,   geroell: 0.3 }
  },

  // Herbarium: Pflanzengruppen (Reihenfolge = Anzeige) und Familien. Jede Art nennt fam und grp.
  groups: [
    { id: 'nadel', col: '#3f7a5a', icon: '🌲',   n: 'Nadelbäume',          desc: 'Nacktsamer: Die Samen liegen offen auf den Schuppen der Zapfen. Nadeln statt Blätter, meist immergrün.' },
    { id: 'laub', col: '#5f9a34', icon: '🌳',    n: 'Laubbäume',           desc: 'Bedecktsamige Bäume mit breiten Blättern, die sie im Herbst abwerfen.' },
    { id: 'strauch', col: '#8a5aa8', icon: '🫐', n: 'Sträucher',           desc: 'Holzig, aber ohne einzelnen Stamm: mehrere Triebe wachsen direkt aus dem Boden.' },
    { id: 'kletter', col: '#2f8a80', icon: '🌿', n: 'Kletterpflanzen',     desc: 'Ranken oder winden sich an anderen Pflanzen und Stangen zum Licht.' },
    { id: 'kraut', col: '#d0862a', icon: '🌼',   n: 'Kräuter und Stauden', desc: 'Krautige Pflanzen ohne Holz. Stauden ziehen im Winter ein und treiben im Frühjahr aus der Wurzel neu aus.' },
    { id: 'gras', col: '#a89a2e', icon: '🌾',    n: 'Gräser und Röhricht', desc: 'Schmale Blätter mit parallelen Adern, hohle Halme mit Knoten, Blüten in Ähren oder Rispen, vom Wind bestäubt.' }
  ],
  families: {
    pinaceae:    { n: 'Kieferngewächse',      lat: 'Pinaceae',    desc: 'Nadelbäume mit verholzten Zapfen. Ihr Harz schützt Wunden im Holz.' },
    fagaceae:    { n: 'Buchengewächse',       lat: 'Fagaceae',    desc: 'Die Früchte sitzen in einem Becher oder einer Hülle: Eicheln, Bucheckern, Esskastanien.' },
    betulaceae:  { n: 'Birkengewächse',       lat: 'Betulaceae',  desc: 'Blühen mit hängenden Kätzchen vor dem Laubaustrieb. Der Wind trägt den Pollen.' },
    salicaceae:  { n: 'Weidengewächse',       lat: 'Salicaceae',  desc: 'Weiden und Pappeln: lieben feuchte Böden, die Samen fliegen mit weißer Wolle davon.' },
    adoxaceae:   { n: 'Moschuskrautgewächse', lat: 'Adoxaceae',   desc: 'Holunder und Schneeball: gegenständige Blätter, weiße Blütenschirme, Beeren.' },
    cannabaceae: { n: 'Hanfgewächse',         lat: 'Cannabaceae', desc: 'Hopfen und Hanf: zähe Fasern im Stängel, männliche und weibliche Pflanzen getrennt.' },
    fabaceae:    { n: 'Hülsenfrüchtler',      lat: 'Fabaceae',    desc: 'Schmetterlingsblüten und Hülsen. Knöllchenbakterien an den Wurzeln binden Stickstoff aus der Luft und düngen den Boden.' },
    asteraceae:  { n: 'Korbblütler',          lat: 'Asteraceae',  desc: 'Was wie eine Blüte aussieht, ist ein Körbchen aus vielen winzigen Einzelblüten. Eine der größten Pflanzenfamilien.' },
    urticaceae:  { n: 'Brennnesselgewächse',  lat: 'Urticaceae',  desc: 'Viele tragen Brennhaare. Unscheinbare grüne Blüten, vom Wind bestäubt.' },
    linaceae:    { n: 'Leingewächse',         lat: 'Linaceae',    desc: 'Fünfzählige Blüten, oft blau. Aus dem Stängel gewinnt man Fasern, aus den Samen Öl.' },
    rosaceae:    { n: 'Rosengewächse',        lat: 'Rosaceae',    desc: 'Meist fünf Blütenblätter und viele Staubblätter. Dazu gehören Apfel, Kirsche, Erdbeere und Rose.' },
    poaceae:     { n: 'Süßgräser',            lat: 'Poaceae',     desc: 'Hohle, knotige Halme. Alle Getreide gehören dazu, ebenso Schilf und die Wiesengräser.' }
  },

  // soil = Mindest-Bodenstufe, grow = Wachstumszeit in Spielsekunden (300 = eine Spielstunde = 5 echte Minuten, 7200 = ein Spieltag = 2 Stunden),
  // Ernte (siehe harvestTypes): Bäume werden gefällt, Kräuter und Gräser ganz geerntet, Sträucher und Kletterpflanzen gepflückt.
  // boost = wie stark die Pflanze den Boden verbessert,
  // scan = Ertrag eines Wiederholungsscans, harvest = Ertrag einer Ernte auf der Insel
  species: [
    { id: 'weissklee', flower: true, bees: true, fam: 'fabaceae', grp: 'kraut', n: 'Weißklee', lat: 'Trifolium repens', role: 'Pionier', form: 'herb', soil: 0, hab: 'wiese', grow: 600, boost: 3,
      scan: { nahrung: 1, samen: 1 }, harvest: { nahrung: 2 }, note: 'Verbessert den Boden (Stickstoff).', col: '#ffffff', c2: '#e9d8e4' },
    { id: 'loewenzahn', flower: true, fam: 'asteraceae', grp: 'kraut', n: 'Löwenzahn', lat: 'Taraxacum officinale', role: 'Pionier', form: 'herb', soil: 0, hab: 'wiese', grow: 480, boost: 1.5,
      scan: { nahrung: 2 }, harvest: { nahrung: 3 }, note: 'Frühe Bienennahrung.', col: '#f6c21a', c2: '#e9a400' },
    { id: 'knaeuelgras', fam: 'poaceae', grp: 'gras', n: 'Knäuelgras', lat: 'Dactylis glomerata', role: 'Pionier', form: 'grass', soil: 0, hab: 'wiese', grow: 450, boost: 1.5,
      scan: { gras: 3 }, harvest: { gras: 4 }, note: 'Deckt losen Boden schnell ab.', col: '#c9b46a' },
    { id: 'schafgarbe', flower: true, fam: 'asteraceae', grp: 'kraut', n: 'Schafgarbe', lat: 'Achillea millefolium', role: 'Heilkraut', form: 'herb', soil: 1, hab: 'wiese', grow: 1200, boost: 1.5,
      scan: { heilstoff: 1, samen: 1 }, harvest: { heilstoff: 2 }, note: 'Im Spiel ein Mittel gegen Wunden.', col: '#f4eef0', c2: '#f4eef0' },
    { id: 'kamille', flower: true, fam: 'asteraceae', grp: 'kraut', n: 'Echte Kamille', lat: 'Matricaria chamomilla', role: 'Heilkraut', form: 'herb', soil: 1, hab: 'wiese', grow: 1200, boost: 1,
      scan: { heilstoff: 2 }, harvest: { heilstoff: 2 }, note: 'Hilft im Spiel gegen Erkältungen.', col: '#ffffff', c2: '#f2c200' },
    { id: 'brennnessel', fam: 'urticaceae', grp: 'kraut', n: 'Große Brennnessel', lat: 'Urtica dioica', role: 'Nutzpflanze', form: 'herb', soil: 1, hab: 'hecke', grow: 1500, boost: 1.5,
      scan: { fasern: 2, heilstoff: 1 }, harvest: { fasern: 3, heilstoff: 1 }, note: 'Lockt Schmetterlinge an.', col: '#3f6e2f', c2: '#3f6e2f' },
    { id: 'birke', fam: 'betulaceae', grp: 'laub', n: 'Hänge-Birke', lat: 'Betula pendula', role: 'Pionierbaum', form: 'tree', shape: 'oval', soil: 1, hab: 'wald', grow: 7200, boost: 2,
      scan: { holz: 2 }, harvest: { holz: 4 }, note: 'Wächst schnell, auch auf mageren Böden.', col: '#a6d36b', trunk: '#f1ede4', wood: 'Birkenholz' },
    { id: 'lein', flower: true, fam: 'linaceae', grp: 'kraut', n: 'Saat-Lein', lat: 'Linum usitatissimum', role: 'Nutzpflanze', form: 'herb', soil: 2, hab: 'wiese', grow: 2100, boost: 1,
      scan: { fasern: 3 }, harvest: { fasern: 4, nahrung: 1 }, note: 'Flachs: Fasern und Öl. Nur aus Leinfasern webt der Webrahmen Segeltuch.', col: '#6f93e6', c2: '#f3e7a0' },
    { id: 'holunder', flower: true, bees: true, fam: 'adoxaceae', grp: 'strauch', n: 'Schwarzer Holunder', lat: 'Sambucus nigra', role: 'Strauch', form: 'shrub', soil: 2, hab: 'hecke', grow: 3600, boost: 2,
      scan: { nahrung: 2, heilstoff: 1 }, harvest: { nahrung: 4, heilstoff: 1 }, note: 'Vogelnahrung und Heilstoff.', col: '#2c2340' },
    { id: 'schilf', fam: 'poaceae', grp: 'gras', n: 'Schilfrohr', lat: 'Phragmites australis', role: 'Röhricht', form: 'reed', soil: 1, hab: 'feucht', grow: 1800, boost: 1.5,
      scan: { schilf: 3 }, harvest: { schilf: 4 }, note: 'Baustoff für Dächer und Insektenhotels.', col: '#8a6a45' },
    { id: 'kiefer', fam: 'pinaceae', grp: 'nadel', n: 'Wald-Kiefer', lat: 'Pinus sylvestris', role: 'Baum', form: 'tree', shape: 'cone', soil: 2, hab: 'wald', grow: 10800, boost: 1.5,
      scan: { holz: 2, harz: 1 }, harvest: { holz: 5, harz: 2 }, note: 'Auch im Winter gut zu finden. Gerade, leichte Stämme für Masten, das Harz dichtet Boote ab.', col: '#2f5d3a', trunk: '#8a5a36', wood: 'Kiefernholz' },
    { id: 'eiche', fam: 'fagaceae', grp: 'laub', n: 'Stiel-Eiche', lat: 'Quercus robur', role: 'Baum', form: 'tree', shape: 'round', soil: 3, hab: 'wald', grow: 14400, boost: 3,
      scan: { holz: 3 }, harvest: { holz: 6 }, note: 'Wächst langsam, sehr wertvoll für die Biodiversität. Hartes, salzwasserfestes Holz für Kiel und Rumpf.', col: '#3f6b2a', trunk: '#6b4a2b', wood: 'Eichenholz' },
    { id: 'maedesuess', flower: true, bees: true, fam: 'rosaceae', grp: 'kraut', n: 'Echtes Mädesüß', lat: 'Filipendula ulmaria', role: 'Feuchtwiese', form: 'herb', soil: 1, hab: 'feucht', grow: 1500, boost: 1.5,
      scan: { heilstoff: 2 }, harvest: { heilstoff: 2, nahrung: 1 }, note: 'Duftet nach Honig, Insekten lieben die Blüten. Wächst an Ufern und im Moor.', col: '#f4ecd2', c2: '#f4ecd2' },
    { id: 'weide', fam: 'salicaceae', grp: 'laub', n: 'Silber-Weide', lat: 'Salix alba', role: 'Auenbaum', form: 'tree', shape: 'weep', soil: 1, hab: 'feucht', grow: 7200, boost: 2,
      scan: { holz: 2, fasern: 1 }, harvest: { holz: 3, fasern: 2 }, note: 'Festigt Ufer, Ruten zum Flechten. Braucht nasse Füße.', col: '#9db88a', trunk: '#7d6d58', wood: 'Weidenholz' },
    { id: 'hopfen', fam: 'cannabaceae', grp: 'kletter', n: 'Echter Hopfen', lat: 'Humulus lupulus', role: 'Kletterpflanze', form: 'climber', soil: 2, hab: 'hecke', grow: 3000, boost: 1,
      scan: { hopfen: 2 }, harvest: { hopfen: 3 }, note: 'Wild in Auwäldern und Hecken. Die Dolden würzen das Bier.', col: '#a6c86a', c2: '#cfe08f' },
    { id: 'gerste', fam: 'poaceae', grp: 'gras', n: 'Gerste', lat: 'Hordeum vulgare', role: 'Getreide', form: 'grass', soil: 1, hab: 'wiese', grow: 2100, boost: 0.5,
      scan: { gerste: 2, nahrung: 1 }, harvest: { gerste: 3, nahrung: 2 }, note: 'Altes Getreide. Gemälzt die Grundlage fürs Bier.', col: '#e0c46c' }
  ],

  // tier 1 = sofort baubar, tier 2 = ab Bedürfnisstufe 1, tier 3 = ab Bedürfnisstufe 2
  // woodKinds = Holz muss aus so vielen verschiedenen Baumarten stammen
  // species = diese Arten müssen fotografiert (freigeschaltet) sein
  buildings: [
    { id: 'strohhuette', n: 'Strohhütte', tier: 1, cost: { gras: 6, holz: 2 }, house: 2, desc: 'Unterkunft für 2 Siedler.' },
    { id: 'brunnen', n: 'Brunnen', tier: 1, cost: { steine: 4, holz: 2 }, desc: 'Wasser für die Siedler.' },
    { id: 'insektenhotel', n: 'Insektenhotel', tier: 1, cost: { holz: 2, schilf: 2 }, desc: 'Naturbau: mehr Biodiversität, bessere Ernten.' },
    { id: 'bank', n: 'Bank', tier: 2, cost: { holz: 4 }, woodKinds: 2, desc: 'Komfort: Möbel.' },
    { id: 'werkbank', n: 'Werkbank', tier: 2, cost: { holz: 4, steine: 2, fasern: 2 }, desc: 'Komfort: Werkzeug.' },
    { id: 'webrahmen', n: 'Webrahmen', tier: 2, cost: { holz: 2, fasern: 5 }, desc: 'Komfort: Kleidung.' },
    { id: 'kraeutergarten', n: 'Kräutergarten', tier: 2, cost: { steine: 4, heilstoff: 2 }, desc: 'Gesundheit: liefert langsam Heilstoff.' },
    { id: 'bruecke', n: 'Brücke', tier: 1, cost: { holz: 5, steine: 2 }, river: true, desc: 'Nur auf dem Fluss. Ohne Brücke kommt niemand ans andere Ufer.' },
    { id: 'lehmhaus', n: 'Fachwerkhaus', tier: 2, cost: { holz: 6, lehm: 4, schilf: 3 }, woodKinds: 2, house: 4, desc: 'Unterkunft für 4 Siedler: Lehmwände, Schilfdach.' },
    { id: 'schmiede', n: 'Schmiede', tier: 2, cost: { steine: 6, holz: 4, erz: 3 }, desc: 'Handwerk: Werkzeug aus Erz. Macht die Siedler zufriedener.' },
    { id: 'brauerei', n: 'Brauerei', tier: 3, cost: { holz: 6, steine: 6, lehm: 4 }, species: ['hopfen', 'gerste'], desc: 'Braut aus 2 Gerste und 1 Hopfen 2 Bier.' },
    { id: 'marktplatz', n: 'Marktplatz', tier: 3, cost: { steine: 10, holz: 4, fasern: 4 }, desc: 'Gemeinschaft: Treffpunkt der Inselstadt.' },
    { id: 'hafen', n: 'Hafen', tier: 3, cost: { steine: 8, holz: 4, 'holz:eiche': 2 }, coast: true, max: 1, species: ['eiche'], desc: 'Steg aus Eichenpfählen, direkt am Meer. Hier legen Boote an.' },
    { id: 'werft', n: 'Werft', tier: 3, cost: { holz: 6, steine: 4, fasern: 4, 'holz:kiefer': 2 }, coast: true, max: 1, near: 'hafen', species: ['eiche', 'kiefer', 'lein'], desc: 'Helling am Wasser, höchstens 2 Felder vom Hafen. Hier entstehen Segelboote.' }
  ],

  // Schiffbau in der Werft: Bauabschnitte nacheinander. Material wird zu Beginn eines Abschnitts verbraucht,
  // hours = Spielstunden Arbeit (nachts ruht die Werft, mehr Siedler arbeiten schneller, siehe shipRate in game.js).
  // Nur Segelboote: Wie schnell es auf See vorangeht, hängt vom Wind ab (wind je Wetter).
  ships: {
    schaluppe: { n: 'Schaluppe', desc: 'Kleines Segelboot mit einem Mast, Gaffelsegel und Fock. Platz für 4 Siedler und etwas Ladung.', stages: [
      { n: 'Kiel strecken',     cost: { 'holz:eiche': 4 },                  hours: 1,   desc: 'Ein langer, gerader Eichenstamm wird zum Kiel, dem Rückgrat des Boots.' },
      { n: 'Spanten setzen',    cost: { 'holz:eiche': 4 },                  hours: 1.5, desc: 'Gebogene Eichenrippen geben dem Rumpf seine Form.' },
      { n: 'Beplanken',         cost: { 'holz:eiche': 4, 'holz:kiefer': 2 }, hours: 2,   desc: 'Planken werden über die Spanten gebogen und vernagelt.' },
      { n: 'Kalfatern',         cost: { harz: 4, fasern: 2 },               hours: 1,   desc: 'Die Fugen werden mit Werg aus Fasern gestopft und mit heißem Harzpech abgedichtet.' },
      { n: 'Mast und Takelage', cost: { 'holz:kiefer': 4, fasern: 4 },      hours: 1.5, desc: 'Ein Kiefernstamm wird zum Mast, aus Fasern werden Taue gedreht.' },
      { n: 'Segel anschlagen',  cost: { segeltuch: 4 },                     hours: 1,   desc: 'Das Leinensegel wird an Gaffel und Baum gebunden. Danach läuft das Boot vom Stapel.' }
    ] }
  },
  // Wind je Wetter: speed = Faktor auf die Fahrt (0 = niemand läuft aus)
  wind: {
    sonne:   { n: 'leichte Brise', speed: 0.8 },
    regen:   { n: 'frischer Wind', speed: 1.2 },
    trocken: { n: 'Flaute',        speed: 0.45 },
    sturm:   { n: 'Sturm',         speed: 0 },
    schnee:  { n: 'böiger Wind',   speed: 0.9 }
  },
  // Ausfahrt zum Fischen mit der Schaluppe: Dauer in Spielsekunden bei Wind 1, Fang, nötige Mannschaft
  voyage: { dur: 450, fish: [5, 9], crew: 2 },

  // Bedürfnisstufen: Bedingungen siehe needs() in game.js
  city: { pop: 16, bio: 0.6, mood: 0.7 },   // Endziel „Inselstadt“ (auch Zufriedenheit)

  // Bedürfnisse der Siedler (Barometer). w = Gewicht in der Zufriedenheit. Berechnung in needVals() in game.js.
  needs: {
    essen:   { n: 'Essen',        w: 3, short: 'Hunger!' },
    wasser:  { n: 'Wasser',       w: 3, short: 'Durst' },
    wohnen:  { n: 'Wohnen',       w: 2, short: 'Zu eng hier' },
    komfort: { n: 'Komfort',      w: 1, short: 'Ungemütlich' },
    gesund:  { n: 'Gesundheit',   w: 1, short: 'Mir geht’s nicht gut' },
    gemein:  { n: 'Gemeinschaft', w: 1, short: 'Langweilig' },
    natur:   { n: 'Natur',        w: 1, short: 'Mehr Grün!' }
  },
  // Eigenheiten: verdoppeln das Gewicht eines Bedürfnisses für diese Person
  traits: [
    { n: 'Naturfreundin', m: 'Naturfreund', need: 'natur' },
    { n: 'Genießerin', m: 'Genießer', need: 'gemein' },
    { n: 'Feinschmeckerin', m: 'Feinschmecker', need: 'essen' },
    { n: 'Handwerkerin', m: 'Handwerker', need: 'komfort' },
    { n: 'Heilkundige', m: 'Heilkundiger', need: 'gesund' }
  ],
  names: {
    f: ['Anna', 'Greta', 'Mila', 'Lotte', 'Hanna', 'Ida', 'Frieda', 'Emma', 'Wilma', 'Rosa', 'Lina', 'Marta', 'Paula', 'Johanna', 'Elsa', 'Thea'],
    m: ['Jonas', 'Karl', 'Emil', 'Paul', 'Anton', 'Fritz', 'Hugo', 'Oskar', 'Theo', 'Ludwig', 'Max', 'Jakob', 'Otto', 'Bruno', 'Felix', 'Moritz']
  },

  // ---------- Geschichte ----------
  // Die gestrandete Figur erzählt, was als Nächstes zu tun ist. Jedes Kapitel: was sie sagt (lines), der Auftrag (task),
  // ein Tipp, wo man die Pflanze draußen findet (hint), was sie danach sagt (done) und wann es geschafft ist (check, siehe storyCheck in game.js).
  // check: 'unlock:a,b' (fotografiert; ohne Doppelpunkt gilt die Art davor),  'planted:art:n' (auf n Feldern), 'soil:n', 'bld:a,b', 'pop:n', 'tree+grass', 'brewed', 'need2', 'need3', 'bio:0.5', 'boat', 'city'
  hero: { n: 'Fiete' },
  story: [
    { lines: ['Uff … Wo bin ich hier gelandet? Mein Boot ist zerbrochen, nur dieses Floß ist übrig.', 'Hier ist ja alles kahl. Nur Sand, Lehm und Steine. Darauf wächst so gut wie nichts.', 'Als Erstes brauche ich Pflanzen, die den Boden fruchtbar machen. Ich weiß auch schon, welche: Klee!'],
      task: 'Finde und fotografiere Weißklee', check: 'unlock:weissklee',
      hint: 'Weißklee wächst auf fast jeder Wiese und jedem Rasen, sicher auch in der Nähe deiner Schule. Erkennst du ihn an den drei runden Blättchen mit hellem Winkel und den weißen Kugelblüten?',
      done: 'Klee! An seinen Wurzeln leben winzige Bakterien. Die holen Stickstoff aus der Luft. Das ist Dünger, ganz umsonst!' },
    { lines: ['Für jedes neue Pflanzenfoto bekomme ich ein paar Samen. Damit säe ich den Klee hier aus.'],
      task: 'Säe Weißklee auf 2 Feldern aus', check: 'planted:weissklee:2',
      hint: 'Tippe auf ein Feld neben dem Floß und wähle Weißklee. Klee ist klein: Bis zu vier Pflanzen passen auf ein Feld.',
      done: 'Jetzt braucht der Klee Zeit. Schau genau hin: Wo er wächst, wird der Boden langsam grüner.' },
    { lines: ['Klee allein ist ein guter Anfang. Aber der Lehm hier ist hart und fest.', 'Löwenzahn hat eine lange Pfahlwurzel. Die bohrt sich tief in den Boden und lockert ihn. Und seine gelben Blüten sind Futter für die ersten Bienen im Jahr.'],
      task: 'Finde Löwenzahn und pflanze ihn ein', check: 'unlock:loewenzahn,planted:loewenzahn:1',
      hint: 'Löwenzahn wächst an Wegrändern, auf Wiesen und sogar in Ritzen im Pflaster. Gezackte Blätter wie Zähne und eine leuchtend gelbe Blüte, später eine Pusteblume. Nach dem Foto pflanzt du ihn neben den Klee.',
      done: 'Perfekt! Klee und Löwenzahn zusammen: Verschiedene Pflanzen helfen sich gegenseitig.' },
    { lines: ['Jetzt heißt es: wachsen lassen. Pflanzen brauchen Zeit, so wie draußen auch.', 'Ernte die Pioniere noch nicht: Solange sie wachsen, machen sie den Boden besser.'],
      task: 'Bring ein Feld auf „Bewachsener Boden“', check: 'soil:1',
      hint: 'Pionierpflanzen wie Klee und Löwenzahn verbessern den Boden unter sich und ein bisschen auch auf den Feldern daneben. Gemischt geht es am schnellsten.',
      done: 'Sieh mal, der Boden lebt! Jetzt können hier auch anspruchsvollere Pflanzen wachsen.' },
    { lines: ['Die Nächte auf dem Floß sind kalt und ungemütlich. Ich brauche eine Hütte.', 'Für eine Strohhütte brauche ich Holz für die Balken und Gras fürs Dach.'],
      task: 'Finde einen Baum und ein Gras', check: 'tree+grass',
      hint: 'Jeder Baum zählt. Birken mit weißer Rinde wachsen auch auf magerem Boden. Gräser erkennst du an schmalen Blättern und runden Halmen mit kleinen Knoten, zum Beispiel Knäuelgras mit seinen geknäuelten Blütenbüscheln.',
      done: 'Holz und Gras: Damit kann ich bauen!' },
    { lines: ['Jetzt aber an die Hütte!'],
      task: 'Baue eine Strohhütte', check: 'bld:strohhuette',
      hint: 'Tippe unten auf „Bauen“. Die Hütte braucht Gras und Holz. Holz bekommst du, wenn du Bäume fotografierst.',
      done: 'Ein Dach über dem Kopf! Vielleicht zieht ja bald jemand bei mir ein.' },
    { lines: ['Aber niemand zieht auf eine Insel ohne sauberes Wasser.', 'Für einen Brunnen brauche ich Steine. Am Strand wird manchmal Strandgut angespült, und oben am Fels kann man Steine brechen.'],
      task: 'Baue einen Brunnen', check: 'bld:brunnen',
      hint: '„Strandgut sammeln“ findest du unter „Bauen“. Steine vom Fels: Tippe auf ein Felsfeld am Berg.',
      done: 'Frisches Wasser! Jetzt fehlt nur noch etwas zu essen.' },
    { lines: ['Da draußen! Ist das ein Segel? Kommt da jemand?', 'Menschen bleiben, wenn es eine freie Hütte, einen Brunnen und genug zu essen gibt.'],
      task: 'Gewinne deinen ersten Siedler', check: 'pop:1',
      hint: 'Nahrung bekommst du durch Ernten und Fotos, zum Beispiel von Löwenzahn, Holunder oder Gerste. Reife Pflanzen tippst du zum Ernten an.',
      done: 'Endlich bin ich nicht mehr allein auf dieser Insel!' },
    { lines: ['Hinter dem Fluss liegt noch so viel Land. Dort gibt es Lehm für feste Häuser und Erz für Werkzeug.'],
      task: 'Baue eine Brücke über den Fluss', check: 'bld:bruecke',
      hint: 'Die Brücke geht nur auf ein Flussfeld mit Ufern links und rechts.',
      done: 'Jetzt kommen wir überall hin!' },
    { lines: ['Abends wollen sich alle gemütlich hinsetzen und erzählen. Eine Bank wäre schön.', 'Am schönsten aus zwei verschiedenen Holzarten, das hält besser und sieht toll aus.'],
      task: 'Baue eine Bank aus zwei Baumarten', check: 'bld:bank',
      hint: 'Fotografiere zwei verschiedene Bäume, zum Beispiel Birke und Kiefer. Bäume unterscheidest du an Rinde, Blättern oder Nadeln und Früchten.',
      done: 'Herrlich, so ein Feierabend auf der Bank!' },
    { lines: ['Mit Werkbank und Webrahmen können sich alle Werkzeug und Kleidung selbst machen.'],
      task: 'Erfülle Bedürfnisstufe 2: Komfort', check: 'need2',
      hint: 'Bank, Werkbank und Webrahmen bauen. Was fehlt, siehst du unter „Siedler“.',
      done: 'Jetzt fühlt sich die Insel wie ein Zuhause an.' },
    { lines: ['Alle wünschen sich ein Fest! Und zu einem Inselfest gehört Bier.', 'Dafür brauchen wir zwei Pflanzen: Gerste, ein Getreide, und Hopfen, eine Kletterpflanze, die sich an Hecken hochwindet.'],
      task: 'Finde Hopfen und Gerste und pflanze beide an', check: 'unlock:hopfen,gerste,planted:hopfen:1,planted:gerste:1',
      hint: 'Hopfen findest du an Waldrändern, Hecken und Zäunen, oft in Flussnähe. Gerste wächst auf Feldern: Ihre Ähren haben lange Grannen wie Barthaare.',
      done: 'Beides wächst! Die Siedler ernten Gerste und Hopfendolden später von selbst. Jetzt fehlt nur noch eine Brauerei.' },
    { lines: ['In einer Brauerei wird aus Gerste und Hopfen Bier gebraut.'],
      task: 'Baue eine Brauerei und braue Bier', check: 'brewed',
      hint: 'Hopfen wächst am liebsten in der Flussaue, Gerste auf Lehm.',
      done: 'Prost! Auf unsere Insel!' },
    { lines: ['Was eine Gemeinschaft braucht: einen Marktplatz zum Treffen und einen Kräutergarten, falls jemand krank wird.'],
      task: 'Erfülle Bedürfnisstufe 3: Gemeinschaft', check: 'need3',
      hint: 'Bier, Marktplatz und Kräutergarten.',
      done: 'Aus ein paar Hütten ist ein richtiges Dorf geworden.' },
    { lines: ['Ist dir aufgefallen? Wo viele verschiedene Pflanzen wachsen, summt und brummt es.', 'Und wo nur eine einzige Art steht, fallen Schädlinge darüber her. Vielfalt schützt die Insel!'],
      task: 'Erreiche 50 % Biodiversität', check: 'bio:0.5',
      hint: 'Viele Arten, gemischt gepflanzt, Blühpflanzen für Bienen und Schmetterlinge, Grün zwischen den Häusern.',
      done: 'Hörst du die Bienen? So soll eine Insel klingen.' },
    { lines: ['Weißt du, was ich vermisse? Das Meer. Ich möchte wieder ein Schiff bauen.', 'Dafür brauche ich das richtige Holz: Eiche für den Rumpf, Kiefer für den Mast. Und Lein für das Segel.'],
      task: 'Baue Hafen und Werft', check: 'bld:hafen,werft',
      hint: 'Eichen erkennst du an den gelappten Blättern und den Eicheln, Kiefern an langen Nadeln zu zweit und an der rötlichen Rinde oben am Stamm. Lein blüht zartblau auf Feldern.',
      done: 'Hafen und Werft stehen. Jetzt fühlt es sich wie früher an!' },
    { lines: ['Die Werft ist bereit. Jetzt bauen wir eine Schaluppe, Planke für Planke.'],
      task: 'Lass eine Schaluppe vom Stapel', check: 'boat',
      hint: 'Starte den Bau in der Werft. Eiche für Kiel und Rumpf, Kiefer für Mast und Harz, Lein für das Segeltuch.',
      done: 'Sie schwimmt! Bald segeln wir zu anderen Inseln.' },
    { lines: ['Ich habe einen Traum: eine lebendige, grüne Inselstadt, in der Menschen und Natur gut zusammenleben.'],
      task: 'Endziel: die Inselstadt', check: 'city',
      hint: '15 Siedler, alle drei Bedürfnisstufen, 70 % Biodiversität und 75 % Stimmung.',
      done: 'Wir haben es geschafft. Danke, dass du mir geholfen hast!' }
  ],

  // Siedler: kleine Geschichte und ein Wunsch je Eigenheit (gleiche Reihenfolge wie traits).
  // Erfüllte Wünsche heben die Stimmung dieser Person (rules.wishMood) und bringen Samen (rules.wishSeeds). check wie in story, mehrere mit Komma.
  bios: [
    { story: ['Auf dem Festland habe ich Vögel beobachtet und Pflanzen gezeichnet.', 'Ich habe in einer Gärtnerei gelernt und kenne jede Wildblume beim Namen.'],
      wish: 'Ich wünsche mir eine bunte Blumenwiese: drei verschiedene Blühpflanzen auf der Insel.', check: 'flowers:3', thanks: 'Wie das summt und brummt! Danke!' },
    { story: ['Ich hatte eine kleine Hafenkneipe. Ich liebe es, wenn viele Leute zusammenkommen.', 'Ich habe auf Märkten Musik gemacht. Ohne Gesellschaft werde ich trübsinnig.'],
      wish: 'Ein kühles Bier nach der Arbeit, das wäre was!', check: 'brewed', thanks: 'Prost! Jetzt fehlt nur noch Musik.' },
    { story: ['Ich habe auf einem Bauernhof gekocht. Gutes Essen ist für mich das Wichtigste.', 'Meine Familie hatte eine Bäckerei. Ich rieche frisches Brot schon von weitem.'],
      wish: 'Ich hätte so gern Holunderbeeren für Saft und Marmelade. Pflanzt ihr einen Holunder?', check: 'planted:holunder:1', thanks: 'Holunder! Daraus koche ich uns allen etwas Feines.' },
    { story: ['Ich habe in einer Werkstatt Möbel gebaut. Meine Hände wollen etwas zu tun haben.', 'Ich habe Bootsbau gelernt, bis der Sturm kam.'],
      wish: 'Mit einer Werkbank könnte ich endlich wieder etwas bauen.', check: 'bld:werkbank', thanks: 'Eine Werkbank! Ich fange gleich mit einem Regal an.' },
    { story: ['Meine Großmutter hat mir gezeigt, welche Kräuter gegen Husten und Bauchweh helfen.', 'Ich habe in einer Apotheke gearbeitet und Tees gemischt.'],
      wish: 'Für Tees gegen Bauchweh und kleine Wunden brauche ich Kamille und Schafgarbe auf der Insel.', check: 'planted:kamille:1,planted:schafgarbe:1', thanks: 'Kamille und Schafgarbe! Damit kann ich allen helfen.' }
  ],

  // ---------- Ökologie ----------
  // Blühpflanzen (flower) locken Bienen und Schmetterlinge an. Arten mit bees tragen nur gut, wenn Blüten in der Nähe sind.
  // Wo eine Art fast allein wächst (Monokultur), kommen Schädlinge: Wachstum und Ernte sinken, bis Nützlinge sie fressen.
  eco: {
    beeRadius: 3, beeMin: 0.6, beeMax: 1.25, beePer: 0.15,     // Ertrag × (beeMin + beePer × Blütenfelder in der Nähe), höchstens beeMax
    monoSame: 5, monoKinds: 2,                                   // Monokultur: mind. monoSame Felder mit derselben Art im 3×3-Umfeld und höchstens monoKinds Arten
    pestChance: 0.004, pestDur: [300, 600], pestGrow: 0.4, pestYield: 0.5, pestSpread: 0.002,
    helperPer: 0.6                                               // Nützlinge: jedes Blütenfeld in der Nähe lässt die Schädlinge schneller verschwinden
  },


  // Wie geerntet wird, je Wuchsform. seeds = Samen zurück bei Ernte von Hand, regrow = Spielsekunden bis zur nächsten Pflückernte (nicht im Winter),
  // stump = so lange bleibt ein Baumstumpf, bis er verrottet ist (dabei verbessert er den Boden um stumpSoil Punkte)
  harvestTypes: {
    tree:    { kind: 'fell',  verb: 'Fällen',  done: 'gefällt',  seeds: 1, stump: 7200, stumpSoil: 6 },
    shrub:   { kind: 'pick',  verb: 'Pflücken', done: 'gepflückt', regrow: 7200 },
    climber: { kind: 'pick',  verb: 'Pflücken', done: 'gepflückt', regrow: 7200 },
    herb:    { kind: 'whole', verb: 'Ernten',  done: 'geerntet', seeds: 1 },
    grass:   { kind: 'whole', verb: 'Mähen',   done: 'gemäht',   seeds: 1 },
    reed:    { kind: 'whole', verb: 'Schneiden', done: 'geschnitten', seeds: 1 }
  },

  rules: {
    startFood: 3,
    firstScanSeeds: 3,
    scanFactors: [1, 1, 0.8, 0.6, 0.35, 0.2], // Ertrag nach Anzahl Scans derselben Art am selben Tag
    lowConfidence: 0.7,                       // darunter halber Ertrag
    varietyBonus: 1.2,                        // Art war nicht unter den letzten 3 Scans
    soilFrom: 0.25,                           // ab diesem Anteil der Wachstumszeit verbessert eine Pflanze den Boden
    soilRate: 0.1, soilSpread: 0.3,           // Bodenpunkte pro Sekunde × boost, Anteil für Nachbarfelder
    arriveEvery: 300, eatEvery: 600, leaveAfter: 600, workEvery: 18, herbEvery: 600,   // Spielsekunden; eatEvery = je Siedler
    strandCooldown: 40, strandStones: [1, 3],
    quarryCooldown: 30, quarryStones: [2, 4],  // Steine brechen am Fels
    walkSpeed: 1.7, beachWalk: 0.85, reach: 1.6,  // Laufen: Felder pro Sekunde, Strand, Reichweite fürs Tippen
    riverWalk: 0,                             // Fluss: nur über Brücken
    jobCap: 3,                                // so viele Erntejobs warten auf Siedler, der Rest wird direkt geerntet
    moodArrive: 0.45, moodLeave: 0.25,        // Zuzug erst ab dieser Zufriedenheit, darunter ziehen Leute weg
    personSpeed: [0.55, 0.85],                // Laufgeschwindigkeit der Siedler (Felder/s)
    brewEvery: 300, brewIn: { gerste: 2, hopfen: 1 }, brewOut: 3, drinkEvery: 1200,   // Brauerei, Bierdurst je Siedler
    sharedScale: [1, 0.62, 0.8, 0.8, 1],      // Zeichengröße nach Platzbedarf, wenn sich Pflanzen ein Feld teilen
    bioHarvest: 0.5,                          // Ernte × (1 + bioHarvest × Biodiversität)
    wishMood: 0.1, wishSeeds: 3,
    weaveEvery: 200, weaveIn: { fasern: 3 }, weaveCap: 8   // Webrahmen webt Segeltuch aus Leinfasern, sobald eine Werft steht (bis weaveCap im Lager)
  }
};
