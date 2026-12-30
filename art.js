// Zeichenfunktionen für Pflanzen, Gebäude und Menschen.
// Weltmaßstab: ein Feld ist 128 Einheiten breit (isometrisch), ein Mensch etwa 52 Einheiten groß.
// Licht kommt von links oben: Oberseiten hell, linke Flächen mittel, rechte Flächen dunkel, Schatten nach rechts.
window.ART = (() => {
  const TAU = Math.PI * 2;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toA = c => typeof c === 'string' ? hex(c) : c;
  const sh = (c, a) => { const v = toA(c), t = a < 0 ? 0 : 255, k = Math.min(1, Math.abs(a)); return v.map(x => Math.round(x + (t - x) * k)); };
  const css = (c, al) => al === undefined ? `rgb(${toA(c)})` : `rgba(${toA(c)},${al})`;
  const shade = (c, a) => css(sh(c, a));
  const mix = (a, b, t) => { const p = toA(a), q = toA(b); return p.map((v, i) => Math.round(v + (q[i] - v) * t)); };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hashStr = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

  // isometrische Hilfen: u, v in Feld-Einheiten um die Feldmitte, z = Höhe
  const P = (u, v, z = 0) => [(u - v) * 64, (u + v) * 32 - z];
  function poly(g, pts, fill, stroke, lw) {
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function ell(g, x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); g.fillStyle = fill; g.fill(); }
  function line(g, a, b, col, w) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  function box(g, u0, v0, u1, v1, z0, z1, base) {
    poly(g, [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], shade(base, -0.08));
    poly(g, [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)], shade(base, -0.38));
    poly(g, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], shade(base, 0.14));
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const bil = (q, u, v) => lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), v);

  // Kugelige Form mit Licht von links oben
  function blob(g, x, y, r, col) {
    const gr = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.08, x, y, r);
    gr.addColorStop(0, shade(col, 0.3)); gr.addColorStop(0.55, css(col)); gr.addColorStop(1, shade(col, -0.38));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // weiches Kugellicht für Blattbüschel
  function soft(g, x, y, r, col) {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, shade(col, 0.16)); gr.addColorStop(0.7, css(col)); gr.addColorStop(1, shade(col, -0.18));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // Baumkrone: dunkle Grundform, darauf viele Blattbüschel, Licht von links oben, dann einzelne Blätter
  function canopy(g, R, x0, y0, rx, ry, col, n, r0, r1) {
    const base = sh(col, -0.3);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ell(g, x0 + Math.cos(a) * rx * 0.55, y0 + Math.sin(a) * ry * 0.55, rx * 0.55, ry * 0.55, css(base)); }
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = R() * TAU, d = Math.sqrt(R()); pts.push([x0 + Math.cos(a) * rx * d, y0 + Math.sin(a) * ry * d, (r0 + R() * (r1 - r0)) * 0.75]); }
    pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of pts) {
      const t = ((x - x0) / rx) * 0.45 + ((y - y0) / ry) * 0.55;   // -1 = Lichtseite, +1 = Schattenseite
      soft(g, x, y, r, sh(col, -t * 0.28 + (R() - 0.5) * 0.12));
    }
    for (let i = 0; i < n * 14; i++) {
      const a = R() * TAU, d = Math.sqrt(R()), x = x0 + Math.cos(a) * rx * d * 1.06, y = y0 + Math.sin(a) * ry * d * 1.06;
      const t = ((x - x0) / rx) * 0.45 + ((y - y0) / ry) * 0.55;
      g.globalAlpha = 0.5 + R() * 0.4;
      ell(g, x, y, 2 + R() * 1.4, 1.1 + R() * 0.7, shade(col, -t * 0.35 + (R() - 0.45) * 0.4), R() * 3);
    }
    g.globalAlpha = 1;
    // Volumen: Lichtseite oben links aufhellen, Schattenseite und Unterseite abdunkeln (nur auf schon gezeichnetem Laub)
    g.save(); g.globalCompositeOperation = 'source-atop';
    const vg = g.createRadialGradient(x0 - rx * 0.45, y0 - ry * 0.55, Math.min(rx, ry) * 0.1, x0, y0, Math.max(rx, ry) * 1.25);
    vg.addColorStop(0, 'rgba(255,250,215,.22)'); vg.addColorStop(0.45, 'rgba(255,250,215,0)'); vg.addColorStop(0.8, 'rgba(10,30,15,.18)'); vg.addColorStop(1, 'rgba(10,30,15,.38)');
    g.fillStyle = vg; g.beginPath(); g.ellipse(x0, y0, rx * 1.15, ry * 1.2, 0, 0, TAU); g.fill();
    // Lichtsäume: ein paar helle Blätter am oberen linken Rand
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n * 2; i++) {
      const a = Math.PI * (1.05 + R() * 0.6), d = 0.75 + R() * 0.3, x = x0 + Math.cos(a) * rx * d, y = y0 + Math.sin(a) * ry * d;
      g.globalAlpha = 0.35 + R() * 0.3; ell(g, x, y, 1.8 + R(), 1 + R() * 0.6, shade(col, 0.35 + R() * 0.2), R() * 3);
    }
    g.restore();
  }
  function trunk(g, h, w0, w1, col, lean = 0) {
    const gr = g.createLinearGradient(-w0, 0, w0, 0);
    gr.addColorStop(0, shade(col, 0.18)); gr.addColorStop(0.45, css(col)); gr.addColorStop(1, shade(col, -0.45));
    g.fillStyle = gr; g.beginPath();
    g.moveTo(-w0 * 1.5, 0); g.quadraticCurveTo(-w0 * 0.8, -h * 0.4, lean - w1, -h);
    g.lineTo(lean + w1, -h); g.quadraticCurveTo(w0 * 0.8, -h * 0.4, w0 * 1.5, 0); g.closePath(); g.fill();
  }
  function branch(g, x0, y0, x1, y1, w, col) {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - Math.abs(y1 - y0) * 0.2 - 4, x1, y1); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  function blade(g, x, y, dx, h, col, w) {
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.2, y - h * 0.6, x + dx, y - h); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }

  // ---------- Pflanzen ----------
  const PLANT_BOX = { tree: [260, 320, 130, 300], shrub: [150, 130, 75, 108], reed: [110, 170, 55, 150], climber: [110, 170, 55, 150], herb: [100, 100, 50, 82], grass: [100, 100, 50, 82] };
  const GREENS = ['#4f7f2f', '#5d8d36', '#6e9a3c', '#3f6e28', '#7aa548'];

  function plant(g, sp, step, R) {
    const s = 0.28 + 0.72 * step / 5, ripe = step >= 4;
    g.lineCap = 'round'; g.lineJoin = 'round';
    switch (sp.id) {
      case 'eiche': {
        trunk(g, 88 * s, 11 * s, 6.5 * s, '#5b4330');
        for (const [x, y] of [[-46, -112], [44, -116], [-20, -132], [24, -136], [0, -140]]) branch(g, 0, -70 * s, x * s, y * s, 4.5 * s, '#4e3a28');
        canopy(g, R, 0, -130 * s, 82 * s, 60 * s, '#4b7a2c', 34, 14 * s, 27 * s);
        break;
      }
      case 'birke': {
        trunk(g, 160 * s, 6 * s, 3 * s, '#efebe2', 4 * s);
        g.fillStyle = '#2a2826';
        for (let j = 0; j < 14; j++) { const y = -R() * 150 * s, w = 3 + R() * 5; g.fillRect(-5 * s + (R() - 0.5) * 3 * s, y, w * s * 0.9, (0.9 + R()) * s); }
        for (const [x, y] of [[-30, -150], [30, -140], [-14, -186], [18, -180]]) branch(g, 2 * s, -110 * s, x * s, y * s, 1.8 * s, '#5a4a3c');
        canopy(g, R, 3 * s, -160 * s, 46 * s, 72 * s, '#94c04f', 30, 9 * s, 17 * s);
        g.strokeStyle = '#78a33f'; g.lineWidth = 1.3 * s;
        for (let j = 0; j < 18; j++) {
          const x = (R() - 0.5) * 80 * s, y = -150 * s + R() * 60 * s;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4 * s, y + 18 * s, x + 2 * s, y + (24 + R() * 16) * s); g.stroke();
        }
        break;
      }
      case 'kiefer': {
        trunk(g, 200 * s, 8 * s, 3.5 * s, '#7c5a40', 6 * s);
        g.fillStyle = '#c9773f'; g.beginPath(); g.moveTo(-4 * s, -100 * s); g.lineTo(4 * s, -100 * s); g.lineTo(9 * s, -200 * s); g.lineTo(3 * s, -200 * s); g.fill();
        for (const [x, y] of [[-36, -168], [38, -152], [-24, -198], [26, -214]]) branch(g, 4 * s, (y + 30) * s, x * s, y * s, 3 * s, '#6d4a32');
        for (const [x, y, rx, ry] of [[-28, -168, 34, 18], [30, -156, 32, 17], [2, -196, 46, 24], [-14, -224, 32, 17], [16, -236, 24, 14]])
          canopy(g, R, x * s, y * s, rx * s, ry * s, '#2f5d3d', 11, 7 * s, 13 * s);
        break;
      }
      case 'holunder': {
        for (const x of [-14, -4, 6, 15]) branch(g, x * 0.3 * s, 0, x * 1.6 * s, -46 * s, 3 * s, '#7b6a4e');
        canopy(g, R, 0, -54 * s, 56 * s, 40 * s, '#3f6e31', 26, 9 * s, 17 * s);
        if (ripe) for (let j = 0; j < 7; j++) {
          const x = (R() - 0.5) * 80 * s, y = -54 * s + (R() - 0.7) * 50 * s;
          for (let k = 0; k < 22; k++) ell(g, x + (R() - 0.5) * 14 * s, y + (R() - 0.5) * 6 * s, 1.5 * s, 1.5 * s, step >= 5 ? '#2b1f36' : '#f3ecd0');
        }
        break;
      }
      case 'weissklee': {
        for (let j = 0; j < 30; j++) {
          const x = (R() - 0.5) * 52 * s, y = (R() - 0.5) * 22 * s, c = GREENS[Math.floor(R() * 3)];
          for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); ell(g, x + Math.cos(a) * 2.8 * s, y - 2 * s + Math.sin(a) * 1.6 * s, 2.8 * s, 2 * s, c); }
          ell(g, x, y - 2.2 * s, 1.2 * s, 0.6 * s, '#cfe3b0');
        }
        if (step >= 3) for (let j = 0; j < 6; j++) {
          const x = (R() - 0.5) * 40 * s, y = (R() - 0.5) * 14 * s, h = (8 + R() * 6) * s;
          line(g, [x, y], [x + 1, y - h], '#6e9a3c', 1.1 * s);
          for (let k = 0; k < 16; k++) ell(g, x + 1 + (R() - 0.5) * 7 * s, y - h + (R() - 0.5) * 6 * s, 1.3 * s, 1.3 * s, R() < 0.25 ? '#ead7df' : '#ffffff');
        }
        break;
      }
      case 'loewenzahn': {
        for (let j = 0; j < 10; j++) {
          const a = j / 10 * TAU + R() * 0.3, len = (18 + R() * 8) * s;
          ell(g, Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.25 - 1, len * 0.55, 3.2 * s, j % 2 ? '#4a7d2e' : '#5b8f36', Math.atan2(Math.sin(a) * 0.5, Math.cos(a)));
        }
        if (step >= 2) for (let j = 0; j < 4; j++) {
          const x = (R() - 0.5) * 20 * s, h = (20 + R() * 12) * s, tx = x + (R() - 0.5) * 10 * s;
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x, -h * 0.5, tx, -h); g.strokeStyle = '#86a84a'; g.lineWidth = 1.3 * s; g.stroke();
          if (j === 3 && step >= 5) {
            ell(g, tx, -h, 7 * s, 7 * s, 'rgba(255,255,255,.55)');
            g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.6;
            for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; line(g, [tx, -h], [tx + Math.cos(a) * 7 * s, -h + Math.sin(a) * 7 * s], 'rgba(255,255,255,.8)', 0.5); }
          } else {
            for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; ell(g, tx + Math.cos(a) * 3.4 * s, -h + Math.sin(a) * 2.6 * s, 2.2 * s, 1 * s, '#f0b70f', a); }
            blob(g, tx, -h, 3 * s, '#f6cb22');
          }
        }
        break;
      }
      case 'knaeuelgras': {
        for (let j = 0; j < 55; j++) blade(g, (R() - 0.5) * 26 * s, (R() - 0.5) * 8 * s, (R() - 0.5) * 26 * s, (14 + R() * 24) * s, shade(GREENS[Math.floor(R() * 5)], (R() - 0.5) * 0.3), 1.3 * s);
        if (step >= 3) for (let j = 0; j < 6; j++) {
          const x = (R() - 0.5) * 20 * s, tx = x + (R() - 0.5) * 16 * s, h = (40 + R() * 10) * s;
          blade(g, x, 0, tx - x, h, '#8fa356', 1.1 * s);
          for (let k = 0; k < 6; k++) ell(g, tx + (R() - 0.5) * 6 * s, -h + R() * 9 * s, 2.2 * s, 1.5 * s, R() < 0.5 ? '#a89a62' : '#8f7090');
        }
        break;
      }
      case 'schafgarbe': {
        for (let j = 0; j < 40; j++) blade(g, (R() - 0.5) * 24 * s, (R() - 0.5) * 8 * s, (R() - 0.5) * 12 * s, (5 + R() * 10) * s, '#5e8f3b', 1 * s);
        for (let j = 0; j < 5; j++) {
          const x = (R() - 0.5) * 20 * s, tx = x + (R() - 0.5) * 10 * s, h = (24 + R() * 14) * s;
          blade(g, x, 0, tx - x, h, '#6e9a48', 1.2 * s);
          if (step >= 3) { ell(g, tx, -h, 8 * s, 3.4 * s, '#e9e2dc'); for (let k = 0; k < 18; k++) ell(g, tx + (R() - 0.5) * 13 * s, -h + (R() - 0.6) * 5 * s, 1.2 * s, 1.1 * s, R() < 0.3 ? '#f1d9e2' : '#ffffff'); }
        }
        break;
      }
      case 'kamille': {
        for (let j = 0; j < 50; j++) blade(g, (R() - 0.5) * 22 * s, (R() - 0.5) * 8 * s, (R() - 0.5) * 18 * s, (8 + R() * 16) * s, '#6f9d45', 0.9 * s);
        if (step >= 2) for (let j = 0; j < 12; j++) {
          const x = (R() - 0.5) * 30 * s, y = -(12 + R() * 14) * s;
          for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ell(g, x + Math.cos(a) * 2.6 * s, y + Math.sin(a) * 1.6 * s, 1.7 * s, 0.7 * s, '#ffffff', a); }
          blob(g, x, y - 0.6 * s, 1.6 * s, '#f2c200');
        }
        break;
      }
      case 'brennnessel': {
        for (const x of [-10, -3, 4, 11]) {
          const h = (38 + R() * 14) * s, tx = x * s + (R() - 0.5) * 6 * s;
          blade(g, x * 0.4 * s, 0, tx - x * 0.4 * s, h, '#4d7a31', 1.8 * s);
          for (let k = 1; k < 6; k++) {
            const t = k / 6, px = x * 0.4 * s + (tx - x * 0.4 * s) * t, py = -h * t, size = (1.2 - t * 0.7) * s;
            ell(g, px - 5 * size, py, 6 * size, 2.6 * size, '#3d6b2a', 0.5); ell(g, px + 5 * size, py, 6 * size, 2.6 * size, '#355f25', -0.5);
            if (ripe && k > 2) line(g, [px, py], [px + 3 * s, py + 7 * s], '#93a86a', 0.8);
          }
        }
        break;
      }
      case 'lein': {
        for (let j = 0; j < 10; j++) {
          const x = (R() - 0.5) * 22 * s, tx = x + (R() - 0.5) * 12 * s, h = (30 + R() * 14) * s;
          blade(g, x, 0, tx - x, h, '#6f9a45', 0.9 * s);
          for (let k = 0; k < 4; k++) line(g, [x + (tx - x) * k / 5, -h * k / 5], [x + (tx - x) * k / 5 + 4 * s, -h * k / 5 - 3 * s], '#7aa250', 0.8);
          if (step >= 2 && R() < 0.8) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ell(g, tx + Math.cos(a) * 2.3 * s, -h + Math.sin(a) * 1.6 * s, 2.1 * s, 1.5 * s, '#6f93e6', a); } ell(g, tx, -h, 0.9 * s, 0.9 * s, '#f3e7a0'); }
        }
        break;
      }
      case 'schilf': {
        for (let j = 0; j < 16; j++) {
          const x = (R() - 0.5) * 30 * s, tx = x + (R() - 0.5) * 16 * s, h = (80 + R() * 40) * s;
          blade(g, x, 0, tx - x, h, j % 2 ? '#8aa24e' : '#9fb25e', 1.5 * s);
          blade(g, x, -h * 0.3, (R() - 0.5) * 40 * s, h * 0.35, '#93ab55', 1.6 * s);
          if (step >= 3 && j % 2 === 0) for (let k = 0; k < 8; k++) ell(g, tx + (R() - 0.2) * 5 * s, -h + k * 2.2 * s, 3.4 * s, 1.6 * s, R() < 0.5 ? '#7a5a45' : '#946d55', 0.9);
        }
        break;
      }
      case 'maedesuess': {
        for (let j = 0; j < 14; j++) {   // gefiederte Grundblätter
          const a = j / 14 * TAU + R() * 0.4, len = (12 + R() * 8) * s;
          ell(g, Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.22 - 2, len * 0.5, 2.6 * s, j % 2 ? '#3f6b2c' : '#4d7c34', Math.atan2(Math.sin(a) * 0.45, Math.cos(a)));
        }
        for (let j = 0; j < 5; j++) {
          const x = (R() - 0.5) * 18 * s, tx = x + (R() - 0.5) * 10 * s, h = (34 + R() * 16) * s;
          blade(g, x, 0, tx - x, h, '#7a4a3a', 1.3 * s);   // rötliche Stängel
          if (step >= 2) for (let k = 0; k < 26; k++) ell(g, tx + (R() - 0.5) * 13 * s, -h + (R() - 0.65) * 9 * s, 1.5 * s, 1.3 * s, R() < 0.35 ? '#e8dfba' : '#faf4de');
        }
        break;
      }
      case 'weide': {
        trunk(g, 100 * s, 13 * s, 7 * s, '#76664f', -6 * s);
        g.strokeStyle = 'rgba(40,30,20,.35)'; g.lineWidth = 1.2 * s;
        for (let j = 0; j < 6; j++) { const x = (R() - 0.5) * 12 * s; g.beginPath(); g.moveTo(x, -4 * s); g.lineTo(x * 0.6 - 4 * s, -90 * s); g.stroke(); }   // rissige Rinde
        for (const [x, y] of [[-52, -150], [48, -146], [-22, -176], [20, -180], [-6, -120]]) branch(g, -6 * s, -90 * s, x * s, y * s, 4 * s, '#6a5a45');
        canopy(g, R, -4 * s, -150 * s, 78 * s, 54 * s, '#8fae7c', 34, 12 * s, 22 * s);
        g.strokeStyle = 'rgba(214,228,205,.75)'; g.lineWidth = 1.2 * s;   // silbrige, hängende Zweige
        for (let j = 0; j < 30; j++) {
          const x = (R() - 0.5) * 140 * s, y = -150 * s + (R() - 0.2) * 70 * s, l = (18 + R() * 24) * s;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * s, y + l * 0.6, x + 1 * s, y + l); g.stroke();
        }
        break;
      }
      case 'hopfen': {
        // Stange, um die sich der Hopfen rankt
        const H = 130 * s + 10;
        poly(g, [[-2.2, 0], [2.2, 0], [1.6, -H], [-1.6, -H]], '#8a6a45');
        line(g, [-1.4, 0], [-1.2, -H], 'rgba(255,240,210,.35)', 0.8);
        const top = H * (0.35 + 0.65 * step / 5);
        g.strokeStyle = '#557a2c'; g.lineWidth = 1.6;
        g.beginPath(); for (let y = 0; y <= top; y += 2) { const x = Math.sin(y * 0.16) * 6 * Math.min(1, s + 0.2); y ? g.lineTo(x, -y) : g.moveTo(x, -y); } g.stroke();
        for (let y = 8; y < top; y += 9) {
          const side = Math.sin(y * 0.16) > 0 ? 1 : -1, x = side * (6 + R() * 6), sz = 4.5 + R() * 2.5;
          for (let k = -1; k <= 1; k++) ell(g, x + k * sz * 0.6, -y - Math.abs(k) * sz * 0.2, sz * 0.7, sz * 0.5, k ? '#4a7a30' : '#5b8c38', k * 0.6);   // dreilappige Blätter
          if (step >= 4 && R() < 0.75) {   // Dolden
            const cx2 = -x * 0.7, cy = -y + 5;
            for (let k = 0; k < 4; k++) ell(g, cx2, cy - k * 2.2, 3.2 - k * 0.5, 2, k % 2 ? '#cfe08f' : '#b5cf72');
          }
        }
        break;
      }
      case 'gerste': {
        const ripeCol = step >= 5 ? '#d9b75c' : step >= 4 ? '#c8c46a' : '#8fb04e';
        for (let j = 0; j < 26; j++) {
          const x = (R() - 0.5) * 26 * s, tx = x + (R() - 0.5) * 12 * s, h = (22 + R() * 16) * s;
          blade(g, x, (R() - 0.5) * 6 * s, tx - x, h, shade(step >= 5 ? '#b8a050' : '#7aa046', (R() - 0.5) * 0.3), 1.2 * s);
          if (step >= 3 && j % 2 === 0) {   // Ähre mit langen Grannen, reif leicht nickend
            const nod = step >= 5 ? 4 * s : 0;
            for (let k = 0; k < 6; k++) {
              const ex = tx + nod * k / 6, ey = -h - k * 2.1 * s + nod * k / 8;
              ell(g, ex, ey, 1.6 * s, 1.1 * s, ripeCol);
              line(g, [ex, ey], [ex + (R() - 0.3) * 4 * s, ey - 8 * s], shade(ripeCol, 0.2), 0.5);
            }
          }
        }
        break;
      }
    }
  }
  // Höhe des Erntesymbols über dem Boden, nach Wuchsform
  const TOP = { tree: 250, shrub: 100, reed: 130, climber: 140, herb: 48, grass: 56 };
  const SHADOW = { tree: [34, 10, 64, 22], shrub: [16, 4, 40, 14], reed: [10, 3, 20, 7], climber: [12, 3, 16, 6], herb: [5, 2, 18, 7], grass: [5, 2, 18, 7] };

  // ---------- Gebäude (Ursprung = Feldmitte) ----------
  const BLD_BOX = [220, 250, 110, 190];
  function thatch(g, R, q, base) {
    poly(g, q, css(base));
    g.save(); g.clip();
    const d = [q[3][0] - q[0][0], q[3][1] - q[0][1]], L = Math.hypot(d[0], d[1]); d[0] /= L; d[1] /= L;
    g.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const p = bil(q, R(), R()), len = 7 + R() * 9;
      line(g, p, [p[0] + d[0] * len, p[1] + d[1] * len], shade(base, (R() - 0.5) * 0.5), 1.3);
    }
    const gr = g.createLinearGradient(q[0][0], q[0][1], q[3][0], q[3][1]);
    gr.addColorStop(0, 'rgba(60,40,10,.3)'); gr.addColorStop(1, 'rgba(255,240,200,.12)');
    poly(g, q, gr);
    g.restore();
    line(g, q[0], q[1], shade(base, -0.4), 3.5);
  }
  function planks(g, a, b, h, n, col) { for (let i = 1; i < n; i++) { const p = lerp(a, b, i / n); line(g, p, [p[0], p[1] - h], col, 0.8); } }
  function stones(g, R, q, rows, cols) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const p = bil(q, (c + 0.5 + (r % 2) * 0.5) / cols, (r + 0.5) / rows);
      ell(g, p[0], p[1], 5 + R() * 2, 3 + R(), shade('#8f9498', (R() - 0.5) * 0.35));
    }
  }
  function building(g, id, R) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    ell(g, 0, 4, 66, 33, 'rgba(110,82,50,.2)');
    switch (id) {
      case 'strohhuette': {
        const a = 0.34, H = 52, o = 0.47, ez = 46, rz = 124;
        poly(g, [P(-o, -o, ez), P(o, -o, ez), P(o, 0, rz), P(-o, 0, rz)], '#9c7c3c');
        poly(g, [P(-a, a, 0), P(a, a, 0), P(a, a, H), P(-a, a, H)], '#9b7a52');
        planks(g, P(-a, a, 0), P(a, a, 0), H, 12, 'rgba(60,40,20,.35)');
        poly(g, [P(a, -a, 0), P(a, a, 0), P(a, a, H), P(a, -a, H)], '#6f5336');
        planks(g, P(a, -a, 0), P(a, a, 0), H, 12, 'rgba(30,20,10,.35)');
        poly(g, [P(a, -a, H), P(a, a, H), P(a, 0, rz - 6)], '#62492f');
        poly(g, [P(-0.12, a, 0), P(0.08, a, 0), P(0.08, a, 42), P(-0.12, a, 42)], '#2b1e14', '#5b4126', 2);
        poly(g, [P(a, -0.18, 24), P(a, 0.04, 24), P(a, 0.04, 40), P(a, -0.18, 40)], '#2a2620', '#5b4126', 2);
        line(g, P(a, -0.07, 24), P(a, -0.07, 40), '#5b4126', 1.5);
        thatch(g, R, [P(-o, o, ez), P(o, o, ez), P(o, 0, rz), P(-o, 0, rz)], '#d4b15e');
        line(g, P(-o, 0, rz), P(o, 0, rz), '#8a6a30', 4);
        break;
      }
      case 'brunnen': {
        const rx = 30, ry = 15, H = 26;
        line(g, P(-0.33, 0, H - 4), P(-0.33, 0, 96), '#5e4129', 5);
        const gr = g.createLinearGradient(-rx, 0, rx, 0); gr.addColorStop(0, '#9aa0a4'); gr.addColorStop(1, '#5d6266');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI); g.lineTo(-rx, -H); g.lineTo(rx, -H); g.closePath(); g.fill();
        for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) {
          const th = (k + 0.5 + (r % 2) * 0.5) / 9 * Math.PI;
          ell(g, Math.cos(th) * rx * 0.97, Math.sin(th) * ry - 5 - r * 8, 4.6 * Math.sin(th) + 1.5, 3.3, shade('#8f9498', (R() - 0.5) * 0.4 - (Math.cos(th) < 0 ? 0 : 0.2)));
        }
        ell(g, 0, -H, rx, ry, '#a7abae'); ell(g, 0, -H, rx - 6, ry - 3.5, '#173c4d');
        ell(g, -6, -H - 2, 8, 2.5, 'rgba(160,210,230,.35)');
        line(g, P(0.33, 0, H - 4), P(0.33, 0, 96), '#6b4a2b', 5);
        line(g, P(-0.35, 0, 88), P(0.35, 0, 88), '#5e4129', 4);
        line(g, P(0, 0, 88), P(0, 0, 50), '#c8b48a', 1.2);
        poly(g, [P(-0.06, -0.06, 50), P(0.06, 0.06, 50), P(0.05, 0.05, 38), P(-0.05, -0.05, 38)], '#7a5530');
        poly(g, [P(-0.42, -0.18, 90), P(0.42, -0.18, 90), P(0.42, 0, 110), P(-0.42, 0, 110)], '#6f3826');
        poly(g, [P(-0.42, 0.18, 90), P(0.42, 0.18, 90), P(0.42, 0, 110), P(-0.42, 0, 110)], '#97503a');
        for (let i = 1; i < 6; i++) line(g, lerp(P(-0.42, 0.18, 90), P(-0.42, 0, 110), i / 6), lerp(P(0.42, 0.18, 90), P(0.42, 0, 110), i / 6), 'rgba(50,20,10,.35)', 1);
        break;
      }
      case 'bank': {
        box(g, -0.32, -0.1, 0.32, -0.07, 18, 36, '#93653a');
        for (const u of [-0.27, 0.23]) { box(g, u, -0.07, u + 0.04, -0.03, 0, 16, '#5a3d22'); box(g, u, 0.04, u + 0.04, 0.08, 0, 16, '#5a3d22'); }
        box(g, -0.33, -0.08, 0.33, 0.09, 15, 19, '#a8743f');
        for (let i = 1; i < 4; i++) line(g, P(-0.33, -0.08 + i * 0.0425, 19), P(0.33, -0.08 + i * 0.0425, 19), 'rgba(60,35,15,.4)', 0.8);
        break;
      }
      case 'werkbank': {
        for (const [u, v] of [[-0.3, -0.16], [0.26, -0.16], [-0.3, 0.12], [0.26, 0.12]]) box(g, u, v, u + 0.04, v + 0.04, 0, 32, '#6e4a2a');
        box(g, -0.34, -0.2, 0.34, 0.2, 32, 38, '#b07a46');
        for (let i = 1; i < 5; i++) line(g, P(-0.34, -0.2 + i * 0.08, 38), P(0.34, -0.2 + i * 0.08, 38), 'rgba(70,40,15,.35)', 0.8);
        line(g, P(-0.25, -0.05, 44), P(0.05, -0.05, 44), '#7d5a3a', 11);
        ell(g, ...P(0.05, -0.05, 44), 4, 5.5, '#d7b07a');
        poly(g, [P(0.05, 0.1, 39), P(0.3, 0.1, 39), P(0.3, 0.1, 44), P(0.08, 0.1, 47)], '#b9c0c6', '#6b7278', 0.8);
        line(g, P(-0.2, 0.12, 39.5), P(-0.05, 0.12, 39.5), '#7a5230', 2.5); box(g, -0.07, 0.09, -0.02, 0.15, 38, 42, '#555c62');
        for (let i = 0; i < 12; i++) { const p = P((R() - 0.5) * 0.8, (R() - 0.5) * 0.8, 0); ell(g, p[0], p[1] + 4, 2.4, 1, '#e3c08a'); }
        break;
      }
      case 'webrahmen': {
        box(g, -0.3, -0.04, -0.25, 0.02, 0, 68, '#6b4a2b');
        box(g, -0.3, -0.04, 0.3, 0.02, 60, 66, '#7d5634');
        for (let i = 0; i <= 22; i++) { const u = -0.24 + i * 0.022; line(g, P(u, 0.02, 20), P(u, 0.02, 60), '#e9dfc6', 0.8); }
        const cloth = [P(-0.24, 0.02, 20), P(0.244, 0.02, 20), P(0.244, 0.02, 40), P(-0.24, 0.02, 40)];
        poly(g, cloth, '#e5d6b0');
        [['#3f557a', 23, 26], ['#a6492f', 29, 31], ['#3f557a', 34, 37]].forEach(([c, z0, z1]) => poly(g, [P(-0.24, 0.02, z0), P(0.244, 0.02, z0), P(0.244, 0.02, z1), P(-0.24, 0.02, z1)], c));
        box(g, -0.3, -0.04, 0.3, 0.02, 14, 20, '#7d5634');
        box(g, 0.25, -0.04, 0.3, 0.02, 0, 68, '#5e4129');
        for (const [u, c] of [[-0.1, '#a6492f'], [0.0, '#3f557a'], [0.08, '#d9c48f']]) blob(g, ...P(u, 0.26, 5), 5, c);
        break;
      }
      case 'kraeutergarten': {
        const a = 0.38, H = 12;
        poly(g, [P(-a, a, 0), P(a, a, 0), P(a, a, H), P(-a, a, H)], '#8d9296'); stones(g, R, [P(-a, a, H), P(a, a, H), P(a, a, 0), P(-a, a, 0)], 2, 9);
        poly(g, [P(a, -a, 0), P(a, a, 0), P(a, a, H), P(a, -a, H)], '#6c7175'); stones(g, R, [P(a, -a, H), P(a, a, H), P(a, a, 0), P(a, -a, 0)], 2, 9);
        poly(g, [P(-a, -a, H), P(a, -a, H), P(a, a, H), P(-a, a, H)], '#a3a7aa');
        poly(g, [P(-a + 0.05, -a + 0.05, H), P(a - 0.05, -a + 0.05, H), P(a - 0.05, a - 0.05, H), P(-a + 0.05, a - 0.05, H)], '#4f3825');
        const kinds = ['lav', 'sage', 'mari', 'cham'];
        const spots = []; for (const u of [-0.2, 0, 0.2]) for (const v of [-0.2, 0, 0.2]) spots.push([u, v]);
        spots.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]));
        spots.forEach(([u, v], i) => {
          const [x, y] = P(u, v, H), k = kinds[i % 4];
          for (let j = 0; j < 14; j++) blade(g, x + (R() - 0.5) * 12, y, (R() - 0.5) * 8, 6 + R() * 10, k === 'sage' ? '#8aa08a' : '#5f8f3b', 1);
          if (k === 'lav') for (let j = 0; j < 6; j++) { const px = x + (R() - 0.5) * 12, h = 14 + R() * 6; line(g, [px, y], [px, y - h], '#6e8f5a', 0.8); ell(g, px, y - h, 1.5, 4, '#8a6cc0'); }
          if (k === 'mari') for (let j = 0; j < 4; j++) blob(g, x + (R() - 0.5) * 12, y - 10 - R() * 4, 2.8, '#f08a1c');
          if (k === 'cham') for (let j = 0; j < 5; j++) { const px = x + (R() - 0.5) * 12, py = y - 9 - R() * 5; ell(g, px, py, 2.6, 1.5, '#fff'); ell(g, px, py - 0.4, 1, 1, '#f2c200'); }
          if (k === 'sage') for (let j = 0; j < 5; j++) ell(g, x + (R() - 0.5) * 12, y - 4 - R() * 6, 3, 1.8, '#9fb39b', R());
        });
        break;
      }
      case 'insektenhotel': {
        box(g, -0.03, -0.03, 0.03, 0.03, 0, 40, '#5e4129');
        box(g, -0.2, -0.08, 0.2, 0.08, 38, 94, '#a8743f');
        const cell = (u0, u1, z0, z1) => poly(g, [P(u0, 0.08, z0), P(u1, 0.08, z0), P(u1, 0.08, z1), P(u0, 0.08, z1)], '#3a2614');
        cell(-0.17, -0.015, 42, 58); cell(0.015, 0.17, 42, 58); cell(-0.17, -0.015, 61, 76); cell(0.015, 0.17, 61, 76); cell(-0.17, 0.17, 79, 90);
        for (const u of [-0.13, -0.07, 0.06, 0.12]) { const [x, y] = P(u, 0.08, 50); ell(g, x, y, 4.6, 4.6, '#d8b07a'); ell(g, x, y, 3, 3, '#c79a63'); ell(g, x, y, 1, 1, '#2a1a0e'); }
        for (let i = 0; i < 14; i++) { const [x, y] = P(-0.155 + (i % 7) * 0.045, 0.08, 64 + Math.floor(i / 7) * 7); ell(g, x, y, 2.6, 2.6, '#cdb36a'); ell(g, x, y, 1.2, 1.2, '#2a1a0e'); }
        for (let i = 0; i < 6; i++) { const [x, y] = P(-0.14 + i * 0.056, 0.08, 84.5); ell(g, x, y, 3.4, 4.5, '#7a4e2a'); for (let k = -2; k <= 2; k++) line(g, [x - 3, y + k * 1.6], [x + 3, y + k * 1.6], '#5a3418', 0.6); }
        poly(g, [P(-0.25, -0.13, 92), P(0.25, -0.13, 92), P(0.25, 0, 110), P(-0.25, 0, 110)], '#7a2f20');
        poly(g, [P(-0.25, 0.13, 92), P(0.25, 0.13, 92), P(0.25, 0, 110), P(-0.25, 0, 110)], '#a5412b');
        break;
      }
      case 'lehmhaus': {   // Fachwerkhaus: Lehmputz, dunkles Holzgerüst, Schilfdach
        const a = 0.38, H = 74, o = 0.48, ez = 68, rz = 150, wood = '#4f3522';
        poly(g, [P(-o, -o, ez), P(o, -o, ez), P(o, 0, rz), P(-o, 0, rz)], '#9a8248');
        poly(g, [P(-a, a, 0), P(a, a, 0), P(a, a, H), P(-a, a, H)], '#ece2cb');
        poly(g, [P(a, -a, 0), P(a, a, 0), P(a, a, H), P(a, -a, H)], '#c9bda3');
        poly(g, [P(a, -a, H), P(a, a, H), P(a, 0, rz - 8)], '#bdb096');
        poly(g, [P(-a, a, 0), P(a, a, 0), P(a, a, 8), P(-a, a, 8)], '#8b8580');   // Steinsockel
        poly(g, [P(a, -a, 0), P(a, a, 0), P(a, a, 8), P(a, -a, 8)], '#6f6a66');
        const beam = (p, q, w = 3.2) => line(g, p, q, wood, w);
        for (const [face, side] of [[(u, z) => P(u, a, z), 'f'], [(v, z) => P(a, v, z), 'r']]) {
          beam(face(-a, 8), face(a, 8)); beam(face(-a, H / 2), face(a, H / 2), 2.6); beam(face(-a, H), face(a, H));
          for (const u of [-a, -a / 3, a / 3, a]) beam(face(u, 8), face(u, H), 3);
          beam(face(-a, 8), face(-a / 3, H / 2), 2.4); beam(face(a / 3, H / 2), face(a, H), 2.4);
          if (side === 'r') beam(face(-a / 3, H / 2), face(a / 3, 8), 2.4);
        }
        beam(P(a, -a, H), P(a, 0, rz - 8), 2.6); beam(P(a, a, H), P(a, 0, rz - 8), 2.6); beam(P(a, 0, H), P(a, 0, rz - 8), 2.6);
        poly(g, [P(-0.06, a, 8), P(0.1, a, 8), P(0.1, a, 34), P(-0.06, a, 34)], '#5a3a22', wood, 2);   // Tür
        for (const [u0, z0] of [[-0.3, 44], [0.18, 44], [0.18, 14]]) poly(g, [P(u0, a, z0), P(u0 + 0.1, a, z0), P(u0 + 0.1, a, z0 + 14), P(u0, a, z0 + 14)], '#2e3a40', wood, 2);
        poly(g, [P(a, -0.22, 44), P(a, -0.08, 44), P(a, -0.08, 58), P(a, -0.22, 58)], '#252f35', wood, 2);
        for (let i = 0; i < 4; i++) blob(g, ...P(-0.3 + i * 0.05, a + 0.02, 44), 2.4, ['#d24b3a', '#f2c94c', '#e86f9a', '#d24b3a'][i]);   // Blumenkasten
        thatch(g, R, [P(-o, o, ez), P(o, o, ez), P(o, 0, rz), P(-o, 0, rz)], '#c9a65a');
        line(g, P(-o, 0, rz), P(o, 0, rz), '#7a5e2c', 4);
        box(g, -0.22, -0.2, -0.12, -0.1, rz - 30, rz + 14, '#8d8580');   // Schornstein
        break;
      }
      case 'brauerei': {   // Steinbau mit Ziegeldach, Schornstein, Fässer und Hopfenschild
        const a = 0.4, H = 60, o = 0.48, ez = 56, rz = 120;
        poly(g, [P(-o, -o, ez), P(o, -o, ez), P(o, 0, rz), P(-o, 0, rz)], '#7a3424');
        const fq = [P(-a, a, H), P(a, a, H), P(a, a, 0), P(-a, a, 0)], rq = [P(a, -a, H), P(a, a, H), P(a, a, 0), P(a, -a, 0)];
        poly(g, fq, '#a49c90'); stones(g, R, fq, 6, 10);
        poly(g, rq, '#7e776d'); stones(g, R, rq, 6, 10); poly(g, rq, 'rgba(30,25,20,.3)');
        poly(g, [P(a, -a, H), P(a, a, H), P(a, 0, rz - 6)], '#8a8378');
        poly(g, [P(-0.12, a, 0), P(0.12, a, 0), P(0.12, a, 40), P(0, a, 46), P(-0.12, a, 40)], '#5a3a22', '#3e2a18', 2);   // Tor
        line(g, P(0, a, 0), P(0, a, 45), '#3e2a18', 1.5);
        poly(g, [P(a, -0.2, 26), P(a, 0.02, 26), P(a, 0.02, 42), P(a, -0.2, 42)], '#ffcf7a', '#3e2a18', 2);   // warmes Licht im Sudhaus
        const front = [P(-o, o, ez), P(o, o, ez), P(o, 0, rz), P(-o, 0, rz)];
        poly(g, front, '#b5523a');
        for (let i = 1; i < 8; i++) line(g, lerp(front[0], front[3], i / 8), lerp(front[1], front[2], i / 8), 'rgba(70,20,10,.35)', 1);
        for (let i = 1; i < 14; i++) line(g, lerp(front[0], front[1], i / 14), lerp(front[3], front[2], i / 14), 'rgba(70,20,10,.18)', 0.8);
        line(g, P(-o, 0, rz), P(o, 0, rz), '#6e2a1c', 4);
        box(g, -0.28, -0.12, -0.14, 0.02, rz - 40, rz + 30, '#8a4a36');   // Schornstein
        for (let i = 0; i < 4; i++) ell(g, ...P(-0.21, -0.05, rz + 36 + i * 9), 6 + i * 3, 5 + i * 2.5, `rgba(235,235,235,${0.4 - i * 0.08})`);
        line(g, P(-0.25, a, 64), P(-0.25, a + 0.12, 64), '#3e2a18', 2);   // Schild mit Hopfendolde
        ell(g, ...P(-0.25, a + 0.12, 56), 7, 7, '#e8d6a8'); for (let k = 0; k < 4; k++) ell(g, P(-0.25, a + 0.12, 56)[0], P(-0.25, a + 0.12, 56)[1] - 3 + k * 2, 3 - k * 0.4, 1.8, k % 2 ? '#8fb04e' : '#6f9a3a');
        for (const [u, v] of [[0.2, 0.52], [0.34, 0.46], [0.27, 0.6]]) {   // Fässer
          const [x, y] = P(u, v, 0);
          const gr = g.createLinearGradient(x - 9, 0, x + 9, 0); gr.addColorStop(0, '#9a6a3c'); gr.addColorStop(1, '#5a3a20');
          g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 9, 4.5, 0, 0, Math.PI); g.lineTo(x - 9, y - 18); g.lineTo(x + 9, y - 18); g.closePath(); g.fill();
          ell(g, x, y - 18, 9, 4.5, '#b07c4a'); ell(g, x, y - 18, 6, 3, '#8a5c34');
          for (const z of [4, 14]) { g.strokeStyle = '#3a3530'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y - z, 9, 4.5, 0, 0, Math.PI); g.stroke(); }
        }
        break;
      }
      case 'marktplatz': {   // Pflaster, zwei Stände mit Markisen, Körbe mit Ernte
        const pq = [P(-0.48, -0.48, 1), P(0.48, -0.48, 1), P(0.48, 0.48, 1), P(-0.48, 0.48, 1)];
        poly(g, pq, '#b8b0a2');
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const p = bil(pq, (c + 0.5 + (r % 2) * 0.4) / 9.4, (r + 0.5) / 9); ell(g, p[0], p[1], 5.5, 2.6, shade('#a39a8b', (R() - 0.5) * 0.3)); }
        const stall = (u, v, c1) => {
          for (const [du, dv] of [[-0.14, -0.08], [0.14, -0.08], [-0.14, 0.08], [0.14, 0.08]]) box(g, u + du - 0.012, v + dv - 0.012, u + du + 0.012, v + dv + 0.012, 0, 52, '#6b4a2b');
          box(g, u - 0.16, v - 0.1, u + 0.16, v + 0.1, 20, 26, '#a8743f');
          for (let k = 0; k < 7; k++) blob(g, ...P(u - 0.12 + k * 0.04, v + (R() - 0.5) * 0.1, 29), 3.2, ['#d9402e', '#f0a030', '#6fa040', '#e3c14a'][k % 4]);
          const aw = [P(u - 0.2, v - 0.14, 56), P(u + 0.2, v - 0.14, 56), P(u + 0.2, v + 0.14, 48), P(u - 0.2, v + 0.14, 48)];
          for (let k = 0; k < 6; k++) poly(g, [lerp(aw[0], aw[1], k / 6), lerp(aw[0], aw[1], (k + 1) / 6), lerp(aw[3], aw[2], (k + 1) / 6), lerp(aw[3], aw[2], k / 6)], k % 2 ? '#f4efe4' : c1);
        };
        stall(-0.2, -0.18, '#c0392b'); stall(0.2, 0.12, '#2f6f9f');
        for (const [u, v, c] of [[-0.3, 0.3, '#e3c14a'], [-0.18, 0.36, '#6fa040']]) {   // Körbe
          const [x, y] = P(u, v, 0); ell(g, x, y - 4, 8, 4, '#8a6238'); ell(g, x, y - 8, 7, 3.4, '#a87a48');
          for (let k = 0; k < 5; k++) blob(g, x + (k - 2) * 2.6, y - 10, 2.6, c);
        }
        break;
      }
    }
  }

  // ---------- Hafen, Werft, Segelboot ----------
  // Gedrehte Koordinaten: a entlang der Achse (Winkel th in der Feldebene), b quer dazu, um (u0, v0)
  const Qr = (th, u0 = 0, v0 = 0) => (a, b, z = 0) => P(u0 + a * Math.cos(th) - b * Math.sin(th), v0 + a * Math.sin(th) + b * Math.cos(th), z);
  const BIG_BOX = [440, 440, 220, 270];
  const WOOD = '#8a6440', WOOD_D = '#5b4029', WOOD_L = '#b08a5c';
  // Pfahl, der ins Wasser reicht: unter der Wasserlinie dunkler, Ringe an der Oberfläche
  function pile(g, Q, a, b, top, r = 3.4) {
    const [x, y] = Q(a, b, 0), yt = Q(a, b, top)[1];
    ell(g, x, y + 1, r * 2.6, r * 1.1, 'rgba(255,255,255,.18)');
    g.fillStyle = 'rgba(40,30,20,.45)'; g.fillRect(x - r, y, r * 2, 9);
    const gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, '#7a5a3c'); gr.addColorStop(1, '#3e2b1b');
    g.fillStyle = gr; g.fillRect(x - r, yt, r * 2, y - yt);
    ell(g, x, yt, r, r * 0.5, '#9a7550');
  }
  // Holzdeck: Planken quer zur Achse von a0 bis a1, Breite ±w
  function deck(g, Q, R, a0, a1, w, z, n) {
    for (let i = 0; i < n; i++) {
      const p0 = a0 + (a1 - a0) * i / n, p1 = a0 + (a1 - a0) * (i + 0.92) / n;
      poly(g, [Q(p0, -w, z), Q(p1, -w, z), Q(p1, w, z), Q(p0, w, z)], shade(WOOD_L, (R() - 0.5) * 0.22 - 0.05));
    }
    poly(g, [Q(a0, w, z), Q(a1, w, z), Q(a1, w, z - 4), Q(a0, w, z - 4)], WOOD_D);   // Kante
  }
  function crate(g, Q, a, b, z, s, col = '#a67c4c') {
    const h = s * 2.2, c = [Q(a - s, b - s, z), Q(a + s, b - s, z), Q(a + s, b + s, z), Q(a - s, b + s, z)];
    // einfache Kiste: Oberseite und zwei sichtbare Seiten
    const top = c.map(([x, y]) => [x, y - h]);
    const byY = [0, 1, 2, 3].sort((i, j) => c[j][1] - c[i][1]), lo = byY[0];   // vorderste Ecke
    const nb = [(lo + 1) % 4, (lo + 3) % 4];
    for (const k of nb) poly(g, [c[lo], c[k], top[k], top[lo]], shade(col, c[k][0] < c[lo][0] ? -0.05 : -0.35));
    poly(g, top, shade(col, 0.12));
    line(g, top[lo], c[lo], shade(col, -0.45), 0.8);
  }
  function barrel(g, x, y, r = 7) {
    const gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, '#9a6a3c'); gr.addColorStop(1, '#4e321c');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r / 2, 0, 0, Math.PI); g.lineTo(x - r, y - r * 2); g.lineTo(x + r, y - r * 2); g.closePath(); g.fill();
    ell(g, x, y - r * 2, r, r / 2, '#a8784a');
    for (const z of [r * 0.5, r * 1.5]) { g.strokeStyle = '#3a3530'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y - z, r, r / 2, 0, 0, Math.PI); g.stroke(); }
  }
  function harbor(g, R, dir) {
    const Q = Qr(dir * Math.PI / 2), L1 = 2.0, w = 0.15, z = 12;
    ell(g, 0, 6, 60, 26, 'rgba(60,45,25,.18)');
    // Pfähle von hinten nach vorn, dann das Deck darüber
    const piles = [];
    for (let a = 0.15; a <= L1 + 0.01; a += 0.25) for (const b of [-w, w]) piles.push([a, b]);
    piles.sort((p, q) => Q(...p)[1] - Q(...q)[1]).forEach(([a, b]) => pile(g, Q, a, b, z - 2));
    deck(g, Q, R, -0.3, L1 + 0.06, w + 0.03, z, 28);
    for (const a of [0.05, L1 - 0.02]) for (const b of [-w, w]) { const [x, y] = Q(a, b, z); ell(g, x, y - 4, 3.6, 2, '#3a2a1c'); g.fillStyle = '#4a3624'; g.fillRect(x - 3.4, y - 9, 6.8, 6); ell(g, x, y - 9, 3.4, 1.8, '#6b5038'); }   // Poller
    // Laterne am Ende des Stegs
    const [lx, ly] = Q(L1 - 0.05, -w, z); line(g, [lx, ly], [lx, ly - 44], '#3a2a1c', 2.6); line(g, [lx, ly - 44], [lx + 6, ly - 44], '#3a2a1c', 2);
    poly(g, [[lx + 3, ly - 43], [lx + 9, ly - 43], [lx + 8, ly - 34], [lx + 4, ly - 34]], '#f2d48a', '#2a2018', 1);
    // an Land: Kisten, Fässer, Taurolle, Netz
    crate(g, Q, -0.2, -0.32, 0, 0.07); crate(g, Q, -0.2, -0.32, 15, 0.055, '#b88e5c'); crate(g, Q, -0.05, -0.36, 0, 0.06, '#9a7046');
    barrel(g, ...Q(-0.28, 0.3, 0)); barrel(g, ...Q(-0.14, 0.36, 0), 6);
    const [cxr, cyr] = Q(0.2, 0.0, z); for (let i = 0; i < 4; i++) { g.strokeStyle = shade('#c9b07a', -i * 0.08); g.lineWidth = 2.2; g.beginPath(); g.ellipse(cxr, cyr - 2 - i * 1.6, 9 - i * 1.6, 4.5 - i * 0.8, 0, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(70,60,40,.55)'; g.lineWidth = 0.7; const [nx, ny] = Q(-0.32, 0.05, 0);
    for (let i = 0; i < 6; i++) { line(g, [nx - 14 + i * 5, ny - 2], [nx - 8 + i * 5, ny + 6], 'rgba(70,60,40,.5)', 0.7); line(g, [nx - 14 + i * 5, ny + 6], [nx - 8 + i * 5, ny - 2], 'rgba(70,60,40,.5)', 0.7); }
  }

  // Rumpf: halbe Breite an der Stelle a (Bug bei +L, Heck mit schmalem Spiegel bei -L)
  const hullW = (a, L, W) => { const t = a / L; return t > 0 ? W * Math.pow(Math.max(0, 1 - t * t), 0.62) : W * (0.42 + 0.58 * Math.pow(Math.max(0, 1 - t * t), 0.5)); };
  // zeichnet ein Boot in der Ebene: Q = gedrehte Koordinaten, k = Baufortschritt (0 Kiel … 6 fertig), opts.sail: 0 eingeholt, sonst Baumwinkel
  function hull(g, R, Q, k, opts = {}) {
    const L = 0.62, W = 0.16, zt = opts.z0 || 0, zd = zt + 13, slope = opts.slope || 0;
    const Z = (a, z) => z + a * slope;
    const n = 24, as = [...Array(n + 1).keys()].map(i => -L + 2 * L * i / n);
    if (k >= 1) {   // Kiel mit Vor- und Achtersteven
      line(g, Q(-L, 0, Z(-L, zt + 2)), Q(L, 0, Z(L, zt + 2)), '#4e3420', 5);
      line(g, Q(L, 0, Z(L, zt)), Q(L + 0.03, 0, Z(L, zd + 4)), '#4e3420', 4);
      line(g, Q(-L, 0, Z(-L, zt)), Q(-L - 0.01, 0, Z(-L, zd + 2)), '#4e3420', 4);
    }
    if (k === 2) {   // nur Spanten: Rippen aus Eiche
      for (let i = 2; i < n - 1; i += 2) {
        const a = as[i], hw = hullW(a, L, W);
        for (const sd of [-1, 1]) { g.beginPath(); const p0 = Q(a, 0, Z(a, zt + 2)), p1 = Q(a, sd * hw * 0.9, Z(a, zt + 5)), p2 = Q(a, sd * hw, Z(a, zd)); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.strokeStyle = '#6b4a2b'; g.lineWidth = 2.4; g.stroke(); }
      }
      return;
    }
    if (k < 3) return;
    // Seiten: Deckskante und Wasserlinie, hintere Seite zuerst
    const sideCol = k >= 4 ? '#6e5136' : '#9a7650', low = k >= 4 ? '#2b2622' : null;
    const side = sd => ({ sd, top: as.map(a => Q(a, sd * hullW(a, L, W), Z(a, zd))), bot: as.map(a => Q(a, sd * hullW(a, L, W) * 0.78, Z(a, zt))) });
    const sides = [side(-1), side(1)].sort((p, q) => p.top[n >> 1][1] - q.top[n >> 1][1]);
    if (opts.water) { g.save(); g.globalAlpha = 0.35; poly(g, [...sides[0].bot, ...sides[1].bot.slice().reverse()], '#0e2a35'); g.restore(); }
    for (const sd of sides) {
      const pts = [...sd.top, ...sd.bot.slice().reverse()];
      const gr = g.createLinearGradient(0, sd.top[n >> 1][1], 0, sd.bot[n >> 1][1]);
      gr.addColorStop(0, shade(sideCol, sd.sd > 0 ? 0.05 : -0.2)); gr.addColorStop(1, shade(sideCol, -0.35));
      poly(g, pts, gr);
      if (low) { const mid = sd.top.map((p, i) => lerp(p, sd.bot[i], 0.62)); poly(g, [...mid, ...sd.bot.slice().reverse()], low); }   // Unterwasserschiff geteert
      for (let j = 1; j < 5; j++) { g.beginPath(); sd.top.forEach((p, i) => { const q = lerp(p, sd.bot[i], j / 5); i ? g.lineTo(...q) : g.moveTo(...q); }); g.strokeStyle = k >= 4 ? 'rgba(20,14,8,.55)' : 'rgba(60,40,20,.35)'; g.lineWidth = 0.8; g.stroke(); }   // Plankengänge
      if (k >= 6) { g.beginPath(); sd.top.forEach((p, i) => { const q = lerp(p, sd.bot[i], 0.14); i ? g.lineTo(...q) : g.moveTo(...q); }); g.strokeStyle = '#2f5a7a'; g.lineWidth = 2.4; g.stroke(); }   // blauer Zierstreifen
    }
    // Deck mit Planken und Reling
    const dk = [...as.map(a => Q(a, hullW(a, L, W), Z(a, zd))), ...as.slice().reverse().map(a => Q(a, -hullW(a, L, W), Z(a, zd)))];
    poly(g, dk, k >= 6 ? '#c9a676' : '#b8946a');
    for (let j = -2; j <= 2; j++) { g.beginPath(); as.forEach((a, i) => { const q = Q(a, j * hullW(a, L, W) / 3, Z(a, zd)); i ? g.lineTo(...q) : g.moveTo(...q); }); g.strokeStyle = 'rgba(90,60,30,.3)'; g.lineWidth = 0.7; g.stroke(); }
    poly(g, dk, null, '#4a3220', 2.2);
    if (k >= 6) { const c = [Q(-0.34, -0.08, Z(-0.34, zd)), Q(-0.12, -0.08, Z(-0.12, zd)), Q(-0.12, 0.08, Z(-0.12, zd)), Q(-0.34, 0.08, Z(-0.34, zd))]; poly(g, c.map(([x, y]) => [x, y - 6]), '#8a6440'); }   // Luke
    if (k < 5) return;
    // Mast, Wanten, Baum, Gaffel, Segel
    const ma = 0.14, mb = Q(ma, 0, Z(ma, zd)), mt = Q(ma, 0, Z(ma, zd + 150));
    for (const sd of [-1, 1]) line(g, Q(ma - 0.04, sd * hullW(ma, L, W), Z(ma, zd)), Q(ma, 0, Z(ma, zd + 118)), 'rgba(40,30,20,.6)', 0.8);
    line(g, Q(L + 0.02, 0, Z(L, zd + 4)), Q(ma, 0, Z(ma, zd + 140)), 'rgba(40,30,20,.7)', 0.9);   // Vorstag
    const mg = g.createLinearGradient(mb[0] - 3, 0, mb[0] + 3, 0); mg.addColorStop(0, '#c08a52'); mg.addColorStop(1, '#6b4426');
    g.fillStyle = mg; g.beginPath(); g.moveTo(mb[0] - 2.6, mb[1]); g.lineTo(mt[0] - 1.6, mt[1]); g.lineTo(mt[0] + 1.6, mt[1]); g.lineTo(mb[0] + 2.6, mb[1]); g.closePath(); g.fill();
    if (k < 6) return;
    const ang = opts.sail || 0, bl = 0.62, gl = 0.5;
    const bAt = (len, z) => Q(ma - Math.cos(ang) * len, -Math.sin(ang) * len, Z(ma - Math.cos(ang) * len, zd + z));
    const boom0 = Q(ma, 0, Z(ma, zd + 26)), boom1 = bAt(bl, 26), gaff0 = Q(ma, 0, Z(ma, zd + 118)), gaff1 = bAt(gl, 142);
    if (!ang) {   // eingeholt: Segel um den Baum gerollt, Fock am Vorstag
      line(g, boom0, boom1, '#5b3d24', 3.4); line(g, boom0, lerp(boom0, boom1, 0.95), '#e8dfc6', 6.5); line(g, [boom0[0], boom0[1] - 2.5], [lerp(boom0, boom1, 0.92)[0], lerp(boom0, boom1, 0.92)[1] - 2.5], '#fbf6e6', 2);
      line(g, gaff0, lerp(gaff0, bAt(0.12, 60), 0.6), '#5b3d24', 3);
      return;
    }
    // Großsegel (Gaffelsegel), leicht bauchig, Licht von links
    const sail = [boom0, gaff0, gaff1, boom1];
    const sg = g.createLinearGradient(boom0[0], boom0[1], boom1[0], gaff1[1]);
    sg.addColorStop(0, '#fbf6e8'); sg.addColorStop(0.6, '#e9dfc4'); sg.addColorStop(1, '#c9bc9a');
    g.fillStyle = sg; g.beginPath(); g.moveTo(...boom0); g.lineTo(...gaff0); g.lineTo(...gaff1);
    const bulge = lerp(lerp(gaff1, boom1, 0.5), mb, -0.08); g.quadraticCurveTo(...bulge, ...boom1); g.closePath(); g.fill();
    for (let j = 1; j < 5; j++) line(g, lerp(boom0, boom1, j / 5), lerp(gaff0, gaff1, j / 5), 'rgba(120,100,70,.25)', 0.7);   // Bahnen
    for (let j = 1; j < 4; j++) line(g, lerp(boom1, gaff1, j / 4), lerp(boom1, gaff1, j / 4).map((v, i) => v + (i ? 0 : -6)), 'rgba(90,70,40,.4)', 0.6);   // Reffbändsel
    line(g, boom0, boom1, '#5b3d24', 3); line(g, gaff0, gaff1, '#5b3d24', 2.6);
    // Fock vor dem Mast
    const j0 = Q(L, 0, Z(L, zd + 6)), j1 = Q(ma, 0, Z(ma, zd + 132)), j2 = Q(ma + 0.06 - Math.cos(ang) * 0.1, -Math.sin(ang) * 0.22, Z(ma, zd + 14));
    const jg = g.createLinearGradient(j2[0], j2[1], j1[0], j1[1]); jg.addColorStop(0, '#efe6cf'); jg.addColorStop(1, '#fffaf0');
    poly(g, [j0, j1, j2], jg); line(g, j0, j1, 'rgba(90,70,40,.5)', 0.8);
    // Wimpel
    const wt = [mt[0], mt[1] - 1]; poly(g, [wt, [wt[0] - Math.cos(ang + opts.th) * 14, wt[1] + 2], [wt[0], wt[1] + 4]], '#c0392b');
  }
  function shipyard(g, R, dir, k) {
    const Q = Qr(dir * Math.PI / 2), z0 = 14, z1 = -12, a0 = -0.42, a1 = 1.85;
    const Zs = a => z0 + (z1 - z0) * (a - a0) / (a1 - a0);
    ell(g, 0, 6, 66, 28, 'rgba(60,45,25,.18)');
    // Helling: zwei Gleitbalken mit Schwellen, die ins Wasser führen
    for (let a = a0 + 0.05; a < a1; a += 0.12) { const z = Zs(a); poly(g, [Q(a, -0.26, z), Q(a + 0.06, -0.26, z), Q(a + 0.06, 0.26, z), Q(a, 0.26, z)], shade(WOOD, (R() - 0.5) * 0.2 - 0.1)); }
    for (const b of [-0.14, 0.14]) { poly(g, [Q(a0, b - 0.025, z0 + 3), Q(a1, b - 0.025, z1 + 3), Q(a1, b + 0.025, z1 + 3), Q(a0, b + 0.025, z0 + 3)], WOOD_D); line(g, Q(a0, b - 0.025, z0 + 3), Q(a1, b - 0.025, z1 + 3), 'rgba(255,230,190,.25)', 1); }
    for (const a of [1.2, 1.5, 1.75]) for (const b of [-0.22, 0.22]) pile(g, Q, a, b, Zs(a) - 1, 2.6);
    // Pallen (Stützblöcke) unter dem Rumpf
    if (k >= 1) for (const a of [-0.25, 0.1, 0.45, 0.8]) crate(g, Q, a + 0.22, 0, Zs(a + 0.22), 0.04, '#6e5136');
    // Holzstapel an Land
    for (let i = 0; i < 5; i++) { const zz = i * 4.2; poly(g, [Q(-0.42, -0.42, zz), Q(0.15, -0.42, zz), Q(0.15, -0.3, zz), Q(-0.42, -0.3, zz)], shade(i % 2 ? '#9a7046' : '#b5895a', -0.05)); poly(g, [Q(-0.42, -0.3, zz), Q(0.15, -0.3, zz), Q(0.15, -0.3, zz + 4), Q(-0.42, -0.3, zz + 4)], '#6e4f30'); }
    for (let i = 0; i < 4; i++) { const [x, y] = Q(0.15, -0.42 + 0.03 + i * 0.03, 2 + (i % 2) * 6); ell(g, x, y, 3, 2.6, '#d2ad7a'); ell(g, x, y, 1.6, 1.4, '#a37a4c'); }
    barrel(g, ...Q(-0.36, 0.38, 0), 6.5);   // Pechfass
    ell(g, ...Q(-0.36, 0.38, 13), 5, 2.5, '#1b1612');
    // Bockkran: zwei Beine, Querbalken, Talje
    const f0 = Q(-0.05, 0.36, 0), f1 = Q(0.55, 0.36, Zs(0.55)), top0 = Q(0.05, 0.3, 120), top1 = Q(0.45, 0.3, 118);
    line(g, f0, top0, '#5b4029', 4.5); line(g, f1, top1, '#4e3622', 4.5);
    line(g, Q(-0.2, 0.42, 0), top0, '#6b4a2b', 3); line(g, top0, top1, '#6b4a2b', 5);
    const hk = Q(0.28, 0.28, 118); line(g, hk, [hk[0], hk[1] + 58], 'rgba(60,45,30,.8)', 1.1); ell(g, hk[0], hk[1] + 4, 3, 3, '#3a2a1c');
    // das Boot im Bau, auf dem Gefälle der Helling
    if (k >= 1) hull(g, R, Qr(dir * Math.PI / 2, 0.45 * Math.cos(dir * Math.PI / 2), 0.45 * Math.sin(dir * Math.PI / 2)), Math.min(k, 5), { z0: Zs(0.45) + 8, slope: (z1 - z0) / (a1 - a0) });
  }
  // fertiges Boot auf dem Wasser; th = Fahrtrichtung, sailing = Segel gesetzt
  function boat(g, R, th, sailing) {
    const Q = Qr(th);
    hull(g, R, Q, 6, { water: true, sail: sailing ? 0.55 : 0, th });
  }

  function raft(g, R) {
    poly(g, [P(-0.35, -0.42, 0), P(0.1, -0.5, 0), P(0.3, -0.2, 0), P(-0.1, -0.15, 0)], 'rgba(230,220,195,.9)', 'rgba(150,130,100,.6)', 1);
    for (let i = 0; i < 5; i++) {
      const v = -0.18 + i * 0.09, a = P(-0.42, v, 4), b = P(0.36 + R() * 0.06, v, 4);
      line(g, a, b, '#6e4b2c', 11); line(g, [a[0], a[1] - 2.5], [b[0], b[1] - 2.5], '#9a6d41', 5);
      ell(g, b[0], b[1], 4.5, 5.5, '#c99d68'); ell(g, b[0], b[1], 2, 2.5, '#a77a48');
    }
    for (const u of [-0.25, 0.2]) line(g, P(u, -0.24, 8), P(u, 0.22, 8), '#d6c08a', 2.2);
    line(g, P(-0.1, 0.32, 2), P(0.45, 0.12, 2), '#7a5530', 5);
  }

  // ---------- Menschen ----------
  // Seitliche Dreiviertelansicht. L = Aussehen, ph = Schrittphase, moving = läuft, f = Blickrichtung (1 rechts, -1 links)
  // pose: 'stand' (Standard), 'work' (vorgebeugt, Hände am Boden), 'talk' (gestikuliert), 'drink' (Krug zum Mund)
  function human(g, x, y, sc, L, ph, moving, f, time, pose) {
    const sw = moving ? Math.sin(ph) : 0, bob = moving ? Math.abs(Math.cos(ph)) * 1.3 : 0, br = moving ? 0 : Math.sin(time * 2.2) * 0.3;
    const work = !moving && pose === 'work', talk = !moving && pose === 'talk', drink = !moving && pose === 'drink';
    const kneel = work ? 3.5 : 0;   // beim Arbeiten in die Knie
    g.save(); g.translate(x, y - bob * sc + kneel * sc); g.scale(sc, sc); g.lineCap = 'round'; g.lineJoin = 'round';
    const X = u => u * f, skin = L.skin, dk = shade, fem = !!L.female, shw = fem ? 0.88 : 1;
    const hipY = -25, shY = -42 - br, hcx = X(0.8), hcy = shY - 8.6;
    const local = pts => pts.map(([u, v]) => [hcx + X(u), hcy + v]);
    const limb = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
    const leg = (dir, back) => {
      const a = work ? (dir > 0 ? 0.35 : -0.15) : sw * 0.5 * dir, bend = work ? (dir > 0 ? 0.9 : 0.5) : Math.max(0, -a) * 0.9 + (moving ? 0.1 : 0.03);
      const hip = [X(dir * 1.3), hipY], knee = [hip[0] + X(Math.sin(a) * 12.5), hip[1] + Math.cos(a) * 12.5];
      const foot = [knee[0] + X(Math.sin(a - bend) * 12), knee[1] + Math.cos(a - bend) * 12];
      limb([hip, knee, foot], back ? dk(L.pants, -0.22) : css(L.pants), 5.2);
      if (L.rolled) limb([lerp(knee, foot, 0.3), foot], back ? dk(skin, -0.2) : css(skin), 3.4);
      g.fillStyle = L.barefoot ? (back ? dk(skin, -0.2) : css(skin)) : (back ? '#2a1d14' : '#3b2a1c');
      g.beginPath(); g.ellipse(foot[0] + X(1.9), foot[1] + 0.4, 3.9, 1.8, 0, 0, TAU); g.fill();
    };
    const arm = (dir, back) => {
      let a = -sw * 0.55 * dir + (moving ? 0 : 0.08), fa = 0.5;   // Oberarm- und Unterarmwinkel
      if (work) { a = 0.9 + Math.sin(time * 5 + dir) * 0.35; fa = 0.2; }   // greift nach vorn zum Boden, rupft
      if (talk && dir > 0) { a = 1.2 + Math.sin(time * 3.1) * 0.4; fa = 1.4 + Math.sin(time * 4.3) * 0.3; }
      if (drink && dir > 0) { a = 0.5 + Math.max(0, Math.sin(time * 1.3)) * 0.4; fa = 2.6; }
      const s0 = [X(-0.4 + dir * 0.6), shY + 2.2];
      const el = [s0[0] + X(Math.sin(a) * 9.5), s0[1] + Math.cos(a) * 9.5];
      const hd = [el[0] + X(Math.sin(a + fa) * 8.5), el[1] + Math.cos(a + fa) * 8.5];
      if (drink && dir > 0) { g.fillStyle = '#9a6a3c'; g.fillRect(hd[0] - 2.6, hd[1] - 5, 5.2, 6.5); g.fillStyle = '#f4ead0'; g.fillRect(hd[0] - 2.6, hd[1] - 5.6, 5.2, 1.6); }
      const sk = back ? dk(skin, -0.22) : css(skin), sl = back ? dk(L.shirt, -0.28) : css(L.shirt);
      limb([lerp(s0, el, 0.7), el, hd], sk, 3.2);
      limb([s0, lerp(s0, el, 0.78)], sl, 4.8);
      g.fillStyle = sk; g.beginPath(); g.ellipse(hd[0] + X(0.3), hd[1] + 0.8, 1.9, 2.3, 0, 0, TAU); g.fill();
    };
    leg(-1, true); leg(1, false);
    // Becken, Rock
    poly(g, [[-5, hipY - 2], [5, hipY - 2], [4.7, hipY + 4], [-4.7, hipY + 4]], css(L.pants));
    if (L.skirt) {
      const sg = g.createLinearGradient(-8, 0, 8, 0); sg.addColorStop(0, dk(L.pants, 0.12)); sg.addColorStop(1, dk(L.pants, -0.3));
      const hem = work ? 10 : 15;
      poly(g, [[-5.4, hipY - 3], [5.4, hipY - 3], [8.6, hipY + hem], [-8.4, hipY + hem]], sg);
      for (const u of [-3, 1.5]) limb([[u, hipY - 1], [u * 1.5, hipY + hem - 0.5]], dk(L.pants, -0.18), 0.6);   // Falten
    }
    // Oberkörper ab hier: beim Arbeiten nach vorn gebeugt (Drehung um die Hüfte)
    g.save();
    if (work) { g.translate(0, hipY); g.rotate(X(0.55)); g.translate(0, -hipY); }
    if (L.style === 'long' || L.style === 'braid') poly(g, local([[-0.6, 2], [-1.6, L.style === 'braid' ? 10 : 15], [-6.4, L.style === 'braid' ? 9 : 14.5], [-5.6, 0]]), dk(L.hair, -0.15));
    if (L.style === 'braid') for (let i = 0; i < 4; i++) blob(g, hcx + X(-4.4), hcy + 9 + i * 3, 1.7 - i * 0.15, L.hair);
    arm(-1, true);
    // Oberkörper mit Brust nach vorn, Licht von links (Frauen: schmalere Schultern, Taille, Brust)
    const tg = g.createLinearGradient(-7, 0, 7, 0); tg.addColorStop(0, dk(L.shirt, 0.14)); tg.addColorStop(0.55, css(L.shirt)); tg.addColorStop(1, dk(L.shirt, -0.3));
    g.fillStyle = tg; g.beginPath();
    g.moveTo(X(-5.4 * shw), shY + 3); g.quadraticCurveTo(X(-6 * shw), shY - 1.4, X(-2), shY - 1.9); g.lineTo(X(2.6), shY - 1.9);
    g.quadraticCurveTo(X(6.6 * shw), shY - 1.2, X(6.1 * shw), shY + 3.5);
    if (fem) { g.quadraticCurveTo(X(7.4), shY + 6, X(5.2), shY + 8.5); g.quadraticCurveTo(X(4.2), shY + 12, X(5.2), hipY - 1); }
    else g.quadraticCurveTo(X(5.6), shY + 10, X(4.9), hipY - 1);
    g.lineTo(X(-4.9), hipY - 1); g.quadraticCurveTo(X(fem ? -4.2 : -5.8), shY + 10, X(-5.4 * shw), shY + 3); g.closePath(); g.fill();
    if (fem) limb([[X(4.6), shY + 8.3], [X(2.2), shY + 9]], dk(L.shirt, -0.25), 0.8);
    if (L.torn) { g.fillStyle = dk(L.shirt, -0.18); g.beginPath(); g.moveTo(-4.9, hipY - 1.5); for (let i = 0; i <= 6; i++) g.lineTo(-4.9 + i * 1.63, hipY + (i % 2 ? 1.8 : -0.2)); g.lineTo(4.9, hipY - 1.5); g.closePath(); g.fill(); }
    else if (!L.skirt) limb([[-4.9, hipY - 1], [4.9, hipY - 1]], 'rgba(45,28,12,.7)', 1.5);
    // Hals und Ausschnitt
    g.fillStyle = dk(skin, -0.14); g.fillRect(hcx - 1.9 + X(-0.2), shY - 5.5, 3.8, 4.4);
    poly(g, [[X(-0.2), shY - 1.9], [X(2.8), shY - 1.9], [X(1.6), shY + 1.6]], dk(skin, -0.06));
    // Kopf: Schädel, Kiefer, Nase, Ohr
    const hg = g.createRadialGradient(hcx + X(1.6), hcy - 1.8, 0.6, hcx, hcy, 6.4);
    hg.addColorStop(0, dk(skin, 0.1)); hg.addColorStop(1, dk(skin, -0.16));
    g.fillStyle = hg; g.beginPath(); g.ellipse(hcx, hcy, 4.9, 5.6, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(hcx + X(1.5), hcy + 2.6, 3.3, 2.9, 0, 0, TAU); g.fill();
    poly(g, local([[4.5, -1.2], [6, 1.5], [4.4, 1.9]]), dk(skin, -0.04));
    g.fillStyle = dk(skin, -0.14); g.beginPath(); g.ellipse(hcx + X(-0.9), hcy + 0.6, 1.2, 1.8, 0, 0, TAU); g.fill();
    const clipHead = () => { g.beginPath(); g.ellipse(hcx, hcy - 0.2, 5.3, 6, 0, 0, TAU); g.ellipse(hcx + X(1.5), hcy + 2.6, 3.4, 3, 0, 0, TAU); g.clip(); };
    // Haare
    if (L.style === 'bald') {
      g.save(); clipHead(); poly(g, local([[-6, -0.8], [-1.2, -1.2], [-1.4, 3], [-6, 3.4]]), css(L.hair)); g.restore();
    } else {
      g.save(); clipHead();
      poly(g, local([[-8, -9], [8, -9], [8, -2.8], [3.2, -2.8], [1.4, -3.5], [0.3, -1.4], [-0.3, 2.4], [-2.4, 4.6], [-8, 4.6]]), css(L.hair));
      g.restore();
      g.fillStyle = css(L.hair); g.beginPath(); g.ellipse(hcx + X(-0.5), hcy - 3.4, 5.3, 3.1, 0, Math.PI, TAU); g.fill();
      if (L.style === 'bun') blob(g, hcx + X(-4.6), hcy - 4.2, 2.7, L.hair);
    }
    // Gesicht
    g.fillStyle = '#1e1612'; g.beginPath(); g.ellipse(hcx + X(2.7), hcy - 0.5, 0.62, 0.78, 0, 0, TAU); g.fill();
    limb([[hcx + X(1.7), hcy - 2], [hcx + X(3.7), hcy - 2.2]], L.style === 'bald' ? dk(skin, -0.4) : css(L.hair), 0.8);
    if (L.beard) { g.save(); clipHead(); poly(g, local([[-0.7, 1], [1.4, 2.3], [4.5, 2.1], [5.2, 3.6], [3.6, 6.2], [0.2, 6], [-1, 3.2]]), css(L.hair, 0.92)); g.restore(); }
    limb([[hcx + X(2.6), hcy + 3.1], [hcx + X(4), hcy + 2.9]], L.beard ? 'rgba(230,190,160,.55)' : 'rgba(110,45,35,.7)', 0.7);
    // Strohhut: Krempe und Krone
    if (L.hat) {
      const bg = g.createLinearGradient(hcx - 10, 0, hcx + 10, 0); bg.addColorStop(0, '#f2d88f'); bg.addColorStop(1, '#b38c45');
      g.fillStyle = bg; g.beginPath(); g.ellipse(hcx + X(0.4), hcy - 3.9, 10.2, 2.5, X(-0.06), 0, TAU); g.fill();
      const cg = g.createLinearGradient(hcx - 5, 0, hcx + 5, 0); cg.addColorStop(0, '#ecd085'); cg.addColorStop(1, '#b8914a');
      g.fillStyle = cg; g.beginPath(); g.moveTo(hcx - 4.7, hcy - 4.3); g.quadraticCurveTo(hcx - 4.5, hcy - 9.8, hcx, hcy - 10); g.quadraticCurveTo(hcx + 4.5, hcy - 9.8, hcx + 4.7, hcy - 4.3); g.closePath(); g.fill();
      g.fillStyle = '#6b4a2b'; g.fillRect(hcx - 4.7, hcy - 6, 9.4, 1.6);
      for (let i = -3; i <= 3; i++) limb([[hcx + i * 1.3, hcy - 6.5], [hcx + i * 1.1, hcy - 9.2]], 'rgba(140,100,40,.35)', 0.5);
    }
    arm(1, false);
    if (L.kerchief) {   // Kopftuch
      g.save(); clipHead(); poly(g, local([[-8, -9], [8, -9], [8, -2.5], [2, -2.8], [-1, 1], [-3, 5], [-8, 5]]), css(L.kerchief)); g.restore();
      poly(g, local([[-4.5, 3], [-8.5, 8], [-5.5, 8.5]]), dk(L.kerchief, -0.2));
    }
    g.restore();   // Oberkörper
    g.restore();
  }
  const LOOKS = {
    castaway: { skin: '#e0aa80', hair: '#6b4a2b', style: 'short', beard: true, hat: true, shirt: '#86a4bc', pants: '#c9b48a', rolled: true, barefoot: true, torn: true },
    // Siedlerinnen und Siedler: Aussehen aus einer Zahl, das Geschlecht ist vorgegeben
    settler(i, female) {
      const R = rng(i * 7919 + 13);
      const pick = a => a[Math.floor(R() * a.length)];
      const skirt = female ? R() < 0.7 : false;
      return {
        female: !!female,
        skin: pick(['#f1c7a5', '#e3b088', '#c68c62', '#9a6242', '#6e4630']),
        hair: pick(['#2a1d15', '#5a3a22', '#c89b5a', '#8c8580', '#9a4a24', '#151515', '#d8b878']),
        style: female ? pick(['long', 'bun', 'braid', 'braid', 'long']) : pick(['short', 'short', 'short', 'bun', 'bald']),
        beard: !female && R() < 0.4, hat: R() < 0.15,
        kerchief: female && R() < 0.25 ? pick(['#c0392b', '#e2d6bb', '#3f557a', '#d8a63a']) : null,
        shirt: pick(['#c6863f', '#e2d6bb', '#6f7d3c', '#a6492f', '#3f557a', '#8a6a9a', '#b8a36a', '#d9cdb0']),
        pants: skirt ? pick(['#7a4a3a', '#4f5f3a', '#3f557a', '#8a6a4a', '#6a2f3a']) : pick(['#4b3a2a', '#5d5040', '#2f3e52', '#6b5a3e']), skirt
      };
    }
  };

  return { rng, hashStr, shade, sh, css, mix, P, poly, ell, line, blob, bil, lerp, plant, PLANT_BOX, TOP, SHADOW, building, BLD_BOX, BIG_BOX, harbor, shipyard, boat, raft, human, LOOKS };
})();
