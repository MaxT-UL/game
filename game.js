// Inselspiel-Prototyp: Etappen 1–5 (+ erster Biodiversitätswert)
{
const D = window.DATA, R = D.rules;
const SP = Object.fromEntries(D.species.map(s => [s.id, s]));
const BD = Object.fromEntries(D.buildings.map(b => [b.id, b]));
const N = 36, K = N / 22, KEY = 'inselspiel-proto-v3', OLDKEY = 'inselspiel-proto-v2';
const $ = id => document.getElementById(id);
const cv = $('island'), cx = cv.getContext('2d');
const fmt = n => String(Math.floor(n));
const roundP = v => Math.floor(v) + (Math.random() < v % 1 ? 1 : 0);
const rnd = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

let S, sel = -1, selP = null, mode = null, sheet = null, lastSheet = '', scanUI = null, confirmReset = false, ptrDown = false, quiet = false, home = 0;
let V = { W: 0, H: 0, top: 0, bot: 0 };
let fx = [], walkers = [], bioC = { parts: [], total: 0 }, navVer = 0;

const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
// ---------- Spielkalender: ein Jahr dauert etwa einen echten Monat, ein Tag 2 Stunden ----------
const CK = D.clock, HOURSEC = CK.len / 24;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function gameDate() {
  const n = CK.startDay + S.day - 1, year = Math.floor(n / 365) + 1;
  let d = n % 365, m = 0; while (d >= MLEN[m]) { d -= MLEN[m]; m++; }
  return { year, m, d: d + 1 };
}
const season = () => ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter'][gameDate().m];
const dateText = () => { const g = gameDate(); return `${g.d}. ${MONTHS[g.m]}`; };
const hour = () => S.clock / HOURSEC;   // 0 … 24
const clockText = () => { const m = Math.floor(S.clock / HOURSEC * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m / 15) * 15 % 60).padStart(2, '0'); };
const inSpan = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b;
// wie dunkel es ist: 0 = Tag, 1 = tiefe Nacht (weicher Übergang in der Dämmerung)
function darkness(h = hour()) {
  const { nightFrom: a, nightTo: b, dusk: d } = CK, sm = x => x * x * (3 - 2 * x);
  if (inSpan(h, a, b)) return 1;
  const toNight = (a - h + 24) % 24, fromNight = (h - b + 24) % 24;
  if (toNight < d) return sm(1 - toNight / d);
  if (fromNight < d) return sm(1 - fromNight / d);
  return 0;
}
// goldenes Licht um Sonnenauf- und -untergang (kurz bevor bzw. nachdem es dunkel ist)
function golden(h = hour()) {
  const set = CK.nightFrom - CK.dusk, rise = CK.nightTo + CK.dusk, d = x => Math.min(Math.abs(h - x), 24 - Math.abs(h - x));
  return Math.max(0, 1 - d(set) / 1.5, 1 - d(rise) / 1.2);
}
const dayPhase = (h = hour()) => h >= 4.5 && h < 9 ? 'morgen' : h >= 9 && h < 17 ? 'tag' : h >= 17 && h < 23 ? 'abend' : 'nacht';
const isOwl = p => p && p.id % 4 === 1;
const asleep = p => { const [a, b] = isOwl(p) ? CK.owlSleep : CK.sleep; return inSpan(hour(), a, b); };
function advanceClock(dt) { S.clock += dt; while (S.clock >= CK.len) { S.clock -= CK.len; S.day++; } }

// ---------- Inselform ----------
// rn = verrauschter Abstand zur Mitte (bestimmt Küste), hf = Geländehöhe (Hügel in der Mitte, flacher Strand).
// Die Form ist für ein 22er-Raster entworfen und wird mit K auf N Felder hochskaliert (u, v = Koordinaten im 22er-Maß).
const C0 = N / 2, LAND_R = 7.2 * K, SAND_R = 8.3 * K, COAST_R = 8.45 * K;
const rn = (x, y) => { const u = x / K, v = y / K; return K * (Math.hypot(u - 11, v - 11) + 0.8 * Math.sin(u * 0.55 + v * 0.3) + 0.6 * Math.cos(u * 0.35 - v * 0.75) + 0.35 * Math.sin(u * 1.3 - v * 1.1)) + 0.55 * Math.sin(x * 0.9 + y * 0.4) * Math.cos(y * 0.7); };
// Berg am hinteren (nördlichen) Rand mit Graten, Moor in einer Senke an seinem östlichen Fuß
const MX = 7.4 * K, MY = 7.6 * K, MR = 4.8 * K, MOOR = [14.6 * K, 7.6 * K, 2.4 * K];
function mountain(x, y) {
  const dx = x - MX, dy = y - MY, d = Math.hypot(dx, dy) + 0.6 * Math.sin(x * 1.4 / K + y * 0.6 / K) + 0.4 * Math.cos(x * 0.7 / K - y * 1.6 / K);
  const m = Math.max(0, 1 - d / MR); if (!m) return 0;
  const ridge = Math.abs(Math.sin(Math.atan2(dy, dx) * 2.5 + 0.8));
  return 15 * Math.pow(m, 1.35) * (0.72 + 0.38 * ridge) + 0.5 * Math.sin(x * 1.3) * Math.cos(y * 1.2) * m;
}
// Grat: Felswand vom Gipfel nach hinten bis ins Meer. Zusammen mit dem Fluss teilt er die Insel in zwei Hälften.
const GRAT = (() => { const dx = MX - C0, dy = MY - C0, l = Math.hypot(dx, dy); return [MX, MY, dx / l, dy / l]; })();
function gratF(x, y) {
  const px = x - GRAT[0], py = y - GRAT[1], a = px * GRAT[2] + py * GRAT[3]; if (a < 0) return 0;
  const d = Math.abs(px * GRAT[3] - py * GRAT[2]) + 0.15 * Math.sin(a * 2.3);
  return Math.max(0, 1 - d / 0.85);
}
const moorF = (x, y) => Math.max(0, 1 - (Math.hypot(x - MOOR[0], y - MOOR[1]) + 0.6 * Math.sin(x * 1.7 / K + y / K)) / MOOR[2]);
function hf0(x, y) {
  const r = rn(x, y); if (r >= COAST_R) return 0;
  const s = Math.min(1, (COAST_R - r) / COAST_R), c = Math.min(1, (COAST_R - r) / 1.6);
  const hill = Math.max(0, 1.7 * s * s * (3 - 2 * s) + 0.35 * Math.sin(x * 0.8 / K + 1) * Math.cos(y * 0.6 / K) * s + 0.15 * Math.sin(x * 0.7) * Math.cos(y * 0.9) * s) * (1 - 0.7 * moorF(x, y));
  return hill + (mountain(x, y) + 2.6 * gratF(x, y)) * c * c;
}
// Fluss: entspringt unter dem Gipfel und mündet vorn links ins Meer. Kurve durch Stützpunkte (Catmull-Rom),
// das Flussbett fällt stetig, das Gelände daneben wird zu einem flachen Tal abgesenkt.
const RIVER_CP = [[7.0, 7.4], [7.5, 8.0], [8.3, 9.0], [9.0, 10.0], [9.3, 10.9], [10.1, 12.2], [11.4, 13.6], [11.6, 15.6], [10.8, 17.4], [10.6, 19.8], [10.5, 21.6], [10.4, 23]].map(([u, v]) => [u * K, v * K]);
const RIVER = (() => {
  const P = RIVER_CP, out = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 14; k++) {
    const t = k / 14, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const f = j => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([f(0), f(1)]);
  }
  out.push(P[P.length - 2]);
  let bed = 1e9;
  for (const p of out) { bed = Math.min(bed, hf0(p[0], p[1]) - 0.12); p[2] = Math.max(0, bed); }
  return out;
})();
const RB = RIVER.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
function riverNear(x, y) {
  if (x < RB[0] - 2.6 || y < RB[1] - 2.6 || x > RB[2] + 2.6 || y > RB[3] + 2.6) return [9, 0];   // weit weg: schnell raus
  let best = 1e9, bi = 0;
  for (let i = 0; i < RIVER.length; i++) { const d = (RIVER[i][0] - x) ** 2 + (RIVER[i][1] - y) ** 2; if (d < best) { best = d; bi = i; } }
  return [Math.sqrt(best), bi];
}
function hf(x, y) {
  const h = hf0(x, y), [d, i] = riverNear(x, y);
  if (d > 1.6) return h;
  const w = 1 - Math.max(0, (d - 0.35) / 1.25), k = w * w * (3 - 2 * w);   // 1 im Flussbett, 0 am Talrand
  return h + (Math.min(h, RIVER[i][2] + d * 0.25) - h) * k;
}
// Bodentyp eines Landfelds aus seiner Lage
const steep = (x, y) => mountain(x, y) > 10.2 || gratF(x, y) > 0.35;   // Steilwand: Gipfel und Grat
function groundAt(t) {
  if (t.kind !== 'land') return null;
  const x = t.x + 0.5, y = t.y + 0.5, mh = mountain(x, y);
  if (steep(x, y)) return 'gipfel';
  if (mh > 6.8 || gratF(x, y) > 0.05) return 'fels';
  if (mh > 1.5) return 'geroell';
  if (riverNear(x, y)[0] < 2.1) return 'aue';
  if (moorF(x, y) > 0.12) return 'moor';
  if (rn(x, y) > LAND_R - 1.8) return 'sandig';
  return 'lehm';
}
// Flussfelder: jedes Feld, durch das die Flusskurve läuft (dicht abgetastet, daher lückenlos von Feld zu Feld)
const RIVER_TILES = (() => {
  const s = new Set();
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
    for (let k = 0; k <= n; k++) s.add(Math.floor(a[0] + (b[0] - a[0]) * k / n) + ',' + Math.floor(a[1] + (b[1] - a[1]) * k / n));
  }
  return s;
})();
// Feldart aus der Lage: Wasser, Strand, Land oder Fluss (die Steilwand reicht bis ins Meer, auch über den Strand)
function kindAt(x, y) {
  const cx = x + 0.5, cy = y + 0.5, r = rn(cx, cy);
  let k = r < LAND_R ? 'land' : r < SAND_R ? 'sand' : 'water';
  if (k === 'sand' && gratF(cx, cy) > 0.35) k = 'land';
  if (k !== 'water' && !steep(cx, cy) && RIVER_TILES.has(x + ',' + y)) k = 'river';
  return k;
}
// Klimazone eines Felds aus der Lage (Sonne von vorn/Süden, Berg im Norden, Wind an Küste und Höhen)
function climateAt(t) {
  if (t.kind === 'water') return null;
  const x = t.x + 0.5, y = t.y + 0.5, mh = mountain(x, y);
  if (mh > 4.5 || gratF(x, y) > 0) return 'windig';
  if (t.kind === 'river' || riverNear(x, y)[0] < 2.4 || moorF(x, y) > 0) return 'feucht';
  if (x + y < MX + MY + 1 && Math.hypot(x - MX, y - MY) < MR * 1.55) return 'schattig';   // im Schatten des Bergs
  if (rn(x, y) > LAND_R - 1.2) return 'windig';
  const south = hf(x - 0.7, y - 0.7) - hf(x + 0.7, y + 0.7);   // fällt nach vorn ab: Südhang
  if (south > 0.12 || x + y > N * 1.12) return 'sonnig';
  return 'mild';
}
// Vorkommen (Lehm, Erz, Fisch): fest aus der Lage, gleich bei jedem neuen Spiel
function depositAt(t, tiles) {
  const h = rnd(t.x * 37.1 + t.y * 91.7), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => tiles[(t.y + b) * N + t.x + a]).filter(Boolean);
  if (t.g === 'aue' && h < 0.2) return 'lehm';
  if (t.g === 'geroell' && h < 0.4 && nb.some(o => o.g === 'fels' || o.g === 'gipfel')) return 'erz';
  if (t.kind === 'sand' && h < 0.22 && nb.some(o => o.kind === 'water')) return 'fisch';
  return null;
}
function terrainOf(t, tiles) {
  t.kind = kindAt(t.x, t.y); t.g = groundAt(t); t.cl = climateAt(t);
  if (t.kind === 'river' || t.g === 'gipfel') t.plants = [];
  if (t.kind === 'river' && t.bld !== 'bruecke') t.bld = null;
  if (t.g === 'gipfel') t.bld = null;
}

// ---------- Zustand ----------
function newState(keep) {
  const tiles = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = { x, y, sx: 0, plants: [], bld: null }; terrainOf(t); tiles.push(t); }
  for (const t of tiles) { t.dep = depositAt(t, tiles); t.dcd = 0; }
  const sand = tiles.filter(t => t.kind === 'sand'), hm = sand.reduce((b, t) => (t.x + t.y - Math.abs(t.x - t.y) > b.x + b.y - Math.abs(b.x - b.y) ? t : b), sand[0]);
  if (hm) hm.dep = null;   // am Floß kein Vorkommen
  const inv = Object.fromEntries(Object.keys(D.res).filter(k => k !== 'holz').map(k => [k, 0]));
  inv.nahrung = R.startFood;
  const s = { v: 3, speed: 1, inv, holz: {}, unlocked: {}, scans: [], tiles, lvl: 0, done: 0, people: [], pid: 0,
    story: 0, storySeen: false, told: {},
    pop: { n: 0, arrive: 0, eat: 0, hunger: 0, work: 0, jobs: 0, low: 0 }, wx: { k: 'sonne', left: 900 }, strand: 0, herb: 0, saved: 0, clock: CK.start * HOURSEC, day: 1 };
  if (keep) {   // vom alten Spielstand: Herbarium, Lager, Holz (fotografierte Arten gehen nicht verloren)
    s.unlocked = keep.unlocked || {}; s.scans = keep.scans || [];
    for (const k of Object.keys(inv)) if (keep.inv && keep.inv[k] > 0) inv[k] = keep.inv[k];
    s.holz = keep.holz || {};
  }
  return s;
}
const T = i => S.tiles[i];
const idx = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? -1 : y * N + x;
const nbrs = t => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => idx(t.x + a, t.y + b)).filter(i => i >= 0).map(T);
const isWater = (x, y) => { const i = idx(x, y); return i < 0 || T(i).kind === 'water'; };
function soilOf(t) { if (t.kind !== 'land') return -1; let s = 0; D.soilXP.forEach((v, i) => { if (t.sx >= v) s = i; }); return s; }
const grown = p => !!p && p.age >= SP[p.id].grow;
// Ernteart je Wuchsform: fällen (Baum), ganz ernten (Kraut, Gras, Schilf), pflücken (Strauch, Kletterpflanze)
const HT = id => D.harvestTypes[SP[id].form] || D.harvestTypes.herb;
// erntereif: ausgewachsen, beim Pflücken außerdem Früchte nachgewachsen und nicht Winter
const ripe = p => grown(p) && (HT(p.id).kind !== 'pick' || (!(p.fr > 0) && season() !== 'Winter'));
// was Siedler von selbst ernten: alles außer Bäumen (Fällen entscheidest du)
const settlerCrop = p => ripe(p) && HT(p.id).kind !== 'fell';
const fitOf = (t, id) => (t.g && D.fit[id] && D.fit[id][t.g]) || 0;
// Klima: Vorliebe der Art für die Zone des Felds; Wetter: wirkt nur aufs Wachstum
const climF = (t, id) => { const c = D.climPref[id] || {}; return c.likes === t.cl ? D.clim.like : c.hates === t.cl ? D.clim.hate : 1; };
function wxF(t, id) {
  const w = S.wx.k, W = D.weather[w];
  if (w === 'trocken') return t.cl === 'feucht' || t.g === 'aue' || t.g === 'moor' || (D.climPref[id] || {}).dry ? 1 : W.grow;
  if (w === 'sturm') return t.cl === 'windig' ? 0.5 : 0.9;
  return W.grow;
}
const yieldF = (t, id) => fitOf(t, id) * climF(t, id);
const growF = (t, id) => yieldF(t, id) * wxF(t, id) * (t.pest > 0 ? D.eco.pestGrow : 1);
const improveOf = t => t.g ? D.ground[t.g].improve : 0;
const num = v => String(Math.round(v * 10) / 10).replace('.', ',');
const fitText = f => (f >= 1.25 ? 'Lieblingsstandort' : f >= 1.05 ? 'wächst hier sehr gut' : f >= 1 ? 'wächst hier gut' : 'wächst hier langsam') + (f !== 1 ? ` · ×${num(f)}` : '');
// Platz: jedes Feld hat D.slots Plätze (2×2), kleine Pflanzen brauchen einen, Bäume alle
const spaceOf = id => D.space[SP[id].form] || 1;
const plantsOf = t => t.plants || [];
const usedSlots = t => new Set(plantsOf(t).flatMap(p => p.sl));
const freeSpace = t => D.slots - usedSlots(t).size;
function slotsFor(t, id) {
  const u = usedSlots(t), n = spaceOf(id);
  const opts = n >= 4 ? [[0, 1, 2, 3]] : n >= 2 ? [[0, 1], [2, 3], [0, 2], [1, 3]] : [[0], [1], [2], [3]];
  return opts.find(o => o.every(s => !u.has(s))) || null;
}
const allPlants = () => S.tiles.flatMap(t => plantsOf(t).map(p => [t, p]));
const free = t => t && (t.kind === 'land' || t.kind === 'sand') && t.g !== 'gipfel' && !t.dep && !plantsOf(t).length && !t.bld;
// Brücke: nur auf einem Flussfeld, das zwei gegenüberliegende begehbare Ufer hat
const landOK = t => !!t && (t.kind === 'land' || t.kind === 'sand') && t.g !== 'gipfel';
function bridgeAxis(t) {
  if (!t || t.kind !== 'river' || t.bld) return null;
  const at = (a, b) => S.tiles[idx(t.x + a, t.y + b)];
  if (landOK(at(1, 0)) && landOK(at(-1, 0))) return 'x';
  if (landOK(at(0, 1)) && landOK(at(0, -1))) return 'y';
  return null;
}
const count = id => S.tiles.filter(t => t.bld === id).length;
const housing = () => D.buildings.filter(b => b.house).reduce((s, b) => s + count(b.id) * b.house, 0);
const woodTotal = () => Object.values(S.holz).reduce((a, b) => a + b, 0);
const woodKinds = () => Object.values(S.holz).filter(v => v > 0).length;
// Kosten 'holz:eiche' = Holz genau dieser Baumart; 'holz' = beliebiges Holz
const woodOf = k => k.startsWith('holz:') ? k.slice(5) : null;
const have = k => k === 'holz' ? woodTotal() : woodOf(k) ? (S.holz[woodOf(k)] || 0) : (S.inv[k] || 0);
const resName = k => woodOf(k) ? (SP[woodOf(k)].wood || SP[woodOf(k)].n + 'holz') : D.res[k].n;
const resCol = k => woodOf(k) ? SP[woodOf(k)].trunk || D.res.holz.c : D.res[k].c;
// reicht das Lager? Holz bestimmter Arten wird zuerst reserviert, „beliebiges Holz“ muss aus dem Rest kommen
function canAfford(cost) {
  let spec = 0;
  for (const [k, v] of Object.entries(cost)) { if (have(k) < v) return false; if (woodOf(k)) spec += v; }
  return !cost.holz || woodTotal() - spec >= cost.holz;
}
function spend(cost, kinds = 0) {
  for (const [k, v] of Object.entries(cost)) if (woodOf(k)) S.holz[woodOf(k)] -= v;
  for (const [k, v] of Object.entries(cost)) {
    if (woodOf(k)) continue;
    if (k !== 'holz') { S.inv[k] -= v; continue; }
    const ids = () => Object.keys(S.holz).filter(i => S.holz[i] > 0).sort((a, c) => S.holz[c] - S.holz[a]);
    let need = v;
    ids().slice(0, kinds).forEach(i => { S.holz[i]--; need--; });   // je 1 aus den nötigen Arten
    while (need > 0) { S.holz[ids()[0]]--; need--; }
  }
}
function add(k, n, sid) { if (k === 'holz') S.holz[sid] = (S.holz[sid] || 0) + n; else S.inv[k] = (S.inv[k] || 0) + n; }
const missingSpecies = b => (b.species || []).filter(id => !S.unlocked[id]);
function canPay(b) {
  if (!canAfford(b.cost)) return false;
  if (missingSpecies(b).length) return false;
  return !(b.woodKinds && woodKinds() < b.woodKinds);
}
const pay = b => spend(b.cost, b.woodKinds || 0);
// Küste: Richtung zum offenen Meer (meiste Wasserfelder in dieser Richtung), null wenn kein Meer angrenzt
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function seaDir(t) {
  if (!t) return null;
  let best = null, bn = 0;
  for (let d = 0; d < 4; d++) {
    const [a, b] = DIRS[d]; if (!isWater(t.x + a, t.y + b)) continue;
    let n = 0; for (let k = 1; k <= 4; k++) if (isWater(t.x + a * k, t.y + b * k)) n++;
    if (n > bn) { bn = n; best = d; }
  }
  return best;
}
const nearBld = (t, id, r) => S.tiles.some(o => o.bld === id && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= r);
// darf Gebäude b hier stehen? Gibt einen Grund zurück oder ''
function placeWhy(t, b) {
  if (t && t.y * N + t.x === home) return 'Hier liegt dein Floß. Wähle ein anderes Feld.';
  if (b.max && count(b.id) >= b.max) return `Es gibt schon ${b.max === 1 ? 'einen' : b.max} ${b.n}.`;
  if (b.coast && seaDir(t) === null) return `${b.n} muss direkt am Meer stehen.`;
  if (b.near && !nearBld(t, b.near, 2)) return `${b.n} muss höchstens 2 Felder neben dem ${BD[b.near].n} stehen.`;
  return '';
}

function needs() {
  const n = S.pop.n;
  const t1 = [['Nahrung (oder Fisch)', S.inv.nahrung + S.inv.fisch > 0], ['Wasser (Brunnen)', count('brunnen') > 0], ['Unterkunft (Hütte oder Haus)', housing() > 0]];
  const t2 = [['Möbel (Bank)', count('bank') > 0], ['Werkzeug (Werkbank)', count('werkbank') > 0], ['Kleidung (Webrahmen)', count('webrahmen') > 0]];
  const t3 = [['Bier (Brauerei, Bier im Lager)', count('brauerei') > 0 && S.inv.bier > 0], ['Gemeinschaft (Marktplatz)', count('marktplatz') > 0], ['Gesundheit (Kräutergarten)', count('kraeutergarten') > 0]];
  const ok1 = n > 0 && t1.every(x => x[1]), ok2 = ok1 && t2.every(x => x[1]);
  return { t1, t2, t3, ok1, ok2, ok3: ok2 && t3.every(x => x[1]) };
}
// Barometer: jedes Bedürfnis 0…1 für die ganze Siedlung. Gewichte und Namen in DATA.needs.
const clamp01 = v => Math.max(0, Math.min(1, v));
function needVals() {
  const n = Math.max(1, S.pop.n), cap = housing(), fw = count('lehmhaus') * BD.lehmhaus.house;
  const green = (bioC.parts.find(p => p[0] === 'Stadtgrün') || [0, 0])[1];
  const brew = count('brauerei') > 0 && S.inv.bier > 0, markt = count('marktplatz') > 0;
  return {
    essen: clamp01(0.75 * Math.min(1, S.inv.nahrung / (3 * n)) + 0.25 * Math.min(1, S.inv.fisch / n) + (S.inv.nahrung + S.inv.fisch > 0 ? 0.05 : 0)),
    wasser: clamp01(count('brunnen') * 8 / n),
    wohnen: cap ? clamp01(0.55 + 0.45 * fw / cap) : 0,
    komfort: ['bank', 'werkbank', 'webrahmen', 'schmiede'].filter(b => count(b) > 0).length / 4,
    gesund: clamp01(0.3 + (count('kraeutergarten') ? 0.35 : 0) + 0.35 * Math.min(1, S.inv.heilstoff / Math.max(1, n / 3))),
    gemein: clamp01(0.2 + (markt ? 0.4 : 0) + (brew ? 0.4 : 0)),
    natur: clamp01(0.5 * bioC.total / D.city.bio + 0.5 * green)
  };
}
// Zufriedenheit einer Person: gewichteter Mittelwert, die Eigenheit verdoppelt ein Gewicht
function moodOf(nv, p) {
  let s = 0, w = 0;
  for (const [k, d] of Object.entries(D.needs)) { const g = d.w * (p && D.traits[p.tr] && D.traits[p.tr].need === k ? 2 : 1); s += nv[k] * g; w += g; }
  return Math.min(1, s / w + (p && p.wish ? R.wishMood : 0));   // erfüllter Wunsch macht zufriedener
}
function mood() {
  if (!S.people.length) return null;
  const nv = needVals(); return S.people.reduce((s, p) => s + moodOf(nv, p), 0) / S.people.length;
}
const worst = (nv, p) => Object.keys(D.needs).reduce((a, k) => nv[k] * (D.traits[p.tr].need === k ? 0.7 : 1) < nv[a] * (D.traits[p.tr].need === a ? 0.7 : 1) ? k : a);
function newPerson() {
  const female = Math.random() < 0.5, used = new Set(S.people.map(p => p.n)), list = D.names[female ? 'f' : 'm'].filter(x => !used.has(x));
  const n = list.length ? list[Math.floor(Math.random() * list.length)] : D.names[female ? 'f' : 'm'][S.pid % 16] + ' ' + (S.pid + 1);
  return { id: ++S.pid, n, f: female, tr: Math.floor(Math.random() * D.traits.length), look: Math.floor(Math.random() * 1e6), bio: Math.floor(Math.random() * 2), wish: false };
}
const bioOf = p => D.bios[p.tr] || D.bios[0];
const traitName = p => { const t = D.traits[p.tr]; return p.f ? t.n : t.m; };

function bio() {
  const pl = allPlants().filter(([, p]) => p.age >= SP[p.id].grow * 0.5);
  const cnt = {}; pl.forEach(([, p]) => { cnt[p.id] = (cnt[p.id] || 0) + 1; });
  const k = Object.keys(cnt).length, n = pl.length;
  let even = 0;
  if (k > 1) even = -Object.values(cnt).reduce((s, c) => s + (c / n) * Math.log(c / n), 0) / Math.log(k);
  const habs = new Set(Object.keys(cnt).map(i => SP[i].hab)).size;
  // vernetzt: auf demselben Feld oder daneben wächst eine Art aus einem anderen Lebensraum
  const otherHab = (t, p) => [t, ...nbrs(t)].some(o => plantsOf(o).some(q => q !== p && SP[q.id].hab !== SP[p.id].hab));
  const link = n ? pl.filter(([t, p]) => otherHab(t, p)).length / n : 0;
  // Stadtgrün: Gebäude, neben denen etwas wächst
  const blds = S.tiles.filter(t => t.bld && t.bld !== 'insektenhotel' && t.bld !== 'bruecke');
  const green = blds.length ? blds.filter(t => nbrs(t).some(o => plantsOf(o).length)).length / blds.length : 0;
  const parts = [
    ['Artenzahl', Math.min(1, k / 10), `${k} Arten auf der Insel`],
    ['Ausgewogenheit', even * Math.min(1, k / 4), 'keine Art dominiert die Fläche'],
    ['Lebensräume', habs / 4, `${habs} von 4: Wiese, Hecke, Wald, Feuchtgebiet`],
    ['Vernetzung', link, 'Arten verschiedener Lebensräume wachsen nebeneinander'],
    ['Stadtgrün', green, blds.length ? `${Math.round(green * 100)} % der Gebäude haben Pflanzen nebenan` : 'noch keine Gebäude'],
    ['Naturbauten', Math.min(1, count('insektenhotel') / 2), 'Insektenhotels']
  ];
  return { parts, total: parts.reduce((s, p) => s + p[1], 0) / parts.length };
}
const bioMult = () => 1 + R.bioHarvest * bioC.total;
const cityDone = () => S.pop.n >= D.city.pop && needs().ok3 && bioC.total >= D.city.bio && (mood() || 0) >= D.city.mood;

