// Einführungsfilm: Fiete gerät in einen Sturm, sein Boot zerbricht, am Morgen strandet er auf der kahlen Insel.
// Alles wird live auf eine Zeichenfläche gemalt (keine Videodatei). Intro.play(fertig) startet, „Überspringen“ beendet.
window.Intro = (() => {
  const TAU = Math.PI * 2;
  const CAPS = [   // [ab Sekunde, bis Sekunde, Text]
    [0.6, 3.6, 'Irgendwo draußen auf dem Meer, mitten in der Nacht …'],
    [3.9, 6.6, 'Ein schwerer Sturm zieht auf.'],
    [7.0, 10.2, 'Eine Riesenwelle! Fietes Boot zerbricht.'],
    [10.8, 15.0, 'Am Morgen treibt er auf den Resten seines Boots …'],
    [15.6, 21.0, '… an den Strand einer kahlen, fremden Insel.']
  ];
  const END = 22.2;
  let running = false;

  const lerp = (a, b, f) => a + (b - a) * f;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = x => x * x * (3 - 2 * x);
  const mixCol = (c1, c2, f) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], f))).join(',')})`; };

  function sky(g, w, h, top, bottom) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  // Wellenhöhe an Stelle x
  const wave = (x, t, amp, k, sp) => Math.sin(x * k + t * sp) * amp + Math.sin(x * k * 2.3 - t * sp * 1.4) * amp * 0.35 + Math.sin(x * k * 0.45 + t * sp * 0.6) * amp * 0.6;
  // mehrere Wellenschichten vom Horizont nach vorn, vorne dunkler und höher
  function sea(g, w, h, t, hor, c1, c2, amp, foam) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), y0 = lerp(hor, h * 1.02, Math.pow(f, 1.6)), a = amp * (0.25 + f), k = 0.012 / (0.4 + f), sp = 1.2 + f;
      g.fillStyle = mixCol(c1, c2, f); g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w + 10; x += 8) g.lineTo(x, y0 + wave(x + i * 300, t, a, k, sp));
      g.lineTo(w, h); g.closePath(); g.fill();
      if (foam) {   // Schaumkronen auf den Kämmen
        g.strokeStyle = `rgba(230,245,250,${0.25 + f * 0.35})`; g.lineWidth = 1 + f * 2; g.beginPath();
        for (let x = 0; x <= w; x += 8) { const y = y0 + wave(x + i * 300, t, a, k, sp), dy = wave(x + 8 + i * 300, t, a, k, sp) - wave(x + i * 300, t, a, k, sp); if (dy > a * 0.08) { g.moveTo(x, y); g.lineTo(x + 8, y + dy); } }
        g.stroke();
      }
    }
  }
  function rain(g, w, h, t, a) {
    g.strokeStyle = `rgba(200,215,230,${a})`; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < 260; i++) { const x = ((i * 97.3 + t * 900) % (w + 200)) - 100, y = ((i * 53.7 + t * 1400) % (h + 100)) - 50; g.moveTo(x, y); g.lineTo(x - 10, y + 26); }
    g.stroke();
  }
  function bolt(g, x, h, seed) {
    let r = seed; const R = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    g.strokeStyle = '#f4f8ff'; g.lineWidth = 3; g.shadowColor = '#bcd6ff'; g.shadowBlur = 18; g.beginPath(); g.moveTo(x, 0);
    let y = 0, cx = x; while (y < h * 0.55) { y += 20 + R() * 30; cx += (R() - 0.5) * 50; g.lineTo(cx, y); }
    g.stroke(); g.shadowBlur = 0;
  }
  // Segelboot von der Seite; br = wie weit es zerbrochen ist (0 heil … 1 auseinander)
  function boat(g, x, y, ang, s, br = 0) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    for (const [side, dx] of [[-1, -br * 40], [1, br * 46]]) {   // zwei Rumpfhälften, die beim Zerbrechen auseinanderdriften
      g.save(); g.translate(dx, br * 18 * (side > 0 ? 1 : 0.6)); g.rotate(br * 0.5 * side);
      g.fillStyle = '#5a3c26'; g.beginPath();
      if (side < 0) { g.moveTo(-70, -10); g.quadraticCurveTo(-62, 18, -30, 20); g.lineTo(br ? 4 : 0, 20); g.lineTo(br ? -6 : 0, -10); }
      else { g.moveTo(0, -10); g.lineTo(br ? 8 : 0, 20); g.lineTo(42, 20); g.quadraticCurveTo(70, 14, 84, -14); }
      g.closePath(); g.fill();
      g.fillStyle = '#2f5a7a'; g.fillRect(side < 0 ? -66 : 0, -8, side < 0 ? 66 : 80, 4);   // Zierstreifen
      g.restore();
    }
    // Mast und Segel; beim Zerbrechen knickt der Mast um
    g.save(); g.translate(8 - br * 30, -10); g.rotate(-br * 1.25);
    g.fillStyle = '#7a5434'; g.fillRect(-2.5, -120, 5, 120);
    if (br < 0.6) { g.globalAlpha = 1 - br; g.fillStyle = '#eee6d0'; g.beginPath(); g.moveTo(-3, -112); g.quadraticCurveTo(-46, -64, -60, -8); g.lineTo(-3, -12); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(4, -106); g.lineTo(70, -12); g.lineTo(4, -14); g.closePath(); g.fillStyle = '#f6f0de'; g.fill(); }
    g.restore();
    g.restore();
  }
  // Floß aus Planken, auf Wunsch mit Fiete obendrauf (liegend)
  function raft(g, x, y, ang, s, withHero, look) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#8a6440' : '#9a7450'; g.fillRect(-46, -14 + i * 6, 92, 5.5); }
    g.fillStyle = '#5b4029'; g.fillRect(-36, -16, 6, 34); g.fillRect(28, -16, 6, 34);
    if (withHero) { g.save(); g.translate(-2, -8); g.rotate(-Math.PI / 2); ART.human(g, 0, 26, 0.9, look, 0, false, 1, 0, 'stand'); g.restore(); }
    g.restore();
  }
  function island(g, x, y, s) {   // kahle Insel als Silhouette am Horizont
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#d9c08a'; g.beginPath(); g.ellipse(0, 0, 210, 16, 0, 0, TAU); g.fill();
    g.fillStyle = '#8a6a48'; g.beginPath(); g.moveTo(-170, 0); g.quadraticCurveTo(-90, -30, -40, -70); g.lineTo(0, -96); g.lineTo(30, -74); g.quadraticCurveTo(100, -30, 170, 0); g.closePath(); g.fill();
    g.fillStyle = '#9a9488'; g.beginPath(); g.moveTo(-26, -78); g.lineTo(0, -96); g.lineTo(22, -80); g.lineTo(6, -70); g.closePath(); g.fill();
    g.strokeStyle = '#7fb7c9'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, -88); g.quadraticCurveTo(-6, -40, 14, 0); g.stroke();
    g.restore();
  }
  function gull(g, x, y, s, t) { const f = Math.sin(t * 6) * 4; g.strokeStyle = '#3a3a40'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10 * s, y + f * s * 0.3); g.quadraticCurveTo(x - 4 * s, y - 6 * s - f * s * 0.3, x, y); g.quadraticCurveTo(x + 4 * s, y - 6 * s - f * s * 0.3, x + 10 * s, y + f * s * 0.3); g.stroke(); }

  function frame(g, w, h, t) {
    const look = ART.LOOKS.castaway, hor = h * 0.42;
    if (t < 10.4) {   // Nacht und Sturm
      const flash = (t > 4.6 && t < 4.75) || (t > 6.9 && t < 7.15) || (t > 7.35 && t < 7.45);
      sky(g, w, h, flash ? '#c7d4ea' : '#0c1424', flash ? '#8090a8' : '#263447');
      if (flash && t > 6.9) bolt(g, w * 0.62, h, 7);
      if (flash && t < 5) bolt(g, w * 0.2, h, 3);
      const amp = 18 + clamp((t - 2) / 4) * 26 + (t > 6.6 && t < 8 ? 40 * Math.sin((t - 6.6) / 1.4 * Math.PI) : 0);
      sea(g, w, h, t, hor, '#22384a', '#0a1622', amp * (h / 700), false);
      const bx = w * 0.5 + Math.sin(t * 0.7) * w * 0.05, by = hor + h * 0.16 + wave(bx, t, amp * 0.9 * (h / 700), 0.012, 1.8);
      const br = ease(clamp((t - 7.1) / 2)), s = Math.min(w, h) / 420;
      boat(g, bx, by, Math.sin(t * 1.9) * (0.18 + amp / 300) + br * 0.3, s, br);
      if (br > 0.5) raft(g, bx - 30 * s, by + 30 * s, Math.sin(t * 2.2) * 0.2, s * 0.8, true, look);
      sea(g, w, h, t + 3, h * 0.78, '#1a2e3e', '#07111a', amp * 0.8 * (h / 700), true);
      rain(g, w, h, t, 0.45);
      if (flash) { g.fillStyle = 'rgba(230,240,255,.25)'; g.fillRect(0, 0, w, h); }
      if (t > 9.6) { g.fillStyle = `rgba(0,0,0,${clamp((t - 9.6) / 0.8)})`; g.fillRect(0, 0, w, h); }
    } else if (t < 15.4) {   // Morgendämmerung, ruhige See, die Insel taucht auf
      const f = clamp((t - 10.4) / 5);
      sky(g, w, h, mixCol('#3a4f7a', '#8fc3e0', f), mixCol('#e89a6a', '#f6dfb0', f));
      g.fillStyle = `rgba(255,236,190,${0.9 - f * 0.3})`; g.beginPath(); g.arc(w * 0.78, hor - 10 - f * 40, Math.min(w, h) * 0.06, 0, TAU); g.fill();
      island(g, w * 0.66, hor + 2, Math.min(w, h) / 800 * (0.8 + f * 0.5));
      sea(g, w, h, t, hor, '#5a8fa8', '#1f4a62', 6 * (h / 700), false);
      for (let i = 0; i < 3; i++) gull(g, w * (0.3 + i * 0.07) + t * 12, hor - 80 - i * 18 + Math.sin(t + i) * 6, 1.2, t + i);
      const rx = lerp(w * 0.12, w * 0.4, ease(f)), ry = hor + h * 0.3 + wave(rx, t, 5, 0.012, 1.2);
      raft(g, rx, ry, Math.sin(t * 1.3) * 0.06, Math.min(w, h) / 380, true, look);
      if (t < 11) { g.fillStyle = `rgba(0,0,0,${1 - clamp((t - 10.4) / 0.6)})`; g.fillRect(0, 0, w, h); }
      if (t > 14.8) { g.fillStyle = `rgba(255,250,235,${clamp((t - 14.8) / 0.6)})`; g.fillRect(0, 0, w, h); }
    } else {   // am Strand: das Floß wird angespült, Fiete steht auf
      sky(g, w, h, '#8fc8e6', '#e6f2ee');
      const shore = h * 0.48;
      g.fillStyle = '#3f8aa6'; g.fillRect(0, h * 0.3, w, shore - h * 0.3);
      g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 6; i++) g.fillRect(((i * 211 + t * 30) % (w + 100)) - 50, h * 0.33 + i * 12, 60, 2);
      const sg = g.createLinearGradient(0, shore, 0, h); sg.addColorStop(0, '#d9c08a'); sg.addColorStop(1, '#c6a670'); g.fillStyle = sg; g.fillRect(0, shore, w, h - shore);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,95,60,.25)'; g.fillRect((i * 137) % w, shore + 20 + (i * 71) % (h - shore), 3, 2); }
      const sw = Math.sin(t * 1.4) * 0.5 + 0.5, wy = shore + 12 + sw * 26;   // Brandung schwappt hin und her
      g.fillStyle = 'rgba(80,150,170,.55)'; g.beginPath(); g.moveTo(0, shore); for (let x = 0; x <= w; x += 10) g.lineTo(x, wy + Math.sin(x * 0.02 + t) * 6); g.lineTo(w, shore); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 10) g.lineTo(x, wy + Math.sin(x * 0.02 + t) * 6); g.stroke();
      const f = ease(clamp((t - 15.4) / 2.4)), s = Math.min(w, h) / 260;
      const rx = lerp(w * 0.25, w * 0.42, f), ry = lerp(shore + 10, shore + h * 0.2, f);
      const up = clamp((t - 18.2) / 1.2);
      raft(g, rx, ry, Math.sin(t * 1.3) * 0.05 * (1 - f), s * 0.9, up < 0.05, look);
      if (up >= 0.05) {   // Fiete rappelt sich auf und schaut sich um
        g.save(); const hx = rx + s * 70, hy = ry + s * 24; g.translate(hx, hy); g.rotate((1 - ease(up)) * -1.2);
        ART.human(g, 0, 0, s * 1.15, look, t > 19.6 ? t : 0, false, t > 19.6 ? -1 : 1, 0, 'stand'); g.restore();
      }
      for (let i = 0; i < 4; i++) { const px = w * (0.62 + i * 0.08), py = shore + h * (0.08 + (i % 2) * 0.12); g.fillStyle = '#8a7a66'; g.beginPath(); g.ellipse(px, py, 14 + i * 3, 7 + i, 0, 0, TAU); g.fill(); }   // ein paar Steine, sonst nichts: kahl
      if (t < 16) { g.fillStyle = `rgba(255,250,235,${1 - clamp((t - 15.4) / 0.6)})`; g.fillRect(0, 0, w, h); }
      if (t > END - 1.2) { g.fillStyle = `rgba(0,0,0,${clamp((t - (END - 1.2)) / 1.2) * 0.6})`; g.fillRect(0, 0, w, h); }
    }
  }

  function play(done) {
    if (running) return;
    running = true;
    const box = document.createElement('div'); box.id = 'intro';
    box.innerHTML = '<canvas aria-label="Einführungsfilm: Fiete strandet auf der Insel"></canvas><p class="cap" aria-live="polite"></p><button class="skip">Überspringen ›</button>';
    document.body.appendChild(box);
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), cap = box.querySelector('.cap');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = performance.now(), raf = 0, shown = '';
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const finish = () => {
      if (!running) return; running = false; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', key);
      box.classList.add('out'); setTimeout(() => box.remove(), 500); done && done();
    };
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter') finish(); };
    addEventListener('keydown', key);
    box.querySelector('.skip').onclick = finish;
    const step = now => {
      const t = (now - t0) / 1000 * (reduce ? 2 : 1);
      if (t >= END) return finish();
      frame(g, innerWidth, innerHeight, t);
      const c = CAPS.find(([a, b]) => t >= a && t < b), txt = c ? c[2] : '';
      if (txt !== shown) { shown = txt; cap.classList.remove('on'); if (txt) { cap.textContent = txt; void cap.offsetWidth; cap.classList.add('on'); } }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  return { play, get running() { return running; }, frame };
})();