// ---------- Geschichte: Fiete erzählt, was als Nächstes zu tun ist ----------
const STORY = D.story, HERO = D.hero.n;
const plantedOn = id => S.tiles.filter(t => (t.plants || []).some(q => q.id === id)).length;
const flowerKinds = () => new Set(allPlants().map(([, q]) => q.id).filter(id => SP[id].flower)).size;
// Bedingungen aus den Daten auswerten; mehrere mit Komma müssen alle stimmen
function checkOf(str) {
  return str.split(',').every(c => {
    const [k, a, b] = c.split(':');
    switch (k) {
      case 'unlock': return !!S.unlocked[a];
      case 'planted': return plantedOn(a) >= +b;
      case 'soil': return S.tiles.some(t => soilOf(t) >= +a);
      case 'bld': return count(a) > 0;
      case 'pop': return S.pop.n >= +a;
      case 'tree+grass': return D.species.some(sp => sp.form === 'tree' && S.unlocked[sp.id]) && D.species.some(sp => sp.grp === 'gras' && S.unlocked[sp.id]);
      case 'brewed': return S.brewed > 0;
      case 'need2': return needs().ok2;
      case 'need3': return needs().ok3;
      case 'bio': return bioC.total >= +a;
      case 'boat': return (S.boats || []).length > 0;
      case 'city': return cityDone();
      case 'flowers': return flowerKinds() >= +a;
      default: return false;
    }
  });
}
// „unlock:hopfen,gerste“ als zwei Bedingungen lesen
// Teile ohne eigene Art übernehmen die der vorigen: 'unlock:hopfen,gerste' = 'unlock:hopfen,unlock:gerste'
const expand = str => { let key = ''; return str.split(',').map(c => { if (c.includes(':')) { key = c.split(':')[0]; return c; } return key ? key + ':' + c : c; }).join(','); };
const chapter = () => STORY[S.story];
// Arten, nach denen der aktuelle Auftrag oder ein Siedlerwunsch fragt
const wanted = () => [chapter() && expand(chapter().check), ...S.people.filter(p => !p.wish).map(p => bioOf(p).check)].filter(Boolean).join(',').split(',').map(c => c.split(':')).filter(([k]) => k === 'unlock' || k === 'planted').map(([, a]) => a);
let storyWait = 0;
function checkGoals() {
  const c = chapter(); if (!c) return;
  if (checkOf(expand(c.check))) {
    S.story++; S.storySeen = false; storyWait = 2.5;
    talk(null, c.done, 7);
    if (cast) cast.say = { text: c.done.split(/[.!?]/)[0] + '!', t: 4 };
  }
  // Wünsche der Siedler
  for (const p of S.people) if (!p.wish && checkOf(bioOf(p).check)) {
    p.wish = true; S.inv.samen += R.wishSeeds;
    talk(p, `${bioOf(p).thanks} (+${R.wishSeeds} Samen)`, 7);
    const w = walkers.find(x => x.p === p); if (w) w.say = { text: 'Danke!', t: 3 };
  }
}
// neues Kapitel erzählen, sobald nichts anderes offen ist
function storyTick(dt) {
  if (S.storySeen || !chapter() || (window.Intro && Intro.running)) return;
  if ((storyWait -= dt) > 0 || !$('modal').hidden) return;
  storyDialog();
}
// Erzählung in zwei Schritten: erst kommen Fietes Sätze nacheinander (wie getippt), dann wird der Auftrag allein vorgestellt
let storyUI = null, typer = 0;
function storyDialog() {
  const c = chapter(); if (!c) return;
  S.storySeen = true; save();
  storyUI = { n: 1, step: 'lines' }; storyRender();
  if (cast) cast.say = { text: c.lines[0].split(/(?<=[.!?…])\s/)[0], t: 5 };
}
// Art, nach der ein Auftrag fragt (fürs Bild in der Auftragskarte)
const taskSpecies = c => { const m = expand(c.check).split(',').map(x => x.split(':')).find(([k]) => k === 'unlock' || k === 'planted'); return m && SP[m[1]]; };
function storyRender() {
  const c = chapter(), u = storyUI; if (!c || !u) return;
  clearInterval(typer);
  if (u.step === 'lines') {
    const last = u.n >= c.lines.length;
    modal(`<div class="story"><img class="avatar big" src="${avatar(null)}" alt=""><div class="bubbles"><b class="who">${HERO}</b>${c.lines.slice(0, u.n).map((l, i) => `<p class="bubble${i === u.n - 1 ? ' new' : ''}">${i === u.n - 1 ? '' : l}</p>`).join('')}</div></div>
      <div class="acts end"><span class="sub">${u.n} / ${c.lines.length}</span><button class="primary" data-act="story-next">${last ? 'Zum Auftrag ›' : 'Weiter ›'}</button></div>`);
    // der neueste Satz erscheint Buchstabe für Buchstabe
    const el = $('mcard').querySelector('.bubble.new'), text = c.lines[u.n - 1]; let i = 0;
    u.typing = true;
    typer = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typer); u.typing = false; } }, 28);
    u.full = () => { clearInterval(typer); el.textContent = text; u.typing = false; };
    return;
  }
  const sp = taskSpecies(c), first = S.story === 0;
  modal(`<div class="taskcard">${sp ? `<img class="tthumb" src="${thumb(sp)}" alt="">` : `<img class="avatar big" src="${avatar(null)}" alt="">`}
    <small>${first ? 'Dein erster Auftrag' : `Auftrag ${S.story + 1} von ${STORY.length}`}</small>
    <h2>${c.task}</h2><p>${c.hint}</p></div>
    <div class="acts end"><button data-act="story-back">‹ Nochmal hören</button><button class="primary" data-act="story-go">Los geht’s!</button></div>
    ${first ? '<p class="sub">Tipp: Ziehen verschiebt die Insel, zwei Finger oder das Mausrad zoomen. Tippst du Fiete an, kannst du selbst über die Insel laufen.</p>' : ''}`);
}
function storyNext() {
  const c = chapter(), u = storyUI; if (!c || !u) return;
  if (u.typing) return u.full();   // erst den Satz fertig zeigen
  if (u.n < c.lines.length) u.n++; else u.step = 'task';
  storyRender();
}

// Porträt einer Figur (null = Fiete), einmal gezeichnet
const avatars = {};
function avatar(p) {
  const key = p ? 'p' + p.id : 'hero';
  if (avatars[key]) return avatars[key];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.scale(2, 2);
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#cfe6ef'); gr.addColorStop(1, '#9cc7a4'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  A.human(g, 31, 128, 1.95, p ? A.LOOKS.settler(p.look, p.f) : A.LOOKS.castaway, 0, false, 1, 0, 'stand');
  return (avatars[key] = c.toDataURL());
}
// Sprechblase unten: Figur mit Bild, Name und Text. Bleibt lange genug zum Lesen (nach Textlänge),
// beim Darüberfahren oder Antippen bleibt sie stehen, mit × schließt man sie.
function talk(p, text, sec = 6) {
  if (quiet) return;
  const el = document.createElement('div'); el.className = 'talk';
  el.innerHTML = `<img class="avatar" src="${avatar(p)}" alt=""><span><b>${p ? p.n : HERO}</b>${text}</span><button class="tx" aria-label="Schließen">×</button>`;
  const life = Math.max(sec, 8 + text.length / 11) * 1000;   // etwa 11 Zeichen pro Sekunde, mindestens 8 Sekunden
  let timer = setTimeout(() => el.remove(), life);
  const hold = () => { clearTimeout(timer); el.classList.add('held'); };
  el.addEventListener('pointerenter', hold); el.addEventListener('pointerdown', hold);
  el.addEventListener('pointerleave', () => { if (el.isConnected) timer = setTimeout(() => el.remove(), 6000); });
  el.querySelector('.tx').onclick = () => el.remove();
  $('talks').appendChild(el); while ($('talks').children.length > 3) $('talks').firstChild.remove();
  S.log = S.log || []; S.log.push({ who: p ? p.n : HERO, pid: p ? p.id : 0, text, day: dateText(), t: clockText() }); if (S.log.length > 40) S.log.shift();
}
// einmalige Bemerkungen zu dem, was auf der Insel passiert
function remark(key, text, p = null) { S.told = S.told || {}; if (S.told[key]) return; S.told[key] = 1; talk(p, text, 9); }

// ---------- Aktionen ----------
function doScan(id, conf) {
  const sp = SP[id], day = today(), out = { id, conf, first: false, gains: {}, notes: [] };
  if (!S.unlocked[id]) {
    S.unlocked[id] = { day, n: 1 }; out.first = true;
    S.inv.samen += R.firstScanSeeds; out.gains.samen = R.firstScanSeeds;
  } else {
    const prev = S.scans.filter(s => s.id === id && s.day === day).length;
    let f = R.scanFactors[Math.min(prev, R.scanFactors.length - 1)];
    if (f < 1) out.notes.push(`${prev + 1}. Scan dieser Art heute: Ertrag ×${String(f).replace('.', ',')}`);
    if (conf < R.lowConfidence) { f *= 0.5; out.notes.push('Unsichere Erkennung: halber Ertrag'); }
    if (!S.scans.slice(-3).some(s => s.id === id)) { f *= R.varietyBonus; out.notes.push('Abwechslungsbonus ×1,2'); }
    for (const [k, v] of Object.entries(sp.scan)) { const g = roundP(v * f); if (g) { add(k, g, id); out.gains[k] = (out.gains[k] || 0) + g; } }
    const sd = roundP(f); if (sd) { S.inv.samen += sd; out.gains.samen = (out.gains.samen || 0) + sd; }
    S.unlocked[id].n++;
  }
  S.scans.push({ id, day }); if (S.scans.length > 200) S.scans.shift();
  return out;
}
// Ernte: ein bestimmter Bestand oder alle reifen Pflanzen des Felds. Der Standort wirkt auf den Ertrag.
// Bäume werden gefällt (ein Stumpf bleibt), Kräuter und Gräser verschwinden (Samen zurück), Sträucher und Hopfen werden gepflückt.
// bySettler: Siedler ernten nur, was nicht gefällt wird, und säen Kräuter und Gräser gleich wieder aus.
function harvest(t, only, bySettler) {
  const ps = plantsOf(t).filter(p => (bySettler ? settlerCrop(p) : ripe(p)) && (!only || p === only)); if (!ps.length) return;
  const m = bioMult(), sum = {};
  for (const p of ps) {
    const sp = SP[p.id], ht = HT(p.id), f = yieldF(t, p.id) * (sp.bees ? beeF(t) : 1) * (t.pest > 0 ? E.pestYield : 1);
    if (sp.bees && beeF(t) < 0.8 && !quiet) remark('nobees', `Der ${sp.n} trägt kaum Früchte. Ihm fehlen Bienen! Pflanz Blühpflanzen wie Löwenzahn, Kamille oder Schafgarbe in die Nähe.`, voice('essen'));
    for (const [k, v] of Object.entries(sp.harvest)) { const n = roundP(v * m * f); if (n) { add(k, n, p.id); sum[k] = (sum[k] || 0) + n; } }
    if (ht.kind === 'pick') { p.fr = ht.regrow; continue; }
    if (bySettler) { p.age = 0; continue; }   // gleich neu ausgesät
    if (ht.seeds) { S.inv.samen += ht.seeds; sum.samen = (sum.samen || 0) + ht.seeds; }
    t.plants.splice(t.plants.indexOf(p), 1);
    if (ht.kind === 'fell') { t.stump = { id: p.id, left: ht.stump }; if (!quiet) remark('stumpf', `Der Baum ist gefällt. Der Stumpf bleibt eine Weile stehen und verrottet. Pilze und Käfer machen daraus wieder guten Boden.`); }
  }
  if (!quiet) floatAt(t, Object.entries(sum).map(([k, n]) => '+' + n + ' ' + D.res[k].n).join('  ') || 'kein Ertrag');
}
function plant(t, id) {
  const sp = SP[id];
  if (!t || t.kind !== 'land' || t.bld) return toast('Hier kann nichts wachsen.');
  if (t.g === 'fels' || t.g === 'gipfel') return toast('Auf nacktem Fels wächst nichts.');
  if (t.dep) return toast(`Hier liegt ein Vorkommen: ${D.deposits[t.dep].n}.`);
  if (!fitOf(t, id)) return toast(`${sp.n} wächst nicht auf ${D.ground[t.g].n}.`);
  if (soilOf(t) < sp.soil) return toast(`${sp.n} braucht mindestens ${D.soils[sp.soil]}.`);
  if (t.stump && spaceOf(id) > 2) return toast('Hier steht noch ein Baumstumpf. Er muss erst verrotten, bevor hier wieder etwas Großes wachsen kann.');
  const sl = slotsFor(t, id);
  if (!sl) return toast(`Zu wenig Platz: ${sp.n} braucht ${spaceOf(id)} von ${D.slots} Plätzen, frei sind ${freeSpace(t)}.`);
  if (S.inv.samen < 1) return toast('Keine Samen mehr. Scanne Pflanzen, um Samen zu bekommen.');
  S.inv.samen--; t.plants.push({ id, age: 0, sl }); floatAt(t, sp.n);
  return true;
}
function build(t, id) {
  const b = BD[id];
  if (b.river) {
    if (!t || t.kind !== 'river') return toast('Eine Brücke kommt auf ein Flussfeld.');
    if (!bridgeAxis(t)) return toast('Hier fehlt ein Ufer: Die Brücke braucht auf beiden Seiten festen Boden.');
  } else {
    if (t && t.kind === 'river') return toast('Im Fluss kann man nur Brücken bauen.');
    if (t && t.dep) return toast(`Hier liegt ein Vorkommen: ${D.deposits[t.dep].n}. Darauf kann man nicht bauen.`);
    if (!free(t)) return toast('Hier ist kein Platz. Gebäude brauchen ein Feld ohne Pflanzen.');
    if (t.g === 'fels' || t.g === 'gipfel') return toast('Auf nacktem Fels kann man nicht bauen. Hier kannst du Steine brechen.');
  }
  if (b.tier > S.lvl + 1) return toast('Noch nicht freigeschaltet.');
  const why = !b.river && placeWhy(t, b); if (why) return toast(why);
  const miss = missingSpecies(b);
  if (miss.length) return toast(`Dafür musst du erst fotografieren: ${miss.map(i => SP[i].n).join(', ')}.`);
  if (!canPay(b)) return toast('Dir fehlen Ressourcen.');
  pay(b); if (b.river) t.ax = bridgeAxis(t); if (b.coast) t.dir = seaDir(t); t.bld = id; navVer++; floatAt(t, b.n + ' gebaut');
  if (id === 'werft' && !S.ship) S.ship = { on: false, stage: 0, prog: 0, paid: false };
  return true;
}
function strand() {
  if (S.strand > 0) return;
  const [a, b] = R.strandStones, st = a + Math.floor(Math.random() * (b - a + 1));
  S.inv.steine += st; S.strand = R.strandCooldown;
  toast(`Strandgut: +${st} Steine`);
}
// Vorkommen nutzen: Lehm stechen, Erz abbauen, angeln. Danach erholt sich das Vorkommen.
function collect(t, who) {
  const d = t && t.dep && D.deposits[t.dep]; if (!d || t.dcd > 0) return;
  const [a, b] = d.amount, n = a + Math.floor(Math.random() * (b - a + 1)) - (who ? 1 : 0);
  if (n > 0) add(d.res, n);
  t.dcd = d.cd; floatAt(t, n > 0 ? `+${n} ${D.res[d.res].n}` : 'nichts gefangen');
}
function quarry() {
  if ((S.quarry || 0) > 0) return;
  const [a, b] = R.quarryStones, st = a + Math.floor(Math.random() * (b - a + 1));
  S.inv.steine += st; S.quarry = R.quarryCooldown;
  toast(`Am Fels gebrochen: +${st} Steine`);
}

// ---------- Schiffbau und Seefahrt ----------
const SHIP = D.ships.schaluppe;
const shipStage = () => S.ship && SHIP.stages[S.ship.stage];
const windNow = () => D.wind[S.wx.k] || { n: '–', speed: 1 };
// Arbeitstempo der Werft: nachts und bei Sturm ruht sie, mit mehr Siedlern geht es schneller (voll ab 6)
function shipRate() {
  if (!S.ship || !S.ship.on || !S.ship.paid || asleepHours() || S.wx.k === 'sturm' || !S.pop.n) return 0;
  return 0.4 + 0.6 * Math.min(1, S.pop.n / 6);
}
const asleepHours = () => inSpan(hour(), CK.sleep[0], CK.sleep[1]);
function shipTick(dt) {
  const sh = S.ship; if (!sh || !sh.on || !count('werft')) return;
  const st = shipStage(); if (!st) return;
  if (!sh.paid) { if (canAfford(st.cost)) { spend(st.cost); sh.paid = true; sh.prog = 0; if (!quiet) toast(`Werft: ${st.n} beginnt.`, 'good'); } else return; }
  sh.prog += dt * shipRate() / HOURSEC;
  if (sh.prog >= st.hours) {
    sh.stage++; sh.paid = false; sh.prog = 0;
    const wt = S.tiles.find(t => t.bld === 'werft');
    if (sh.stage >= SHIP.stages.length) {   // Stapellauf
      S.boats.push({ n: SHIP.n + (S.boats.length ? ' ' + (S.boats.length + 1) : ''), at: 'hafen', left: 0, total: 0, catch: 0 });
      S.ship = { on: false, stage: 0, prog: 0, paid: false };
      if (wt) floatAt(wt, 'Stapellauf!');
      toast(`Stapellauf! Die ${SHIP.n} liegt jetzt am Hafen.`, 'good');
    } else if (wt) floatAt(wt, st.n + ' fertig');
  }
}
// Ausfahrt zum Fischen: Dauer hängt vom Wind ab, bei Sturm bleibt das Boot im Hafen
function voyageWhy(b) {
  if (!b || b.at !== 'hafen') return 'Das Boot ist gerade auf See.';
  if (!count('hafen')) return 'Ohne Hafen kann niemand ablegen.';
  if (!windNow().speed) return 'Sturm: Kein Segelboot läuft aus.';
  if (darkness() > 0.5) return 'Nachts segelt hier niemand hinaus.';
  if (S.pop.n < D.voyage.crew) return `Es braucht mindestens ${D.voyage.crew} Siedler als Mannschaft.`;
  return '';
}
function startVoyage(b) {
  const why = voyageWhy(b); if (why) return toast(why);
  b.at = 'see'; b.total = b.left = D.voyage.dur / windNow().speed; b.storm = false;
  toast(`Die ${b.n} legt ab. Wind: ${windNow().n}.`);
  return true;
}
function boatTick(dt) {
  for (const b of S.boats || []) {
    if (b.at !== 'see') continue;
    if (S.wx.k === 'sturm' && !b.storm && b.left > b.total * 0.15) { b.storm = true; b.left = Math.min(b.left, b.total * 0.15); if (!quiet) toast(`Sturm! Die ${b.n} kehrt um.`, 'bad'); }
    b.left -= dt;
    if (b.left <= 0) {
      const [a, c] = D.voyage.fish, n = Math.round((a + Math.random() * (c - a)) * (b.storm ? 0.5 : 1));
      b.at = 'hafen'; b.left = 0; S.inv.fisch += n; b.catch = (b.catch || 0) + n;
      const ht = S.tiles.find(t => t.bld === 'hafen'); if (ht) floatAt(ht, `+${n} Fisch`);
      if (!quiet) toast(`Die ${b.n} ist zurück: +${n} Fisch.`, 'good');
    }
  }
}


// ---------- Ökologie: Bestäuber, Schädlinge, Nützlinge ----------
const E = D.eco;
let beeN = new Uint8Array(N * N);   // Blütenfelder in der Nähe, je Feld
const isFlowerTile = t => (t.plants || []).some(q => SP[q.id].flower && q.age >= SP[q.id].grow * 0.6);
function ecoMap() {
  const fl = S.tiles.map(isFlowerTile), r = E.beeRadius, out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let n = 0;
    for (let b = Math.max(0, y - r); b <= Math.min(N - 1, y + r); b++) for (let a = Math.max(0, x - r); a <= Math.min(N - 1, x + r); a++) if (fl[b * N + a]) n++;
    out[y * N + x] = Math.min(255, n);
  }
  beeN = out;
}
const beeF = t => Math.min(E.beeMax, E.beeMin + E.beePer * beeN[t.y * N + t.x]);
const insectWeather = () => darkness() < 0.4 && season() !== 'Winter' && !['regen', 'sturm', 'schnee'].includes(S.wx.k);
// eine Person mit passender Eigenheit sagt es, sonst Fiete
const voice = need => S.people.find(p => D.traits[p.tr].need === need) || null;
function ecoTick(dt) {
  S.ecoAcc = (S.ecoAcc || 0) + dt; if (S.ecoAcc < 2) return;
  const st = S.ecoAcc; S.ecoAcc = 0;
  ecoMap();
  for (const t of S.tiles) {
    const ps = t.plants || []; if (!ps.length) { t.pest = 0; continue; }
    if (t.pest > 0) {   // Nützlinge (Marienkäfer, Schwebfliegen) kommen mit den Blüten
      const help = beeN[t.y * N + t.x];
      t.pest -= st * (1 + E.helperPer * help);
      for (const o of nbrs(t)) if (!(o.pest > 0) && (o.plants || []).some(q => q.id === ps[0].id) && Math.random() < E.pestSpread * st) o.pest = E.pestDur[0];
      if (t.pest <= 0) { t.pest = 0; if (!quiet) floatAt(t, help ? 'Marienkäfer!' : 'Schädlinge weg'); if (help) remark('nuetzling', 'Schau, Marienkäfer! Sie fressen die Blattläuse. Blühpflanzen in der Nähe locken solche Nützlinge an.', voice('natur')); }
      continue;
    }
    if (!ps.some(q => q.age >= SP[q.id].grow * 0.5)) continue;
    const id = ps[0].id; let same = 0; const kinds = new Set();
    for (let b = t.y - 1; b <= t.y + 1; b++) for (let a = t.x - 1; a <= t.x + 1; a++) {
      const o = T(idx(a, b)); if (!o || !(o.plants || []).length) continue;
      o.plants.forEach(q => kinds.add(q.id)); if (o.plants.some(q => q.id === id)) same++;
    }
    if (same >= E.monoSame - 1 && kinds.size === 1) remark('mono', `Hm, hier wächst überall nur ${SP[id].n}. Praktisch, aber Schädlinge lieben so etwas. Misch lieber andere Arten dazwischen.`);
    if (same >= E.monoSame && kinds.size <= E.monoKinds && Math.random() < E.pestChance * st) {
      t.pest = E.pestDur[0] + Math.random() * (E.pestDur[1] - E.pestDur[0]);
      if (!quiet) { floatAt(t, 'Blattläuse!'); remark('pest', `Oh nein, Blattläuse im ${SP[id].n}! Wo nur eine Art dicht an dicht steht, haben Schädlinge leichtes Spiel. Die Pflanzen wachsen jetzt langsamer und tragen weniger.`); }
    }
  }
  if (insectWeather() && beeN.some(v => v > 0)) remark('bees', 'Hörst du das Summen? Die ersten Bienen und Schmetterlinge sind da! Sie fliegen von Blüte zu Blüte und bestäuben dabei die Pflanzen.', voice('natur'));
}

// ---------- Simulation ----------
function grow(dt) {
  for (const t of S.tiles) {
    if (t.stump && (t.stump.left -= dt) <= 0) { t.sx += D.harvestTypes.tree.stumpSoil * improveOf(t); t.stump = null; if (!quiet) floatAt(t, 'Stumpf verrottet'); }
    if (!plantsOf(t).length) continue;
    const before = soilOf(t);
    for (const p of t.plants) {
      const sp = SP[p.id];
      if (p.age < sp.grow) p.age = Math.min(sp.grow, p.age + dt * growF(t, p.id));
      else if (p.fr > 0 && season() !== 'Winter') p.fr = Math.max(0, p.fr - dt * growF(t, p.id));   // Früchte reifen nach
      if (p.age >= sp.grow * R.soilFrom) {
        const b = sp.boost * dt * R.soilRate * spaceOf(p.id) / D.slots * 2;   // große Pflanzen verbessern mehr Boden
        t.sx += b * improveOf(t);
        for (const o of nbrs(t)) if (o.kind === 'land') o.sx += b * R.soilSpread * improveOf(o);
      }
    }
    const after = soilOf(t);
    if (after > before && !quiet) { floatAt(t, D.soils[after]); if (t.plants.some(q => q.id === 'weissklee')) remark('klee', 'Siehst du? Wo der Klee wächst, wird der Boden besser. Das ist der Stickstoff aus seinen Wurzelknöllchen.'); }
  }
}
// Wetter wechselt nach Zufall, gewichtet nach Jahreszeit (w in DATA.weather)
function weatherTick(dt) {
  S.wx.left -= dt; if (S.wx.left > 0) return;
  const se = season(), wt = k => D.weather[k].w[se] || 0;
  const ks = Object.keys(D.weather).filter(k => k !== S.wx.k && wt(k) > 0), tot = ks.reduce((s, k) => s + wt(k), 0);
  let r = Math.random() * tot, k = ks[0];
  for (const c of ks) { r -= wt(c); if (r <= 0) { k = c; break; } }
  const [a, b] = D.weather[k].dur; S.wx = { k, left: a + Math.random() * (b - a) };
  if (!quiet && k === 'trocken') remark('duerre', 'Puh, eine Dürre! Jetzt wachsen nur Pflanzen gut, die Trockenheit vertragen, wie Kiefer, Schafgarbe oder Kamille. Am feuchten Flussufer geht es auch.');
  if (!quiet && k === 'schnee') remark('schnee', 'Schnee! Im Winter ruhen die meisten Pflanzen. Nadelbäume wie die Kiefer bleiben trotzdem grün.');
  if (!quiet) toast('Wetter: ' + D.weather[k].n + (D.weather[k].desc ? '. ' + D.weather[k].desc : ''), k === 'regen' ? 'good' : k === 'sonne' || k === 'schnee' ? '' : 'bad');
}
function leave(p, why) {
  S.people.splice(S.people.indexOf(p), 1); S.pop.n = S.people.length;
  toast(`${p.n} hat die Insel verlassen: ${why}`, 'bad');
}
function tick(dt) {
  advanceClock(dt); grow(dt); weatherTick(dt);
  // Schneedecke: wächst bei Schnee in etwa 6 Spielstunden, taut sonst in etwa 8 (bei Sonne und Regen schneller)
  S.snow = Math.max(0, Math.min(1, (S.snow || 0) + (S.wx.k === 'schnee' ? dt / 1800 : -dt / (S.wx.k === 'sonne' || S.wx.k === 'regen' ? 1500 : 2400))));
  const P = S.pop, water = count('brunnen') > 0, food = S.inv.nahrung + S.inv.fisch > 0;
  const md = mood();
  if (S.people.length < housing() && water && food && (md === null || md >= R.moodArrive)) {
    P.arrive += dt;
    if (P.arrive >= R.arriveEvery) {
      P.arrive = 0; const p = newPerson(); S.people.push(p);
      const b = bioOf(p); if (!quiet) talk(p, `Hallo, ich bin ${p.n}! ${b.story[p.bio]} ${b.wish}`, 25);
    }
  } else P.arrive = 0;
  while (S.people.length > housing()) leave(S.people[S.people.length - 1], 'kein Platz mehr zum Wohnen.');
  P.n = S.people.length;
  if (P.n > 0) {
    P.eat += dt * P.n;   // gegessen wird Nahrung, ab und zu Fisch
    while (P.eat >= R.eatEvery) { P.eat -= R.eatEvery; if (S.inv.fisch > 0 && (Math.random() < 0.4 || S.inv.nahrung <= 0)) S.inv.fisch--; else if (S.inv.nahrung > 0) S.inv.nahrung--; }
    P.drink = (P.drink || 0) + dt * P.n;
    while (P.drink >= R.drinkEvery) { P.drink -= R.drinkEvery; if (S.inv.bier > 0) S.inv.bier--; }
    if (!food) {
      P.hunger += dt;
      if (P.hunger >= R.leaveAfter) { P.hunger = 0; leave(S.people[Math.floor(Math.random() * P.n)], 'Hunger.'); }
    } else P.hunger = Math.max(0, P.hunger - dt);
    // sehr schlechte Stimmung: nach einer Weile zieht die unzufriedenste Person weg
    if (P.n && md !== null && md < R.moodLeave) {
      P.low += dt;
      if (P.low >= R.leaveAfter) { P.low = 0; const nv = needVals(), p = S.people.reduce((a, b) => moodOf(nv, b) < moodOf(nv, a) ? b : a); leave(p, D.needs[worst(nv, p)].short); }
    } else P.low = 0;
    const nd = needs();
    if (nd.ok1) S.lvl = Math.max(S.lvl, 1);
    if (nd.ok2) S.lvl = Math.max(S.lvl, 2);
    if (nd.ok3) S.lvl = Math.max(S.lvl, 3);
    // Arbeit: zufriedene Siedler schaffen mehr. Erntejobs holen sich die Figuren ab; liegen zu viele, wird direkt geerntet.
    P.work += dt;
    if (P.n > 0 && P.work >= R.workEvery / P.n / (0.5 + (md || 0)) / (nd.ok2 ? 1.5 : 1)) {
      P.work = 0;
      if (P.jobs < R.jobCap && !quiet) P.jobs++;
      else { const ready = S.tiles.filter(t => plantsOf(t).some(settlerCrop)); if (ready.length) harvest(ready[Math.floor(Math.random() * ready.length)], null, true); }
    }
  }
  for (const t of S.tiles) if (t.dcd > 0) t.dcd = Math.max(0, t.dcd - dt);
  // Brauerei: braut, solange Gerste und Hopfen im Lager sind
  const br = count('brauerei');
  if (br) {
    const ok = Object.entries(R.brewIn).every(([k, v]) => (S.inv[k] || 0) >= v);
    if (ok) S.brew = (S.brew || 0) + dt * br;
    if (S.brew >= R.brewEvery) {
      S.brew -= R.brewEvery;
      for (const [k, v] of Object.entries(R.brewIn)) S.inv[k] -= v;
      S.inv.bier = (S.inv.bier || 0) + R.brewOut; S.brewed = (S.brewed || 0) + R.brewOut;
      const bt = S.tiles.find(t => t.bld === 'brauerei'); if (bt) floatAt(bt, `+${R.brewOut} Bier`);
    }
  }
  // Webrahmen: webt Segeltuch aus Leinfasern, sobald eine Werft steht
  const wr = count('webrahmen');
  if (wr && count('werft') && S.unlocked.lein && (S.inv.segeltuch || 0) < R.weaveCap && canAfford(R.weaveIn)) {
    S.weave = (S.weave || 0) + dt * wr;
    if (S.weave >= R.weaveEvery) { S.weave -= R.weaveEvery; spend(R.weaveIn); S.inv.segeltuch = (S.inv.segeltuch || 0) + 1; const t = S.tiles.find(t => t.bld === 'webrahmen'); if (t) floatAt(t, '+1 Segeltuch'); }
  }
  shipTick(dt); boatTick(dt); ecoTick(dt);
  const kg = count('kraeutergarten');
  if (kg) { S.herb += dt * kg; if (S.herb >= R.herbEvery) { S.herb -= R.herbEvery; S.inv.heilstoff++; } }
  S.strand = Math.max(0, S.strand - dt);
  S.quarry = Math.max(0, (S.quarry || 0) - dt);
}

// ---------- Darstellung ----------
// Welt: ein Feld ist 128 Einheiten breit; Höhe h wird mit HS in Bildschirm-Einheiten umgerechnet.
const A = window.ART, TAU = Math.PI * 2, HS = 26, CS = 1.2, SPR = 1.5, CHW = 840, PADC = 3;   // CHW: Weltgröße eines Geländestücks
const ORDER = [...Array(N * N).keys()].sort((a, b) => ((a % N) + Math.floor(a / N)) - ((b % N) + Math.floor(b / N)) || (a % N) - (b % N));
const VH = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) VH.push(hf(x, y));
const vh = (x, y) => VH[y * (N + 1) + x];
// feines Höhenraster (4 je Feld) für die Hangbeleuchtung, einmal berechnet
const FG = 4, HF = []; for (let y = 0; y <= N * FG; y++) for (let x = 0; x <= N * FG; x++) HF.push(hf(x / FG, y / FG));
function hfFine(x, y) {
  const fx = Math.max(0, Math.min(N * FG - 1e-6, x * FG)), fy = Math.max(0, Math.min(N * FG - 1e-6, y * FG)), ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, W = N * FG + 1;
  return (HF[iy * W + ix] * (1 - u) + HF[iy * W + ix + 1] * u) * (1 - v) + (HF[(iy + 1) * W + ix] * (1 - u) + HF[(iy + 1) * W + ix + 1] * u) * v;
}
function hAt(x, y) {
  const ix = Math.max(0, Math.min(N - 1, Math.floor(x))), iy = Math.max(0, Math.min(N - 1, Math.floor(y))), u = x - ix, v = y - iy;
  return (vh(ix, iy) * (1 - u) + vh(ix + 1, iy) * u) * (1 - v) + (vh(ix, iy + 1) * (1 - u) + vh(ix + 1, iy + 1) * u) * v;
}
const W2 = (x, y, h) => [(x - y) * 64, (x + y) * 32 - h * HS];
const quadOf = t => [W2(t.x, t.y, vh(t.x, t.y)), W2(t.x + 1, t.y, vh(t.x + 1, t.y)), W2(t.x + 1, t.y + 1, vh(t.x + 1, t.y + 1)), W2(t.x, t.y + 1, vh(t.x, t.y + 1))];
const baseOf = t => W2(t.x + 0.5, t.y + 0.5, hAt(t.x + 0.5, t.y + 0.5));
const stepOf = p => Math.min(5, Math.floor(p.age / SP[p.id].grow * 5 + 1e-9));

let cam = { x: 0, y: 0, z: 0.5, min: 0.2, max: 1.6, set: false };
let snowMask = null, IB = null, CB = null, chunks = [], ovc = null, OVS = 0.42, halo = null, coast = [], blobs = [], stage = [], dpr = 1, seaGrad = null, cast = null;
const sprites = {};

function sprite(key, [w, h, ax, ay], fn, lo) {
  if (lo) key += ':lo';   // grobe Fassung für die Fernsicht
  let s = sprites[key]; if (s) return s;
  const k = lo ? 0.6 : SPR, c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const g = c.getContext('2d'); g.scale(k, k); g.translate(ax, ay); fn(g);
  return (sprites[key] = { c, w, h, ax, ay });
}
function blit(s, x, y, sk, sc = 1) {
  if (!sk && sc === 1) { cx.drawImage(s.c, x - s.ax, y - s.ay, s.w, s.h); return; }
  // Kameramatrix direkt mit Verschiebung, Scherung (Wind) und Größe kombinieren: schneller als save/restore
  const z = cam.z * dpr, ex = dpr * V.W / 2 - cam.x * z, fy = dpr * V.H / 2 - cam.y * z;
  cx.setTransform(z * sc, 0, z * sk * sc, z * sc, z * x + ex, z * y + fy);
  cx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
  camT();
}
// liegt ein Objekt (Fußpunkt x, y, Ausdehnung w nach links/rechts, h nach oben) im sichtbaren Bereich?
function onScreen(x, y, w, h) {
  const hw = V.W / 2 / cam.z, hh = V.H / 2 / cam.z;
  return x + w > cam.x - hw && x - w < cam.x + hw && y + 30 > cam.y - hh && y - h < cam.y + hh;
}
// Lage einer Pflanze im Feld: allein in der Mitte, sonst auf ihren Plätzen (2×2), kleiner gezeichnet
const SLOT_UV = [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]];
function plantPos(t, p) {
  const alone = plantsOf(t).length === 1;
  const [u, v] = alone ? [0.5, 0.5] : p.sl.reduce((a, s) => [a[0] + SLOT_UV[s][0] / p.sl.length, a[1] + SLOT_UV[s][1] / p.sl.length], [0, 0]);
  const x = t.x + u, y = t.y + v;
  return { x, y, sc: alone ? 1 : R.sharedScale[spaceOf(p.id)], at: W2(x, y, hAt(x, y)) };
}

function setupWorld() {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const t of S.tiles) if (t.kind !== 'water') for (const [x, y] of quadOf(t)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  IB = { x0, x1, y0: y0 - 140, y1 };
  CB = { x0: x0 - 260, x1: x1 + 260, y0: y0 - 160, y1: y1 + 200 };
  coast = S.tiles.filter(t => t.kind !== 'water' && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => isWater(t.x + a, t.y + b)))
    .map(t => ({ t, ph: rnd(t.x * 31 + t.y) * 9 }));
  // Flachwasser rund um die Insel (unscharf, daher niedrige Auflösung)
  const s = 0.35;
  halo = document.createElement('canvas'); halo.width = Math.ceil((CB.x1 - CB.x0) * s); halo.height = Math.ceil((CB.y1 - CB.y0) * s);
  const g = halo.getContext('2d'); g.setTransform(s, 0, 0, s, -CB.x0 * s, -CB.y0 * s);
  for (const t of S.tiles) if (t.kind !== 'water') {
    const [x, y] = W2(t.x + 0.5, t.y + 0.5, 0);
    for (const [r, c, c0] of [[260, 'rgba(60,185,195,0.13)', 'rgba(60,185,195,0)'], [140, 'rgba(150,226,210,0.17)', 'rgba(150,226,210,0)']]) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c0);
      g.save(); g.translate(x, y); g.scale(1, 0.5); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
    }
  }
  // Strand-Rundungen und Geländestücke: jedes Stück kennt die Felder, die hineinragen
  blobs = coast.map(c => { const [x, y] = W2(c.t.x + 0.5 + (rnd(c.ph * 3) - 0.5) * 0.5, c.t.y + 0.5 + (rnd(c.ph * 5) - 0.5) * 0.5, 0.02); return [x, y, 62 + rnd(c.ph * 7) * 34]; });
  const boxes = S.tiles.map(t => { if (t.kind === 'water') return null; const q = quadOf(t), xs = q.map(p => p[0]), ys = q.map(p => p[1]); return [Math.min(...xs) - 34, Math.min(...ys) - 44, Math.max(...xs) + 34, Math.max(...ys) + 22]; });
  let rb = [1e9, 1e9, -1e9, -1e9];
  for (const p of RIVER) { const [x, y] = W2(p[0], p[1], hAt(p[0], p[1])); rb = [Math.min(rb[0], x - 90), Math.min(rb[1], y - 60), Math.max(rb[2], x + 90), Math.max(rb[3], y + 60)]; }
  fishSpots = S.tiles.filter(t => t.dep === 'fisch').map(t => { const wn = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => isWater(t.x + a, t.y + b)) || [0, 1]; return W2(t.x + 0.5 + wn[0] * 1.1, t.y + 0.5 + wn[1] * 1.1, 0); });
  chunks = [];
  for (let y0 = CB.y0; y0 < CB.y1; y0 += CHW) for (let x0 = CB.x0; x0 < CB.x1; x0 += CHW) {
    const ov = b => !!b && b[2] > x0 - PADC && b[0] < x0 + CHW + PADC && b[3] > y0 - PADC && b[1] < y0 + CHW + PADC;
    const tiles = ORDER.filter(i => ov(boxes[i])), bl = blobs.filter(([x, y, r]) => ov([x - r - 10, y - r / 2 - 6, x + r + 10, y + r / 2 + 6]));
    if (tiles.length || bl.length) chunks.push({ x0, y0, tiles, has: new Set(tiles), blobs: bl, river: ov(rb), c: null });
  }
  stage = []; ovc = null;
}

function rock(g, R, [x, y], r) {
  A.ell(g, x + r * 0.5, y + r * 0.2, r * 1.1, r * 0.45, 'rgba(40,40,30,.25)');
  g.save(); g.translate(x, y); g.scale(1, 0.7); A.blob(g, 0, -r * 0.5, r, A.sh('#8d8a82', (R() - 0.5) * 0.3)); g.restore();
}
// Gelände in Stücken: buildTerrain() markiert alle, buildTerrain(felder) nur die Stücke, in die diese Felder ragen.
// Gebaut wird nach und nach (pumpTerrain), sichtbare Stücke zuerst; so gibt es keinen langen Hänger.
function buildTerrain(dirty) {
  for (const ch of chunks) if (!dirty || dirty.some(i => ch.has.has(i))) ch.dirty = true;
}
const chunkVisible = ch => { const vw = V.W / 2 / cam.z, vh2 = V.H / 2 / cam.z; return ch.x0 + CHW > cam.x - vw && ch.x0 < cam.x + vw && ch.y0 + CHW > cam.y - vh2 && ch.y0 < cam.y + vh2; };
function pumpTerrain(budget) {
  const t0 = performance.now(), todo = chunks.filter(c => c.dirty).sort((a, b) => chunkVisible(b) - chunkVisible(a));
  for (const ch of todo) { if (performance.now() - t0 > budget && !(chunkVisible(ch) && !ch.c)) break; buildChunk(ch); }
}
function buildChunk(ch) {
  ch.dirty = false;
  const size = Math.ceil((CHW + 2 * PADC) * CS);
  if (!ch.c) { ch.c = document.createElement('canvas'); ch.c.width = ch.c.height = size; ch.h = document.createElement('canvas'); ch.h.width = ch.h.height = Math.ceil(size / 2); }
  const g = ch.c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size);
  g.setTransform(CS, 0, 0, CS, -(ch.x0 - PADC) * CS, -(ch.y0 - PADC) * CS); g.lineCap = 'round';
  // Strand mit nassem Saum: runde Formen machen die Küste weich
  for (const [x, y, r] of ch.blobs) A.ell(g, x, y, r + 9, (r + 9) / 2, '#c4ab76');
  for (const [x, y, r] of ch.blobs) A.ell(g, x, y, r, r / 2, D.sand);
  for (const i of ch.tiles) drawTile(g, i);
  if (ch.river) drawRiver(g);
  terrainNoise(g, ch, size);
  // halbe Auflösung für mittlere Entfernung, Übersichtsbild für die Fernsicht
  const hg = ch.h.getContext('2d'); hg.clearRect(0, 0, ch.h.width, ch.h.height); hg.drawImage(ch.c, 0, 0, ch.h.width, ch.h.height);
  if (!ovc) { ovc = document.createElement('canvas'); ovc.width = Math.ceil((CB.x1 - CB.x0) * OVS); ovc.height = Math.ceil((CB.y1 - CB.y0) * OVS); }
  snowMask = null;
  ovc.getContext('2d').drawImage(ch.c, PADC * CS, PADC * CS, CHW * CS, CHW * CS, (ch.x0 - CB.x0) * OVS, (ch.y0 - CB.y0) * OVS, CHW * OVS, CHW * OVS);
}// Farbe: Bodentyp (nackt) gemischt mit dem Grün der Bodenstufe
const SAND = A.sh(D.sand, 0), GREENMIX = [0, 0.6, 0.85, 0.95];
function col(t) {
  if (t.kind === 'sand') return SAND;
  if (t.kind === 'river') return A.mix(D.ground.aue.bare, '#5d7a3a', 0.45);
  const G = D.ground[t.g] || D.ground.lehm, s = Math.max(0, soilOf(t));
  return A.mix(G.bare, t.g === 'moor' ? A.mix(D.soilCol[s], '#3f5a2c', 0.4) : D.soilCol[s], GREENMIX[s] * G.green);
}
// Beleuchtung aus der Hangneigung (Licht von links oben), am Berg kräftiger
const lit = (x, y, k, m = 0.55) => { const e = 0.25, dx = (hfFine(x + e, y) - hfFine(x - e, y)) * 2, dy = (hfFine(x, y + e) - hfFine(x, y - e)) * 2; return Math.max(-k, Math.min(k, (dx - dy * 0.35) * m)); };
function drawTile(g, i) {
  drawGround(g, i);
  const t = T(i); if (t.dep) drawDep(g, t, (u, v) => A.bil(quadOf(t), u, v), A.rng(i * 31 + 5));
}
function drawGround(g, i) {
  const GR = {
    lehm: [['#9c9660', '#8c8650'], ['#86a24a', '#9bb85a', '#6e8f3a'], ['#5f8f36', '#4e7d2c', '#74a244'], ['#3f6e28', '#4d7d30', '#355f22']],
    sandig: [['#b8ad72', '#a89c62'], ['#a3ad5a', '#b6b86a', '#8e9a4a'], ['#7f9a44', '#93a850', '#6f8a3a'], ['#5f8236', '#6e9040', '#557530']],
    aue: [['#7d8a4a', '#6c7a40'], ['#6fa040', '#7fb04a', '#5e9036'], ['#4f8f34', '#5f9f3c', '#448030'], ['#3a7a2a', '#468a30', '#2f6a24']],
    moor: [['#5e6a3a', '#4f5a30'], ['#566e34', '#4a6230', '#6a7a3a'], ['#44622c', '#3a5626', '#577032'], ['#365424', '#2f4a20', '#46622c']],
    geroell: [['#8f916a', '#7f8460'], ['#7f9550', '#8fa25c', '#6e8546'], ['#668a40', '#5a7d38', '#76984a'], ['#4f7434', '#46692e', '#5c803a']]
  };
  const crack = (R, at, c) => {
    let [x, y] = at(0.15 + R() * 0.7, 0.15 + R() * 0.7);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 3; k++) { x += (R() - 0.5) * 18; y += (R() - 0.3) * 8; g.lineTo(x, y); }
    g.strokeStyle = c; g.lineWidth = 1.2; g.stroke();
  };
  {
    const t = T(i); if (t.kind === 'water') return;
    const q = quadOf(t), R = A.rng(i * 9973 + 7), c = col(t), at = (u, v) => A.bil(q, u, v);
    const rocky = t.g === 'fels' || t.g === 'geroell' || t.g === 'gipfel';
    // steile Felder in feinere Flächen mit eigener Schattierung teilen (von hinten nach vorn)
    const hs = [vh(t.x, t.y), vh(t.x + 1, t.y), vh(t.x + 1, t.y + 1), vh(t.x, t.y + 1)], k = rocky ? 0.36 : 0.16;
    const n = Math.max(...hs) - Math.min(...hs) > 0.35 ? 4 : 1;
    for (let d = 0; d < 2 * n - 1; d++) for (let a = 0; a < n; a++) {
      const b = d - a; if (b < 0 || b >= n) continue;
      const px = t.x + (a + 0.5) / n, py = t.y + (b + 0.5) / n;
      const f = A.shade(c, rocky ? lit(px, py, k, 0.13) + 0.07 * Math.sin(px * 5.3 + py * 2.1) * Math.cos(py * 4.7) + (R() - 0.5) * 0.05 : lit(px, py, k));
      A.poly(g, [at(a / n, b / n), at((a + 1) / n, b / n), at((a + 1) / n, (b + 1) / n), at(a / n, (b + 1) / n)], f, f, 1.2);
    }
    // Übergänge zu Nachbarn mit anderem Boden
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = idx(t.x + dx, t.y + dy); if (j < 0 || T(j).kind === 'water') continue;
      const oc = col(T(j)); if (oc.join() === c.join()) continue;
      for (let k = 0; k < 28; k++) {
        const e = R() * 0.24, s2 = R(), u = dx === 1 ? 1 - e : dx === -1 ? e : s2, v = dy === 1 ? 1 - e : dy === -1 ? e : s2, [x, y] = at(u, v);
        A.ell(g, x, y, 2 + R() * 3.5, 1.2 + R() * 1.8, A.css(oc, 0.75));
      }
    }
    for (let k = 0; k < 36; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 0.8 + R() * 1.8, 0.6 + R(), A.shade(c, (R() - 0.5) * 0.35)); }
    if (t.kind === 'river') return;   // das Wasser kommt danach als durchgehendes Band
    if (t.kind === 'sand') {
      if (R() < 0.16) rock(g, R, at(0.3 + R() * 0.4, 0.3 + R() * 0.4), 5 + R() * 8);
      if (R() < 0.1) { const [x, y] = at(0.5, 0.5); A.line(g, [x - 16, y + 3], [x + 14, y - 4], '#7d6448', 4); A.line(g, [x - 15, y + 2], [x + 13, y - 5], '#a68a66', 1.5); }
      for (let k = 0; k < 4; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 1.4, 1, '#fbf6ea'); }
      return;
    }
    if (t.g === 'fels' || t.g === 'gipfel') {
      // Gesteinsschichten, Risse, Flechten, einzelne Blöcke
      for (let k = 0; k < 4; k++) { const v = R(); A.line(g, at(0.05, v), at(0.95, v + (R() - 0.5) * 0.3), A.shade(c, -0.22 - R() * 0.1), 1.6); }
      for (let k = 0; k < 4; k++) crack(R, at, 'rgba(35,32,30,.55)');
      for (let k = 0; k < 7; k++) { const [x, y] = at(R(), R()); g.globalAlpha = 0.75; A.ell(g, x, y, 1.5 + R() * 2, 1 + R() * 1.2, ['#b9b54c', '#d58a3a', '#a4b06c', '#e0dccc'][Math.floor(R() * 4)]); g.globalAlpha = 1; }
      if (R() < 0.55) rock(g, R, at(0.2 + R() * 0.6, 0.2 + R() * 0.6), 7 + R() * 10);
      if (t.g === 'gipfel') for (let k = 0; k < 3; k++) { const [x, y] = at(0.2 + R() * 0.6, 0.2 + R() * 0.6); A.poly(g, [[x - 9, y], [x - 2, y - 16 - R() * 10], [x + 7, y]], A.shade(c, 0.1 + R() * 0.1)); A.poly(g, [[x - 2, y - 16], [x + 7, y], [x + 1, y]], A.shade(c, -0.25)); }
      return;
    }
    const s = soilOf(t), greens = GR[t.g][s], G = D.ground[t.g];
    if (t.g === 'geroell') { for (let k = 0; k < 16; k++) rock(g, R, at(R(), R()), 1.5 + R() * 3.5); if (R() < 0.3) rock(g, R, at(0.5, 0.5), 7 + R() * 5); }
    if (t.g === 'lehm' && s === 0) for (let k = 0; k < 6; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 2.5 + R() * 2, 1.5 + R(), A.shade(c, -0.2)); }
    if (t.g === 'sandig') for (let k = 0; k < 18; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 1 + R() * 1.5, 0.8, '#dcc89c'); }
    if (t.g === 'aue') for (let k = 0; k < 10; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 4 + R() * 6, 2 + R() * 2.5, 'rgba(40,70,30,.16)'); }
    if (t.g === 'moor') for (let k = 0, n = 1 + Math.floor(R() * 2); k < n; k++) {
      const [x, y] = at(0.25 + R() * 0.5, 0.25 + R() * 0.5), r = 7 + R() * 8;
      A.ell(g, x, y, r + 1.5, r / 2 + 1, '#3a3426'); A.ell(g, x, y, r, r / 2, '#3d5a66'); A.ell(g, x - r * 0.3, y - r * 0.12, r * 0.4, r * 0.1, 'rgba(190,220,230,.45)');
    }
    const nb = Math.round([6, 50, 80, 110][s] * (0.4 + 0.6 * G.green));
    for (let k = 0; k < nb; k++) {
      const [x, y] = at(R(), R());
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 3 - R() * (3 + s * 1.6 + (t.g === 'moor' ? 3 : 0)));
      g.strokeStyle = A.shade(greens[Math.floor(R() * greens.length)], (R() - 0.5) * 0.3); g.lineWidth = 1.1; g.stroke();
    }
    if (s === 3) for (let k = 0; k < 5; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 6 + R() * 6, 3 + R() * 2, 'rgba(30,60,20,.18)'); }
    if (t.g === 'moor' && s >= 1) for (let k = 0; k < 4 + s * 3; k++) { const [x, y] = at(R(), R()); A.line(g, [x, y], [x + 0.5, y - 7], '#6f7a4a', 0.8); A.ell(g, x + 0.5, y - 8, 1.8, 1.6, '#f4f2ea'); }
    else if (s >= 2) for (let k = 0; k < 4 + s * 2; k++) { const [x, y] = at(R(), R()); A.ell(g, x, y, 1.4, 1.2, ['#ffffff', '#f4d23c', '#b9a0e0', '#f3a3b5'][Math.floor(R() * 4)]); }
  }
}
// Vorkommen auf dem Gelände: Lehmgrube, Erzader, Angelplatz
function drawDep(g, t, at, R) {
  const [x, y] = at(0.5, 0.55);
  if (t.dep === 'lehm') {
    A.ell(g, x + 2, y + 2, 34, 15, 'rgba(40,25,10,.25)');
    A.ell(g, x, y, 32, 14, '#6a4428'); A.ell(g, x + 1, y + 1.5, 27, 11, '#a8683a'); A.ell(g, x + 4, y + 3, 18, 6.5, '#c07c48');
    for (let k = 0; k < 6; k++) A.line(g, [x - 18 + k * 7, y - 3 + R() * 6], [x - 13 + k * 7, y - 1 + R() * 6], 'rgba(90,50,25,.5)', 1.2);
    A.ell(g, x - 30, y - 6, 9, 5, '#8a5a34'); A.ell(g, x - 31, y - 8, 6, 3, '#a8703f');   // Aushub
    A.line(g, [x + 22, y - 4], [x + 30, y - 26], '#6b4a2b', 2.2); A.poly(g, [[x + 18, y - 6], [x + 25, y - 2], [x + 23, y + 3], [x + 16, y - 1]], '#8e9196');   // Spaten
  } else if (t.dep === 'erz') {
    for (let k = 0; k < 5; k++) {
      const [rx, ry] = at(0.25 + R() * 0.5, 0.3 + R() * 0.45), r = 6 + R() * 8;
      A.ell(g, rx + r * 0.5, ry + r * 0.2, r * 1.1, r * 0.45, 'rgba(40,40,30,.25)');
      g.save(); g.translate(rx, ry); g.scale(1, 0.75); A.blob(g, 0, -r * 0.5, r, A.sh('#7d6a60', (R() - 0.5) * 0.2));
      for (let j = 0; j < 3; j++) A.line(g, [-r * 0.6 + R() * r * 0.4, -r * 0.8 + R() * r * 0.5], [r * 0.1 + R() * r * 0.5, -r * 0.4 + R() * r * 0.4], '#b0502e', 1.8);
      A.ell(g, -r * 0.2, -r * 0.8, 1.4, 1.1, '#f0d27a'); g.restore();
    }
  } else if (t.dep === 'fisch') {
    // Angelplatz: kleiner Steg aus Treibholz zum Wasser hin, Pfähle, Netz
    const wn = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => isWater(t.x + a, t.y + b)) || [0, 1];
    const p0 = at(0.5, 0.5), p1 = W2(t.x + 0.5 + wn[0] * 0.75, t.y + 0.5 + wn[1] * 0.75, 0.05);
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, cxp = p0[0] + (p1[0] - p0[0]) * u, cyp = p0[1] + (p1[1] - p0[1]) * u;
      A.line(g, [cxp - 9, cyp + 2], [cxp + 9, cyp - 2], k % 2 ? '#9a7a54' : '#8a6a46', 4);
    }
    for (const u of [0.35, 1]) { const px = p0[0] + (p1[0] - p0[0]) * u, py = p0[1] + (p1[1] - p0[1]) * u; A.line(g, [px - 9, py + 4], [px - 9, py - 8], '#5a4028', 2.4); A.line(g, [px + 9, py], [px + 9, py - 12], '#5a4028', 2.4); }
    g.globalAlpha = 0.7; for (let k = 0; k < 5; k++) A.line(g, [x - 22 + k * 3, y - 6], [x - 14 + k * 3, y + 4], '#c9b88a', 0.7); g.globalAlpha = 1;
  }
}
// Fluss als Band in Weltkoordinaten: Ufer (Schlamm, Kies), Wasser mit Tiefe, Lichtstreifen
function riverBand(w, dz) {
  const L = [], Rt = [];
  RIVER.forEach((p, i) => {
    const a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(RIVER.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const ww = w * (0.75 + 0.35 * i / RIVER.length);   // zur Mündung hin breiter
    const lx = p[0] - ty * ww, ly = p[1] + tx * ww, rx = p[0] + ty * ww, ry = p[1] - tx * ww;
    L.push(W2(lx, ly, hAt(lx, ly) - dz)); Rt.push(W2(rx, ry, hAt(rx, ry) - dz));
  });
  return [...L, ...Rt.reverse()];
}
function drawRiver(g) {
  A.poly(g, riverBand(0.5, 0), '#6b5a3e');
  A.poly(g, riverBand(0.42, 0.02), '#8a7a5c');
  const water = riverBand(0.32, 0.06);
  const [x0, y0] = W2(RIVER[0][0], RIVER[0][1], 0), [x1, y1] = W2(RIVER[RIVER.length - 1][0], RIVER[RIVER.length - 1][1], 0);
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#4f9db0'); gr.addColorStop(1, '#2c7a95');
  A.poly(g, water, gr);
  g.save(); A.poly(g, water); g.clip();
  A.poly(g, riverBand(0.2, 0.08), 'rgba(20,70,95,.35)');   // tiefere Mitte
  const R = A.rng(77);
  for (let i = 0; i < 70; i++) { const p = RIVER[Math.floor(R() * RIVER.length)], [x, y] = W2(p[0] + (R() - 0.5) * 0.4, p[1] + (R() - 0.5) * 0.4, hAt(p[0], p[1]) - 0.06); A.ell(g, x, y, 5 + R() * 8, 1, 'rgba(255,255,255,.18)'); }
  g.restore();
  // Kiesel und Gräser am Ufer
  for (let i = 0; i < 90; i++) {
    const p = RIVER[Math.floor(R() * RIVER.length)], side = R() < 0.5 ? -1 : 1, o = 0.36 + R() * 0.12;
    const a = RIVER[Math.min(RIVER.length - 1, RIVER.indexOf(p) + 1)], tx = a[0] - p[0], ty = a[1] - p[1], l = Math.hypot(tx, ty) || 1;
    const x = p[0] - ty / l * o * side, y = p[1] + tx / l * o * side, [sx, sy] = W2(x, y, hAt(x, y));
    if (R() < 0.5) A.ell(g, sx, sy, 1.5 + R() * 2, 1 + R(), A.shade('#9a948a', (R() - 0.5) * 0.4));
    else { g.strokeStyle = '#5f8f36'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5) * 3, sy - 5 - R() * 5); g.stroke(); }
  }
}

function camT() { const z = cam.z * dpr; cx.setTransform(z, 0, 0, z, dpr * V.W / 2 - cam.x * z, dpr * V.H / 2 - cam.y * z); }
const toScreen = (x, y) => [(x - cam.x) * cam.z + V.W / 2, (y - cam.y) * cam.z + V.H / 2];

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const top = $('top').offsetHeight + 6, bot = $('bar').offsetHeight + 10;
  document.documentElement.style.setProperty('--toph', top + 'px');
  document.documentElement.style.setProperty('--barh', bot + 'px');
  V = { W, H, top, bot };
  seaGrad = cx.createLinearGradient(0, 0, 0, H); seaGrad.addColorStop(0, '#1f7894'); seaGrad.addColorStop(1, '#0d4560');
  fitCam(false);
}
function fitCam(force) {
  const ah = Math.max(120, V.H - V.top - V.bot), bw = IB.x1 - IB.x0, bh = IB.y1 - IB.y0;
  const fit = Math.min(V.W * 0.94 / bw, ah * 0.94 / bh);
  cam.min = Math.min(fit * 0.85, 0.3); cam.max = 1.6;
  if (force || !cam.set) {
    cam.z = force ? fit : Math.max(fit, 0.34);
    cam.x = (IB.x0 + IB.x1) / 2; cam.y = (IB.y0 + IB.y1) / 2 - (V.top - V.bot) / 2 / cam.z;
    if (cam.z > fit * 1.05) { const hb = baseOf(T(home)); cam.x = (cam.x + hb[0]) / 2; cam.y = (cam.y * 0.4 + hb[1] * 0.6); }
    cam.set = true;
  }
  clampCam();
}
function clampCam() {
  cam.z = Math.min(cam.max, Math.max(cam.min, cam.z));
  cam.x = Math.min(IB.x1, Math.max(IB.x0, cam.x)); cam.y = Math.min(IB.y1 + 100, Math.max(IB.y0 - 100, cam.y));
}
function zoomAt(nz, sx, sy) {
  const r = cv.getBoundingClientRect(), px = sx - r.left, py = sy - r.top;
  const wx = (px - V.W / 2) / cam.z + cam.x, wy = (py - V.H / 2) / cam.z + cam.y;
  cam.z = Math.min(cam.max, Math.max(cam.min, nz));
  cam.x = wx - (px - V.W / 2) / cam.z; cam.y = wy - (py - V.H / 2) / cam.z; clampCam();
}
function inPoly(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
function pick(sx, sy) {
  const r = cv.getBoundingClientRect();
  const wx = (sx - r.left - V.W / 2) / cam.z + cam.x, wy = (sy - r.top - V.H / 2) / cam.z + cam.y;
  for (let k = ORDER.length - 1; k >= 0; k--) { const t = T(ORDER[k]); if (t.kind !== 'water' && inPoly(wx, wy, quadOf(t))) return ORDER[k]; }
  return -1;
}
function validFor(t) {
  if (!mode || !t) return false;
  if (mode.type === 'build') return BD[mode.id].river ? !!bridgeAxis(t) : free(t) && t.g !== 'fels' && !placeWhy(t, BD[mode.id]);
  return t.kind === 'land' && !t.bld && !t.dep && fitOf(t, mode.id) > 0 && soilOf(t) >= SP[mode.id].soil && !!slotsFor(t, mode.id);
}

// ---------- Wege: begehbar sind Land und Strand, der Fluss nur auf Brücken, Gebäude und Steilwände nie ----------
const tileAt = (x, y) => { const i = idx(Math.floor(x), Math.floor(y)); return i < 0 ? null : T(i); };
const passTile = t => !!t && t.kind !== 'water' && t.g !== 'gipfel' && (t.kind === 'river' ? t.bld === 'bruecke' : !t.bld);
const passable = (x, y) => passTile(tileAt(x, y));
const walkFactor = t => t.kind === 'sand' ? R.beachWalk : t.kind === 'river' ? (t.bld === 'bruecke' ? 1 : R.riverWalk) : (D.ground[t.g] || D.ground.lehm).walk;
// kürzester Weg über Felder (A*, 8 Richtungen, keine Ecken abschneiden). Liefert Feldnummern oder null.
function findPath(s, goal) {
  if (s < 0 || goal < 0 || !passTile(T(goal))) return null;
  if (s === goal) return [goal];
  const M = N * N, gc = new Float32Array(M).fill(Infinity), from = new Int32Array(M).fill(-1), closed = new Uint8Array(M);
  const gx = goal % N, gy = Math.floor(goal / N), hh = i => { const dx = Math.abs(i % N - gx), dy = Math.abs(Math.floor(i / N) - gy); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
  const heap = [[hh(s), s]]; gc[s] = 0;
  const push = e => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  while (heap.length) {
    const [, i] = pop(); if (closed[i]) continue; closed[i] = 1;
    if (i === goal) { const out = []; for (let k = goal; k !== -1; k = from[k]) out.push(k); return out.reverse(); }
    const x = i % N, y = Math.floor(i / N);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const j = idx(x + dx, y + dy); if (j < 0 || closed[j] || !passTile(T(j))) continue;
      if (dx && dy && (!passTile(T(idx(x + dx, y))) || !passTile(T(idx(x, y + dy))))) continue;
      const t = T(j), wf = walkFactor(t); if (wf <= 0) continue;
      const c = gc[i] + (dx && dy ? 1.414 : 1) / wf;
      if (c < gc[j]) { gc[j] = c; from[j] = i; push([c + hh(j), j]); }
    }
  }
  return null;
}
// Platz neben einem Gebäude (bevorzugt davor), auf dem man stehen kann
function doorOf(i) {
  const t = T(i);
  for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
    const j = idx(t.x + a, t.y + b); if (j < 0 || !passTile(T(j)) || T(j).kind === 'river') continue;
    return { tile: j, x: t.x + 0.5 + a * 0.62, y: t.y + 0.5 + b * 0.62 };
  }
  return null;
}

// ---------- Menschen: Tagesablauf mit sinnvollen Zielen, Pausen und Posen ----------
// Zustände: 'idle' (gleich neu planen), 'go' (läuft einen Weg ab), 'stay' (macht etwas vor Ort), 'inside' (im Haus), 'pause' (kurz stehen bleiben)
function mkWalker(x, y, look, p) {
  const r = Math.random();
  return { x, y, path: null, st: 'idle', wait: 0.5 + r * 2, ph: 0, ph0: r * 9, f: 1, moving: false, look, p, v: 0, spd: R.personSpeed[0] + (R.personSpeed[1] - R.personSpeed[0]) * Math.random(), pose: 'stand', label: 'steht herum', say: null };
}
const claims = new Map();   // Feld → Figur, damit nicht zwei dieselbe Ernte holen
let NV = null, NVt = 0, homes = new Map(), homesSig = '';
function assignHomes() {
  const hs = S.tiles.filter(t => t.bld && BD[t.bld].house), sig = hs.map(t => t.y * N + t.x).join() + '|' + S.people.map(p => p.id).join();
  if (sig === homesSig) return; homesSig = sig; homes = new Map();
  const beds = []; for (const t of hs) for (let k = 0; k < BD[t.bld].house; k++) beds.push(t.y * N + t.x);
  S.people.forEach((p, k) => { if (beds[k] !== undefined) homes.set(p.id, beds[k]); });
}
function nearTiles(w, filter, max = 8) {
  const out = [];
  for (const t of S.tiles) if (filter(t)) out.push([Math.abs(t.x + 0.5 - w.x) + Math.abs(t.y + 0.5 - w.y), t]);
  return out.sort((a, b) => a[0] - b[0]).slice(0, max).map(a => a[1]);
}
const spot = t => ({ tile: t.y * N + t.x, x: t.x + 0.3 + Math.random() * 0.4, y: t.y + 0.3 + Math.random() * 0.4 });
// Tagesablauf: morgens Wasser holen, tagsüber ernten und arbeiten, abends Markt, Bier und Bank,
// nachts schlafen die meisten. Nachteulen sind dann noch beim Angeln oder auf der Bank.
const DAYPLAN = {
  morgen: { haus: 0.8, ernte: 1,   wasser: 3,   markt: 0.4, bier: 0,   bank: 0.6, werk: 0.8, natur: 1.3, angeln: 1,   spazier: 1.2 },
  tag:    { haus: 0.6, ernte: 1.5, wasser: 1,   markt: 1,   bier: 0.3, bank: 0.7, werk: 1.5, natur: 1,   angeln: 1,   spazier: 1 },
  abend:  { haus: 1.5, ernte: 0.5, wasser: 0.7, markt: 2.5, bier: 3,   bank: 2,   werk: 0.4, natur: 1.3, angeln: 1.5, spazier: 1 },
  nacht:  { haus: 1,   ernte: 0,   wasser: 0.2, markt: 0.6, bier: 1,   bank: 1.5, werk: 0,   natur: 0.6, angeln: 2.5, spazier: 1.5 }
};
// Was als Nächstes? Gewichtete Auswahl aus dem, was die Person gerade braucht und was es auf der Insel gibt.
function plan(w) {
  const opts = [], add = (wt, at, o) => { if (at && wt > 0) opts.push({ wt, at, ...o }); };
  const storm = S.wx.k === 'sturm', rain = S.wx.k === 'regen' || S.wx.k === 'schnee';
  if (!w.p) {   // der Gestrandete: bleibt in der Nähe seines Floßes oder wo man ihn zuletzt hingeführt hat
    const near = w.near || T(home);
    if (darkness() > 0.3) { const h = T(home); add(12, { tile: home, x: h.x + 0.45 + Math.random() * 0.15, y: h.y + 0.78 + Math.random() * 0.1 }, { pose: 'stand', dur: 6 + Math.random() * 6, label: 'sitzt am Lagerfeuer' }); }
    for (const t of nearTiles(w, t => plantsOf(t).length && Math.abs(t.x - near.x) + Math.abs(t.y - near.y) <= 4, 4)) add(1, spot(t), { pose: 'work', dur: 3 + Math.random() * 3, label: 'sieht nach den Pflanzen' });
    for (const t of nearTiles(w, t => passTile(t) && t.kind !== 'river' && Math.abs(t.x - near.x) + Math.abs(t.y - near.y) <= 4, 12).sort(() => Math.random() - 0.5).slice(0, 3)) add(0.8, spot(t), { pose: 'stand', dur: 2 + Math.random() * 4, label: 'schaut sich um' });
  } else {
    const p = w.p, tr = D.traits[p.tr].need, nv = NV, hm = homes.get(p.id), door = hm !== undefined ? doorOf(hm) : null;
    const need = k => (1.15 - nv[k]) * (tr === k ? 2 : 1) * 1.5;
    // Tagesablauf: je nach Tageszeit sind andere Dinge wichtig (m = Faktor aufs Gewicht)
    const sleep = asleep(p), m = DAYPLAN[dayPhase()];
    if (storm) add(100, door, { inside: true, dur: 12, label: 'sucht Schutz vor dem Sturm', home: hm });
    if (sleep) add(200, door, { inside: true, dur: 15 + Math.random() * 10, label: 'schläft', home: hm, sleep: true });
    add(((rain ? 3 : 1) + need('wohnen') * 0.5 + need('essen') * 0.5) * m.haus, door, { inside: true, dur: 6 + Math.random() * 8, label: nv.essen < 0.4 ? 'sucht zu Hause etwas zu essen' : dayPhase() === 'abend' ? 'isst zu Abend' : 'ruht sich zu Hause aus', home: hm });
    if (S.pop.jobs > 0) for (const t of nearTiles(w, t => plantsOf(t).some(settlerCrop) && !claims.has(t.y * N + t.x), 3)) add(6 * m.ernte, spot(t), { pose: 'work', dur: 2.5 + Math.random() * 2, label: 'erntet', job: t });
    const visit = (id, k, pose, label, f = 1) => { for (const t of nearTiles(w, t => t.bld === id, 2)) add(need(k) * f, doorOf(t.y * N + t.x), { pose, dur: 3 + Math.random() * 4, label }); };
    visit('brunnen', 'wasser', 'stand', 'holt Wasser am Brunnen', m.wasser);
    visit('marktplatz', 'gemein', 'talk', 'trifft Leute auf dem Markt', 1.2 * m.markt);
    if (S.inv.bier > 0) visit('brauerei', 'gemein', 'drink', 'trinkt ein Bier', m.bier);
    visit('bank', 'komfort', 'talk', darkness() > 0.5 ? 'schaut auf der Bank in die Sterne' : 'ruht sich auf der Bank aus', m.bank);
    for (const b of ['werkbank', 'schmiede', 'webrahmen']) visit(b, 'komfort', 'work', 'arbeitet in der Werkstatt', 0.7 * m.werk);
    visit('kraeutergarten', 'gesund', 'work', 'pflegt den Kräutergarten', m.werk);
    if (shipRate() > 0) for (const t of nearTiles(w, t => t.bld === 'werft', 1)) add(4 * m.werk, doorOf(t.y * N + t.x), { pose: 'work', dur: 5 + Math.random() * 5, label: 'baut am Schiff' });
    if ((S.boats || []).some(b => b.at === 'hafen')) visit('hafen', 'natur', 'stand', 'schaut aufs Meer hinaus', 0.6 * m.natur);
    for (const t of nearTiles(w, t => plantsOf(t).some(q => q.age >= SP[q.id].grow * 0.6), 6).sort(() => Math.random() - 0.5).slice(0, 2))
      add(need('natur') * 0.8 * m.natur, spot(t), { pose: 'stand', dur: 3 + Math.random() * 4, label: 'genießt die Natur' });
    const verbs = { lehm: 'sticht Lehm', erz: 'baut Erz ab', fisch: 'angelt' };
    for (const t of nearTiles(w, t => t.dep && !(t.dcd > 0) && !claims.has(t.y * N + t.x), 3)) add(t.dep === 'fisch' ? (0.4 + need('essen') * 0.5) * m.angeln : 0.7 * m.werk, spot(t), { pose: t.dep === 'fisch' ? 'stand' : 'work', dur: 4 + Math.random() * 3, label: verbs[t.dep], dep: t });
    for (const t of nearTiles(w, t => passTile(t) && t.kind === 'land' && t.g !== 'fels', 30).sort(() => Math.random() - 0.5).slice(0, 2)) add(0.4 * m.spazier, spot(t), { pose: 'stand', dur: 1.5 + Math.random() * 3, label: darkness() > 0.5 ? 'macht einen Nachtspaziergang' : 'geht spazieren' });
    // Gedankenblase: was gerade am meisten fehlt (nicht im Schlaf)
    const k = worst(nv, p); if (!sleep && nv[k] < 0.4 && Math.random() < 0.35) w.say = { text: D.needs[k].short, t: 3.5 };
  }
  const start = w.inHome !== undefined ? (doorOf(w.inHome) || {}).tile : idx(Math.floor(w.x), Math.floor(w.y));
  for (let tries = 0; tries < 5 && opts.length; tries++) {
    let r = Math.random() * opts.reduce((s, o) => s + o.wt, 0), o = opts[0];
    for (const c of opts) { r -= c.wt; if (r <= 0) { o = c; break; } }
    const path = findPath(start, o.at.tile);
    if (!path) { opts.splice(opts.indexOf(o), 1); continue; }
    // Wegpunkte: Feldmitten mit etwas Versatz, dann der genaue Zielpunkt
    const jit = k => (rnd(w.ph0 * 10 + k) - 0.5) * 0.4;
    w.path = path.slice(1, -1).map(i => [i % N + 0.5 + jit(i), Math.floor(i / N) + 0.5 + jit(i + 7)]).concat([[o.at.x, o.at.y]]);
    w.task = o; w.label = o.label; w.st = 'go';
    if (w.inHome !== undefined) { const d = doorOf(w.inHome); if (d) { w.x = d.x; w.y = d.y; } w.inHome = undefined; }
    if (o.job) { claims.set(o.job.y * N + o.job.x, w); S.pop.jobs--; }
    if (o.dep) claims.set(o.dep.y * N + o.dep.x, w);
    return;
  }
  w.st = 'pause'; w.wait = 2 + Math.random() * 2; w.label = 'steht herum';   // nichts erreichbar
}
function finish(w) {
  const o = w.task; w.task = null;
  if (!o) return;
  if (o.job) { claims.delete(o.job.y * N + o.job.x); if (plantsOf(o.job).some(settlerCrop)) harvest(o.job, null, true); }
  if (o.dep) { claims.delete(o.dep.y * N + o.dep.x); collect(o.dep, true); }
}
// Vorhaben abbrechen (ohne es auszuführen), z.B. wenn ein Sturm aufzieht
function abort(w) {
  const o = w.task; w.task = null; w.path = null; w.v = 0; w.st = 'idle'; w.pose = 'stand';
  if (o && o.job) { claims.delete(o.job.y * N + o.job.x); S.pop.jobs++; }
  if (o && o.dep) claims.delete(o.dep.y * N + o.dep.x);
}
function stepWalker(w, dt) {
  if (w.say && (w.say.t -= dt) <= 0) w.say = null;
  w.moving = false;
  if (w.p && S.wx.k === 'sturm' && w.st !== 'inside' && !(w.task && w.task.inside)) { abort(w); w.say = { text: 'Schnell nach Hause!', t: 2.5 }; }
  if (w.st === 'idle') return plan(w);
  if (w.st === 'pause' || w.st === 'stay' || w.st === 'inside') {
    w.wait -= dt;
    if (w.st === 'inside' && w.wait <= 0 && w.task && w.task.sleep && !asleep(w.p) && Math.random() < 0.5) w.say = { text: 'Guten Morgen!', t: 3 };
    if (w.st === 'pause' && w.wait <= 0) { w.st = w.path ? 'go' : 'idle'; if (!w.path) finish(w); }
    else if (w.wait <= 0) { finish(w); w.st = 'idle'; w.pose = 'stand'; }
    if (w.st === 'pause' && Math.random() < dt * 0.4) w.f = -w.f;   // schaut sich um
    return;
  }
  // unterwegs: anfahren, Tempo nach Boden, vor dem Ziel abbremsen, ab und zu kurz stehen bleiben
  const tgt = w.path && w.path[0]; if (!tgt) { w.st = 'idle'; return; }
  const dx = tgt[0] - w.x, dy = tgt[1] - w.y, d = Math.hypot(dx, dy), last = w.path.length === 1;
  const remain = last ? d : d + 0.5 * (w.path.length - 1);
  const t = tileAt(w.x, w.y), vmax = w.spd * (t && walkFactor(t) > 0 ? walkFactor(t) : 1) * (S.wx.k === 'regen' ? 1.15 : S.wx.k === 'schnee' ? 0.8 : 1);
  w.v = Math.min(vmax, w.v + dt * 1.6, Math.sqrt(2 * 1.6 * remain) + 0.05);
  const step = Math.min(d, w.v * dt);
  if (d > 1e-4) { w.x += dx / d * step; w.y += dy / d * step; w.ph += step * 15; w.moving = true; if (Math.abs(dx - dy) > 0.02) w.f = dx - dy > 0 ? 1 : -1; }
  if (d - step < 0.04) {
    w.path.shift();
    if (!w.path.length) {
      w.path = null; w.v = 0; const o = w.task;
      if (o && o.inside) { w.st = 'inside'; w.inHome = o.home; w.wait = o.dur; w.label = o.label; }
      else if (o) { w.st = 'stay'; w.pose = o.pose; w.wait = o.dur; }
      else w.st = 'idle';
    }
  } else if (!last && w.v > vmax * 0.8 && Math.random() < dt * 0.05) { w.st = 'pause'; w.wait = 0.6 + Math.random() * 1.4; w.v = 0; w.pose = 'stand'; }
}
function syncWalkers(dt) {
  const h = T(home);
  if (!cast) { cast = mkWalker(h.x + 0.4, h.y + 0.4, A.LOOKS.castaway, null); cast.near = h; }
  assignHomes();
  if (!NV || (NVt -= dt) <= 0) { NV = needVals(); NVt = 1; }
  // Figuren zu den Personen: neue erscheinen an ihrem Haus, Weggezogene verschwinden
  const ids = new Set(S.people.map(p => p.id));
  walkers = walkers.filter(w => { if (ids.has(w.p.id)) return true; if (w.task) { if (w.task.job) claims.delete(w.task.job.y * N + w.task.job.x); if (w.task.dep) claims.delete(w.task.dep.y * N + w.task.dep.x); } return false; });
  for (const p of S.people) if (!walkers.some(w => w.p === p || w.p.id === p.id)) {
    const hm = homes.get(p.id), d = hm !== undefined && doorOf(hm), at = d || { x: h.x + 0.5, y: h.y + 0.5 };
    walkers.push(mkWalker(at.x, at.y, A.LOOKS.settler(p.look, p.f), p));
  }
  for (const w of walkers) { if (w.p !== S.people.find(p => p.id === w.p.id)) w.p = S.people.find(p => p.id === w.p.id); }
  if (!walk.on) stepWalker(cast, dt);
  for (const w of walkers) stepWalker(w, dt);
}

// ---------- Laufen: der Gestrandete wird selbst gesteuert, die Kamera folgt ----------
const walk = { on: false, keys: new Set(), stick: null, goal: null, zt: null };
const hereIdx = () => cast ? idx(Math.floor(cast.x), Math.floor(cast.y)) : -1;
// Bildschirmrichtung in Weltrichtung (isometrisch), normiert
function screenDir(ux, uy) { const dx = ux / 64 + uy / 32, dy = uy / 32 - ux / 64, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
function setWalk(on) {
  walk.on = on; walk.goal = null; walk.stick = null; walk.keys.clear();
  if (cast) { cast.path = null; cast.task = null; cast.st = 'pause'; cast.wait = 2; cast.v = 0; cast.moving = false; cast.pose = 'stand'; }
  if (on) {
    setMode(null); closeSheet(); sel = -1; walk.zt = Math.max(cam.z, 1.25);
    toast('Laufen: WASD oder Pfeiltasten, ziehen oder auf ein Ziel tippen. Leertaste: Aktion.');
  } else {
    walk.zt = null;
    if (cast) { const h = hereIdx(); cast.near = h >= 0 ? T(h) : T(home); }
  }
  $('z-walk').classList.toggle('on', on);
  renderAct();
}
function walkUpdate(dt) {
  if (!walk.on || !cast) return;
  let ux = 0, uy = 0, mag = 1, dir = null;
  const k = walk.keys;
  if (k.has('left')) ux--; if (k.has('right')) ux++; if (k.has('up')) uy--; if (k.has('down')) uy++;
  if (walk.stick) { const sx = walk.stick.x - walk.stick.x0, sy = walk.stick.y - walk.stick.y0, l = Math.hypot(sx, sy); if (l > 8) { ux = sx; uy = sy; mag = Math.min(1, l / 60); } }
  if (ux || uy) { walk.goal = null; dir = screenDir(ux, uy); }
  else if (walk.goal) {
    const gx = walk.goal[0] - cast.x, gy = walk.goal[1] - cast.y, d = Math.hypot(gx, gy);
    if (d < 0.05) walk.goal = null; else { dir = [gx / d, gy / d]; mag = Math.min(1, 0.3 + d * 3); }
  }
  cast.moving = false;
  if (dir) {
    const t = tileAt(cast.x, cast.y), v = R.walkSpeed * mag * (t ? walkFactor(t) : 1) * dt, m = 0.2;
    const stuck = !passable(cast.x, cast.y);   // z.B. wenn auf dem eigenen Feld gebaut wurde
    const ok = (x, y) => stuck || (passable(x, y) && passable(x + dir[0] * m, y + dir[1] * m));
    const ox = cast.x, oy = cast.y, nx = ox + dir[0] * v, ny = oy + dir[1] * v;
    if (ok(nx, ny)) { cast.x = nx; cast.y = ny; }
    else if (Math.abs(dir[0]) > 0.2 && ok(nx, oy)) cast.x = nx;     // an Hindernissen entlanggleiten
    else if (Math.abs(dir[1]) > 0.2 && ok(ox, ny)) cast.y = ny;
    const moved = Math.hypot(cast.x - ox, cast.y - oy);
    if (moved > 0) { cast.moving = true; cast.ph += moved * 15; const sx = dir[0] - dir[1]; if (Math.abs(sx) > 0.05) cast.f = sx > 0 ? 1 : -1; }
    else walk.goal = null;
  }
  // Kamera folgt weich, Figur in der Mitte des freien Bildbereichs
  const e = 1 - Math.exp(-dt * 5), [px, py] = W2(cast.x, cast.y, hAt(cast.x, cast.y));
  if (walk.zt !== null) { cam.z += (walk.zt - cam.z) * e; if (Math.abs(walk.zt - cam.z) < 0.01) walk.zt = null; }
  cam.x += (px - cam.x) * e; cam.y += (py - 28 - (V.top - V.bot) / 2 / cam.z - cam.y) * e; clampCam();
}
// Was man auf dem Feld unter den Füßen tun kann
function actFor() {
  const i = hereIdx(); if (i < 0) return null;
  const t = T(i);
  const rp = plantsOf(t).filter(ripe);
  if (rp.length) return [HT(rp[0].id).verb + ': ' + [...new Set(rp.map(p => SP[p.id].n))].join(', '), () => harvest(t, rp[0])];
  if (t.g === 'fels') return (S.quarry || 0) > 0 ? ['Fels: kurz warten', null] : ['Steine brechen', quarry];
  if (t.dep) return t.dcd > 0 ? [D.deposits[t.dep].n + ': erholt sich', null] : [D.deposits[t.dep].act, () => collect(t)];
  if (t.kind === 'sand' && !t.bld && S.strand <= 0) return ['Strandgut sammeln', strand];
  return ['Feld ansehen', () => { sel = i; openSheet('tile'); }];
}
function renderAct() {
  const b = $('act'), a = walk.on && !sheet && !mode && $('modal').hidden ? actFor() : null;
  if (b.hidden !== !a) b.hidden = !a;
  if (!a) return;
  if (b.textContent !== a[0]) b.textContent = a[0];
  b.disabled = !a[1];
}
function doAct() { const a = walk.on && actFor(); if (a && a[1]) { a[1](); renderHUD(); } renderAct(); }
// Steht eine Figur hinter einem Hang (z.B. hinter dem Berg)? Dann halb durchsichtig zeichnen.
function hiddenBy(x, y) {
  const base = (x + y) * 32 - hAt(x, y) * HS;
  for (let s = 0.3; s < 9; s += 0.3) { const h = hAt(x + s, y + s); if (h <= 0.01) break; if ((x + y + 2 * s) * 32 - h * HS < base - 8) return true; }
  return false;
}

// Brücke: Steg von Ufer zu Ufer mit leichtem Bogen; Figuren darauf stehen auf dem Steg
function bridgeEnds(t) {
  const c = [t.x + 0.5, t.y + 0.5], ax = t.ax || 'y';
  const a = ax === 'x' ? [t.x - 0.2, c[1]] : [c[0], t.y - 0.2], b = ax === 'x' ? [t.x + 1.2, c[1]] : [c[0], t.y + 1.2];
  return [a, b, hAt(a[0], a[1]) + 0.06, hAt(b[0], b[1]) + 0.06];
}
function deckAt(t, u) { const [a, b, h0, h1] = bridgeEnds(t); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, h0 + (h1 - h0) * u + 0.3 * Math.sin(Math.PI * u)]; }
function standH(x, y) {
  const t = tileAt(x, y);
  if (!t || t.bld !== 'bruecke') return hAt(x, y);
  const [a, b] = bridgeEnds(t), L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  return deckAt(t, Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L)))[2];
}
function drawBridge(t) {
  const per = (t.ax || 'y') === 'x' ? [0, 1] : [1, 0], wd = 0.25, n = 12, g = cx;
  const P = (u, s, dz = 0) => { const [x, y, h] = deckAt(t, u); return W2(x + per[0] * s, y + per[1] * s, h + dz); };
  const bed = hAt(t.x + 0.5, t.y + 0.5) - 0.35;
  for (const u of [0.32, 0.68]) for (const s of [-wd, wd]) { const [x, y] = deckAt(t, u); A.line(g, P(u, s), W2(x + per[0] * s, y + per[1] * s, bed), '#4a3420', 5); }
  const rail = s => {
    for (const u of [0, 0.25, 0.5, 0.75, 1]) A.line(g, P(u, s), P(u, s, 0.8), '#5e4128', 3);
    g.strokeStyle = '#7d5a36'; g.lineWidth = 2.4; g.beginPath();
    for (let k = 0; k <= 8; k++) { const p = P(k / 8, s, 0.8); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
  };
  rail(-wd);
  for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n - 0.01; A.poly(g, [P(u0, -wd), P(u1, -wd), P(u1, wd), P(u0, wd)], k % 2 ? '#9a7650' : '#ad885c'); }
  g.strokeStyle = '#5e4128'; g.lineWidth = 3; g.beginPath();
  for (let k = 0; k <= 8; k++) { const p = P(k / 8, wd, -0.06); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
  rail(wd);
}
let fishSpots = [];
function draw(time) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = seaGrad; cx.fillRect(0, 0, V.W, V.H);
  camT();
  {   // Wellenmuster in zwei Lagen, die gegeneinander treiben
    const vw2 = V.W / 2 / cam.z + 60, vh2 = V.H / 2 / cam.z + 60;
    if (!draw.wp) draw.wp = cx.createPattern(waveTile(), 'repeat');
    for (const [sp2, sc2, al] of [[14, 1, 0.55], [-9, 1.7, 0.35]]) {
      draw.wp.setTransform(new DOMMatrix([sc2, 0, 0, sc2 * 0.6, (time * sp2) % (512 * sc2), (time * sp2 * 0.25) % (256 * sc2 * 0.6)]));
      cx.globalAlpha = al * Math.min(1, cam.z * 1.6); cx.fillStyle = draw.wp; cx.fillRect(cam.x - vw2, cam.y - vh2, vw2 * 2, vh2 * 2);
    }
    cx.globalAlpha = 1;
  }
  cx.drawImage(halo, CB.x0, CB.y0, CB.x1 - CB.x0, CB.y1 - CB.y0);
  // Glitzern auf dem Wasser
  cx.lineCap = 'round';
  for (let i = 0; i < 160; i++) {
    const a = Math.sin(time * 0.8 + i * 1.7); if (a < 0.3) continue;
    const x = CB.x0 - 700 + rnd(i) * (CB.x1 - CB.x0 + 1400), y = CB.y0 - 500 + rnd(i + 500) * (CB.y1 - CB.y0 + 1000);
    cx.strokeStyle = `rgba(255,255,255,${(a - 0.3) * 0.4})`; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x - 9, y); cx.lineTo(x + 9, y); cx.stroke();
  }
  // Brandung: Ringe um die Küstenfelder, das Gelände verdeckt die inneren Teile
  for (const c of coast) {
    const [x, y] = W2(c.t.x + 0.5 + (rnd(c.ph * 3) - 0.5) * 0.5, c.t.y + 0.5 + (rnd(c.ph * 5) - 0.5) * 0.5, 0), r = 62 + rnd(c.ph * 7) * 34;
    for (const [o, al] of [[12, 0.55], [28, 0.2]]) {
      const w = o + (Math.sin(time * 1.2 + c.ph) + 1) * 5;
      cx.strokeStyle = `rgba(255,255,255,${al * (0.75 + 0.25 * Math.sin(time * 2 + c.ph))})`; cx.lineWidth = o < 20 ? 3 : 2;
      cx.beginPath(); cx.ellipse(x, y, r + w, (r + w) / 2, 0, 0, TAU); cx.stroke();
    }
  }
  const vw = V.W / 2 / cam.z, vhh = V.H / 2 / cam.z;
  const zz = cam.z * dpr;
  if (zz <= OVS * 1.15 && ovc && !chunks.some(c => c.dirty)) cx.drawImage(ovc, CB.x0, CB.y0, ovc.width / OVS, ovc.height / OVS);
  else for (const ch of chunks) if (ch.c && ch.x0 + CHW > cam.x - vw && ch.x0 < cam.x + vw && ch.y0 + CHW > cam.y - vhh && ch.y0 < cam.y + vhh)
    cx.drawImage(zz <= CS * 0.6 ? ch.h : ch.c, ch.x0 - PADC, ch.y0 - PADC, CHW + 2 * PADC, CHW + 2 * PADC);
  if (S.snow > 0.01 && ovc) {
    if (!snowMask) {   // Inselumriss in Weiß, aus dem Übersichtsbild
      snowMask = document.createElement('canvas'); snowMask.width = ovc.width; snowMask.height = ovc.height;
      const g = snowMask.getContext('2d'); g.drawImage(ovc, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, ovc.width, ovc.height);
    }
    cx.globalAlpha = S.snow * 0.62; cx.drawImage(snowMask, CB.x0, CB.y0, ovc.width / OVS, ovc.height / OVS); cx.globalAlpha = 1;
  }
  // Fische am Angelplatz: Ringe im Wasser, ab und zu springt einer
  for (let k = 0; k < fishSpots.length; k++) {
    const [x, y] = fishSpots[k], ph = (time * 0.45 + rnd(k * 3)) % 1;
    cx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - ph)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(x, y, 4 + 16 * ph, 2 + 8 * ph, 0, 0, TAU); cx.stroke();
    const j = (time * 0.3 + rnd(k * 7)) % 3; if (j < 0.5) { const a = j / 0.5, fx0 = x - 14 + 28 * a, fy0 = y - Math.sin(a * Math.PI) * 18; A.ell(cx, fx0, fy0, 4.5, 1.8, '#c8d8e0'); }
  }
  // Strömung: helle Striche wandern flussabwärts
  cx.lineWidth = 1.6;
  for (let k = 0; k < 44; k++) {
    const u = (time * 0.035 + k / 44) % 1, i = Math.min(RIVER.length - 2, Math.floor(u * (RIVER.length - 1))), p = RIVER[i], q = RIVER[i + 1];
    let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const off = (rnd(k * 3 + 1) - 0.5) * 0.36, x = p[0] - ty * off, y = p[1] + tx * off;
    const a = W2(x, y, hAt(x, y) - 0.06), b = W2(x + tx * 0.22, y + ty * 0.22, hAt(x, y) - 0.06);
    cx.strokeStyle = `rgba(230,250,255,${0.45 * Math.sin(u * Math.PI * 7 + k) ** 2})`;
    cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke();
  }
  const pulse = 0.14 + 0.12 * Math.sin(time * 4);
  // gültige Felder leuchten; beim Pflanzen grün, wo die Art besonders gut wächst, blass, wo sie schlecht wächst
  if (mode) for (const t of S.tiles) if (validFor(t)) {
    const f = mode.type === 'plant' ? yieldF(t, mode.id) : 1;
    A.poly(cx, quadOf(t), f >= 1.2 ? `rgba(170,255,140,${pulse + 0.1})` : f < 0.9 ? `rgba(255,225,170,${pulse * 0.6})` : `rgba(255,255,235,${pulse})`);
  }
  if (sel >= 0) A.poly(cx, quadOf(T(sel)), 'rgba(255,255,255,.18)', '#fff', 3 / cam.z);
  if (walk.on && hereIdx() >= 0 && hereIdx() !== sel && !hiddenBy(cast.x, cast.y)) A.poly(cx, quadOf(T(hereIdx())), 'rgba(255,255,255,.1)', 'rgba(255,255,255,.55)', 2 / cam.z);
  if (walk.on && walk.goal) { const [gx, gy] = W2(walk.goal[0], walk.goal[1], hAt(walk.goal[0], walk.goal[1])); cx.lineWidth = 2.5 / cam.z; cx.strokeStyle = `rgba(255,255,255,${0.5 + pulse})`; cx.beginPath(); cx.ellipse(gx, gy, 14, 7, 0, 0, TAU); cx.stroke(); }
  // Objekte von hinten nach vorn
  const objs = [];
  for (const t of S.tiles) {
    for (const p of plantsOf(t)) {
      const pp = plantPos(t, p), box = A.PLANT_BOX[SP[p.id].form];
      if (onScreen(pp.at[0], pp.at[1], box[2] * pp.sc, box[3] * pp.sc)) objs.push([pp.x + pp.y, 'p', { t, p, ...pp }]);
    }
    if (t.bld === 'bruecke') { const [bx, by] = baseOf(t); if (onScreen(bx, by, 120, 80)) objs.push([t.x + t.y + 0.2, 'br', t]); }
    else if (t.bld) { const [bx, by] = baseOf(t), big = BD[t.bld].coast; if (onScreen(bx, by, big ? 220 : 110, big ? 270 : 190)) objs.push([t.x + t.y + (big ? 0.6 : 1), 'b', t]); }
    if (t.stump) { const [bx, by] = baseOf(t); if (onScreen(bx, by, 40, 40)) objs.push([t.x + t.y + 0.9, 'stump', t]); }
  }
  for (const b of S.boats || []) { const bp = boatPos(b, time); if (bp && onScreen(...W2(bp.x, bp.y, 0), 180, 260)) objs.push([bp.x + bp.y + 0.3, 'boat', bp]); }
  const ht = T(home), dk = darkness(); objs.push([ht.x + ht.y + 1.7, 'r', ht]);
  if (dk > 0.05) objs.push([ht.x + ht.y + 0.9, 'fire', ht]);   // Lagerfeuer am Floß, sobald es dämmert
  for (const w of [cast, ...walkers]) if (w.st !== 'inside') objs.push([w.x + w.y, 'h', w]);
  objs.sort((a, b) => a[0] - b[0]);
  // Schatten: weich, von der Sonne nach rechts unten geworfen; morgens und abends länger, bei Wolken blass, nachts fast weg
  const sun = sunShadow(dk), sh = shadowSprite();
  const shade = (x, y, rx, ry, a) => { if (a > 0.005) { cx.globalAlpha = a; cx.drawImage(sh, x - rx, y - ry, rx * 2, ry * 2); } };
  for (const [, ty, v] of objs) {
    if (ty === 'p') {
      const sp = SP[v.p.id], s = (0.28 + 0.72 * stepOf(v.p) / 5) * v.sc, [ox, oy, rx, ry] = A.SHADOW[sp.form], [x, y] = v.at, big = sp.form === 'tree';
      const L = big ? sun.len : 1 + (sun.len - 1) * 0.4;
      shade(x + (ox + (big ? 26 : 4)) * s * L, y + (oy + (big ? 6 : 1)) * s, (rx + (big ? 26 : 4)) * s * (0.6 + 0.4 * L), (ry + (big ? 8 : 2)) * s, (big ? 0.42 : 0.3) * sun.a);
      shade(x + 2 * s, y + s, rx * 0.45 * s, ry * 0.45 * s, 0.28 * sun.ao);   // Kontaktschatten am Fuß
    } else if (ty === 'b') {
      const [x, y] = baseOf(v), big = BD[v.bld].coast;
      shade(x + 34 * sun.len, y + 12, big ? 90 : 82 + 14 * sun.len, big ? 34 : 34, 0.38 * sun.a);
      shade(x + 4, y + 4, 62, 26, 0.22 * sun.ao);
    } else if (ty === 'h') {
      const [x, y] = W2(v.x, v.y, standH(v.x, v.y));
      shade(x + 5 + 6 * sun.len, y + 1, 9 + 5 * sun.len, 3.6, 0.45 * sun.a); shade(x + 1, y + 1, 6, 2.4, 0.35 * sun.ao);
      if (v.p && v.p.id === selP) { cx.globalAlpha = 1; cx.strokeStyle = '#fff'; cx.lineWidth = 2 / cam.z; cx.beginPath(); cx.ellipse(x, y, 16, 8, 0, 0, TAU); cx.stroke(); }
    }
  }
  cx.globalAlpha = 1;
  const wind = S.wx.k === 'sturm' ? 3.5 : S.wx.k === 'regen' ? 1.5 : 1;
  for (const [, ty, v] of objs) {
    if (ty === 'p') {
      const sp = SP[v.p.id], st = stepOf(v.p), vr = (v.t.x * 7 + v.t.y * 13 + v.p.sl[0]) % 2, [x, y] = v.at;
      const spr = sprite(`p:${sp.id}:${st}:${vr}`, A.PLANT_BOX[sp.form], g => A.plant(g, sp, st, A.rng(A.hashStr(sp.id + st + ':' + vr))), cam.z * dpr * v.sc < 0.65);
      blit(spr, x, y, Math.sin(time * 1.3 * (wind > 2 ? 2 : 1) + v.x * 0.7 + v.y) * (sp.form === 'tree' ? 0.012 : 0.035) * wind, v.sc);
    } else if (ty === 'br') {
      drawBridge(v);
    } else if (ty === 'b') {
      const [x, y] = baseOf(v);
      if (v.bld === 'hafen') blit(sprite('b:hafen:' + v.dir, A.BIG_BOX, g => A.harbor(g, A.rng(11), v.dir)), x, y, 0);
      else if (v.bld === 'werft') { const k = S.ship && S.ship.on ? Math.min(5, S.ship.stage + (S.ship.paid ? 1 : 0)) : 0; blit(sprite(`b:werft:${v.dir}:${k}`, A.BIG_BOX, g => A.shipyard(g, A.rng(12), v.dir, k)), x, y, 0); }
      else blit(sprite('b:' + v.bld, A.BLD_BOX, g => A.building(g, v.bld, A.rng(A.hashStr(v.bld)))), x, y, 0);
    } else if (ty === 'boat') {
      const [x, y] = W2(v.x, v.y, 0), q = Math.round(v.th / (TAU / 16)) & 15;
      if (v.moving) for (let k = 1; k <= 3; k++) { const ph = (time * 0.8 + k / 3) % 1, [wx, wy] = W2(v.x - Math.cos(v.th) * (0.5 + ph * 0.9), v.y - Math.sin(v.th) * (0.5 + ph * 0.9), 0); cx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`; cx.lineWidth = 1.6; cx.beginPath(); cx.ellipse(wx, wy, 10 + ph * 26, 5 + ph * 13, 0, 0, TAU); cx.stroke(); }
      A.ell(cx, x, y + 2, 70, 22, 'rgba(255,255,255,.12)');
      blit(sprite(`boat:${q}:${v.moving ? 1 : 0}`, A.BIG_BOX, g => A.boat(g, A.rng(13), q * TAU / 16, v.moving)), x, y + Math.sin(time * 1.6 + v.x) * 1.5, Math.sin(time * 1.1 + v.y) * 0.015);
    } else if (ty === 'stump') {   // Baumstumpf mit Jahresringen, wird mit der Zeit moosig
      const [x0, y0] = baseOf(v), x = x0 + 6, y = y0 + 2, sp = SP[v.stump.id], rot = 1 - v.stump.left / D.harvestTypes.tree.stump, r = 11;
      A.ell(cx, x + 4, y + 2, r + 6, (r + 6) * 0.45, 'rgba(20,30,10,.25)');
      cx.fillStyle = A.shade(sp.trunk || '#6b4a2b', -0.15); cx.beginPath(); cx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI); cx.lineTo(x - r, y - 12); cx.ellipse(x, y - 12, r, r * 0.5, 0, Math.PI, 0, true); cx.closePath(); cx.fill();
      A.ell(cx, x, y - 12, r, r * 0.5, A.shade('#d8b382', -rot * 0.35));
      for (let k = 1; k <= 3; k++) { cx.strokeStyle = `rgba(120,80,40,${0.5 - rot * 0.2})`; cx.lineWidth = 0.8; cx.beginPath(); cx.ellipse(x, y - 12, r * k / 4, r * k / 8, 0, 0, TAU); cx.stroke(); }
      if (rot > 0.3) { cx.globalAlpha = Math.min(1, (rot - 0.3) * 2); A.ell(cx, x - 4, y - 6, 6, 4, '#5f8a3a'); A.ell(cx, x + 5, y - 13, 4, 2, '#6f9a44'); A.ell(cx, x + 9, y - 4, 3.5, 2.6, '#c9a46a'); A.ell(cx, x + 9, y - 6, 4, 1.6, '#b0783a'); cx.globalAlpha = 1; }   // Moos und ein Pilz
    } else if (ty === 'fire') {
      const [x, y] = fireAt(v);
      drawFire(x, y, time, dk);
    } else if (ty === 'r') {
      const [x, y] = baseOf(v);
      blit(sprite('raft', [150, 100, 75, 55], g => A.raft(g, A.rng(5))), x + 38, y + 24, 0);
    } else {
      const [x, y] = W2(v.x, v.y, standH(v.x, v.y)), hid = hiddenBy(v.x, v.y);
      if (hid) cx.globalAlpha = 0.4;
      A.human(cx, x, y, 1, v.look, v.ph, v.moving, v.f, time + v.ph0, v.st === 'stay' ? v.pose : 'stand');
      cx.globalAlpha = 1;
    }
  }
  drawCritters(time);
  lightPass(time, dk); vignette();
  // Bildschirm-Ebene: Erntesymbole und schwebende Texte
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const t of S.tiles) {   // ein Erntesymbol je Feld, über der höchsten reifen Pflanze
    const rp = plantsOf(t).filter(ripe); if (!rp.length) continue;
    const p = rp.reduce((a, b) => A.TOP[SP[b.id].form] * plantPos(t, b).sc > A.TOP[SP[a.id].form] * plantPos(t, a).sc ? b : a);
    const sp = SP[p.id], pp = plantPos(t, p), [x, y0] = toScreen(pp.at[0], pp.at[1] - A.TOP[sp.form] * pp.sc);
    const y = y0 - 10 + Math.sin(time * 3 + t.x + t.y) * 1.5, r = Math.max(4, Math.min(7, 12 * cam.z));
    A.ell(cx, x, y + 1.2, r, r, 'rgba(0,0,0,.22)'); A.ell(cx, x, y, r, r, '#fff');
    A.ell(cx, x, y, r * 0.62, r * 0.62, D.res[Object.keys(sp.harvest)[0]].c);
  }
  cx.textAlign = 'center'; cx.font = '600 14px Rubik, system-ui, sans-serif'; cx.lineJoin = 'round';
  for (const f of fx) {
    const t = T(f.i), [bx, by] = baseOf(t), [x, y0] = toScreen(bx, by - 60);
    const y = y0 - f.life * 26;
    cx.globalAlpha = Math.max(0, 1 - f.life / 1.8); cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,40,30,.8)';
    cx.strokeText(f.text, x, y); cx.fillStyle = '#fff'; cx.fillText(f.text, x, y);
  }
  cx.globalAlpha = 1;
  // Gedankenblasen und Name der gewählten Person
  cx.font = '600 12px Rubik, system-ui, sans-serif';
  for (const w of walkers) {
    const named = w.p && w.p.id === selP; if (w.st === 'inside' || (!w.say && !named)) continue;
    const [wx, wy] = W2(w.x, w.y, standH(w.x, w.y)), [x, y] = toScreen(wx, wy - 62), txt = named ? w.p.n + (w.say ? ': ' + w.say.text : '') : w.say.text;
    const tw = cx.measureText(txt).width + 14;
    cx.fillStyle = 'rgba(255,255,255,.92)'; cx.beginPath(); cx.roundRect(x - tw / 2, y - 22 * Math.min(1, cam.z * 1.5) - 10, tw, 20, 9); cx.fill();
    cx.fillStyle = '#26332b'; cx.fillText(txt, x, y - 22 * Math.min(1, cam.z * 1.5) + 4);
  }
  // Wetter über allem: Regen, Sturm, Hitze
  const wk = S.wx.k;
  if (wk === 'regen' || wk === 'sturm') {
    const st = wk === 'sturm';
    cx.fillStyle = st ? 'rgba(20,30,45,.3)' : 'rgba(30,45,60,.13)'; cx.fillRect(0, 0, V.W, V.H);
    cx.strokeStyle = 'rgba(210,225,240,.38)'; cx.lineWidth = 1; cx.beginPath();
    const n = st ? 260 : 150, sl = st ? 10 : 3;
    for (let i = 0; i < n; i++) {
      const x = ((rnd(i) * V.W * 1.2 + time * (st ? 320 : 60)) % (V.W * 1.2)) - V.W * 0.1, y = (rnd(i + 99) * V.H + time * (st ? 900 : 650)) % V.H;
      cx.moveTo(x, y); cx.lineTo(x - sl, y + 14);
    }
    cx.stroke();
  } else if (wk === 'trocken') { cx.fillStyle = 'rgba(255,190,90,.12)'; cx.fillRect(0, 0, V.W, V.H); }
  else if (wk === 'schnee') {
    cx.fillStyle = 'rgba(220,230,245,.12)'; cx.fillRect(0, 0, V.W, V.H);
    cx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 220; i++) {
      const r = 1 + rnd(i + 7) * 2.2, x = ((rnd(i) * V.W * 1.2 + Math.sin(time * 0.7 + i) * 18 + time * 14) % (V.W * 1.2)) - V.W * 0.1, y = (rnd(i + 99) * V.H + time * (35 + r * 18)) % V.H;
      cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill();
    }
  }
  // Ziehen beim Laufen: Steuerkreuz anzeigen
  if (walk.on && walk.stick) {
    const r = cv.getBoundingClientRect(), s = walk.stick, x0 = s.x0 - r.left, y0 = s.y0 - r.top;
    let dx = s.x - s.x0, dy = s.y - s.y0; const l = Math.hypot(dx, dy); if (l > 60) { dx *= 60 / l; dy *= 60 / l; }
    A.ell(cx, x0, y0, 62, 62, 'rgba(255,255,255,.14)'); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x0, y0, 62, 0, TAU); cx.stroke();
    A.ell(cx, x0 + dx, y0 + dy, 24, 24, 'rgba(255,255,255,.75)');
  }
}

// Sonnenstand für Schatten: Länge (1 = Mittag) und Deckkraft; ao = Kontaktschatten, der auch bei Wolken bleibt
function sunShadow(dk) {
  const h = hour(), noon = Math.abs(h - 13) / 7, cloudy = { regen: 0.35, sturm: 0.3, schnee: 0.4, trocken: 1.05 }[S.wx.k] ?? 1;
  return { len: 1 + Math.min(1.4, noon * noon * 1.6), a: Math.max(0, 1 - dk * 1.1) * cloudy, ao: 0.6 + 0.4 * (1 - dk) };
}
let shadowC = null;
function shadowSprite() {
  if (shadowC) return shadowC;
  shadowC = document.createElement('canvas'); shadowC.width = shadowC.height = 64;
  const g = shadowC.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(18,26,12,1)'); gr.addColorStop(0.45, 'rgba(18,26,12,.75)'); gr.addColorStop(1, 'rgba(18,26,12,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return shadowC;
}
// Rauschen für natürliche Flecken im Gelände (grob) und Körnung (fein), als Kachelmuster
function noiseTile(n, seed, soft) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n), R = A.rng(seed);
  for (let i = 0; i < n * n; i++) { const v = 128 + (R() - 0.5) * 255 * (soft ? 0.9 : 0.55); img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  if (!soft) return c;
  // weichzeichnen durch Verkleinern und Vergrößern (kachelbar, weil wir dreifach nebeneinander zeichnen)
  const big = document.createElement('canvas'); big.width = big.height = n * 8;
  const bg = big.getContext('2d'); bg.imageSmoothingQuality = 'high';
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) bg.drawImage(c, a * n * 8, b * n * 8, n * 8, n * 8);
  return big;
}
let NZ = null;
function terrainNoise(g, ch, size) {
  if (!NZ) NZ = { macro: noiseTile(24, 7, true), mid: noiseTile(32, 19, true), fine: noiseTile(128, 3, false) };
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = size;
  const tg = tmp.getContext('2d');
  tg.setTransform(CS, 0, 0, CS, -(ch.x0 - PADC) * CS, -(ch.y0 - PADC) * CS);
  const layer = (img, scale, alpha) => {
    const pat = tg.createPattern(img, 'repeat'); pat.setTransform(new DOMMatrix([scale, 0, 0, scale * 0.5, 0, 0]));
    tg.globalAlpha = alpha; tg.fillStyle = pat; tg.fillRect(ch.x0 - PADC, ch.y0 - PADC, CHW + 2 * PADC, CHW + 2 * PADC);
  };
  tg.fillStyle = '#808080'; tg.fillRect(ch.x0 - PADC, ch.y0 - PADC, CHW + 2 * PADC, CHW + 2 * PADC);
  layer(NZ.macro, 5, 0.9); layer(NZ.mid, 1.6, 0.55); layer(NZ.fine, 1.1, 0.5);
  tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalAlpha = 1; tg.globalCompositeOperation = 'destination-in'; tg.drawImage(ch.c, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.75; g.drawImage(tmp, 0, 0); g.restore();
}
// Wellen auf dem Meer: helle und dunkle Bögen als Kachel, die langsam wandert
let waveC = null;
function waveTile() {
  if (waveC) return waveC;
  waveC = document.createElement('canvas'); waveC.width = 512; waveC.height = 256;
  const g = waveC.getContext('2d'), R = A.rng(77); g.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = R() * 512, y = R() * 256, w = 14 + R() * 40, light = R() < 0.55;
    g.strokeStyle = light ? `rgba(200,240,255,${0.18 + R() * 0.25})` : `rgba(0,25,45,${0.12 + R() * 0.15})`; g.lineWidth = 1.2 + R() * 1.8;
    for (const ox of [-512, 0, 512]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + ox - w, y + oy); g.quadraticCurveTo(x + ox, y + oy - 4 - R() * 3, x + ox + w, y + oy); g.stroke(); }
  }
  return waveC;
}

// Boot: am Steg vertäut oder unterwegs auf einer Runde vor dem Hafen (Weltkoordinaten, Fahrtrichtung th)
function boatPos(b, time) {
  const ht = S.tiles.find(t => t.bld === 'hafen'); if (!ht) return null;
  const [nx, ny] = DIRS[ht.dir || 0], px = -ny, py = nx, cx0 = ht.x + 0.5, cy0 = ht.y + 0.5;
  const sd = isWater(Math.floor(cx0 + nx * 1.7 - px * 0.45), Math.floor(cy0 + ny * 1.7 - py * 0.45)) && !isWater(Math.floor(cx0 + nx * 1.7 + px * 0.45), Math.floor(cy0 + ny * 1.7 + py * 0.45)) ? -1 : 1;
  const dock = [cx0 + nx * 1.6 + px * 0.42 * sd, cy0 + ny * 1.6 + py * 0.42 * sd];
  if (b.at !== 'see') return { x: dock[0], y: dock[1], th: Math.atan2(ny, nx), moving: false };
  const out = [cx0 + nx * 3.5, cy0 + ny * 3.5], C = [cx0 + nx * 6.5, cy0 + ny * 6.5], r = 3, a0 = Math.atan2(-ny, -nx);
  const at = u => {
    if (u < 0.12) { const f = u / 0.12; return [dock[0] + (out[0] - dock[0]) * f, dock[1] + (out[1] - dock[1]) * f]; }
    if (u > 0.88) { const f = (u - 0.88) / 0.12; return [out[0] + (dock[0] - out[0]) * f, out[1] + (dock[1] - out[1]) * f]; }
    const a = a0 + (u - 0.12) / 0.76 * TAU; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
  };
  const u = Math.min(0.999, Math.max(0, 1 - b.left / b.total)), p = at(u), q = at(Math.min(1, u + 0.004));
  return { x: p[0], y: p[1], th: Math.atan2(q[1] - p[1], q[0] - p[0]) || Math.atan2(ny, nx), moving: true };
}

// ---------- Licht: Dämmerung, Nacht, Fenster, Lagerfeuer ----------
const fireAt = t => W2(t.x + 0.3, t.y + 0.6, standH(t.x + 0.3, t.y + 0.6));
function drawFire(x, y, time, dk) {
  cx.strokeStyle = '#5a3a22'; cx.lineWidth = 3.5; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(x - 9, y + 2); cx.lineTo(x + 8, y - 2); cx.moveTo(x - 7, y - 2); cx.lineTo(x + 9, y + 2); cx.stroke();
  const a = Math.min(1, dk * 1.6);
  if (a < 0.05) return;
  cx.globalAlpha = a;
  for (let i = 0; i < 3; i++) {
    const fl = Math.sin(time * (7 + i * 2.3) + i * 2) * 0.5 + 0.5, h = 10 + fl * 6 - i * 2.5, w = 6 - i * 1.5;
    cx.fillStyle = ['#e2572b', '#f59b2f', '#ffe08a'][i];
    cx.beginPath(); cx.moveTo(x - w, y); cx.quadraticCurveTo(x - w * 0.6, y - h * 0.6, x + Math.sin(time * 5 + i) * 1.5, y - h); cx.quadraticCurveTo(x + w * 0.6, y - h * 0.6, x + w, y); cx.closePath(); cx.fill();
  }
  cx.globalAlpha = 1;
}
let glowC = null;
function glowSprite() {
  if (glowC) return glowC;
  glowC = document.createElement('canvas'); glowC.width = glowC.height = 128;
  const g = glowC.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,205,130,1)'); gr.addColorStop(0.35, 'rgba(255,170,90,.45)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return glowC;
}
const NIGHT = [74, 88, 148], WARM = [255, 168, 120];
// leichter Farbton je Jahreszeit (Multiplikation): Winter kühl und blass, Herbst warm, Sommer sonnig
const SEASON_TINT = { Frühling: [255, 255, 255], Sommer: [255, 251, 236], Herbst: [255, 236, 212], Winter: [228, 236, 250] };
function lightPass(time, dk) {
  // 1. alles abdunkeln und einfärben: Dämmerung warm, Nacht blau
  const dusk = Math.max(4 * dk * (1 - dk) * 0.45, golden() * 0.32), mix = (a, b, f) => a + (b - a) * f;
  const st = SEASON_TINT[season()], c = [0, 1, 2].map(i => Math.round(mix(mix(255, NIGHT[i], dk), WARM[i], dusk) * st[i] / 255));
  if (c.every(v => v >= 254)) return;   // Frühlingsmittag: nichts zu tun
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.globalCompositeOperation = 'multiply'; cx.fillStyle = `rgb(${c})`; cx.fillRect(0, 0, V.W, V.H);
  // 2. Lichter addieren: Fenster und Laternen, Lagerfeuer, Laternen der Leute draußen
  camT(); cx.globalCompositeOperation = 'lighter';
  const gs = glowSprite(), late = inSpan(hour(), 23.5, 4.5);
  const glow = (x, y, r, a) => { if (a <= 0.01) return; cx.globalAlpha = Math.min(1, a); cx.drawImage(gs, x - r, y - r * 0.6, r * 2, r * 1.2); };
  for (const t of S.tiles) {
    if (!t.bld || t.bld === 'bruecke') continue;
    const [bx, by] = baseOf(t); if (!onScreen(bx, by, 260, 260)) continue;
    const house = BD[t.bld].house, f = house ? (late ? 0.3 : 0.85) : (late ? 0.2 : 0.5);
    const flick = 1 + Math.sin(time * 3.1 + t.x * 1.7 + t.y) * 0.04;
    glow(bx + 4, by - 30, 120, dk * f * 0.55 * flick);   // Lichtschein am Boden
    glow(bx + 4, by - 55, 46, dk * f * 0.7 * flick);     // Fenster
  }
  const ht = T(home), [fx0, fy0] = fireAt(ht), fl = 0.85 + Math.sin(time * 8.3) * 0.08 + Math.sin(time * 13.1) * 0.05;
  glow(fx0, fy0 - 6, 150 * fl, dk * 0.7);
  glow(fx0, fy0 - 8, 40, dk * 0.8 * fl);
  for (const w of walkers) if (w.st !== 'inside') { const [x, y] = W2(w.x, w.y, standH(w.x, w.y)); if (onScreen(x, y, 80, 80)) glow(x + 7, y - 18, 38, dk * 0.45); }
  // Glühwürmchen in Sommernächten über reifen Pflanzen
  if (season() === 'Sommer' && dk > 0.5) {
    for (let i = 0; i < S.tiles.length; i += 7) {
      const t = S.tiles[i]; if (!plantsOf(t).some(grown) || rnd(i) > 0.5) continue;
      const ph = time * 0.6 + rnd(i + 3) * 9, x = t.x + 0.5 + Math.sin(ph) * 0.3, y = t.y + 0.5 + Math.cos(ph * 0.7) * 0.3, [sx, sy] = W2(x, y, hAt(x, y) + 0.5 + Math.sin(ph * 1.3) * 0.2);
      glow(sx, sy, 9, (dk - 0.5) * 2 * (0.5 + 0.5 * Math.sin(time * 2 + i)));
    }
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
// Bienen und Schmetterlinge über Blüten, Blattläuse und Marienkäfer auf befallenen Pflanzen
const BFLY = [['#f4f1e6', '#3a3a3a'], ['#f2d64a', '#a08a2a'], ['#e8763a', '#3a2418'], ['#8fb6e8', '#3a4a6a']];
function drawCritters(time) {
  const fly = insectWeather(); let n = 0;
  for (const t of S.tiles) {
    const ps = t.plants || []; if (!ps.length) continue;
    const pest = t.pest > 0, fl = fly && isFlowerTile(t);
    if (!pest && !fl) continue;
    const [bx, by] = baseOf(t); if (!onScreen(bx, by, 80, 120)) continue;
    const R = A.rng(t.x * 131 + t.y * 7);
    if (pest) {   // Blattläuse: winzige grüne und schwarze Punkte, ein paar gelbe Blätter
      for (let k = 0; k < 16; k++) { const x = bx + (R() - 0.5) * 70, y = by - 8 - R() * 34 + (R() - 0.5) * 10; A.ell(cx, x, y, 1.3, 1, k % 3 ? '#4a6a2a' : '#1e2418'); }
      for (let k = 0; k < 5; k++) A.ell(cx, bx + (R() - 0.5) * 60, by - 10 - R() * 30, 2.4, 1.4, 'rgba(222,196,70,.85)');
      if (beeN[t.y * N + t.x]) for (let k = 0; k < 2; k++) {   // Marienkäfer krabbeln
        const a = time * 0.4 + k * 3 + R() * 6, x = bx + Math.cos(a) * 18 + (R() - 0.5) * 20, y = by - 14 - R() * 20 + Math.sin(a) * 5;
        A.ell(cx, x, y, 3.2, 2.6, '#d42a1e'); A.ell(cx, x - 2.4, y - 0.4, 1.4, 1.4, '#1a1a1a'); A.ell(cx, x + 0.8, y - 0.8, 0.7, 0.7, '#1a1a1a'); A.ell(cx, x + 1.4, y + 0.9, 0.7, 0.7, '#1a1a1a');
      }
    }
    if (fl && n < 60) {
      n++;
      const h = hAt(t.x + 0.5, t.y + 0.5);
      // Biene: kreist um die Blüten, Flügel flirren
      const a = time * (1.6 + R()) + R() * 9, r = 0.18 + R() * 0.15, x = t.x + 0.5 + Math.cos(a) * r, y = t.y + 0.5 + Math.sin(a * 1.3) * r;
      const [sx, sy] = W2(x, y, h + 0.7 + Math.sin(time * 5 + R() * 9) * 0.12), wing = Math.abs(Math.sin(time * 60));
      cx.globalAlpha = 0.55; A.ell(cx, sx - 1, sy - 2.6, 2.2, 1.3 * wing + 0.3, '#ffffff'); A.ell(cx, sx + 1.6, sy - 2.6, 2.2, 1.3 * wing + 0.3, '#ffffff'); cx.globalAlpha = 1;
      A.ell(cx, sx, sy, 2.6, 1.7, '#e8b52a'); A.line(cx, [sx - 0.4, sy - 1.6], [sx - 0.4, sy + 1.6], '#2a2014', 0.9); A.line(cx, [sx + 1.2, sy - 1.4], [sx + 1.2, sy + 1.4], '#2a2014', 0.8);
      if ((t.x + t.y) % 3 === 0) {   // Schmetterling: gaukelt weiter umher
        const [w1, w2] = BFLY[(t.x * 3 + t.y) % BFLY.length], b = time * 0.5 + R() * 9;
        const [px, py] = W2(t.x + 0.5 + Math.sin(b) * 0.7, t.y + 0.5 + Math.cos(b * 0.8) * 0.6, h + 1.1 + Math.sin(b * 2.3) * 0.25), fl2 = 0.25 + Math.abs(Math.sin(time * 9 + R() * 5)) * 0.9;
        for (const sd of [-1, 1]) { cx.fillStyle = w1; cx.beginPath(); cx.ellipse(px + sd * 3.6 * fl2, py - 2, 3.6 * fl2, 3.2, sd * 0.4, 0, TAU); cx.fill(); cx.fillStyle = w2; cx.beginPath(); cx.ellipse(px + sd * 2.6 * fl2, py + 1.6, 2.4 * fl2, 2, -sd * 0.3, 0, TAU); cx.fill(); }
        A.line(cx, [px, py - 3], [px, py + 3], '#2a2420', 1.1);
      }
    }
  }
}
// leichte Vignette: lenkt den Blick zur Mitte, wie bei einer Kamera
function vignette() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = Math.hypot(V.W, V.H) / 2, gr = cx.createRadialGradient(V.W / 2, V.H * 0.52, r * 0.45, V.W / 2, V.H * 0.52, r * 1.05);
  gr.addColorStop(0, 'rgba(0,15,25,0)'); gr.addColorStop(1, 'rgba(0,15,25,.32)');
  cx.fillStyle = gr; cx.fillRect(0, 0, V.W, V.H);
  camT();
}

// ---------- Oberfläche ----------
function toast(msg, kind) {
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg;
  $('toasts').appendChild(el); setTimeout(() => el.remove(), 3200);
  return false;
}
function floatAt(t, text) { if (!quiet) fx.push({ i: t.y * N + t.x, text, life: 0 }); }
function chip(k, v, extra) { return `<span class="chip ${have(k) >= v ? '' : 'miss'}">${v} ${resName(k)}${extra || ''}</span>`; }
function costHTML(b) {
  return Object.entries(b.cost).map(([k, v]) => chip(k, v)).join('') +
    (b.woodKinds ? `<span class="chip ${woodKinds() >= b.woodKinds ? '' : 'miss'}">Holz aus ${b.woodKinds} Baumarten</span>` : '');
}
const gainsHTML = g => Object.entries(g).map(([k, v]) => `<span class="chip gain">+${v} ${k === 'holz' && g.__wood ? g.__wood : D.res[k].n}</span>`).join('');
const strandBtn = () => `<button data-act="strand" ${S.strand > 0 ? 'disabled' : ''}>Strandgut sammeln${S.strand > 0 ? ` (${Math.ceil(S.strand / S.speed)} s)` : ''}</button>`;

function renderHUD() {
  const wk = woodKinds();
  const items = [['holz', woodTotal(), wk ? ` · ${wk} ${wk > 1 ? 'Arten' : 'Art'}` : ''], ...Object.keys(D.res).filter(k => k !== 'holz').map(k => [k, S.inv[k], ''])];
  const woodTip = Object.keys(S.holz).filter(i => S.holz[i] > 0).map(i => `${fmt(S.holz[i])} ${resName('holz:' + i)}`).join(', ');
  // Ressourcenleiste: eingeklappt nur Vorräte, die du hast (und immer Nahrung und Samen), klein ohne Namen; ausgeklappt alles
  const shown = resOpen ? items : items.filter(([k, v]) => v > 0 || k === 'nahrung' || k === 'samen');
  const rh = shown.map(([k, v, x]) => { const tip = (k === 'holz' && woodTip ? woodTip : D.res[k].n).replace(/"/g, '&quot;');
    return `<span class="r" title="${tip}" aria-label="${D.res[k].n}: ${fmt(v || 0)}"><i style="background:${D.res[k].c}"></i><span class="rn">${D.res[k].n} </span><b>${fmt(v || 0)}</b>${resOpen ? x : ''}</span>`; }).join('')
    + `<button class="rtog" data-act="res-toggle" aria-expanded="${resOpen}">${resOpen ? 'Weniger ▴' : `Alle ${items.length} ▾`}</button>`;
  $('res').classList.toggle('mini', !resOpen);
  if ($('res').dataset.h !== rh) { $('res').innerHTML = rh; $('res').dataset.h = rh; }
  const md = mood(), mc = md === null ? '' : md >= 0.65 ? 'var(--green)' : md >= 0.4 ? '#e0a83a' : '#d0533a';
  const dk = darkness();
  $('meta').innerHTML = `${season()} · <span class="clock" title="Jahr ${gameDate().year}. Ein Spieltag dauert 2 Stunden, ein Spieljahr etwa einen Monat.">${dk > 0.5 ? '☾' : '☀'} ${dateText()}, ${clockText()}</span> · ${D.weather[S.wx.k].n} · ${S.pop.n} Siedler` +
    (md === null ? '' : ` · <span class="baro" title="Stimmung der Siedler"><i style="width:${Math.round(md * 100)}%;background:${mc}"></i></span> Stimmung ${Math.round(md * 100)} %`) +
    ` · Biodiversität ${Math.round(bioC.total * 100)} %` + (S.speed > 1 ? ` · Tempo ×${S.speed}` : '');
  const g = chapter();
  const gh = g ? `<img class="avatar" src="${avatar(null)}" alt=""><div><small>Auftrag ${S.story + 1} von ${STORY.length} · ${HERO}</small><b>${g.task}</b><span>${g.hint}</span><em>Antippen: ${HERO} erzählt</em></div>`
    : `<img class="avatar" src="${avatar(null)}" alt=""><div><small>Alle Aufträge geschafft</small><b>Die Inselstadt lebt.</b><span>Pflanze weiter, erfülle die Wünsche der Siedler und entdecke neue Arten.</span></div>`;
  if ($('goal').dataset.h !== gh) { $('goal').innerHTML = gh; $('goal').dataset.h = gh; }
  $('goal').hidden = !!storyUI || !!(window.Intro && Intro.running) || (S.story === 0 && !S.storySeen);   // Auftrag erst zeigen, wenn Fiete ihn vorgestellt hat
  document.querySelectorAll('#bar [data-sheet]').forEach(b => b.classList.toggle('on', b.dataset.sheet === sheet));
}

// Optionen: Pl@ntNet-Erkennung einstellen. Der Schlüssel bleibt nur in diesem Browser.
let pnStatus = '';
function pnHTML() {
  const c = Erkennung.cfg;
  return `<h3>Pflanzenerkennung mit Pl@ntNet</h3>
    <p class="sub">Mit einem kostenlosen Pl@ntNet-Konto bestimmt das Spiel die Fotos wirklich (bis 500 Fotos am Tag). Ein hier eingetragener Schlüssel wird nur in diesem Browser gespeichert. Für alle zusammen hinterlegst du ihn in der Datei config.js auf deinem Webspace.</p>
    <label class="field"><input type="checkbox" id="pn-on" ${c.dienst === 'plantnet' ? 'checked' : ''}> Pl@ntNet zum Bestimmen benutzen</label>
    ${Erkennung.zentral ? '<p class="ok-line">Der Zugang ist zentral hinterlegt. Hier musst du nichts eintragen.</p>' : ''}
    <label class="field">${Erkennung.zentral ? 'Eigener API-Schlüssel (nur falls du einen anderen nutzen willst)' : 'API-Schlüssel'}<input type="password" id="pn-key" autocomplete="off" spellcheck="false" value="${(c.key || '').replace(/"/g, '&quot;')}" placeholder="aus my.plantnet.org"></label>
    <label class="field">Pflanzenliste<select id="pn-proj"><option value="weurope" ${c.projekt === 'weurope' ? 'selected' : ''}>Westeuropa (genauer für uns)</option><option value="all" ${c.projekt === 'all' ? 'selected' : ''}>Alle Arten weltweit</option></select></label>
    <div class="acts"><button class="primary" data-act="pn-save">Speichern</button><button data-act="pn-test">Verbindung testen</button></div>
    ${pnStatus ? `<p class="${/klappt|Gespeichert/.test(pnStatus) ? 'ok-line' : 'warn'}">${pnStatus}</p>` : ''}
    <p class="sub">Diese Adresse muss in deinem Pl@ntNet-Konto unter „Authorized domains“ freigegeben sein: <code>${location.origin}</code></p>
    ${Erkennung.aufClaude() ? '<p class="warn">Hier auf claude.ai blockiert der Browser Verbindungen zu Pl@ntNet. Die echte Erkennung läuft, sobald das Spiel auf eigenem Webspace liegt. Bis dahin erscheint beim Scannen die Auswahlliste.</p>' : ''}`;
}
let resOpen = false; try { resOpen = localStorage.getItem('inselspiel-res-open') === '1'; } catch (e) { /* kein Speicher */ }
const mins = m => { const n = Math.max(1, Math.ceil(m)); if (n >= 90) { const h = Math.round(n / 30) / 2; return String(h).replace('.', ',') + ' Stunden'; } return n + (n === 1 ? ' Minute' : ' Minuten'); };
// Werft: Bauabschnitte der Schaluppe mit Material und Fortschritt
function werftHTML() {
  const sh = S.ship || { on: false, stage: 0 }, st = shipStage(), rate = shipRate();
  let h = `<h3>${SHIP.n}</h3><p class="sub">${SHIP.desc}</p><ol class="stages">`;
  SHIP.stages.forEach((x, i) => {
    const done = i < sh.stage, cur = sh.on && i === sh.stage;
    h += `<li class="${done ? 'ok' : cur ? 'cur' : ''}"><b>${x.n}</b> <small>${x.hours.toString().replace('.', ',')} Std.</small>${cur || (!sh.on && i === sh.stage) ? `<small class="d">${x.desc}</small><span class="cost">${Object.entries(x.cost).map(([k, v]) => sh.paid && cur ? `<span class="chip">${v} ${resName(k)}</span>` : chip(k, v)).join('')}</span>` : ''}</li>`;
  });
  h += '</ol>';
  if (!sh.on) h += `<div class="acts"><button class="primary" data-act="ship-start">${S.boats && S.boats.length ? 'Noch eine Schaluppe bauen' : 'Schaluppe auf Kiel legen'}</button></div><p class="sub">Material wird zu Beginn jedes Abschnitts verbraucht. Eiche und Kiefer brauchen reifen Boden, also früh pflanzen.</p>`;
  else if (!sh.paid) h += `<p class="warn">Wartet auf Material für „${st.n}“.</p>`;
  else h += `<div class="meter"><i style="width:${Math.round(sh.prog / st.hours * 100)}%"></i></div><p class="sub">${rate ? `${st.n}: noch etwa ${mins((st.hours - sh.prog) / rate * 5)}. Mehr Siedler arbeiten schneller.` : asleepHours() ? 'Nachts ruht die Werft.' : S.wx.k === 'sturm' ? 'Bei Sturm ruht die Arbeit.' : 'Es fehlen Siedler, die am Schiff arbeiten.'}</p>`;
  return h;
}
function hafenHTML() {
  const bs = S.boats || [], w = windNow();
  let h = `<p class="sub">Wind: <b>${w.n}</b>${w.speed ? ` · Fahrt ×${num(w.speed)}` : ' · niemand läuft aus'}. Nur Segelboote: Bei Flaute dauert es lange, bei frischem Wind geht es schnell.</p>`;
  if (!bs.length) return h + `<p class="sub">Noch liegt kein Boot am Steg. ${count('werft') ? 'In der Werft kannst du eine Schaluppe bauen.' : 'Baue daneben eine Werft.'}</p>`;
  bs.forEach((b, i) => {
    if (b.at === 'see') h += `<div class="row"><div><b>${b.n}</b><small>Auf See${b.storm ? ', kehrt wegen Sturm um' : ''}: zurück in etwa ${mins(b.left / HOURSEC * 5)}.</small></div></div><div class="meter"><i style="width:${Math.round((1 - b.left / b.total) * 100)}%"></i></div>`;
    else { const why = voyageWhy(b); h += `<div class="row"><div><b>${b.n}</b><small>Liegt am Steg${b.catch ? ` · bisher ${fmt(b.catch)} Fisch gefangen` : ''}.${why ? ' ' + why : ` Ausfahrt etwa ${mins(D.voyage.dur / w.speed / HOURSEC * 5)}, Fang ${D.voyage.fish[0]}–${D.voyage.fish[1]} Fisch.`}</small></div><div class="acts"><button class="primary" data-act="voyage" data-i="${i}" ${why ? 'disabled' : ''}>Zum Fischen auslaufen</button></div></div>`; }
  });
  return h + '<p class="sub">Andere Inseln kommen im nächsten Schritt: Dann bringt die Schaluppe Siedler über das Meer.</p>';
}

// Barometer: Stimmung und jedes Bedürfnis als Balken; für die ganze Siedlung oder eine Person
const moodCol = v => v >= 0.65 ? 'var(--green)' : v >= 0.4 ? '#e0a83a' : '#d0533a';
function baroHTML(p, m) {
  if (!S.people.length) return '';
  const nv = needVals(), md = p ? m : mood();
  const hints = { essen: 'Nahrung im Lager, Fisch für Abwechslung', wasser: 'ein Brunnen reicht für 8 Siedler', wohnen: 'Fachwerkhäuser sind beliebter als Hütten', komfort: 'Bank, Werkbank, Webrahmen, Schmiede', gesund: 'Kräutergarten und Heilstoff im Lager', gemein: 'Marktplatz und Bier', natur: 'Biodiversität und Grün neben den Häusern' };
  let h = `<h3>${p ? 'Stimmung' : 'Stimmung der Siedlung'}: ${Math.round(md * 100)} %</h3><div class="meter big"><i style="width:${Math.round(md * 100)}%;background:${moodCol(md)}"></i></div>
    <p class="sub">${md < R.moodLeave ? 'Sehr unzufrieden: Bald zieht jemand weg.' : md < R.moodArrive ? 'Unzufrieden: Solange zieht niemand Neues her.' : md < 0.65 ? 'Es geht so.' : 'Zufrieden.'}</p><div class="bars">`;
  for (const [k, d] of Object.entries(D.needs)) {
    const v = nv[k], mine = p && D.traits[p.tr].need === k;
    h += `<div class="bar"><span><b>${d.n}${mine ? ' · besonders wichtig' : ''}</b><small>${hints[k]}</small></span><div class="meter"><i style="width:${Math.round(v * 100)}%;background:${moodCol(v)}"></i></div><em>${Math.round(v * 100)} %</em></div>`;
  }
  h += '</div>';
  if (!p) h += `<h3>Bewohnerinnen und Bewohner</h3><div class="grid">${S.people.map(q => `<button data-act="person" data-id="${q.id}"><b>${q.n}</b><small>${traitName(q)} · ${Math.round(moodOf(nv, q) * 100)} %</small></button>`).join('')}</div>`;
  return h;
}
const SHEETS = {
  tile() {
    const t = T(sel); if (!t) return '';
    const s = soilOf(t), G = t.g && D.ground[t.g];
    const clim = t.cl ? `<p class="sub">Klima: <b>${D.climate[t.cl].n}</b>. ${D.climate[t.cl].desc}</p>` : '';
    if (t.g === 'gipfel') return `<h2>${G.n}</h2><p class="sub">${G.desc}</p>`;
    if (t.g === 'fels') {
      const q = S.quarry || 0;
      return `<h2>${G.n}</h2><p class="sub">${G.desc}</p>${clim}<div class="acts"><button class="primary" data-act="quarry" ${q > 0 ? 'disabled' : ''}>Steine brechen${q > 0 ? ` (${Math.ceil(q / S.speed)} s)` : ''}</button></div>`;
    }
    if (t.kind === 'river') {
      if (t.bld === 'bruecke') return `<h2>Brücke</h2><p class="sub">${BD.bruecke.desc} Siedler und du könnt hier über den Fluss.</p>`;
      const ax = bridgeAxis(t);
      return `<h2>Fluss</h2><p class="sub">Frisches Wasser vom Berg. Zu tief und zu schnell zum Durchwaten: Ans andere Ufer kommt man nur über eine Brücke. An den Ufern liegt fruchtbarer Auenboden.</p>
        ${ax ? `<div class="acts"><button class="primary" data-act="build" data-id="bruecke" ${canPay(BD.bruecke) ? '' : 'disabled'}>Brücke bauen</button>${costHTML(BD.bruecke)}</div>` : '<p class="sub">Hier fehlt ein festes Ufer auf beiden Seiten. Probier ein Flussfeld weiter oben oder unten.</p>'}`;
    }
    let h = t.kind === 'sand' ? `<h2>Strand</h2>${clim}` : `<h2>${G.n} · ${D.soils[s]}</h2><p class="sub">${G.desc}</p>${clim}`;
    if (t.dep) {
      const d = D.deposits[t.dep];
      h += `<h3>${d.n}</h3><p class="sub">${d.desc}</p><div class="acts"><button class="primary" data-act="collect" ${t.dcd > 0 ? 'disabled' : ''}>${d.act}${t.dcd > 0 ? ` (erholt sich: ${Math.ceil(t.dcd / S.speed)} s)` : ''}</button><span class="chip gain">${d.amount[0]}–${d.amount[1]} ${D.res[d.res].n}</span></div>`;
    }
    if (t.kind === 'land') {
      const nx = D.soilXP[s + 1];
      h += nx !== undefined
        ? `<div class="meter"><i style="width:${Math.round(Math.min(1, (t.sx - D.soilXP[s]) / (nx - D.soilXP[s])) * 20) * 5}%"></i></div><p class="sub">Wachsende Pflanzen verbessern den Boden. Nächste Stufe: ${D.soils[s + 1]}.</p>`
        : '<p class="sub">Höchste Bodenstufe erreicht.</p>';
    } else h += '<p class="sub">Auf Sand wächst nichts, aber du kannst hier bauen und Strandgut sammeln.</p>';
    if (t.stump) h += `<p class="sub">Baumstumpf (${SP[t.stump.id].n}): verrottet in etwa ${mins(t.stump.left / 60 / S.speed)} und macht den Boden besser. Bis dahin wachsen hier nur kleine Pflanzen.</p>`;
    // Pflanzen auf dem Feld, jede mit Standort-Faktor
    plantsOf(t).forEach((p, i) => {
      const sp = SP[p.id], g = grown(p), r = ripe(p), ht = HT(p.id), f = yieldF(t, p.id), wf = wxF(t, p.id);
      const left = sec => mins(sec / growF(t, p.id) / 60 / S.speed);
      const state = !g ? `Wächst: ${Math.floor(p.age / sp.grow * 10) * 10} %, noch etwa ${left(sp.grow - p.age)}`
        : r ? (ht.kind === 'fell' ? 'Ausgewachsen, kann gefällt werden' : ht.kind === 'pick' ? 'Früchte reif' : 'Erntereif')
        : season() === 'Winter' ? 'Winterruhe: Im Frühling trägt er wieder' : `Früchte reifen nach, noch etwa ${left(p.fr)}`;
      const what = ht.kind === 'fell' ? `Fällen bringt ${Object.entries(sp.harvest).map(([k, v]) => v + ' ' + resName(k === 'holz' ? 'holz:' + p.id : k)).join(', ')} und ${ht.seeds} Samen. Ein Stumpf bleibt und verrottet.`
        : ht.kind === 'pick' ? `Pflücken bringt ${Object.keys(sp.harvest).map(k => D.res[k].n).join(', ')}. Die Pflanze bleibt stehen und trägt wieder.`
        : `${ht.verb} bringt ${Object.keys(sp.harvest).map(k => D.res[k].n).join(', ')} und ${ht.seeds} Samen. Die Pflanze ist danach weg.`;
      h += `<div class="row"><div><b>${sp.n}</b> <span class="lat">${sp.lat}</span><small>${state} · ${fitText(f)}${!g && wf !== 1 ? ` · ${D.weather[S.wx.k].n}: Wachstum ×${num(wf)}` : ''}</small><small>${what}</small></div>
        <div class="acts">${r ? `<button class="primary" data-act="harvest" data-i="${i}">${ht.verb}</button>` : ''}<button data-act="remove" data-i="${i}">Entfernen</button></div></div>`;
    });
    if (plantsOf(t).length) {   // Ökologie auf diesem Feld
      const bn = beeN[t.y * N + t.x], needB = plantsOf(t).some(q => SP[q.id].bees);
      if (t.pest > 0) h += `<p class="warn">Blattläuse! Wachstum ×${num(E.pestGrow)}, Ernte ×${num(E.pestYield)}. ${bn ? 'Marienkäfer aus den Blüten in der Nähe fressen sie gerade.' : 'Blühpflanzen in der Nähe würden Marienkäfer anlocken, die die Läuse fressen.'}</p>`;
      if (needB) h += `<p class="sub">Bestäubung: ${bn ? `${bn} Blütenfeld${bn === 1 ? '' : 'er'} in der Nähe` : 'keine Blüten in der Nähe'}, Ertrag ×${num(beeF(t))}. Diese Art braucht Bienen, um Früchte und Samen zu bilden.</p>`;
      else if (isFlowerTile(t)) h += '<p class="sub">Blüht: lockt Bienen, Schmetterlinge und Marienkäfer an, die auch den Nachbarn helfen.</p>';
    }
    if (t.bld) {
      const b = BD[t.bld]; h += `<p><b>${b.n}</b>: ${b.desc}</p>`;
      if (t.bld === 'brauerei') {
        const ok = Object.entries(R.brewIn).every(([k, v]) => (S.inv[k] || 0) >= v);
        h += ok ? `<div class="meter"><i style="width:${Math.round((S.brew || 0) / R.brewEvery * 100)}%"></i></div><p class="sub">Braut gerade. Bisher ${fmt(S.brewed || 0)} Bier gebraut.</p>`
          : `<p class="warn">Es fehlen Zutaten: ${Object.entries(R.brewIn).map(([k, v]) => `${v} ${D.res[k].n}`).join(' und ')} pro Sud.</p>`;
      }
      if (t.bld === 'werft') h += werftHTML();
      if (t.bld === 'hafen') h += hafenHTML();
      if (t.bld === 'webrahmen' && count('werft')) h += !S.unlocked.lein ? '<p class="warn">Segeltuch gibt es nur aus Leinfasern: Fotografiere erst Saat-Lein.</p>'
        : `<p class="sub">Webt Segeltuch für die Werft: ${R.weaveIn.fasern} Fasern ergeben 1 Segeltuch. Im Lager: ${fmt(S.inv.segeltuch || 0)} von höchstens ${R.weaveCap}.</p>`;
    } else {
      if (t.kind === 'land' && !t.dep) {
        const un = D.species.filter(x => S.unlocked[x.id] && !(t.stump && spaceOf(x.id) > 2)), fs = freeSpace(t);
        h += `<p class="sub">Platz auf diesem Feld: ${fs} von ${D.slots} frei. Kräuter und Gräser brauchen 1, Sträucher, Schilf und Hopfen 2, Bäume 4.</p>`;
        h += !un.length ? '<p class="sub">Du kennst noch keine Pflanzen. Scanne draußen eine, dann kannst du sie hier anbauen.</p>'
          : fs ? `<p class="sub">Anbauen, je 1 Samen (du hast ${S.inv.samen}):</p><div class="grid">${un.map(sp => {
              const f = fitOf(t, sp.id) && yieldF(t, sp.id), room = !!slotsFor(t, sp.id), ok = f > 0 && s >= sp.soil && room;
              const why = !f ? 'wächst nicht auf ' + G.n : s < sp.soil ? 'braucht ' + D.soils[sp.soil] : !room ? `braucht ${spaceOf(sp.id)} Plätze` : fitText(f);
              return [f > 0 ? (ok ? 2 + f : 1) : 0, `<button data-act="plant" data-id="${sp.id}" ${ok && S.inv.samen > 0 ? '' : 'disabled'}><b>${sp.n}</b><small>${why}</small></button>`];
            }).sort((a, b) => b[0] - a[0]).map(x => x[1]).join('')}</div>` : '';
      }
      if (free(t)) h += `<div class="acts"><button data-act="open-build">Hier bauen</button>${t.kind === 'sand' ? strandBtn() : ''}</div>`;
      else if (t.kind === 'sand') h += `<div class="acts">${strandBtn()}</div>`;
    }
    return h;
  },
  build() {
    const target = sel >= 0 && free(T(sel));
    return `<h2>Bauen</h2><p class="sub">${target ? 'Das Gebäude kommt auf das gewählte Feld.' : 'Wähle ein Gebäude und tippe dann auf ein freies Feld.'}</p>
      <div class="list">${D.buildings.map(b => {
        const lock = b.tier > S.lvl + 1, ok = !lock && canPay(b), miss = missingSpecies(b);
        const lockText = b.tier === 2 ? 'Ab Bedürfnisstufe 1: erster Siedler mit Nahrung, Wasser und Hütte' : 'Ab Bedürfnisstufe 2: Bank, Werkbank und Webrahmen';
        const photo = (b.species || []).map(id => `<span class="chip ${S.unlocked[id] ? '' : 'miss'}">Foto: ${SP[id].n}</span>`).join('');
        return `<button class="bitem" data-act="build" data-id="${b.id}" ${ok ? '' : 'disabled'}><span><b>${b.n}</b><small>${lock ? lockText : miss.length ? 'Erst fotografieren: ' + miss.map(i => SP[i].n).join(', ') : b.desc}</small></span><span class="cost">${costHTML(b)}${photo}</span></button>`;
      }).join('')}</div><div class="acts">${strandBtn()}<small>Steine: Strandgut oder am Fels brechen. Lehm: Gruben am Fluss. Erz: Adern am Berg. Fisch: Angelplätze am Strand.</small></div>`;
  },
  pop() {
    const P = S.pop, cap = housing(), nd = needs();
    const li = a => a.map(([n, ok]) => `<li class="${ok ? 'ok' : ''}">${n}</li>`).join('');
    const status = cap === 0 ? 'Baue eine Strohhütte, damit Siedler kommen können.'
      : P.n >= cap ? 'Alle Häuser sind belegt. Baue mehr Hütten oder Fachwerkhäuser.'
      : !count('brunnen') ? 'Ohne Brunnen kommt niemand.'
      : S.inv.nahrung + S.inv.fisch <= 0 ? 'Ohne Nahrung kommt niemand.'
      : mood() !== null && mood() < R.moodArrive ? 'Die Stimmung ist zu schlecht: So zieht niemand her.' : 'Freie Plätze: Bald kommt jemand Neues.';
    return `<h2>Siedler: ${P.n} von ${cap}</h2><p class="sub">${status}${P.n ? ` Die Nahrung reicht noch etwa ${mins(S.inv.nahrung * R.eatEvery / P.n / S.speed / 60)}.` : ''}</p>
      ${P.hunger > 0 ? '<p class="warn">Die Siedler hungern. Ohne Nahrung verlassen sie bald die Insel.</p>' : ''}
      ${baroHTML()}
      <div class="tiers"><div><h3>Stufe 1 · Überleben${nd.ok1 ? ' · erfüllt' : ''}</h3><ul class="checks">${li(nd.t1)}</ul></div>
      <div><h3>Stufe 2 · Komfort${nd.ok2 ? ' · erfüllt' : ''}</h3><ul class="checks">${li(nd.t2)}</ul></div>
      <div><h3>Stufe 3 · Gemeinschaft${nd.ok3 ? ' · erfüllt' : ''}</h3><ul class="checks">${li(nd.t3)}</ul></div></div>
      <p class="sub">Siedler ernten reife Pflanzen, holen Wasser, angeln, stechen Lehm und bauen Erz ab. Je besser die Stimmung, desto mehr schaffen sie. Jeder Siedler trinkt etwa alle ${mins(R.drinkEvery / S.speed / 60)} ein Bier. Siedler ernten Kräuter, Gräser und Früchte und säen gleich wieder aus. Bäume fällst nur du.</p>
      <h3>Auf dem Weg zur Inselstadt</h3>
      <div class="bars">${[
        ['Einwohner', Math.min(1, P.n / D.city.pop), `${P.n} von ${D.city.pop}`],
        ['Bedürfnisse', [nd.ok1, nd.ok2, nd.ok3].filter(Boolean).length / 3, `Stufe ${[nd.ok1, nd.ok2, nd.ok3].filter(Boolean).length} von 3`],
        ['Biodiversität', Math.min(1, bioC.total / D.city.bio), `${Math.round(bioC.total * 100)} % von ${Math.round(D.city.bio * 100)} %`],
        ['Stimmung', Math.min(1, (mood() || 0) / D.city.mood), `${Math.round((mood() || 0) * 100)} % von ${Math.round(D.city.mood * 100)} %`]
      ].map(([n, v, d]) => `<div class="bar"><span><b>${n}</b><small>${d}</small></span><div class="meter"><i style="width:${Math.round(v * 100)}%"></i></div><em>${Math.round(v * 100)} %</em></div>`).join('')}</div>
      <p class="sub">${cityDone() ? 'Geschafft: Deine Insel ist eine lebendige, artenreiche Stadt.' : 'Eine Stadt braucht Häuser und Versorgung, aber auch Platz für Natur: Pflanze zwischen die Gebäude.'}</p>
      ${(S.log || []).length ? `<h3>Was zuletzt gesagt wurde</h3><div class="log">${S.log.slice(-8).reverse().map(l => `<p><b>${l.who}</b> <small>${l.day}, ${l.t}</small><br>${l.text}</p>`).join('')}</div>` : ''}`;
  },
  person() {
    const w = walkers.find(x => x.p && x.p.id === selP); if (!w) { selP = null; return '<p class="sub">Diese Person lebt nicht mehr auf der Insel.</p>'; }
    const p = w.p, nv = needVals(), m = moodOf(nv, p), hm = homes.get(p.id);
    const doing = w.st === 'inside' ? w.label : w.st === 'go' ? 'unterwegs: ' + w.label : w.st === 'stay' ? w.label : 'macht kurz Pause';
    const bi = bioOf(p);
    return `<div class="who-card"><img class="avatar big" src="${avatar(p)}" alt=""><div><h2>${p.n}</h2><p class="bubble">${bi.story[p.bio]}</p></div></div>
      <p class="${p.wish ? 'ok-line' : 'wish'}">${p.wish ? '✓ Wunsch erfüllt: ' : 'Wunsch: '}${bi.wish}</p>
      <p class="sub">${traitName(p)}: ${D.needs[D.traits[p.tr].need].n} ist ${p.f ? 'ihr' : 'ihm'} doppelt so wichtig. ${hm !== undefined ? 'Wohnt in: ' + BD[T(hm).bld].n + '.' : 'Hat noch kein Zuhause.'}</p>
      <p><b>Gerade:</b> ${doing}</p>${baroHTML(p, m)}`;
  },
  bio() {
    return `<h2>Biodiversität ${Math.round(bioC.total * 100)} %</h2><p class="sub">Ernten auf der Insel bringen ×${bioMult().toFixed(2).replace('.', ',')}. Zählt nur Pflanzen ab halber Wachstumszeit.</p>
      <div class="bars">${bioC.parts.map(([n, v, d]) => `<div class="bar"><span><b>${n}</b><small>${d}</small></span><div class="meter"><i style="width:${Math.round(v * 100)}%"></i></div><em>${Math.round(v * 100)} %</em></div>`).join('')}</div>`;
  },
  opts() {
    return `<h2>Optionen</h2><p class="sub">Prototyp-Werkzeuge zum Testen der Kernschleife. Spielwerte stehen in <code>data.js</code>.</p>
      <h3>Tempo</h3><div class="acts">${[1, 5, 20].map(v => `<button data-act="speed" data-v="${v}" class="${S.speed === v ? 'primary' : ''}">×${v}</button>`).join('')}</div>
      ${pnHTML()}
      <h3>Einführung</h3><div class="acts"><button data-act="intro">Einführungsfilm ansehen</button></div>
      <h3>Tageszeit und Jahr</h3><p class="sub">${dateText()}, Jahr ${gameDate().year}, ${clockText()} Uhr (${season()}). Ein Spieltag dauert 2 Stunden, ein Spieljahr etwa einen echten Monat, jede Jahreszeit gut eine Woche. Was du draußen scannen kannst, richtet sich weiter nach der echten Natur. Zum Ausprobieren springen:</p>
      <div class="acts">${[['Morgen', 6], ['Mittag', 12], ['Abend', 19.5], ['Nacht', 23.5]].map(([n, h]) => `<button data-act="clock" data-v="${h}">${n}</button>`).join('')}</div>
      <div class="acts">${[['Frühling', 59], ['Sommer', 151], ['Herbst', 243], ['Winter', 334]].map(([n, d]) => `<button data-act="season" data-v="${d}">${n}</button>`).join('')}</div>
      <h3>Spielstand</h3><div class="acts"><button data-act="reset" class="${confirmReset ? 'danger' : ''}">${confirmReset ? 'Wirklich alles löschen?' : 'Neues Spiel'}</button></div>`;
  }
};
function openSheet(k) { sheet = k; confirmReset = false; document.body.classList.add('sheet-open'); renderSheet(true); renderHUD(); }
function closeSheet() { sheet = null; lastSheet = ''; document.body.classList.remove('sheet-open'); $('sheet').hidden = true; $('sheet').innerHTML = ''; renderHUD(); }
function renderSheet(force) {
  if (!sheet) return;
  const h = SHEETS[sheet]();
  if (!force && (h === lastSheet || ptrDown || $('sheet').contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return;   // nicht beim Tippen neu zeichnen
  lastSheet = h;
  $('sheet').innerHTML = '<button class="x" data-act="close" aria-label="Schließen">×</button>' + h;
  $('sheet').hidden = false;
}
function setMode(m) {
  mode = m; const mb = $('modebar');
  if (!m) { mb.hidden = true; return; }
  mb.hidden = false;
  mb.innerHTML = `<span>${m.type === 'plant' ? SP[m.id].n + ' anbauen' : BD[m.id].n + ' bauen'}: tippe auf ein leuchtendes Feld</span><button data-act="mode-cancel">Fertig</button>`;
}

// Modal: Scannen und Herbarium
function modal(h) { $('mcard').innerHTML = h; $('modal').hidden = false; }
function closeModal() { $('modal').hidden = true; $('mcard').innerHTML = ''; if (scanUI && scanUI.img) URL.revokeObjectURL(scanUI.img); scanUI = null; }
// Pl@ntNet-Antwort auf Arten der Insel abbilden: erst genauer Name, dann Gattung (z. B. Trauben-Eiche → Eiche)
const norm = x => (x || '').toLowerCase().replace(/ (subsp|var|sect|agg)\..*$/, '').trim();
function matchSpecies(t) {
  const exact = D.species.find(sp => norm(sp.lat) === norm(t.lat));
  if (exact) return { id: exact.id, kin: false };
  const g = D.species.filter(sp => norm(sp.lat).split(' ')[0] === norm(t.gattung));
  return g.length === 1 ? { id: g[0].id, kin: true } : null;
}
const PN_CREDIT = '<p class="credit">Die bildbasierte Pflanzenbestimmung beruht auf der Erkennungs-API von Pl@ntNet, regelmäßig aktualisiert und erreichbar über <a href="https://my.plantnet.org/" target="_blank" rel="noopener">my.plantnet.org</a>.</p>';
const ORGANS = [['leaf', 'Blatt'], ['flower', 'Blüte'], ['fruit', 'Frucht'], ['bark', 'Rinde'], ['auto', 'Weiß nicht']];
async function runRecognition(organ) {
  const u = scanUI; u.step = 'wait'; scanRender();
  const r = await Erkennung.bestimme(u.file, organ);
  if (scanUI !== u) return;   // Fenster inzwischen geschlossen
  if (!r.ok) { u.step = 'error'; u.err = r; return scanRender(); }
  u.treffer = r.treffer.slice(0, 3); u.rest = r.rest;
  const top = r.treffer[0];
  if (top && top.score >= 0.25) return chooseTreffer(0);
  u.step = 'auswahl'; scanRender();
}
// einen Treffer übernehmen: Art der Insel → normaler Scan, sonst eine fremde Art fürs Notizbuch
function chooseTreffer(i) {
  const u = scanUI, t = u.treffer[i], m = matchSpecies(t);
  if (m) {
    u.res = doScan(m.id, t.score); u.res.src = 'plantnet'; u.res.pn = t; u.res.kin = m.kin;
    u.step = 'result'; scanRender(); checkGoals(); return;
  }
  S.fremd = S.fremd || {}; const first = !S.fremd[t.lat]; S.fremd[t.lat] = (S.fremd[t.lat] || 0) + 1;
  if (first) S.inv.samen += 1;
  u.fremd = { t, first }; u.step = 'fremd'; scanRender();
}
function scanRender() {
  const u = scanUI, pn = Erkennung.aktiv();
  const img = u.img ? `<img class="photo" src="${u.img}" alt="Dein Foto">` : '';
  if (u.step === 'photo') return modal(`<h2>Pflanze scannen</h2>
    <p>Geh raus und fotografiere eine Pflanze. Der erste Scan einer Art schaltet sie frei, jeder weitere bringt Ressourcen.</p>
    <p class="note">Nur fotografieren: nicht pflücken, nicht essen, auf den Wegen bleiben. Keine Menschen aufs Foto.</p>
    ${pn ? '<p class="sub">Pl@ntNet bestimmt die Art auf deinem Foto. Am besten klappt es mit einem einzelnen Blatt oder einer Blüte groß im Bild.</p>' : ''}
    <div class="acts"><label class="btn primary">Kamera öffnen<input id="cam" type="file" accept="image/*" capture="environment" hidden></label>
    <button data-act="scan-nophoto">Ohne Foto testen</button><button data-act="mclose">Abbrechen</button></div>`);
  if (u.step === 'organ') return modal(`<h2>Was ist auf dem Foto?</h2>${img}
    <p class="sub">Das hilft Pl@ntNet beim Bestimmen.</p>
    <div class="acts">${ORGANS.map(([k, n]) => `<button data-act="scan-organ" data-id="${k}" class="${k === 'auto' ? '' : 'primary'}">${n}</button>`).join('')}</div>`);
  if (u.step === 'wait') return modal(`<h2>Pl@ntNet bestimmt …</h2>${img}<p class="sub wait">Einen Moment, das Foto wird mit Millionen Pflanzenbildern verglichen.</p>`);
  if (u.step === 'error') return modal(`<h2>Das hat nicht geklappt</h2>${img}<p class="warn">${u.err.text}</p>
    <div class="acts"><button class="primary" data-act="scan-again">Nochmal fotografieren</button><button data-act="scan-nophoto">Selbst auswählen</button></div>`);
  if (u.step === 'auswahl') return modal(`<h2>Pl@ntNet ist unsicher</h2>${img}
    <p class="sub">Schau genau hin: Welche passt zu deiner Pflanze?</p>
    <div class="grid">${u.treffer.map((t, i) => { const m = matchSpecies(t); return `<button data-act="scan-treffer" data-id="${i}"><b>${m ? SP[m.id].n : t.name || t.lat}</b><small><i>${t.lat}</i> · ${Math.round(t.score * 100)} %${m ? '' : ' · nicht auf der Insel'}</small></button>`; }).join('')}</div>
    <div class="acts"><button data-act="scan-again">Nochmal fotografieren</button></div>${PN_CREDIT}`);
  if (u.step === 'fremd') { const { t, first } = u.fremd, F = Object.values(D.families).find(f => f.lat === t.familie), kin = F ? D.species.filter(sp => D.families[sp.fam] === F).map(sp => sp.n) : [];
    return modal(`<h2>${t.name || t.lat}</h2>${img}
      <p class="result"><b>${t.name || t.lat}</b> <span class="lat">${t.lat}</span><small>Erkannt mit ${Math.round(t.score * 100)} % Sicherheit von Pl@ntNet</small></p>
      <p>Diese Art wächst auf der Insel (noch) nicht. ${F ? `Sie gehört zu den <b>${F.n}n</b> (${F.lat})${kin.length ? `, wie ${kin.join(' und ')}` : ''}.` : t.familie ? `Familie: ${t.familie}.` : ''}</p>
      ${first ? '<div class="acts"><span class="chip gain">+1 Samen</span><span class="sub">für deine Entdeckung</span></div>' : ''}
      <div class="acts"><button class="primary" data-act="scan-again">Nächste Pflanze</button><button data-act="mclose">Zur Insel</button></div>${PN_CREDIT}`); }
  if (u.step === 'pick') return modal(`<h2>${pn ? 'Selbst auswählen' : 'Simulierte Erkennung'}</h2>${img}
    <p class="sub">${pn ? 'Welche Art ist auf dem Foto?' : 'Ohne Pl@ntNet ersetzt diese Liste die Erkennung. Pl@ntNet stellst du unter „Optionen“ ein.'}</p>
    <div class="grid">${D.species.map(sp => { const want = wanted().includes(sp.id) && !S.unlocked[sp.id]; return `<button data-act="scan-pick" data-id="${sp.id}" class="${want ? 'want' : ''}"><b>${sp.n}</b><small>${want ? HERO + ' sucht diese Art' : S.unlocked[sp.id] ? 'bekannt' : 'neu'}</small></button>`; }).join('')}
    <button data-act="scan-pick" data-id="random" class="primary"><b>Zufällige Art</b><small>überrasch mich</small></button></div>`);
  const r = u.res, sp = SP[r.id], pct = Math.round(r.conf * 100), viaPN = r.src === 'plantnet';
  modal(`<h2>${r.first ? 'Neue Art entdeckt' : 'Ernte durch Scan'}</h2>${img}
    <p class="result"><b>${sp.n}</b> <span class="lat">${sp.lat}</span><small>Erkannt mit ${pct} % Sicherheit ${viaPN ? 'von Pl@ntNet' : '(simuliert)'}</small></p>
    ${viaPN && r.kin ? `<p class="sub">Pl@ntNet sagt: <b>${r.pn.name || r.pn.lat}</b> (<i>${r.pn.lat}</i>). Das ist ein naher Verwandter aus derselben Gattung und zählt auf der Insel als ${sp.n}.</p>` : ''}
    ${r.first ? `<p>Die Art steht jetzt im Herbarium und kann angebaut werden, ab <b>${D.soils[sp.soil]}</b>. ${sp.note}</p>` : ''}
    <div class="acts">${gainsHTML(r.gains) || '<span class="chip">kein Ertrag</span>'}</div>
    ${r.notes.length ? `<ul class="notes">${r.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}
    <div class="acts"><button class="primary" data-act="scan-again">Nächste Pflanze</button><button data-act="mclose">Zur Insel</button></div>${viaPN ? PN_CREDIT : ''}`);
}
// Herbarium: freundliche Sammelkarten, Gruppen eingeklappt; zweiter Reiter zeigt, welche Pflanzen welchen Rohstoff liefern
let herbTab = 'gruppen', herbOpen = {};
// kleine Zeichnung der ausgewachsenen Pflanze fürs Herbarium (einmal erzeugt)
const thumbs = {};
function thumb(sp) {
  if (thumbs[sp.id]) return thumbs[sp.id];
  // groß zeichnen, auf die sichtbaren Pixel zuschneiden, dann einpassen: so sind kleine Kräuter so gut erkennbar wie Bäume
  const big = document.createElement('canvas'); big.width = 360; big.height = 420;
  const bg = big.getContext('2d'); bg.translate(180, 380);
  A.plant(bg, sp, 5, A.rng(A.hashStr(sp.id + '5:0')));
  const d = bg.getImageData(0, 0, 360, 420).data; let x0 = 360, y0 = 420, x1 = 0, y1 = 0;
  for (let y = 0; y < 420; y += 2) for (let x = 0; x < 360; x += 2) if (d[(y * 360 + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const W = 156, H = 168, pad = 8, w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), sc = Math.min((W - 2 * pad) / w, (H - 2 * pad) / h, 2.4);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), dw = w * sc, dh = h * sc;
  A.ell(g, W / 2, H - pad - 2, dw * 0.38, dw * 0.08, 'rgba(60,45,25,.16)');
  g.drawImage(big, x0, y0, w, h, (W - dw) / 2, H - pad - dh, dw, dh);
  return (thumbs[sp.id] = c.toDataURL());
}
const GRP = id => D.groups.find(g => g.id === id) || D.groups[0];
const groundList = (sp, min) => Object.keys(D.fit[sp.id] || {}).filter(k => D.fit[sp.id][k] >= min).map(k => D.ground[k].n.replace('boden', '').replace('Geröll', 'Geröll'));
function spCard(sp) {
  const u = S.unlocked[sp.id], G = GRP(sp.grp), want = wanted().includes(sp.id);
  if (!u) return `<article class="card2 lock${want ? ' want' : ''}" style="--gc:${G.col}"><div class="pic q">?</div><b>${sp.n}</b><small>Noch nicht entdeckt · lebt: ${D.habitats[sp.hab]}</small>${want ? `<span class="tag">${HERO} sucht sie</span>` : ''}</article>`;
  const ht = HT(sp.id), gives = [...new Set([...Object.keys(sp.scan), ...Object.keys(sp.harvest)])].map(k => k === 'holz' && sp.wood ? sp.wood : D.res[k].n);
  const c = D.climPref[sp.id] || {}, clim = [c.likes && 'mag es ' + D.climate[c.likes].n, c.hates && 'meidet ' + D.climate[c.hates].n, c.dry && 'verträgt Trockenheit'].filter(Boolean).join(', ');
  const fav = groundList(sp, 1.25), ok = groundList(sp, 1).filter(x => !fav.includes(x));
  return `<article class="card2${want ? ' want' : ''}" style="--gc:${G.col}">
    <div class="pic"><img src="${thumb(sp)}" alt=""></div>
    <b>${sp.n}</b><span class="lat">${sp.lat}</span>
    <p>${sp.note}</p>
    <div class="gives">${gives.map(n => `<span>${n}</span>`).join('')}</div>
    <details><summary>Mehr wissen</summary>
      <ul class="facts"><li>Wächst gern auf: ${[...fav, ...ok].join(', ') || '–'}</li><li>Braucht mindestens: ${D.soils[sp.soil]}</li>${clim ? `<li>Klima: ${clim}</li>` : ''}
      <li>Ernte: ${ht.kind === 'fell' ? 'wird gefällt, ein Stumpf bleibt' : ht.kind === 'pick' ? 'wird gepflückt und trägt wieder' : 'die ganze Pflanze, gibt Samen zurück'}</li>
      <li>Wachstum: etwa ${mins(sp.grow / 60)}</li><li>${u.n}× fotografiert</li></ul></details>
    <button data-act="plant-mode" data-id="${sp.id}" ${S.inv.samen > 0 ? '' : 'disabled'}>Anpflanzen</button></article>`;
}
function herbGroups() {
  const known = list => list.filter(sp => S.unlocked[sp.id]).length;
  return D.groups.map(g => {
    const sps = D.species.filter(sp => sp.grp === g.id); if (!sps.length) return '';
    const k = known(sps), first = sps.find(sp => S.unlocked[sp.id]);
    let inner = '';
    for (const fk of [...new Set(sps.map(sp => sp.fam))]) {
      const F = D.families[fk], fs = sps.filter(sp => sp.fam === fk);
      inner += `<div class="fam2"><div class="famhead"><b>${F.n}</b> <span class="lat">${F.lat}</span></div><p class="famtext">${F.desc}</p><div class="cards2">${fs.map(spCard).join('')}</div></div>`;
    }
    return `<details class="grp2" style="--gc:${g.col}" ${herbOpen[g.id] ? 'open' : ''} data-grp="${g.id}">
      <summary><span class="gicon">${first ? `<img src="${thumb(first)}" alt="">` : g.icon}</span><span class="gtext"><b>${g.n}</b><small>${g.desc}</small></span>
      <span class="gcount"><span class="dots">${sps.map(sp => `<i class="${S.unlocked[sp.id] ? 'on' : ''}"></i>`).join('')}</span>${k} von ${sps.length}</span></summary>
      <div class="grpbody">${inner}</div></details>`;
  }).join('');
}
// Welche Pflanzen liefern welchen Rohstoff? Mit Verwendung (aus resUse und den Gebäudekosten)
function herbNeeds() {
  const uses = k => {
    const b = D.buildings.filter(x => Object.keys(x.cost).some(c => c === k || (k === 'holz' && c.startsWith('holz:')))).map(x => x.n);
    if (R.brewIn[k]) b.push('Bier brauen');
    if (R.weaveIn[k]) b.push('Segeltuch weben');
    if (SHIP.stages.some(st => Object.keys(st.cost).some(c => c === k || (k === 'holz' && c.startsWith('holz:'))))) b.push('Schaluppe');
    return b;
  };
  return Object.keys(D.resUse).map(k => {
    const src = D.species.map(sp => ({ sp, scan: sp.scan[k] || 0, harv: sp.harvest[k] || 0 })).filter(x => x.scan || x.harv).sort((a, b) => (b.harv + b.scan) - (a.harv + a.scan));
    if (!src.length) return '';
    const u = uses(k), have = fmt(have_(k));
    return `<section class="need2"><div class="needhead"><i style="background:${D.res[k].c}"></i><b>${D.res[k].n}</b><span class="chip">im Lager: ${have}</span></div>
      <p class="famtext">${D.resUse[k]}${u.length ? ` <span class="usedfor">Gebraucht für: ${u.join(', ')}</span>` : ''}</p>
      <div class="srcs">${src.map(({ sp, scan, harv }) => { const on = S.unlocked[sp.id], ht = HT(sp.id);
        return `<button class="src${on ? '' : ' off'}" ${on ? `data-act="plant-mode" data-id="${sp.id}" ${S.inv.samen > 0 ? '' : 'disabled'}` : 'disabled'} title="${on ? 'Anpflanzen' : 'Noch nicht entdeckt'}">
          <span class="srcpic">${on ? `<img src="${thumb(sp)}" alt="">` : '?'}</span><span><b>${sp.n}</b>
          <small>${k === 'holz' && sp.wood ? sp.wood + ': ' : ''}${on ? '' : 'noch nicht entdeckt · '}${scan ? `Foto ${scan}` : ''}${scan && harv ? ' · ' : ''}${harv ? `${ht.verb} ${harv}` : ''}</small></span></button>`; }).join('')}</div></section>`;
  }).join('');
}
const have_ = k => have(k);
function herbarium() {
  const n = Object.keys(S.unlocked).length;
  const h = `<div class="herbhead"><div><h2>Mein Herbarium</h2><p class="sub">${n} von ${D.species.length} Arten entdeckt</p></div><div class="meter big"><i style="width:${Math.round(n / D.species.length * 100)}%"></i></div></div>
    <div class="seg" role="tablist"><button role="tab" aria-selected="${herbTab === 'gruppen'}" class="${herbTab === 'gruppen' ? 'on' : ''}" data-act="herb-tab" data-id="gruppen">Pflanzengruppen</button><button role="tab" aria-selected="${herbTab === 'rohstoffe'}" class="${herbTab === 'rohstoffe' ? 'on' : ''}" data-act="herb-tab" data-id="rohstoffe">Was brauche ich?</button></div>
    ${herbTab === 'gruppen' ? `<p class="sub">Tippe auf eine Gruppe, um ihre Familien und Arten zu sehen.</p>${herbGroups()}` : `<p class="sub">Hier siehst du, welche Pflanzen dir welchen Rohstoff bringen: durch ein Foto draußen oder durch die Ernte auf der Insel.</p>${herbNeeds()}`}
    <div class="acts"><button data-act="mclose">Schließen</button></div>`;
  modal(h);
  $('mcard').querySelectorAll('details.grp2').forEach(d => d.addEventListener('toggle', () => { herbOpen[d.dataset.grp] = d.open; }));
}

// ---------- Eingaben ----------
// Ziehen verschiebt, zwei Finger oder Mausrad zoomen, kurzes Tippen wählt ein Feld
const ptrs = new Map(); let drag = null, moved = false, pinch = null;
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetische Ereignisse */ }
  grabFocus();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; moved = false; }
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z }; moved = true; walk.stick = null; }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size >= 2 && pinch) { const [a, b] = [...ptrs.values()]; zoomAt(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); }
  else if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 7) moved = true;
    if (moved && walk.on) walk.stick = { x0: drag.x, y0: drag.y, x: e.clientX, y: e.clientY };   // beim Laufen: Ziehen steuert
    else if (moved) { cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; clampCam(); }
  }
});
function ptrEnd(e, cancel) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId); walk.stick = null;
  if (ptrs.size === 0) { if (!moved && drag && !cancel) tap(e.clientX, e.clientY); drag = null; pinch = null; }
  else if (ptrs.size === 1) { pinch = null; const [p] = [...ptrs.values()]; drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y }; }
}
cv.addEventListener('pointerup', e => ptrEnd(e, false));
cv.addEventListener('pointercancel', e => ptrEnd(e, true));
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(cam.z * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
const zoomBy = f => { const r = cv.getBoundingClientRect(); zoomAt(cam.z * f, r.left + V.W / 2, r.top + V.H / 2); };
$('z-in').onclick = () => zoomBy(1.3);
$('z-out').onclick = () => zoomBy(1 / 1.3);
$('z-fit').onclick = () => { if (walk.on) setWalk(false); fitCam(true); };
// Tastatur-Fokus auf die Spielfläche holen (wichtig, wenn das Spiel in einem eingebetteten Rahmen läuft)
const grabFocus = () => { try { window.focus(); cv.focus({ preventScroll: true }); } catch (err) { /* egal */ } };
$('z-walk').onclick = () => { setWalk(!walk.on); grabFocus(); };
$('act').onclick = () => { doAct(); grabFocus(); };
function tap(sx, sy) {
  // Antippen des Gestrandeten startet das Laufen
  if (!walk.on && !mode && cast) {
    const r = cv.getBoundingClientRect(), [wx, wy] = W2(cast.x, cast.y, hAt(cast.x, cast.y)), [px, py] = toScreen(wx, wy - 28);
    if (Math.hypot(sx - r.left - px, sy - r.top - py) < Math.max(22, 34 * cam.z)) { setWalk(true); return; }
  }
  // Antippen einer Person zeigt, was sie braucht und tut
  if (!mode && !walk.on) {
    const r = cv.getBoundingClientRect();
    const w = walkers.filter(w => w.st !== 'inside').map(w => { const [wx, wy] = W2(w.x, w.y, standH(w.x, w.y)), [px, py] = toScreen(wx, wy - 26); return [Math.hypot(sx - r.left - px, sy - r.top - py), w]; }).sort((a, b) => a[0] - b[0])[0];
    if (w && w[0] < Math.max(16, 30 * cam.z)) { selP = w[1].p.id; sel = -1; openSheet('person'); return; }
  }
  const i = pick(sx, sy);
  if (i < 0 || T(i).kind === 'water') { if (!mode) { sel = -1; if (sheet === 'tile') closeSheet(); } return; }
  const t = T(i);
  // Beim Laufen: entfernte Felder sind ein Ziel, nahe Felder werden wie gewohnt angetippt
  if (walk.on && !mode && cast && Math.hypot(t.x + 0.5 - cast.x, t.y + 0.5 - cast.y) > R.reach) {
    const r = cv.getBoundingClientRect(), wx = (sx - r.left - V.W / 2) / cam.z + cam.x, wy = (sy - r.top - V.H / 2) / cam.z + cam.y;
    // Tipppunkt im Feld (Bildschirm) zurück in Feldkoordinaten, auf der Feldhöhe
    const h = hAt(t.x + 0.5, t.y + 0.5), a = wx / 64, b = (wy + h * HS) / 32;
    let gx = (a + b) / 2, gy = (b - a) / 2;
    gx = Math.min(t.x + 0.85, Math.max(t.x + 0.15, gx)); gy = Math.min(t.y + 0.85, Math.max(t.y + 0.15, gy));
    walk.goal = [gx, gy]; sel = -1; if (sheet === 'tile') closeSheet();
    return;
  }
  if (mode) {
    const ok = mode.type === 'plant' ? plant(t, mode.id) : build(t, mode.id);
    if (ok && (mode.type === 'build' || S.inv.samen < 1)) setMode(null);
    renderHUD(); return;
  }
  sel = i; openSheet('tile');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, id = b.dataset.id;
  switch (a) {
    case 'close': closeSheet(); sel = -1; selP = null; break;
    case 'harvest': { const t = T(sel); harvest(t, b.dataset.i !== undefined ? t.plants[+b.dataset.i] : null); renderSheet(true); break; }
    case 'remove': T(sel).plants.splice(+b.dataset.i, 1); renderSheet(true); break;
    case 'plant': plant(T(sel), id); renderSheet(true); break;
    case 'open-build': openSheet('build'); break;
    case 'build':
      if (sel >= 0 && (BD[id].river ? bridgeAxis(T(sel)) : free(T(sel)) && !placeWhy(T(sel), BD[id]))) { if (build(T(sel), id)) openSheet('tile'); }
      else { setMode({ type: 'build', id }); closeSheet(); }
      break;
    case 'strand': strand(); renderSheet(true); break;
    case 'ship-start': S.ship = S.ship || { stage: 0, prog: 0, paid: false }; S.ship.on = true; shipTick(0); renderSheet(true); break;
    case 'voyage': startVoyage(S.boats[+b.dataset.i]); renderSheet(true); break;
    case 'quarry': quarry(); renderSheet(true); break;
    case 'collect': collect(T(sel)); renderSheet(true); break;
    case 'person': selP = +b.dataset.id; openSheet('person'); break;
    case 'speed': S.speed = +b.dataset.v; renderSheet(true); break;
    case 'season': { const cur = (CK.startDay + S.day - 1) % 365; S.day += (+b.dataset.v - cur + 365) % 365; S.wx.left = 0; weatherTick(0); renderHUD(); renderSheet(true); break; }
    case 'clock': { const t = +b.dataset.v * HOURSEC; if (t < S.clock) S.day++; S.clock = t; for (const w of walkers) if (w.st === 'inside') w.wait = Math.min(w.wait, 0.5); renderHUD(); renderSheet(true); break; }
    case 'reset':
      if (!confirmReset) { confirmReset = true; renderSheet(true); }
      else { S = newState(); confirmReset = false; sel = -1; walkers = []; cast = null; fx = []; claims.clear(); homesSig = ''; navVer++; stage = []; buildTerrain(); setMode(null); closeSheet(); save(); playIntro(); }
      break;
    case 'mode-cancel': setMode(null); break;
    case 'scan-nophoto': scanUI = { ...(scanUI || {}), step: 'pick' }; scanRender(); break;
    case 'scan-organ': runRecognition(id); break;
    case 'scan-treffer': chooseTreffer(+id); break;
    case 'pn-save': Erkennung.speichere({ dienst: $('pn-on').checked ? 'plantnet' : 'aus', key: $('pn-key').value.trim(), projekt: $('pn-proj').value }); pnStatus = 'Gespeichert.'; renderSheet(true); break;
    case 'pn-test': Erkennung.speichere({ dienst: $('pn-on').checked ? 'plantnet' : 'aus', key: $('pn-key').value.trim(), projekt: $('pn-proj').value }); pnStatus = 'Teste …'; renderSheet(true); Erkennung.teste().then(r => { pnStatus = r.text; renderSheet(true); }); break;
    case 'scan-pick': {
      const sid = id === 'random' ? D.species[Math.floor(Math.random() * D.species.length)].id : id;
      scanUI.res = doScan(sid, 0.6 + Math.random() * 0.39); scanUI.step = 'result'; scanRender(); checkGoals(); break;
    }
    case 'scan-again': if (scanUI.img) URL.revokeObjectURL(scanUI.img); scanUI = { step: 'photo' }; scanRender(); break;
    case 'mclose': closeModal(); break;
    case 'res-toggle': resOpen = !resOpen; try { localStorage.setItem('inselspiel-res-open', resOpen ? '1' : '0'); } catch (e) { /* kein Speicher */ } break;
    case 'story-next': storyNext(); break;
    case 'story-back': storyUI = { n: 1, step: 'lines' }; storyRender(); break;
    case 'story-go': clearInterval(typer); storyUI = null; closeModal(); break;
    case 'intro': S.storySeen = false; S.story === 0 ? playIntro() : (closeSheet(), Intro.play(() => {})); break;
    case 'herb-tab': herbTab = id; herbarium(); $('mcard').scrollTop = 0; break;
    case 'plant-mode': closeModal(); closeSheet(); sel = -1; setMode({ type: 'plant', id }); break;
  }
  renderHUD();
});
$('goal').onclick = () => { if (chapter()) storyDialog(); };
// Einführungsfilm beim allerersten Start (und auf Wunsch unter „Optionen“)
function playIntro() { closeModal(); closeSheet(); Intro.play(() => { S.introSeen = true; save(); storyWait = 0.4; }); }
$('b-scan').onclick = () => { setMode(null); scanUI = { step: 'photo' }; scanRender(); };
$('b-herb').onclick = () => herbarium();
document.querySelectorAll('#bar [data-sheet]').forEach(b => b.onclick = () => {
  const k = b.dataset.sheet;
  if (sheet === k) return closeSheet();
  sel = -1; openSheet(k);
});
$('b-opts').onclick = () => (sheet === 'opts' ? closeSheet() : openSheet('opts'));
document.addEventListener('change', e => {
  if (e.target.id !== 'cam') return;
  const f = e.target.files && e.target.files[0];
  if (f) { scanUI = { step: Erkennung.aktiv() ? 'organ' : 'pick', img: URL.createObjectURL(f), file: f }; scanRender(); }
});
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); else if (storyUI && storyUI.step === 'lines' && e.target.closest('.story')) storyNext(); });
$('sheet').addEventListener('pointerdown', () => { ptrDown = true; });
addEventListener('pointerup', () => setTimeout(() => { ptrDown = false; }, 120));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (mode) setMode(null); else if (sheet || !walk.on) { closeSheet(); sel = -1; } else setWalk(false); } });
// Laufen per Tastatur (Pfeiltasten oder WASD, Leertaste/E für die Aktion)
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (e.code === 'KeyL' && $('modal').hidden) { setWalk(!walk.on); return; }
  if (!$('modal').hidden) return;
  const k = KEYMAP[e.code];
  if (k && !walk.on && !mode) setWalk(true);   // Pfeiltasten/WASD starten das Laufen direkt
  if (!walk.on) return;
  if (k) { walk.keys.add(k); e.preventDefault(); }
  else if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (!e.repeat) doAct(); }
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) walk.keys.delete(k); });
addEventListener('blur', () => walk.keys.clear());
addEventListener('resize', resize);

// ---------- Schleife ----------
function save() { S.saved = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* kein Speicher */ } }
let last = performance.now(), uiAcc = 0, saveAcc = 0;
function loop(now) {
  const real = Math.min(0.25, (now - last) / 1000); last = now;
  let r = real * S.speed;
  while (r > 0) { const s = Math.min(0.5, r); tick(s); r -= s; }
  syncWalkers(real); walkUpdate(real); renderAct(); storyTick(real);
  for (const f of fx) f.life += real;
  fx = fx.filter(f => f.life < 1.8);
  uiAcc += real;
  if (uiAcc > 0.5) {
    uiAcc = 0; bioC = bio(); checkGoals(); renderHUD(); renderSheet(false);
    const dirty = [];
    S.tiles.forEach((t, i) => { const s = soilOf(t); if (stage[i] !== s) { stage[i] = s; dirty.push(i, ...nbrs(t).map(o => o.y * N + o.x)); } });
    if (dirty.length) buildTerrain(dirty);
  }
  saveAcc += real; if (saveAcc > 3) { saveAcc = 0; save(); }
  pumpTerrain(10);
  draw(now / 1000);
  requestAnimationFrame(loop);
}

function start(data) {
  const ok = s => s && s.v === 3 && s.tiles && s.tiles.length === N * N;
  let s = ok(data) ? data : null, moved = false;
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  if (!ok(s)) {
    // Stand von der kleinen Insel: Herbarium, Lager und Holz werden übernommen, die Insel beginnt neu
    let old = null; try { old = JSON.parse(localStorage.getItem(OLDKEY)); } catch (e) { old = null; }
    s = newState(old && old.unlocked ? old : null); moved = !!(old && old.unlocked && Object.keys(old.unlocked).length);
  }
  S = s;
  // fehlende Felder ergänzen (Stände aus früheren Fassungen dieser Version)
  S.people = S.people || []; S.pid = S.pid || 0; S.wx = S.wx || { k: 'sonne', left: 900 };
  for (const k of Object.keys(D.res)) if (k !== 'holz' && S.inv[k] === undefined) S.inv[k] = 0;
  S.boats = S.boats || [];
  for (const p of S.people) { if (p.bio === undefined) p.bio = p.id % 2; if (p.wish === undefined) p.wish = false; }
  if (S.story === undefined) {   // alter Spielstand: erledigte Kapitel still überspringen
    S.story = 0; quiet = true;
    while (S.story < STORY.length - 1 && checkOf(expand(STORY[S.story].check))) S.story++;
    quiet = false; S.storySeen = false;
  }
  for (const t of S.tiles) if (t.bld && BD[t.bld] && BD[t.bld].coast && t.dir === undefined) t.dir = seaDir(t) ?? 0;
  if (S.clock === undefined) { S.clock = CK.start * HOURSEC; S.day = 1; }
  Object.assign(S.pop, { jobs: S.pop.jobs || 0, low: S.pop.low || 0 }); S.pop.n = S.people.length;
  for (const t of S.tiles) {
    t.plants = t.plants || [];
    terrainOf(t);
    if (t.dcd === undefined) { t.dep = depositAt(t, S.tiles); t.dcd = 0; }
  }
  for (const k of Object.keys(D.res)) if (k !== 'holz' && S.inv[k] === undefined) S.inv[k] = 0;
  if (moved) setTimeout(() => toast('Die Insel ist jetzt viel größer und beginnt neu. Dein Herbarium und dein Lager sind übernommen.', 'good'), 300);
  // Die Insel wächst weiter, während man draußen ist (max. 30 Minuten)
  if (S.saved) {
    const away = Math.min(12 * 3600, (Date.now() - S.saved) / 1000);   // bis zu 12 Stunden wachsen die Pflanzen weiter
    quiet = true; for (let r = away; r > 0; r -= 10) grow(Math.min(10, r)); quiet = false;
    // die Uhr läuft die ganze Abwesenheit weiter, auch über 30 Minuten hinaus
    advanceClock((Date.now() - S.saved) / 1000);
    if (away > 60) toast('Während du weg warst, ist die Insel weitergewachsen.');
  }
  const sand = S.tiles.filter(t => t.kind === 'sand');
  home = sand.reduce((b, t) => (t.x + t.y - Math.abs(t.x - t.y) > b.x + b.y - Math.abs(b.x - b.y) ? t : b), sand[0]);
  home = home.y * N + home.x;
  setupWorld(); renderHUD(); resize(); bioC = bio(); renderHUD();
  stage = S.tiles.map(soilOf); buildTerrain(); pumpTerrain(0);
  if (S.storySeen || S.story) toast('Selbst laufen: Pfeiltasten/WASD, „Laufen“ oder Fiete antippen.');
  else if (!S.introSeen && !Object.keys(S.unlocked).length) playIntro();
  window.claude?.hot?.snapshot?.(() => S);
  requestAnimationFrame(loop);
}
// Debug-Zugang für Tests in der Konsole, z.B. insel.run(300) spult 300 Spielsekunden vor
window.insel = {
  get S() { return S; }, cam: () => cam, base: t => baseOf(t),
  walk: on => setWalk(on), cast: () => cast, walking: () => walk.on,
  castScreen: () => { const [wx, wy] = W2(cast.x, cast.y, hAt(cast.x, cast.y)); return toScreen(wx, wy - 28); }, act: () => actFor() && actFor()[0],
  step(sec) { syncWalkers(0); for (let r = sec; r > 0; r -= 0.05) walkUpdate(Math.min(0.05, r)); },
  bench(n = 10) {   // Zeichenzeit je Bild in ms, einmal mit und einmal ohne Pflanzen
    const time = k => { const t0 = performance.now(); for (let i = 0; i < n; i++) draw(i * 0.05); return (performance.now() - t0) / n; };
    const all = time(), keep = S.tiles.map(t => t.plants); S.tiles.forEach(t => { t.plants = []; });
    const none = time(); S.tiles.forEach((t, i) => { t.plants = keep[i]; });
    const t0 = performance.now(); buildTerrain(); pumpTerrain(1e9); const terrain = performance.now() - t0;
    return { all: +all.toFixed(1), noPlants: +none.toFixed(1), terrain: Math.round(terrain) };
  },
  at(h) { S.clock = h * HOURSEC; renderHUD(); }, dark: () => darkness(),
  boat: i => { const b = boatPos(S.boats[i], 0); return b && W2(b.x, b.y, 0); },
  who(i) { selP = S.people[i].id; openSheet('person'); },
  harvest: (x, y, s) => harvest(T(idx(x, y)), null, s), tile(x, y) { sel = idx(x, y); openSheet('tile'); },
  run(sec) {
    for (let r = sec; r > 0; r -= 0.5) tick(Math.min(0.5, r));
    bioC = bio(); checkGoals(); renderHUD(); renderSheet(true);
    stage = S.tiles.map(soilOf); buildTerrain(); pumpTerrain(1e9);
  },
  live(sec) { for (let r = sec; r > 0; r -= 0.1) { tick(Math.min(0.1, r)); syncWalkers(Math.min(0.1, r)); } },   // Spiel und Figuren zusammen vorspulen
  build: (x, y, id) => build(T(idx(x, y)), id), plant: (x, y, id) => plant(T(idx(x, y)), id), collect: (x, y) => collect(T(idx(x, y))),
  path: (a, b) => findPath(a, b), walkers: () => walkers, needs: () => needVals(), mood: () => mood(),
  plan: () => walkers.map(w => [w.p.n, w.st, w.label])
};
const hot = window.claude?.hot;
if (hot && hot.ready) hot.ready(start); else start(hot?.data ?? {});
}
