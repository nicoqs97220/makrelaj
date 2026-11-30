// Moteur de scène : dessin 2D en vue plongeante, déplacement, zoom, toucher.
(function () {
  const INK = '#2b2118';
  const SHADE = 'rgba(0,0,0,.16)';

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  window.MK_rng = mulberry32;

  // ---------- Primitives ----------
  function st(c, w) { c.lineWidth = w == null ? 1.6 : w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  function R(c, x, y, w, h, f, lw) { c.beginPath(); c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } if (lw !== 0) st(c, lw); }
  function RR(c, x, y, w, h, r, f, lw) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } if (lw !== 0) st(c, lw); }
  function C(c, x, y, r, f, lw) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); if (f) { c.fillStyle = f; c.fill(); } if (lw !== 0) st(c, lw); }
  function E(c, x, y, rx, ry, f, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); if (f) { c.fillStyle = f; c.fill(); } if (lw !== 0) st(c, lw); }
  function L(c, pts, w, col) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineWidth = w; c.strokeStyle = col || INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function poly(c, pts, f, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (lw !== 0) st(c, lw);
  }
  function text(c, s, x, y, size, col) {
    c.font = `bold ${size}px system-ui, sans-serif`; c.fillStyle = col || INK;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y);
  }

  // ---------- Sol ----------
  const G = {};
  G.fill = (c, o) => { c.fillStyle = o.fill; c.fillRect(o.x, o.y, o.w, o.h); };
  G.hill = (c, o) => {
    c.fillStyle = '#7fb85e'; c.fillRect(o.x, o.y, o.w, o.h);
    c.strokeStyle = 'rgba(40,80,30,.25)'; c.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      for (let x = o.x; x <= o.x + o.w; x += 40) {
        const y = o.y + 30 + k * 62 + Math.sin(x / 130 + k) * 14;
        if (x === o.x) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
  };
  G.grass = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#93c96c', 2);
    const r = mulberry32(o.x * 7 + o.y);
    c.strokeStyle = 'rgba(40,90,30,.35)'; c.lineWidth = 1.3; c.beginPath();
    const n = Math.floor(o.w * o.h / 1600);
    for (let i = 0; i < n; i++) {
      const x = o.x + r() * o.w, y = o.y + r() * o.h;
      c.moveTo(x - 3, y); c.lineTo(x - 1, y - 4); c.moveTo(x + 1, y); c.lineTo(x + 3, y - 4);
    }
    c.stroke();
  };
  G.plaza = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#ecdcb5', 2);
    c.strokeStyle = 'rgba(120,90,40,.15)'; c.lineWidth = 1; c.beginPath();
    for (let x = o.x + 30; x < o.x + o.w; x += 30) { c.moveTo(x, o.y); c.lineTo(x, o.y + o.h); }
    for (let y = o.y + 30; y < o.y + o.h; y += 30) { c.moveTo(o.x, y); c.lineTo(o.x + o.w, y); }
    c.stroke();
  };
  G.lot = (c, o) => R(c, o.x, o.y, o.w, o.h, '#eadcbf', 1.2);
  G.quay = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#bdb5a6', 0);
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; c.beginPath();
    for (let x = o.x + 40; x < o.x + o.w; x += 40) { c.moveTo(x, o.y); c.lineTo(x, o.y + o.h); }
    c.stroke();
    L(c, [o.x, o.y + o.h, o.x + o.w, o.y + o.h], 3);
    for (let x = o.x + 80; x < o.x + o.w; x += 160) C(c, x, o.y + o.h - 8, 4, '#444', 1);
  };
  G.sea = (c, o) => {
    c.fillStyle = o.color || '#3f93c9'; c.fillRect(o.x, o.y, o.w, o.h);
    const r = mulberry32(5);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = o.x + r() * o.w, y = o.y + 10 + r() * (o.h - 10);
      c.moveTo(x, y); c.quadraticCurveTo(x + 6, y - 4, x + 12, y); c.quadraticCurveTo(x + 18, y + 4, x + 24, y);
    }
    c.stroke();
  };
  G.road = (c, o) => {
    c.fillStyle = '#77716b'; c.fillRect(o.x, o.y, o.w, o.h);
    c.strokeStyle = '#f2e9d0'; c.lineWidth = 3; c.setLineDash([16, 14]); c.beginPath();
    if (o.dir === 'h') { c.moveTo(o.x, o.y + o.h / 2); c.lineTo(o.x + o.w, o.y + o.h / 2); }
    else { c.moveTo(o.x + o.w / 2, o.y); c.lineTo(o.x + o.w / 2, o.y + o.h); }
    c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.beginPath();
    if (o.dir === 'h') { c.moveTo(o.x, o.y); c.lineTo(o.x + o.w, o.y); c.moveTo(o.x, o.y + o.h); c.lineTo(o.x + o.w, o.y + o.h); }
    else { c.moveTo(o.x, o.y); c.lineTo(o.x, o.y + o.h); c.moveTo(o.x + o.w, o.y); c.lineTo(o.x + o.w, o.y + o.h); }
    c.stroke();
  };
  G.path = (c, o) => L(c, [o.x1, o.y1, o.x2, o.y2], o.w, o.color || '#e8d5a6');
  G.roadpath = (c, o) => {
    const p = o.pts;
    c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = o.w + 4; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
    c.lineWidth = o.w; c.strokeStyle = o.dirt ? (o.dirtColor || '#c9b48a') : (o.asphalt || '#77716b'); c.stroke();
    if (!o.dirt && o.w > 40) { c.setLineDash([16, 14]); c.lineWidth = 3; c.strokeStyle = '#f2e9d0'; c.stroke(); c.setLineDash([]); }
  };
  G.cliff = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#9c7b5b', 0);
    const r = mulberry32(o.x + o.y); c.strokeStyle = 'rgba(60,35,20,.35)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < o.w * o.h / 1400; i++) { const x = o.x + r() * o.w, y = o.y + r() * o.h; c.moveTo(x, y); c.lineTo(x + 10 + r() * 14, y + 2 - r() * 4); } c.stroke();
  };
  G.beach = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, o.black ? '#6f6a66' : (o.sand || '#f3e2b3'), 0);
    const r = mulberry32(o.y); c.fillStyle = o.black ? 'rgba(0,0,0,.18)' : 'rgba(160,120,60,.25)';
    for (let i = 0; i < o.w * o.h / 900; i++) c.fillRect(o.x + r() * o.w, o.y + r() * o.h, 2, 2);
  };
  G.river = (c, o) => {
    c.beginPath(); c.moveTo(o.pts[0], o.pts[1]);
    for (let i = 2; i < o.pts.length; i += 2) c.lineTo(o.pts[i], o.pts[i + 1]);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = o.w + 6; c.strokeStyle = '#8a7a5c'; c.stroke();
    c.lineWidth = o.w; c.strokeStyle = '#4fa3d6'; c.stroke();
    c.setLineDash([10, 18]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke(); c.setLineDash([]);
  };
  G.field = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, o.kind === 'banane' ? '#9fcf6b' : '#c9d97a', 1.5);
    const r = mulberry32(o.x + o.y * 3);
    for (let y = o.y + 14; y < o.y + o.h - 6; y += 18) for (let x = o.x + 10 + (y % 36 ? 9 : 0); x < o.x + o.w - 8; x += 18) {
      if (o.kind === 'banane') { c.save(); c.translate(x, y); for (let k = 0; k < 5; k++) { c.rotate(1.25); E(c, 5, 0, 6, 2, '#3f8f3a', 0.6); } c.restore(); }
      else { L(c, [x, y + 4, x - 2 + r() * 4, y - 8], 1.4, '#6a8f2a'); L(c, [x + 3, y + 4, x + 4 + r() * 3, y - 6], 1.4, '#7ea33a'); }
    }
  };
  G.forest = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#4e8f3e', 0);
    const r = mulberry32(o.x * 5 + o.y);
    for (let i = 0; i < o.w * o.h / 700; i++) C(c, o.x + r() * o.w, o.y + r() * o.h, 9 + r() * 8, r() < 0.5 ? '#3f7f34' : '#5aa046', 1);
  };
  G.mangrove = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#6fa7a0', 0);
    const r = mulberry32(o.x + 7 * o.y);
    for (let i = 0; i < o.w * o.h / 900; i++) {
      const x = o.x + r() * o.w, y = o.y + r() * o.h;
      L(c, [x - 6, y + 6, x, y - 2, x + 6, y + 6], 1.2, '#5a3d24'); C(c, x, y - 6, 8, '#3f7a3a', 1);
    }
  };
  G.volcano = (c, o) => {
    poly(c, [o.x - o.w / 2, o.y + o.h, o.x - o.w * 0.12, o.y + 8, o.x + o.w * 0.1, o.y, o.x + o.w / 2, o.y + o.h], '#6f8f5a', 2);
    poly(c, [o.x - o.w * 0.12, o.y + 8, o.x - o.w * 0.06, o.y + 30, o.x + o.w * 0.04, o.y + 22, o.x + o.w * 0.1, o.y], '#8a8276', 1.5);
    c.strokeStyle = 'rgba(40,60,30,.35)'; c.lineWidth = 2; c.beginPath();
    for (let k = -3; k <= 3; k++) { c.moveTo(o.x + k * o.w * 0.03, o.y + 30); c.lineTo(o.x + k * o.w * 0.11, o.y + o.h); } c.stroke();
    E(c, o.x - 30, o.y - 18, 60, 16, 'rgba(255,255,255,.85)', 0); E(c, o.x + 40, o.y - 10, 50, 13, 'rgba(255,255,255,.8)', 0);
  };
  G.pier = (c, o) => {
    R(c, o.x, o.y, o.w, o.h, '#b0875a', 1.5);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath();
    for (let y = o.y + 8; y < o.y + o.h; y += 8) { c.moveTo(o.x, y); c.lineTo(o.x + o.w, y); } c.stroke();
  };
  G.pond = (c, o) => {
    E(c, o.x, o.y, o.rx + 10, o.ry + 8, '#8a7a5c', 0);
    E(c, o.x, o.y, o.rx, o.ry, '#4fa3d6', 1.5);
    E(c, o.x - o.rx * 0.3, o.y - o.ry * 0.3, o.rx * 0.35, o.ry * 0.18, 'rgba(255,255,255,.55)', 0);
    const r = mulberry32(o.x); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; C(c, o.x + Math.cos(a) * (o.rx + 8), o.y + Math.sin(a) * (o.ry + 6), 5 + r() * 4, '#9c958a', 1); }
  };
  G.islet = (c, o) => {
    E(c, o.x, o.y, o.r * 1.15, o.r * 0.8, '#f3e2b3', 1.5);
    E(c, o.x, o.y - 4, o.r * 0.85, o.r * 0.55, '#6faf55', 1.2);
  };

  // ---------- Objets ----------
  const O = {};

  O.building = (c, o) => {
    const rh = o.d - o.h, x = o.x, y = o.y, w = o.w;
    c.fillStyle = SHADE; c.fillRect(x + 5, y + 5, w, o.d);
    R(c, x, y + rh, w, o.h, o.wall, 1.6);
    const floors = o.h >= 50 ? 2 : 1, fh = o.h / floors;
    const n = Math.max(1, Math.round(w / 36));
    const di = Math.min(n - 1, Math.floor(n * (o.doorAt || 0.5)));
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < n; i++) {
        if (f === floors - 1 && i === di) continue;
        const cx = x + (i + 0.5) * w / n, wy = y + rh + 5 + f * fh, wh = Math.min(14, fh - 11);
        R(c, cx - 6, wy, 12, wh, o.shut, 1);
        c.beginPath(); c.moveTo(cx, wy); c.lineTo(cx, wy + wh); st(c, 0.8);
      }
    }
    const dx = x + (di + 0.5) * w / n, dh = Math.min(20, fh - 3);
    R(c, dx - 7, y + o.d - dh, 14, dh, '#7a4b2a', 1.2);
    if (o.style === 'stilts') { // maison sur pilotis (Guyane)
      R(c, x, y + o.d - 10, w, 10, '#3a2c1e', 0);
      for (let k = 0; k < 5; k++) L(c, [x + 4 + k * (w - 8) / 4, y + o.d - 10, x + 4 + k * (w - 8) / 4, y + o.d + 1], 2.4, '#8b5a2b');
      L(c, [dx + 9, y + o.d - 10, dx + 16, y + o.d + 1], 1.6, '#8b5a2b');
    }
    if (o.style === 'colonial' && o.h >= 34) { // balcon filant en fer forgé (Pointe-à-Pitre, Saint-Denis…)
      const by = y + rh + o.h * 0.5; R(c, x - 3, by, w + 6, 3, '#3a3a3a', 0.8);
      c.beginPath(); for (let k = x - 2; k <= x + w + 2; k += 4) { c.moveTo(k, by); c.lineTo(k, by - 8); } c.lineWidth = 0.7; c.strokeStyle = '#222'; c.stroke();
      L(c, [x - 3, by - 8, x + w + 3, by - 8], 1.2, '#222');
    }
    if (o.style === 'lambrequin') { // varangue à colonnes blanches (case créole)
      R(c, x + 2, y + o.d - o.h * 0.55, w - 4, 3, '#ffffff', 0.6);
      for (let k = 0; k <= 4; k++) L(c, [x + 4 + k * (w - 8) / 4, y + rh + 2, x + 4 + k * (w - 8) / 4, y + o.d], 1.8, '#ffffff');
    }
    if (o.style === 'cube') { // toit-terrasse en béton (Mayotte)
      R(c, x - 1, y, w + 2, rh + 1, o.roof, 1.8); R(c, x + 3, y + 3, w - 6, rh - 5, null, 0.7);
      if (o.tank) C(c, x + w - 11, y + rh / 2, 5, '#222222', 1);
      if (o.rebar) for (let k = x + 6; k < x + w - 4; k += 12) L(c, [k, y + 2, k, y - 6], 1, '#6d6d6d');
    } else {
      // toit en tôle
      R(c, x - 3, y, w + 6, rh + 1, o.roof, 1.8);
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath();
      for (let k = x + 7; k < x + w; k += 9) { c.moveTo(k, y + 2); c.lineTo(k, y + rh - 1); }
      c.stroke();
      c.beginPath(); c.moveTo(x - 3, y + rh / 2); c.lineTo(x + w + 3, y + rh / 2); st(c, 1.2);
      if (o.style === 'lambrequin') { // dentelle de bois sous le toit
        c.fillStyle = '#ffffff';
        for (let k = x - 2; k < x + w + 2; k += 6) { c.beginPath(); c.arc(k + 3, y + rh + 1, 2.6, 0, Math.PI); c.fill(); }
      }
    }
    if (o.label) {
      c.font = 'bold 10px system-ui, sans-serif';
      const tw = c.measureText(o.label).width + 10, sx = x + w / 2 - tw / 2, sy = y + rh + 2;
      RR(c, sx, sy, tw, 14, 3, o.signColor || '#fdf3e1', 1.2);
      text(c, o.label, x + w / 2, sy + 7.5, 10);
    }
  };

  O.church = (c, o) => {
    O.building(c, o);
    const cx = o.x + o.w / 2, rh = o.d - o.h, ty = o.y + rh - 70, th = o.h + 70;
    c.fillStyle = SHADE; c.fillRect(cx - 24 + 6, ty + 6, 48, th);
    R(c, cx - 24, ty, 48, th, '#fff7e8', 1.8);
    C(c, cx, ty + 28, 9, '#7fb7d9', 1.4);
    c.beginPath(); c.moveTo(cx - 9, o.y + o.d); c.lineTo(cx - 9, o.y + o.d - 22);
    c.arc(cx, o.y + o.d - 22, 9, Math.PI, 0); c.lineTo(cx + 9, o.y + o.d); c.closePath();
    c.fillStyle = '#7a4b2a'; c.fill(); st(c, 1.4);
    poly(c, [cx - 28, ty, cx, ty - 42, cx + 28, ty], '#8a8f96', 1.8);
    L(c, [cx, ty - 42, cx, ty - 60], 2.5); L(c, [cx - 7, ty - 53, cx + 7, ty - 53], 2.5);
  };

  O.railing = (c, o) => {
    c.fillStyle = SHADE; c.fillRect(o.x, o.y, o.w, 4);
    R(c, o.x, o.y - 2, o.w, 4, '#ffffff', 1);
    c.beginPath(); for (let x = o.x + 3; x < o.x + o.w; x += 6) { c.moveTo(x, o.y - 14); c.lineTo(x, o.y - 2); }
    st(c, 1);
    L(c, [o.x, o.y - 14, o.x + o.w, o.y - 14], 2.4);
  };

  O.tree = (c, o) => {
    const r = o.r;
    E(c, o.x + r * 0.3, o.y + 2, r * 0.9, r * 0.35, SHADE, 0);
    if (o.kind === 'palm') {
      const tx = o.x + r * 0.2, ty = o.y - r * 2;
      c.beginPath(); c.moveTo(o.x, o.y); c.quadraticCurveTo(o.x + r * 0.5, o.y - r, tx, ty);
      c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#9b6a3c'; c.stroke();
      for (let k = 0; k < 7; k++) {
        c.save(); c.translate(tx, ty); c.rotate(k / 7 * 6.283 + 0.3);
        E(c, r * 0.55, 0, r * 0.6, r * 0.16, '#3e9142', 1.2); c.restore();
      }
      C(c, tx, ty, 3, '#6b4423', 1);
    } else if (o.kind === 'tamarin') { // tamarin des hauts (Réunion) : large couronne plate
      L(c, [o.x, o.y, o.x - 3, o.y - r * 1.1], 4, '#5a3a22');
      E(c, o.x - 2, o.y - r * 1.3, r * 1.3, r * 0.55, '#2f6b35', 1.5); E(c, o.x + r * 0.3, o.y - r * 1.5, r * 0.8, r * 0.35, '#3f7f3f', 1.2);
    } else if (o.kind === 'filao') { // filao : arbre fin et pointu
      L(c, [o.x, o.y, o.x, o.y - r * 2.4], 2.5, '#5a3a22');
      poly(c, [o.x - r * 0.55, o.y - r * 0.6, o.x, o.y - r * 2.6, o.x + r * 0.55, o.y - r * 0.6], '#4b6b3a', 1.3);
    } else if (o.kind === 'fougere') { // fougère arborescente
      L(c, [o.x, o.y, o.x + 2, o.y - r * 1.8], 3, '#4a3426');
      for (let k = 0; k < 8; k++) { c.save(); c.translate(o.x + 2, o.y - r * 1.8); c.rotate(k / 8 * 6.283); E(c, r * 0.5, 0, r * 0.55, r * 0.13, '#6abf4b', 1); c.restore(); }
    } else if (o.kind === 'baobab') { // baobab (Mayotte)
      poly(c, [o.x - r * 0.45, o.y, o.x - r * 0.35, o.y - r * 1.3, o.x + r * 0.35, o.y - r * 1.3, o.x + r * 0.45, o.y], '#9c8a7a', 1.6);
      L(c, [o.x - r * 0.2, o.y - r * 1.3, o.x - r * 0.8, o.y - r * 1.8], 2.5, '#9c8a7a'); L(c, [o.x + r * 0.2, o.y - r * 1.3, o.x + r * 0.8, o.y - r * 1.9], 2.5, '#9c8a7a'); L(c, [o.x, o.y - r * 1.3, o.x + 2, o.y - r * 2], 2.5, '#9c8a7a');
      C(c, o.x - r * 0.8, o.y - r * 1.9, r * 0.32, '#6a9a4a', 1); C(c, o.x + r * 0.8, o.y - r * 2, r * 0.3, '#6a9a4a', 1); C(c, o.x + 2, o.y - r * 2.15, r * 0.3, '#6a9a4a', 1);
    } else if (o.kind === 'fromager') { // fromager géant (Guyane)
      poly(c, [o.x - r * 0.6, o.y, o.x - r * 0.2, o.y - r * 0.4, o.x - r * 0.15, o.y - r * 1.2, o.x + r * 0.15, o.y - r * 1.2, o.x + r * 0.2, o.y - r * 0.4, o.x + r * 0.6, o.y], '#8f8070', 1.4);
      for (const [dx, dy, rr] of [[-0.7, 1.6, 0.6], [0.7, 1.6, 0.6], [0, 1.9, 0.75], [-0.3, 1.4, 0.5], [0.35, 1.45, 0.5]]) C(c, o.x + dx * r, o.y - dy * r, rr * r, '#2f6b35', 1.4);
    } else if (o.kind === 'hollow') {
      poly(c, [o.x - 9, o.y, o.x - 6, o.y - r * 1.1, o.x + 6, o.y - r * 1.1, o.x + 9, o.y], '#7a4f2c', 1.5);
      E(c, o.x, o.y - r * 0.45, 3.5, 5.5, '#2a1a0e', 0.8);
      C(c, o.x - r * 0.4, o.y - r * 1.35, r * 0.7, '#3f8f3a', 1.5); C(c, o.x + r * 0.45, o.y - r * 1.4, r * 0.65, '#3f8f3a', 1.5); C(c, o.x, o.y - r * 1.85, r * 0.75, '#3f8f3a', 1.5);
      if (o.bag) { E(c, o.x + 1, o.y - r * 0.42, 3, 3.4, '#a0703f', 0.8); text(c, '€', o.x + 1, o.y - r * 0.4, 4, '#f4c430'); }
    } else {
      R(c, o.x - 2.5, o.y - r * 0.9, 5, r * 0.9, '#8a5a32', 1.2);
      const col = o.color || '#4f9a44';
      C(c, o.x - r * 0.35, o.y - r * 1.2, r * 0.65, col, 1.5);
      C(c, o.x + r * 0.35, o.y - r * 1.25, r * 0.6, col, 1.5);
      C(c, o.x, o.y - r * 1.6, r * 0.7, col, 1.5);
    }
  };

  O.stall = (c, o) => {
    const x = o.x - o.w / 2;
    c.fillStyle = SHADE; c.fillRect(x + 4, o.y - 20, o.w, 22);
    R(c, x, o.y - 22, o.w, 15, '#c99a5e', 1.5);
    R(c, x, o.y - 7, o.w, 7, o.cloth, 1.5);
    const r = mulberry32(Math.round(o.x * 3 + o.y));
    const n = o.empty ? 5 : 11, xmax = o.empty ? o.w * 0.55 : o.w - 12;
    for (let i = 0; i < n; i++) C(c, x + 6 + r() * xmax, o.y - 18 + r() * 8, 3.2, o.fruits[i % o.fruits.length], 0.8);
    if (o.empty) RR(c, x + o.w * 0.62, o.y - 20, o.w * 0.32, 11, 2, '#ffffff', 1); // napperon vide : le gâteau était là
  };

  O.parasol = (c, o) => {
    E(c, o.x + 8, o.y + 22, o.r * 0.9, o.r * 0.4, SHADE, 0);
    for (let k = 0; k < 8; k++) {
      c.beginPath(); c.moveTo(o.x, o.y);
      c.arc(o.x, o.y, o.r, k / 8 * 6.283, (k + 1) / 8 * 6.283); c.closePath();
      c.fillStyle = k % 2 ? '#ffffff' : o.color; c.fill();
    }
    C(c, o.x, o.y, o.r, null, 1.6); C(c, o.x, o.y, 2.5, INK, 0);
  };

  O.cart = (c, o) => {
    C(c, o.x - 16, o.y, 6, '#5a3a22', 1.4); C(c, o.x + 16, o.y, 6, '#5a3a22', 1.4);
    R(c, o.x - 26, o.y - 20, 52, 16, '#a0703f', 1.6);
    const r = mulberry32(11);
    for (let i = 0; i < 9; i++) C(c, o.x - 18 + r() * 36, o.y - 22 - r() * 7, 4.2, '#5b8c2a', 1);
    L(c, [o.x + 26, o.y - 12, o.x + 40, o.y - 8], 2.5);
  };

  O.car = (c, o) => {
    c.save(); c.translate(o.x, o.y);
    if (o.dir === 'v') c.rotate(Math.PI / 2);
    if (o.flip) c.scale(-1, 1);
    c.fillStyle = SHADE; c.fillRect(-24, -9, 54, 24);
    L(c, [-20, -13, -13, -13], 3.5); L(c, [13, -13, 20, -13], 3.5);
    L(c, [-20, 13, -13, 13], 3.5); L(c, [13, 13, 20, 13], 3.5);
    if (o.tarp) {
      c.beginPath(); c.moveTo(-30, -14); c.quadraticCurveTo(0, -20, 30, -14); c.lineTo(31, 14); c.quadraticCurveTo(0, 18, -31, 14); c.closePath();
      c.fillStyle = '#7c8a6e'; c.fill(); st(c, 1.6);
      for (let k = -20; k <= 20; k += 10) L(c, [k, -15, k + 3, 15], 1, 'rgba(0,0,0,.25)');
      R(c, 27, -4, 4, 8, '#f4c430', 0.8); // un bout de carrosserie jaune dépasse
      c.restore(); return;
    }
    if (o.vintage) {
      RR(c, -27, -12, 54, 24, 11, o.color, 1.6);
      RR(c, -10, -9, 18, 18, 7, '#ffffff', 1.2);
      R(c, 22, -10, 3, 20, '#cfd8dc', 0.8); R(c, -25, -10, 3, 20, '#cfd8dc', 0.8);
      R(c, 10, -8, 5, 16, '#bfe3f2', 1);
    } else {
      RR(c, -27, -12, 54, 24, 6, o.color, 1.6);
      RR(c, -11, -10, 22, 20, 4, o.roofColor || 'rgba(0,0,0,.15)', 1.2);
      R(c, 11, -9, 6, 18, '#bfe3f2', 1); R(c, -16, -9, 5, 18, '#bfe3f2', 1);
    }
    if (o.police) { R(c, -27, -2, 54, 4, '#1d4ed8', 0); R(c, -4, -9, 4, 18, '#1d4ed8', 0.8); R(c, 0, -9, 4, 18, '#d62828', 0.8); }
    if (o.trunkOpen) { R(c, -27, -10, 7, 20, '#3a2a20', 1); R(c, -41, -13, 13, 26, o.color, 1.6); }
    c.restore();
  };

  O.boat = (c, o) => {
    c.save(); c.translate(o.x, o.y); if (o.flip) c.scale(-1, 1);
    const hull = () => {
      c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-20, -12, 0, -12); c.lineTo(30, -12);
      c.quadraticCurveTo(40, -6, 44, 0); c.quadraticCurveTo(40, 6, 30, 12); c.lineTo(0, 12);
      c.quadraticCurveTo(-20, 12, -34, 0); c.closePath();
    };
    hull(); c.fillStyle = o.color; c.fill(); st(c, 1.8);
    c.save(); c.scale(0.78, 0.6); hull(); c.fillStyle = '#f3e6c8'; c.fill(); st(c, 1.2); c.restore();
    L(c, [-8, -7, -8, 7], 2); L(c, [12, -7, 12, 7], 2);
    c.restore();
  };

  O.kiosk = (c, o) => {
    E(c, o.x + 8, o.y + 6, o.r, o.r * 0.45, SHADE, 0);
    E(c, o.x, o.y, o.r, o.r * 0.45, '#e6d6b8', 1.6);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; L(c, [o.x + Math.cos(a) * o.r * 0.8, o.y + Math.sin(a) * o.r * 0.36, o.x + Math.cos(a) * o.r * 0.8, o.y - 36 + Math.sin(a) * o.r * 0.36], 2.2); }
    const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39; pts.push(o.x + Math.cos(a) * o.r * 1.05, o.y - 40 + Math.sin(a) * o.r * 0.5); }
    poly(c, pts, '#d62828', 1.8);
    for (let k = 0; k < 8; k += 2) L(c, [pts[k], pts[k + 1], o.x, o.y - 46], 1, 'rgba(0,0,0,.35)');
    C(c, o.x, o.y - 46, 4, '#f4c430', 1.2);
  };

  O.table = (c, o) => {
    const x = o.x - o.w / 2;
    c.fillStyle = SHADE; c.fillRect(x + 5, o.y - 16, o.w, 22);
    R(c, x, o.y - 20, o.w, 16, '#ffffff', 1.5);
    R(c, x, o.y - 4, o.w, 9, '#d62828', 1.5);
    c.strokeStyle = '#f4c430'; c.lineWidth = 2; c.beginPath();
    for (let k = x + 8; k < x + o.w; k += 12) { c.moveTo(k, o.y - 4); c.lineTo(k, o.y + 5); } c.stroke();
    for (let k = 0; k < 4; k++) C(c, x + 14 + k * (o.w - 28) / 3, o.y - 12, 4, '#f6f0e4', 1);
  };

  O.banner = (c, o) => {
    L(c, [o.x1, o.y, o.x1, o.y - 62], 3); L(c, [o.x2, o.y, o.x2, o.y - 62], 3);
    c.beginPath(); c.moveTo(o.x1, o.y - 58); c.quadraticCurveTo((o.x1 + o.x2) / 2, o.y - 48, o.x2, o.y - 58); st(c, 1.2);
    const cols = ['#d62828', '#f4c430', '#2a9d8f', '#3d6fa8'];
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9, x = o.x1 + (o.x2 - o.x1) * t, y = o.y - 58 + 20 * t * (1 - t);
      poly(c, [x - 4, y, x + 4, y, x, y + 8], cols[i % 4], 0.8);
    }
    c.font = 'bold 11px system-ui, sans-serif';
    const tw = c.measureText(o.text).width + 14, cx = (o.x1 + o.x2) / 2;
    RR(c, cx - tw / 2, o.y - 40, tw, 17, 4, '#fdf3e1', 1.4);
    text(c, o.text, cx, o.y - 31, 11, '#d62828');
  };

  O.balloons = (c, o) => {
    const cols = ['#d62828', '#f4c430', '#2a9d8f'];
    [[-8, -52], [6, -60], [12, -46]].forEach((p, i) => {
      c.beginPath(); c.moveTo(o.x, o.y); c.quadraticCurveTo(o.x + p[0] * 0.3, o.y - 20, o.x + p[0], o.y + p[1] + 9); st(c, 0.8);
      E(c, o.x + p[0], o.y + p[1], 6.5, 8.5, cols[i], 1.3);
    });
  };

  O.bubble = (c, o) => {
    const fs = o.big ? 9 : 7;
    c.font = `bold ${fs}px system-ui, sans-serif`;
    const tw = c.measureText(o.text).width + 12, bh = fs + 9;
    poly(c, [o.x - 5, o.y + bh / 2 - 2, o.x + 5, o.y + bh / 2 - 2, o.x - 4, o.y + bh / 2 + 9], o.big ? '#fff3c4' : '#ffffff', 1.3);
    RR(c, o.x - tw / 2, o.y - bh / 2, tw, bh, 8, o.big ? '#fff3c4' : '#ffffff', o.big ? 1.8 : 1.3);
    text(c, o.text, o.x, o.y + 0.5, fs, o.big ? '#d62828' : INK);
  };

  // Vrai fort militaire : remparts en étoile (bastions), créneaux, canons, tour ronde, porte, drapeau.
  O.fort = (c, o) => {
    const x = o.x, y = o.y, w = o.w, h = o.h, b = Math.min(w, h) * 0.22;
    const star = [x, y - b * 0.6, x + w * 0.5, y + b * 0.35, x + w, y - b * 0.6, x + w - b * 0.35, y + h * 0.5, x + w + b * 0.6, y + h,
      x + w * 0.5, y + h - b * 0.35, x - b * 0.6, y + h, x + b * 0.35, y + h * 0.5];
    c.save(); c.translate(7, 7); poly(c, star, 'rgba(0,0,0,.2)', 0); c.restore();
    poly(c, star, '#b8ab98', 2.4);
    const inset = star.map((v, i) => i % 2 === 0 ? x + w / 2 + (v - x - w / 2) * 0.8 : y + h / 2 + (v - y - h / 2) * 0.8);
    poly(c, inset, '#cdbfa8', 1.2);
    const inner = star.map((v, i) => i % 2 === 0 ? x + w / 2 + (v - x - w / 2) * 0.62 : y + h / 2 + (v - y - h / 2) * 0.62);
    poly(c, inner, '#9ccf72', 1.4);
    // créneaux sur le rempart
    c.fillStyle = '#8a7e6c';
    for (let i = 0; i < star.length; i += 2) {
      const ax = star[i], ay = star[i + 1], bx = star[(i + 2) % star.length], by = star[(i + 3) % star.length];
      for (let t = 0.1; t < 0.95; t += 0.14) c.fillRect(ax + (bx - ax) * t - 2.5, ay + (by - ay) * t - 2.5, 5, 5);
    }
    // canons sur les bastions
    [[x, y - b * 0.35], [x + w, y - b * 0.35], [x - b * 0.3, y + h - 4], [x + w + b * 0.3, y + h - 4]].forEach(([cx, cy], k) => {
      c.save(); c.translate(cx, cy); c.rotate([-2.3, -0.8, 2.4, 0.7][k]); RR(c, -3, -3, 16, 6, 3, '#2b2b2b', 1); c.restore();
    });
    // tour ronde (donjon) et bâtiment de garnison
    const tx = x + w * 0.62, ty = y + h * 0.42;
    E(c, tx + 4, ty + 6, 22, 9, 'rgba(0,0,0,.2)', 0);
    R(c, tx - 20, ty - 26, 40, 30, '#d9cdb6', 1.6); E(c, tx, ty + 4, 20, 7, '#d9cdb6', 1.6); E(c, tx, ty - 26, 20, 7, '#c2b59e', 1.6);
    for (let k = -16; k <= 16; k += 8) R(c, tx + k - 2, ty - 32, 4, 5, '#8a7e6c', 0.6);
    R(c, tx - 4, ty - 8, 8, 12, '#5a4128', 1);
    R(c, x + w * 0.16, y + h * 0.36, w * 0.28, h * 0.3, '#e8dcc4', 1.4); R(c, x + w * 0.16, y + h * 0.3, w * 0.28, h * 0.08, '#a0522d', 1.2);
    // porte du fort et drapeau
    const gx = x + w * 0.5, gy = y + h - b * 0.35;
    c.beginPath(); c.moveTo(gx - 9, gy + 2); c.lineTo(gx - 9, gy - 10); c.arc(gx, gy - 10, 9, Math.PI, 0); c.lineTo(gx + 9, gy + 2); c.closePath(); c.fillStyle = '#4a3420'; c.fill(); st(c, 1.4);
    L(c, [tx, ty - 33, tx, ty - 70], 2);
    R(c, tx, ty - 70, 8, 16, '#1d3d8f', 0); R(c, tx + 8, ty - 70, 8, 16, '#ffffff', 0); R(c, tx + 16, ty - 70, 8, 16, '#d62828', 0); R(c, tx, ty - 70, 24, 16, null, 1);
    if (o.label) sign(c, o.label, x + w / 2, y + h + 18);
  };

  // ---------- Lieux typiques des communes ----------
  function sign(c, s, x, y) {
    if (!s) return;
    c.font = 'bold 10px system-ui, sans-serif';
    const tw = c.measureText(s).width + 10;
    RR(c, x - tw / 2, y - 7, tw, 14, 3, '#fdf3e1', 1.2); text(c, s, x, y + 0.5, 10);
  }
  O.lighthouse = (c, o) => {
    E(c, o.x + 10, o.y + 2, 18, 6, SHADE, 0);
    poly(c, [o.x - 11, o.y, o.x - 7, o.y - 70, o.x + 7, o.y - 70, o.x + 11, o.y], '#ffffff', 1.6);
    for (let k = 0; k < 3; k++) { const y0 = o.y - 12 - k * 20; poly(c, [o.x - 10 + k * 1.2, y0, o.x - 9 + k * 1.2, y0 - 9, o.x + 9 - k * 1.2, y0 - 9, o.x + 10 - k * 1.2, y0], '#d62828', 1); }
    R(c, o.x - 9, o.y - 84, 18, 14, '#f4e27a', 1.4); poly(c, [o.x - 11, o.y - 84, o.x, o.y - 96, o.x + 11, o.y - 84], '#d62828', 1.4);
    sign(c, o.label, o.x, o.y + 12);
  };
  O.rock = (c, o) => {
    E(c, o.x, o.y, o.w * 0.55, 10, 'rgba(255,255,255,.5)', 0);
    poly(c, [o.x - o.w / 2, o.y, o.x - o.w * 0.35, o.y - o.h * 0.6, o.x - o.w * 0.1, o.y - o.h, o.x + o.w * 0.2, o.y - o.h * 0.9, o.x + o.w * 0.45, o.y - o.h * 0.4, o.x + o.w / 2, o.y], '#8b8178', 2);
    poly(c, [o.x - o.w * 0.22, o.y - o.h * 0.82, o.x - o.w * 0.1, o.y - o.h, o.x + o.w * 0.2, o.y - o.h * 0.9, o.x + o.w * 0.3, o.y - o.h * 0.7], '#5f9e4a', 1.2);
    sign(c, o.label, o.x, o.y + 16);
  };
  O.ruins = (c, o) => {
    c.fillStyle = SHADE; c.fillRect(o.x + 6, o.y - o.h + 6, o.w, o.h);
    const st2 = '#b9b0a3', segs = [[0, 0.22, 1], [0.3, 0.55, 0.6], [0.62, 1, 0.85]];
    segs.forEach(([a, b, hh]) => {
      R(c, o.x + o.w * a, o.y - o.h * hh, o.w * (b - a), o.h * hh, st2, 1.6);
      for (let y = o.y - o.h * hh + 8; y < o.y; y += 9) L(c, [o.x + o.w * a, y, o.x + o.w * b, y], 0.8, 'rgba(0,0,0,.2)');
    });
    c.beginPath(); c.arc(o.x + o.w * 0.11, o.y - o.h * 0.45, 7, Math.PI, 0); c.lineTo(o.x + o.w * 0.11 + 7, o.y); c.lineTo(o.x + o.w * 0.11 - 7, o.y); c.closePath(); c.fillStyle = '#4a4038'; c.fill();
    for (let k = 0; k < 4; k++) C(c, o.x + o.w * (0.2 + k * 0.2), o.y - o.h * 0.15, 7, '#5aa046', 1);
    sign(c, o.label, o.x + o.w / 2, o.y + 12);
  };
  O.waterfall = (c, o) => {
    poly(c, [o.x - 50, o.y, o.x - 40, o.y - 90, o.x + 40, o.y - 95, o.x + 50, o.y], '#7d7468', 2);
    R(c, o.x - 12, o.y - 92, 24, 80, '#9fd3f0', 1.2);
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); for (let x = o.x - 8; x <= o.x + 8; x += 5) { c.moveTo(x, o.y - 88); c.lineTo(x, o.y - 16); } c.stroke();
    E(c, o.x, o.y - 6, 34, 12, '#4fa3d6', 1.5); E(c, o.x, o.y - 8, 18, 4, 'rgba(255,255,255,.8)', 0);
    sign(c, o.label, o.x, o.y + 14);
  };
  O.bridge = (c, o) => {
    c.fillStyle = SHADE; c.fillRect(o.x - o.w / 2 + 6, o.y - 8, o.w, 20);
    R(c, o.x - o.w / 2, o.y - 12, o.w, 22, '#9aa3ab', 1.8);
    L(c, [o.x - o.w / 2, o.y - 12, o.x + o.w / 2, o.y - 12], 3);
    if (o.metal) { c.beginPath(); c.moveTo(o.x - o.w / 2, o.y - 12); c.quadraticCurveTo(o.x, o.y - 60, o.x + o.w / 2, o.y - 12); st(c, 3); for (let k = -3; k <= 3; k++) L(c, [o.x + k * o.w / 8, o.y - 12, o.x + k * o.w / 8, o.y - 12 - 34 * (1 - (k / 4) * (k / 4))], 1.5); }
    sign(c, o.label, o.x, o.y + 22);
  };
  O.turbine = (c, o) => {
    L(c, [o.x, o.y, o.x, o.y - 80], 4, INK); L(c, [o.x, o.y, o.x, o.y - 80], 2.5, '#ffffff');
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + (o.a || 0); poly(c, [o.x, o.y - 80, o.x + Math.cos(a) * 38 - Math.sin(a) * 3, o.y - 80 + Math.sin(a) * 38 + Math.cos(a) * 3, o.x + Math.cos(a) * 38, o.y - 80 + Math.sin(a) * 38], '#ffffff', 1.2); }
    C(c, o.x, o.y - 80, 3.5, '#ffffff', 1.2);
  };
  O.mill = (c, o) => {
    c.fillStyle = SHADE; c.fillRect(o.x - 16, o.y - 4, 40, 10);
    poly(c, [o.x - 18, o.y, o.x - 13, o.y - 52, o.x + 13, o.y - 52, o.x + 18, o.y], '#c2b29a', 1.6);
    for (let y = o.y - 44; y < o.y; y += 9) L(c, [o.x - 16, y, o.x + 16, y], 0.8, 'rgba(0,0,0,.2)');
    c.beginPath(); c.arc(o.x, o.y, 6, Math.PI, 0); c.fillStyle = '#4a4038'; c.fill();
    sign(c, o.label, o.x, o.y + 12);
  };
  O.statue = (c, o) => {
    R(c, o.x - 14, o.y - 22, 28, 22, '#d9d2c5', 1.6);
    if (o.kind === 'lamantin') { E(c, o.x, o.y - 32, 16, 9, '#8aa0a8', 1.5); poly(c, [o.x + 14, o.y - 32, o.x + 24, o.y - 40, o.x + 24, o.y - 24], '#8aa0a8', 1.4); C(c, o.x - 11, o.y - 34, 1.2, INK, 0); }
    else if (o.kind === 'bust') { R(c, o.x - 6, o.y - 30, 12, 8, '#9a8f80', 1.2); C(c, o.x, o.y - 36, 6, '#9a8f80', 1.4); }
    else if (o.kind === 'mermaid') { C(c, o.x, o.y - 46, 5, '#8aa0a8', 1.3); poly(c, [o.x - 5, o.y - 41, o.x + 5, o.y - 41, o.x + 3, o.y - 30, o.x + 10, o.y - 24, o.x - 2, o.y - 26], '#8aa0a8', 1.3); }
    else { C(c, o.x, o.y - 48, 5, '#9a8f80', 1.3); RR(c, o.x - 6, o.y - 43, 12, 21, 3, '#9a8f80', 1.3); L(c, [o.x + 6, o.y - 40, o.x + 13, o.y - 52], 2.6, '#9a8f80'); }
    sign(c, o.label, o.x, o.y + 12);
  };
  O.calvary = (c, o) => {
    for (let k = 0; k < 3; k++) R(c, o.x - 18 + k * 5, o.y - k * 6, 36 - k * 10, 6, '#d9d2c5', 1.2);
    L(c, [o.x, o.y - 16, o.x, o.y - 70], 5, INK); L(c, [o.x, o.y - 16, o.x, o.y - 70], 3, '#f3f0e8');
    L(c, [o.x - 14, o.y - 56, o.x + 14, o.y - 56], 5, INK); L(c, [o.x - 14, o.y - 56, o.x + 14, o.y - 56], 3, '#f3f0e8');
    sign(c, o.label, o.x, o.y + 12);
  };
  O.plane = (c, o) => {
    c.save(); c.translate(o.x, o.y);
    E(c, 8, 10, 46, 8, SHADE, 0);
    poly(c, [-50, -4, 46, -6, 54, 0, 46, 6, -50, 4], '#f4f4f4', 1.6);
    poly(c, [-6, -4, -20, -40, -8, -40, 12, -4], '#d9e2ea', 1.4); poly(c, [-6, 4, -20, 40, -8, 40, 12, 4], '#d9e2ea', 1.4);
    poly(c, [-44, -3, -54, -18, -46, -18, -36, -3], '#d62828', 1.2);
    c.restore();
  };
  O.yole = (c, o) => {
    O.boat(c, o);
    c.save(); c.translate(o.x, o.y);
    L(c, [4, 0, 4, -58], 2.2);
    poly(c, [6, -56, 6, -6, 40, -8], o.sail || '#ffffff', 1.4);
    if (o.num) text(c, String(o.num), 20, -20, 10, '#d62828');
    c.restore();
  };
  O.landmark = (c, o) => { O.building(c, o); };

  // ---------- Monuments et bâtiments reconnaissables ----------
  O.tower = (c, o) => { // tour de bureaux / grand immeuble (ex. Tour Lumina)
    const T = o.tall || 160, x = o.x, w = o.w, top = o.y + o.d - o.h - T;
    c.fillStyle = SHADE; c.fillRect(x + 8, top + 8, w, o.h + T);
    R(c, x, top, w, o.h + T, o.wall || '#7fb3d5', 1.8);
    c.fillStyle = 'rgba(255,255,255,.55)';
    for (let yy = top + 8; yy < o.y + o.d - 14; yy += 11) for (let xx = x + 5; xx < x + w - 6; xx += 9) c.fillRect(xx, yy, 5, 6);
    R(c, x - 3, top - 8, w + 6, 10, o.roof || '#3d5a80', 1.6);
    R(c, x + w / 2 - 9, o.y + o.d - 16, 18, 16, '#2b4f81', 1.2);
    if (o.label) sign(c, o.label, x + w / 2, o.y + o.d + 12);
  };
  O.mall = (c, o) => { // centre commercial + parking (ex. La Galleria)
    R(c, o.x - 10, o.y + o.d, o.w + 20, 44, '#8f8f8f', 1.2);
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); for (let k = o.x - 6; k < o.x + o.w + 8; k += 16) { c.moveTo(k, o.y + o.d + 4); c.lineTo(k, o.y + o.d + 20); } c.stroke();
    const cols = ['#d62828', '#ffffff', '#2b4f81', '#f4c430', '#3c3c3c'];
    for (let k = 0; k < Math.floor(o.w / 22); k++) if (k % 3 !== 1) RR(c, o.x - 2 + k * 16 + 2, o.y + o.d + 5, 11, 15, 3, cols[k % 5], 0.8);
    c.fillStyle = SHADE; c.fillRect(o.x + 8, o.y + 8, o.w, o.d);
    R(c, o.x, o.y + o.d - o.h, o.w, o.h, o.wall || '#f1ece2', 1.8);
    R(c, o.x, o.y + o.d - o.h + o.h * 0.35, o.w, o.h * 0.4, '#9fd3f0', 1);
    R(c, o.x - 4, o.y, o.w + 8, o.d - o.h, o.roof || '#c9c4bb', 1.8);
    for (let k = o.x + 20; k < o.x + o.w - 20; k += 40) R(c, k, o.y + 8, 22, 10, '#e9e5dc', 0.8);
    if (o.label) { c.font = 'bold 13px system-ui'; const tw = c.measureText(o.label).width + 18; RR(c, o.x + o.w / 2 - tw / 2, o.y + o.d - o.h - 10, tw, 20, 5, o.signColor || '#d62828', 1.4); text(c, o.label, o.x + o.w / 2, o.y + o.d - o.h, 13, '#ffffff'); }
  };
  O.stadium = (c, o) => {
    E(c, o.x + o.w / 2 + 6, o.y + o.d / 2 + 6, o.w / 2, o.d / 2, SHADE, 0);
    E(c, o.x + o.w / 2, o.y + o.d / 2, o.w / 2, o.d / 2, '#c9c4bb', 2);
    E(c, o.x + o.w / 2, o.y + o.d / 2, o.w / 2 - 14, o.d / 2 - 12, '#5aa046', 1.4);
    R(c, o.x + o.w / 2 - o.w * 0.28, o.y + o.d / 2 - o.d * 0.24, o.w * 0.56, o.d * 0.48, null, 1, '#fff');
    L(c, [o.x + o.w / 2, o.y + o.d / 2 - o.d * 0.24, o.x + o.w / 2, o.y + o.d / 2 + o.d * 0.24], 1, '#ffffff');
    if (o.label) sign(c, o.label, o.x + o.w / 2, o.y + o.d + 12);
  };
  O.ironchurch = (c, o) => { // cathédrale à charpente métallique (Pointe-à-Pitre)
    O.building(c, Object.assign({}, o, { label: null, roof: '#6d6d6d', wall: '#f4efe6' }));
    const rh = o.d - o.h, cx = o.x + o.w / 2, ty = o.y + rh - 80;
    c.strokeStyle = '#c1121f'; c.lineWidth = 1.6; c.beginPath();
    for (let k = o.x + 6; k < o.x + o.w - 4; k += 12) { c.moveTo(k, o.y + rh + 2); c.lineTo(k + 6, o.y + o.d - 2); c.moveTo(k + 12, o.y + rh + 2); c.lineTo(k + 6, o.y + o.d - 2); }
    c.stroke();
    R(c, cx - 22, ty, 44, o.h + 80, '#f4efe6', 1.8);
    c.strokeStyle = '#c1121f'; c.lineWidth = 2; c.beginPath(); for (let k = ty + 6; k < o.y + o.d; k += 14) { c.moveTo(cx - 22, k); c.lineTo(cx + 22, k + 14); c.moveTo(cx + 22, k); c.lineTo(cx - 22, k + 14); } c.stroke();
    R(c, cx - 22, ty, 44, o.h + 80, null, 1.8);
    poly(c, [cx - 26, ty, cx, ty - 34, cx + 26, ty], '#6d6d6d', 1.8); L(c, [cx, ty - 34, cx, ty - 50], 2.4); L(c, [cx - 6, ty - 44, cx + 6, ty - 44], 2.4);
    if (o.label) sign(c, o.label, cx, o.y + o.d + 12);
  };
  O.temple = (c, o) => { // temple tamoul (La Réunion) : tour gopuram colorée
    O.building(c, Object.assign({}, o, { label: null, roof: '#f4a300', wall: '#fff3c4' }));
    const cx = o.x + o.w / 2, base = o.y + o.d - o.h, cols = ['#d62828', '#2a9d8f', '#f4a300', '#9b5de5', '#3d6fa8'];
    for (let k = 0; k < 5; k++) { const ww = 52 - k * 9, hh = 15; R(c, cx - ww / 2, base - (k + 1) * hh, ww, hh, cols[k], 1.2); for (let d = -ww / 2 + 5; d < ww / 2 - 3; d += 7) C(c, cx + d, base - (k + 1) * hh + 7, 1.6, '#fff', 0); }
    poly(c, [cx - 6, base - 75, cx, base - 88, cx + 6, base - 75], '#f4c430', 1.2);
    if (o.label) sign(c, o.label, cx, o.y + o.d + 12);
  };
  O.markethall = (c, o) => { // marché couvert à charpente métallique
    c.fillStyle = SHADE; c.fillRect(o.x + 8, o.y + 8, o.w, o.d);
    R(c, o.x, o.y + o.d - o.h, o.w, o.h, '#f4efe6', 1.6);
    for (let k = o.x + 8; k < o.x + o.w - 6; k += 22) { R(c, k, o.y + o.d - o.h + 6, 14, o.h - 6, '#3a3a3a', 0.8); }
    const rh = o.d - o.h, segs = Math.max(2, Math.round(o.w / 60));
    for (let s = 0; s < segs; s++) { const sx = o.x - 3 + s * (o.w + 6) / segs, sw = (o.w + 6) / segs; R(c, sx, o.y, sw, rh, s % 2 ? '#7a8a99' : '#8a9aa9', 1.6); L(c, [sx + sw / 2, o.y, sx + sw / 2, o.y + rh], 1, 'rgba(255,255,255,.5)'); }
    R(c, o.x + o.w * 0.3, o.y - 10, o.w * 0.4, 12, '#a9b6c2', 1.4);
    if (o.label) sign(c, o.label, o.x + o.w / 2, o.y + rh + 9);
  };
  O.carbet = (c, o) => { // carbet : abri ouvert au toit de palmes (Guyane)
    for (const [dx, dy] of [[4, 0], [o.w - 4, 0], [4, -14], [o.w - 4, -14]]) L(c, [o.x + dx, o.y + dy, o.x + dx, o.y + dy - 24], 2.4, '#6b4423');
    L(c, [o.x + 8, o.y - 18, o.x + o.w - 8, o.y - 12], 1.4, '#d62828');
    poly(c, [o.x - 8, o.y - 22, o.x + o.w / 2, o.y - 50, o.x + o.w + 8, o.y - 22, o.x + o.w + 4, o.y - 14, o.x - 4, o.y - 14], '#b08a4e', 1.6);
    c.strokeStyle = 'rgba(80,50,20,.45)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 9; k++) { c.moveTo(o.x + o.w / 2, o.y - 48); c.lineTo(o.x - 6 + k * (o.w + 12) / 8, o.y - 16); } c.stroke();
    if (o.label) sign(c, o.label, o.x + o.w / 2, o.y + 12);
  };
  O.banga = (c, o) => { // banga : petite case peinte de dessins (Mayotte)
    O.building(c, Object.assign({}, o, { label: null, style: null }));
    const fy = o.y + o.d - o.h;
    C(c, o.x + o.w * 0.25, fy + o.h * 0.4, 4, '#ff006e', 0.8); poly(c, [o.x + o.w * 0.7, fy + 4, o.x + o.w * 0.78, fy + 14, o.x + o.w * 0.62, fy + 14], '#2dc653', 0.8);
    L(c, [o.x + 6, fy + o.h - 5, o.x + o.w - 6, fy + o.h - 5], 1.6, '#00b4d8');
  };
  O.pirogue = (c, o) => {
    c.save(); c.translate(o.x, o.y); if (o.flip) c.scale(-1, 1);
    c.beginPath(); c.moveTo(-46, -2); c.quadraticCurveTo(0, -12, 46, -2); c.quadraticCurveTo(0, 8, -46, -2); c.closePath(); c.fillStyle = o.color || '#8b5a2b'; c.fill(); st(c, 1.6);
    c.beginPath(); c.moveTo(-40, -2); c.quadraticCurveTo(0, -8, 40, -2); c.quadraticCurveTo(0, 4, -40, -2); c.closePath(); c.fillStyle = '#5a3a22'; c.fill();
    R(c, -50, -5, 6, 7, '#3c3c3c', 1);
    c.restore();
  };
  O.bus = (c, o) => { // « car jaune » (La Réunion)
    c.save(); c.translate(o.x, o.y); if (o.dir === 'v') c.rotate(Math.PI / 2); if (o.flip) c.scale(-1, 1);
    c.fillStyle = SHADE; c.fillRect(-36, -11, 78, 28);
    RR(c, -40, -14, 80, 28, 5, '#f4c430', 1.8); for (let k = -32; k < 30; k += 11) R(c, k, -11, 8, 22, '#bfe3f2', 0.8);
    R(c, 32, -12, 6, 24, '#bfe3f2', 0.8);
    c.restore();
  };
  // Animaux de Martinique et objets des enquêtes
  O.animal = (c, o) => {
    c.save(); c.translate(o.x, o.y); if (o.flip) c.scale(-1, 1); const s = o.s || 1; c.scale(s, s);
    E(c, 0, 0, 12, 3, SHADE, 0);
    if (o.kind === 'mangouste') {
      c.beginPath(); c.moveTo(-9, -5); c.quadraticCurveTo(-20, -2, -24, -8); st(c, 4.2); c.beginPath(); c.moveTo(-9, -5); c.quadraticCurveTo(-20, -2, -24, -8); c.lineWidth = 2.4; c.strokeStyle = '#9a7650'; c.stroke();
      L(c, [-6, -3, -6, 0], 1.6); L(c, [5, -3, 5, 0], 1.6);
      E(c, 0, -5, 10, 4, '#9a7650', 1.3); poly(c, [8, -8, 16, -5, 8, -3], '#9a7650', 1.2); C(c, 10, -6.5, 0.8, INK, 0);
      if (o.egg) E(c, 17, -5, 2.6, 2, '#ffffff', 0.8);
    } else if (o.kind === 'cabri') {
      for (const lx of [-8, -4, 5, 9]) L(c, [lx, -6, lx, 0], 1.8);
      E(c, 0, -10, 12, 6, o.color || '#f4f1ea', 1.4); E(c, -4, -11, 4, 3, '#8b5a2b', 0);
      L(c, [10, -13, 13, -19], 3); E(c, 15, -20, 5, 3.4, o.color || '#f4f1ea', 1.2);
      L(c, [14, -23, 11, -28], 1.4); L(c, [16, -23, 15, -28], 1.4); L(c, [18, -18, 18, -15], 1.2); C(c, 16, -21, 0.8, INK, 0);
      if (o.hat) E(c, 21, -18, 5, 2.4, '#e3c26b', 1);
      if (o.flower) C(c, 21, -18, 2.4, '#d62828', 0.8);
      if (o.rope) L(c, [13, -18, 22, -10, 30, -12], 1, '#8b5a2b');
    } else if (o.kind === 'chien') {
      E(c, 0, -4, 13, 5, '#c69c6d', 1.4); C(c, 12, -6, 4.5, '#c69c6d', 1.2); E(c, 14, -3, 2.6, 1.5, '#a07850', 0.8);
      L(c, [10.5, -7, 12.5, -7], 0.8); c.beginPath(); c.moveTo(-12, -4); c.quadraticCurveTo(-18, -2, -16, 2); st(c, 1.6);
    } else if (o.kind === 'poule') {
      E(c, 0, -5, 6, 4.5, o.color || '#b5651d', 1.2); C(c, 5, -9, 2.8, o.color || '#b5651d', 1); poly(c, [7.5, -9, 10, -8.5, 7.5, -8], '#f4a300', 0.6);
      C(c, 5, -12, 1.5, '#d62828', 0); L(c, [-1, -1, -1, 1], 1); L(c, [2, -1, 2, 1], 1);
    } else if (o.kind === 'chat') {
      c.beginPath(); c.moveTo(-5, -2); c.quadraticCurveTo(-14, -2, -12, -12); st(c, 2.4);
      E(c, 0, -6, 6, 6, '#222', 1.2); C(c, 0, -15, 4.5, '#222', 1.2); poly(c, [-4, -17, -3, -22, -1, -18], '#222', 0.8); poly(c, [1, -18, 3, -22, 4, -17], '#222', 0.8);
      C(c, -1.6, -15.5, 0.9, '#f4c430', 0); C(c, 1.6, -15.5, 0.9, '#f4c430', 0);
      if (o.fish) { E(c, 7, -12, 4.5, 2, '#9aa3ab', 0.8); poly(c, [11, -12, 14, -14.5, 14, -9.5], '#9aa3ab', 0.6); }
    } else if (o.kind === 'raton') { // raton laveur (Guadeloupe)
      for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(-14 - k * 3.2, -6 + k * 0.6, 2.6, 0, 6.28); c.fillStyle = k % 2 ? '#3a3a3a' : '#a9a9a9'; c.fill(); }
      L(c, [-6, -3, -6, 0], 1.6); L(c, [5, -3, 5, 0], 1.6);
      E(c, 0, -6, 9, 4.6, '#8f8f8f', 1.3); C(c, 9, -8, 4.2, '#b5b5b5', 1.1);
      R(c, 6.5, -9.5, 6, 2.4, '#222', 0); C(c, 13, -7.5, 1, INK, 0); poly(c, [6, -11, 7, -14, 9, -11.5], '#8f8f8f', 0.7);
    } else if (o.kind === 'tangue') { // tangue (La Réunion)
      E(c, 0, -5, 8, 5, '#6b5640', 1.2);
      c.strokeStyle = '#d9cbb5'; c.lineWidth = 0.8; c.beginPath(); for (let a = 3.4; a < 6.2; a += 0.35) { c.moveTo(Math.cos(a) * 6, -5 + Math.sin(a) * 4); c.lineTo(Math.cos(a) * 9.5, -5 + Math.sin(a) * 6.5); } c.stroke();
      poly(c, [6, -7, 14, -5, 6, -3], '#6b5640', 0.9); C(c, 7.5, -6, 0.8, INK, 0);
      L(c, [-4, -1, -4, 1], 1.2); L(c, [3, -1, 3, 1], 1.2);
    } else if (o.kind === 'agouti') { // agouti (Guyane)
      L(c, [-6, -4, -7, 0], 1.6); L(c, [6, -4, 7, 0], 1.6);
      E(c, 0, -7, 10, 5.5, '#a0703f', 1.3); E(c, 10, -10, 4.5, 3.4, '#a0703f', 1.1);
      C(c, 9, -13.5, 1.6, '#a0703f', 0.8); C(c, 11.5, -10.5, 0.8, INK, 0);
    } else if (o.kind === 'maki') { // maki (Mayotte)
      c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-22, -6, -20, -24); st(c, 5.4); c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-22, -6, -20, -24); c.lineWidth = 3.6; c.strokeStyle = '#5a4636'; c.stroke();
      L(c, [-4, -4, -5, 0], 1.6); L(c, [4, -4, 5, 0], 1.6);
      E(c, 0, -9, 7, 6, '#8a7260', 1.3); C(c, 4, -17, 4.6, '#8a7260', 1.2);
      E(c, 7.5, -16, 2.4, 1.8, '#3b2a1e', 0.6); C(c, 2.6, -18, 1.3, '#f4a300', 0.6); C(c, 5.6, -18, 1.3, '#f4a300', 0.6);
    } else if (o.kind === 'nid') {
      E(c, 0, -4, 16, 7, '#8b6b45', 1.4); E(c, 0, -5, 11, 4, '#5a4128', 0);
      E(c, -5, -6, 2.6, 2, '#ffffff', 0.7); E(c, 1, -7, 2.6, 2, '#ffffff', 0.7);
      E(c, 6, -6, 4, 2.2, '#9a7650', 0.8); C(c, 9, -7, 1.6, '#9a7650', 0.6);
    }
    c.restore();
  };
  // objet tenu dans la gueule d'un animal (fruit)
  const _animal = O.animal;
  O.animal = (c, o) => {
    _animal(c, o);
    if (o.fruit) { const dx = o.flip ? -1 : 1; C(c, o.x + dx * 16, o.y - 9, 3.2, o.fruit === true ? '#f28c28' : o.fruit, 0.9); }
  };
  O.mosque = (c, o) => {
    O.building(c, Object.assign({}, o, { label: null }));
    const cx = o.x + o.w / 2, rh = o.d - o.h;
    c.beginPath(); c.arc(cx, o.y + rh * 0.55, o.w * 0.22, Math.PI, 0); c.closePath(); c.fillStyle = '#2a9d8f'; c.fill(); st(c, 1.6);
    L(c, [cx, o.y + rh * 0.55 - o.w * 0.22, cx, o.y + rh * 0.55 - o.w * 0.22 - 10], 1.5); C(c, cx, o.y + rh * 0.55 - o.w * 0.22 - 12, 2.2, '#f4c430', 0.8);
    const mx = o.x + o.w - 16;
    R(c, mx, o.y - 50, 12, rh + 50 - 2, '#fffaf0', 1.5);
    poly(c, [mx - 2, o.y - 50, mx + 6, o.y - 66, mx + 14, o.y - 50], '#2a9d8f', 1.3);
    R(c, mx + 2, o.y - 30, 8, 6, '#3b6e8f', 0.8);
  };
  O.rocket = (c, o) => {
    R(c, o.x - 34, o.y - 120, 10, 120, '#9aa3ab', 1.4); for (let y = o.y - 110; y < o.y; y += 16) L(c, [o.x - 34, y, o.x - 24, y + 10], 1, '#6d6d6d');
    RR(c, o.x - 10, o.y - 110, 20, 104, 6, '#ffffff', 1.6); poly(c, [o.x - 10, o.y - 108, o.x, o.y - 134, o.x + 10, o.y - 108], '#ffffff', 1.6);
    RR(c, o.x - 22, o.y - 60, 10, 56, 4, '#e9ecef', 1.3); RR(c, o.x + 12, o.y - 60, 10, 56, 4, '#e9ecef', 1.3);
    R(c, o.x - 10, o.y - 70, 20, 6, '#3d6fa8', 0.8); text(c, 'A', o.x, o.y - 90, 9, '#3d6fa8');
    sign(c, o.label, o.x, o.y + 12);
  };
  O.pump = (c, o) => { RR(c, o.x - 7, o.y - 26, 14, 26, 2, '#d62828', 1.4); R(c, o.x - 4, o.y - 22, 8, 6, '#ffffff', 0.8); L(c, [o.x + 7, o.y - 14, o.x + 12, o.y - 8, o.x + 11, o.y - 2], 1.4); };
  O.plate = (c, o) => { RR(c, o.x - 10, o.y - 5, 20, 8, 1.5, '#ffffff', 1.2); R(c, o.x - 10, o.y - 5, 3, 8, '#3d6fa8', 0); c.font = 'bold 4.5px system-ui'; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AB-972', o.x + 1.5, o.y - 1); };
  O.bin = (c, o) => {
    RR(c, o.x - 8, o.y - 20, 16, 20, 2, '#2e7d5b', 1.4); R(c, o.x - 9, o.y - 22, 18, 3, '#1f5c42', 1);
    if (o.cagoules) { poly(c, [o.x - 6, o.y - 22, o.x - 2, o.y - 29, o.x + 1, o.y - 22], '#111', 0.8); poly(c, [o.x, o.y - 22, o.x + 4, o.y - 30, o.x + 7, o.y - 22], '#111', 0.8); }
  };
  O.truck = (c, o) => {
    c.save(); c.translate(o.x, o.y); if (o.flip) c.scale(-1, 1);
    c.fillStyle = SHADE; c.fillRect(-36, -10, 80, 26);
    RR(c, 16, -14, 24, 28, 4, o.color || '#3d6fa8', 1.6); R(c, 32, -11, 6, 22, '#bfe3f2', 1);
    R(c, -40, -14, 54, 28, '#a0703f', 1.6); for (let k = -36; k < 12; k += 8) L(c, [k, -14, k, 14], 1, 'rgba(0,0,0,.3)');
    if (o.rope) L(c, [-40, 0, -50, 6, -54, 2], 1.2, '#8b5a2b');
    c.restore();
  };
  O.canon = (c, o) => {
    E(c, o.x + 4, o.y + 2, 16, 4, SHADE, 0);
    C(c, o.x - 9, o.y - 3, 5, '#8b5a2b', 1.2); C(c, o.x + 7, o.y - 3, 5, '#8b5a2b', 1.2);
    c.save(); c.translate(o.x, o.y - 9); c.rotate(o.flip ? 0.25 : -0.25);
    RR(c, -16, -5, 30, 10, 4, o.color || '#2b2b2b', 1.6); C(c, 14, 0, 3, '#111', 0.8);
    c.restore();
  };
  O.ferry = (c, o) => {
    c.save(); c.translate(o.x, o.y);
    c.beginPath(); c.moveTo(-70, -16); c.lineTo(58, -16); c.quadraticCurveTo(78, 0, 58, 16); c.lineTo(-70, 16); c.closePath();
    c.fillStyle = '#ffffff'; c.fill(); st(c, 2);
    R(c, -50, -10, 70, 20, '#2a9d8f', 1.4);
    for (let k = 0; k < 5; k++) R(c, -45 + k * 13, -6, 8, 6, '#bfe3f2', 0.8);
    c.restore();
    sign(c, o.label, o.x, o.y + 26);
  };

  // ---------- Personnages ----------
  function limb(c, x1, y1, x2, y2, col, w) { L(c, [x1, y1, x2, y2], w + 2.2, INK); L(c, [x1, y1, x2, y2], w, col); }
  const ARMS = {
    stand: [[-7, -11], [7, -11]], walk: [[-8, -13], [8, -10]], talk: [[-7, -11], [10, -28]],
    armsup: [[-6, -31], [6, -31]], carry: [[-5, -15], [5, -15]], binocs: [[-3, -27], [3, -27]],
    crouch: [[-6, -12], [7, -12]], point: [[-7, -11], [14, -21]], hold: [[-7, -11], [9, -14]],
    play: [[-1, -22], [2, -17]], look: [[-6, -10], [3, -4]]
  };

  // Motif sur un vêtement (dans la forme déjà tracée, utilisée comme masque)
  function pattern(c, kind, col) {
    c.save(); c.clip();
    if (kind === 'stripes') { for (let y = -24; y < 0; y += 3.2) L(c, [-10, y, 10, y], 1.3, col); }
    else if (kind === 'vstripes') { for (let x = -9; x < 10; x += 3.2) L(c, [x, -24, x, 0], 1.3, col); }
    else if (kind === 'dots') { let r = 0; for (let y = -21; y < 0; y += 3.6, r++) for (let x = -8 + (r % 2) * 1.8; x < 9; x += 3.6) C(c, x, y, 0.8, col, 0); }
    else if (kind === 'flowers') { let r = 0; for (let y = -20; y < 0; y += 5, r++) for (let x = -7 + (r % 2) * 2.5; x < 9; x += 5) { C(c, x, y, 1.5, col, 0); C(c, x, y, 0.5, '#f4c430', 0); } }
    else if (kind === 'half') { c.fillStyle = col; c.fillRect(-10, -15, 20, 20); }
    c.restore();
  }

  O.person = (c, o) => {
    c.save(); c.translate(o.x, o.y);
    if (o.flip) c.scale(-1, 1);
    if (o.s && o.s !== 1) c.scale(o.s, o.s);
    if (o.pose === 'crouch') { c.translate(0, 2); c.scale(1, 0.78); }
    E(c, 0, 0, 8, 3, SHADE, 0);
    const sk = o.skin, walk = o.pose === 'walk', shoes = o.shoes || INK, bend = o.pose === 'look'; // look = penché vers le sol
    if (o.dress) {
      limb(c, -3, -5, -3, 0, sk, 2.4); limb(c, 3, -5, 3, 0, sk, 2.4);
      E(c, -3, 0, 2.2, 1.2, shoes, 0); E(c, 3, 0, 2.2, 1.2, shoes, 0);
      if (bend) { c.save(); c.translate(0, -5); c.rotate(0.95); c.translate(0, 5); }
      poly(c, [-5, -22, 5, -22, 8.5, -5, -8.5, -5], o.dress, 1.4);
      if (o.pattern) {
        c.beginPath(); c.moveTo(-5, -22); c.lineTo(5, -22); c.lineTo(8.5, -5); c.lineTo(-8.5, -5); c.closePath();
        pattern(c, o.pattern, o.patternColor || '#fff'); poly(c, [-5, -22, 5, -22, 8.5, -5, -8.5, -5], null, 1.4);
      }
    } else {
      const lx = walk ? 6 : 3;
      if (o.shorts) {
        limb(c, -3, -10, -lx, 0, sk, 2.6); limb(c, 3, -10, lx, 0, sk, 2.6);
        limb(c, -3, -10, -3 - (lx - 3) * 0.45, -5.5, o.pants, 3.6); limb(c, 3, -10, 3 + (lx - 3) * 0.45, -5.5, o.pants, 3.6);
      } else {
        limb(c, -3, -10, -lx, 0, o.pants, 3.4); limb(c, 3, -10, lx, 0, o.pants, 3.4);
      }
      E(c, -lx, 0.3, 2.4, 1.3, shoes, 0); E(c, lx, 0.3, 2.4, 1.3, shoes, 0);
      if (bend) { c.save(); c.translate(0, -10); c.rotate(0.95); c.translate(0, 10); }
      RR(c, -6, -22, 12, 13, 3, o.shirt, 1.4);
      if (o.pattern) {
        c.beginPath(); c.rect(-6, -22, 12, 13);
        pattern(c, o.pattern, o.patternColor || '#fff'); RR(c, -6, -22, 12, 13, 3, null, 1.4);
      }
    }
    if (o.necklace) { c.beginPath(); c.arc(0, -22, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 1.2; c.strokeStyle = '#f4c430'; c.stroke(); }
    if (o.strap) { L(c, [-5, -21, 5, -12], 1.6, o.strap); R(c, 4, -13, 5, 5, o.strap, 1); }
    const arms = ARMS[o.pose] || ARMS.stand;
    // objets portés devant le corps
    if (o.item === 'cakebox' || o.item === 'box') {
      limb(c, -5, -20, arms[0][0], arms[0][1], sk, 2.2); limb(c, 5, -20, arms[1][0], arms[1][1], sk, 2.2);
      RR(c, -8, -21, 16, 10, 1.5, '#ffffff', 1.3);
      if (o.item === 'cakebox') {
        L(c, [0, -21, 0, -11], 1.8, '#f15bb5'); L(c, [-8, -16, 8, -16], 1.8, '#f15bb5'); C(c, 0, -21.5, 2, '#f15bb5', 0.8);
      } else { L(c, [-8, -16, 8, -16], 0.8, '#999'); }
    } else {
      limb(c, -5, -20, arms[0][0], arms[0][1], sk, 2.2); limb(c, 5, -20, arms[1][0], arms[1][1], sk, 2.2);
      if (o.item === 'glaciere') { R(c, 7, -14, 13, 10, '#2f6fb3', 1.3); R(c, 7, -16.5, 13, 3, '#ffffff', 1); }
      if (o.item === 'coco') C(c, arms[1][0] + 1, arms[1][1] - 1, 3.6, '#5b8c2a', 1);
      if (o.item === 'bag') R(c, arms[1][0] - 2, arms[1][1], 7, 8, o.itemColor || '#b5651d', 1);
      if (o.item === 'umbrella') { L(c, [arms[1][0], arms[1][1], arms[1][0], -42], 1.2); c.beginPath(); c.arc(arms[1][0], -40, 10, Math.PI, 0); c.closePath(); c.fillStyle = o.itemColor || '#d62828'; c.fill(); st(c, 1.2); }
      if (o.item === 'phone') R(c, arms[1][0] - 1, arms[1][1] - 4, 3, 5, '#222', 0.6);
      if (o.item === 'cane') L(c, [arms[0][0], arms[0][1], arms[0][0] - 2, 0], 1.6, '#6b4423');
      if (o.item === 'baguette') L(c, [arms[1][0] - 3, arms[1][1] + 3, arms[1][0] + 4, arms[1][1] - 9], 2.4, '#d9a24a');
      const hx = arms[1][0], hy = arms[1][1];
      if (o.item === 'book') { R(c, hx - 2, hy - 6, 8, 10, o.itemColor || '#c1121f', 1); L(c, [hx - 1, hy - 5, hx - 1, hy + 3], 0.8, '#f4c430'); }
      if (o.item === 'papers') { R(c, hx - 2, hy - 7, 8, 10, '#ffffff', 0.9); for (let k = 0; k < 3; k++) L(c, [hx - 1, hy - 5 + k * 2.6, hx + 5, hy - 5 + k * 2.6], 0.6, '#777'); }
      if (o.item === 'paint') { R(c, hx - 1, hy - 1, 7, 7, o.itemColor || '#ff69b4', 1); R(c, hx - 1, hy - 2.5, 7, 2, '#cfcfcf', 0.6); L(c, [hx - 6, hy + 2, hx - 9, hy - 8], 1.4, '#8b5a2b'); C(c, hx - 9, hy - 9, 1.6, o.itemColor || '#ff69b4', 0); }
      if (o.item === 'basket') { E(c, hx + 3, hy + 1, 6, 4.5, '#f4c430', 1); L(c, [hx - 2, hy - 1, hx + 8, hy - 1], 0.7, '#b8860b'); c.beginPath(); c.arc(hx + 3, hy - 1, 4, Math.PI, 0); c.lineWidth = 1.2; c.strokeStyle = '#b8860b'; c.stroke(); }
      if (o.item === 'flowers') { L(c, [hx, hy + 2, hx + 2, hy - 8], 1, '#2e7d32'); L(c, [hx + 1, hy + 2, hx + 6, hy - 7], 1, '#2e7d32'); [[hx + 2, hy - 9], [hx + 6, hy - 8], [hx + 4, hy - 11]].forEach(([fx, fy]) => C(c, fx, fy, 2, '#d62828', 0.6)); }
      if (o.item === 'case') RR(c, hx - 1, hy - 3, 6, 13, 2, o.itemColor || '#111111', 0.9);
      if (o.item === 'comb') { R(c, hx - 1, hy - 4, 8, 3, '#f4c430', 0.8); for (let k = 0; k < 4; k++) L(c, [hx + k * 2, hy - 1, hx + k * 2, hy + 2], 0.7, '#c9a227'); }
      if (o.item === 'ticket') R(c, hx - 1, hy - 4, 7, 4, '#ffffff', 0.8);
      if (o.item === 'moneybag') { E(c, hx + 2, hy + 1, 6, 6, '#a0703f', 1.2); L(c, [hx - 1, hy - 5, hx + 5, hy - 5], 1.5, '#5a3a22'); text(c, '€', hx + 2, hy + 2, 6, '#f4c430'); }
    }
    // tête et visage
    C(c, 0, -27, 5, sk, 1.4);
    const hairC = o.hairColor || (o.hair === 'bun-grey' ? '#d4d0c8' : '#1a1410');
    if (o.beard) { c.beginPath(); c.arc(0, -27, 5, 0.12 * Math.PI, 0.88 * Math.PI); c.closePath(); c.fillStyle = hairC; c.fill(); st(c, 0.9); }
    if (o.moustache) L(c, [-2.2, -25.3, 2.2, -25.3], 1.4, hairC);
    if (o.hair && o.hair !== 'bald' && !o.hat) {
      c.beginPath(); c.arc(0, -27, 5.4, Math.PI, 0); c.closePath(); c.fillStyle = hairC; c.fill(); st(c, 1);
      if (o.hair === 'bun' || o.hair === 'bun-grey') C(c, 0, -33.5, 2.7, hairC, 1);
      if (o.hair === 'puff') C(c, 0, -31, 5.5, hairC, 1);
      if (o.hair === 'braids') { L(c, [-5, -28, -6.5, -17], 1.8, hairC); L(c, [5, -28, 6.5, -17], 1.8, hairC); }
      if (o.hair === 'locks') { for (let k = -4; k <= 4; k += 2.6) L(c, [k, -29, k * 1.3, -19], 1.8, hairC); }
      if (o.hair === 'long') { R(c, -5.6, -28, 2.4, 9, hairC, 0); R(c, 3.2, -28, 2.4, 9, hairC, 0); }
    }
    if (o.earrings) { c.lineWidth = 1; c.strokeStyle = '#e0a800'; c.beginPath(); c.arc(-5, -24.3, 1.6, 0, 6.28); c.moveTo(6.6, -24.3); c.arc(5, -24.3, 1.6, 0, 6.28); c.stroke(); }
    if (o.hat === 'straw') {
      E(c, 0, -30.5, 9, 3.2, '#e8d08a', 1.2); c.beginPath(); c.arc(0, -31, 4.4, Math.PI, 0); c.closePath(); c.fillStyle = '#e8d08a'; c.fill(); st(c, 1.1);
      L(c, [-4.2, -31.4, 4.2, -31.4], 1.4, o.hatColor || '#d62828');
    } else if (o.hat === 'bob') {
      E(c, 0, -30.5, 7.5, 2.6, o.hatColor, 1.1); c.beginPath(); c.arc(0, -31, 4.6, Math.PI, 0); c.closePath(); c.fillStyle = o.hatColor; c.fill(); st(c, 1.1);
    } else if (o.hat === 'beret') {
      E(c, 1, -31.5, 6.5, 2.8, o.hatColor, 1.1); C(c, 1, -34.2, 0.9, INK, 0);
    } else if (o.hat === 'headwrap') {
      c.beginPath(); c.arc(0, -28.5, 6, Math.PI, 0); c.closePath(); c.fillStyle = o.hatColor; c.fill(); st(c, 1.2);
      C(c, 0, -34.5, 2.8, o.hatColor, 1.1);
    } else if (o.hat === 'kofia') { // kofia brodé (Mayotte)
      c.beginPath(); c.moveTo(-5.4, -28.5); c.lineTo(-5, -33); c.lineTo(5, -33); c.lineTo(5.4, -28.5); c.closePath(); c.fillStyle = '#fbfbf5'; c.fill(); st(c, 1);
      for (let k = -3.5; k <= 3.5; k += 1.75) C(c, k, -30.8, 0.55, '#2a9d8f', 0);
    } else if (o.hat === 'balaclava') {
      C(c, 0, -27, 5.6, '#151515', 1.2); R(c, -4.2, -27.8, 8.4, 3, '#5c3a21', 0);
    } else if (o.hat === 'police') {
      c.beginPath(); c.arc(0, -28, 5.6, Math.PI, 0); c.closePath(); c.fillStyle = '#1d3557'; c.fill(); st(c, 1.1);
      R(c, -6, -29, 12, 2.4, '#111', 0.8); C(c, 0, -31, 1.2, '#f4c430', 0);
    } else if (o.hat === 'bakoua') {
      poly(c, [-9.5, -28, 0, -39, 9.5, -28], '#e3c26b', 1.4);
      L(c, [-6, -31.5, 6, -31.5], 1, '#8a6d2a'); L(c, [-3, -35, 3, -35], 1, '#8a6d2a');
    } else if (o.hat === 'madras') {
      c.beginPath(); c.arc(0, -28, 5.8, Math.PI, 0); c.closePath(); c.fillStyle = '#d62828'; c.fill(); st(c, 1.2);
      L(c, [-4.5, -30.5, 4.5, -30.5], 1.3, '#f4c430'); L(c, [-1.5, -33.5, -1.5, -28], 1.1, '#f4c430'); L(c, [2, -33.5, 2, -28], 1.1, '#f4c430');
      poly(c, [0, -33, -3.5, -37.5, 3.5, -37.5], '#f4c430', 1);
    } else if (o.hat === 'cap') {
      c.beginPath(); c.arc(0, -28, 5.4, Math.PI, 0); c.closePath(); c.fillStyle = o.capColor || '#1d3557'; c.fill(); st(c, 1);
      R(c, 1, -29, 8, 2.5, o.capColor || '#1d3557', 1);
    }
    face(c, o, hairC);
    if (o.pose === 'play') { L(c, [0, -24.5, 3, -9], 2, '#111111'); E(c, 3.2, -8.5, 2, 1.2, '#c9a227', 0.6); }
    if (o.pose === 'binocs') { R(c, -5.5, -29, 4.5, 5, '#222', 0.8); R(c, 1, -29, 4.5, 5, '#222', 0.8); }
    if (bend) c.restore();
    c.restore();
  };

  // Visage : yeux, sourcils, bouche, larmes — dessiné après les cheveux et chapeaux pour rester visible
  function face(c, o, hairC) {
    const ex = o.expr || 'neutral', ey = -26.4;
    if (o.msindzano) { c.save(); c.beginPath(); c.arc(0, -27, 4.4, 0, 6.283); c.clip(); c.fillStyle = 'rgba(244,214,120,.92)'; c.fillRect(-5, -31, 10, 9); c.restore(); } // masque de beauté jaune (Mayotte)
    const brow = (l1, l2, r1, r2) => { L(c, [-3.3, l1, -0.9, l2], 0.9, INK); L(c, [0.9, r1, 3.3, r2], 0.9, INK); };
    if (o.pose !== 'binocs') {
      if (o.sunglasses) { RR(c, -4.4, ey - 1.5, 3.9, 2.8, 1, '#111', 0); RR(c, 0.5, ey - 1.5, 3.9, 2.8, 1, '#111', 0); L(c, [-0.6, ey - 0.6, 0.6, ey - 0.6], 0.8); }
      else {
        const er = ex === 'surprised' ? 0.8 : 0.62;
        E(c, -1.85, ey, 1.25, ex === 'surprised' ? 1.35 : 1.1, '#ffffff', 0); E(c, 1.85, ey, 1.25, ex === 'surprised' ? 1.35 : 1.1, '#ffffff', 0);
        C(c, -1.75, ey + 0.1, er, INK, 0); C(c, 1.95, ey + 0.1, er, INK, 0);
        if (o.glasses) { L(c, [-0.6, ey, 0.6, ey], 0.8); C(c, -2.1, ey, 1.6, null, 0.9); C(c, 2.1, ey, 1.6, null, 0.9); }
      }
      if (ex === 'sad') brow(ey - 1.6, ey - 2.6, ey - 2.6, ey - 1.6);
      else if (ex === 'angry') brow(ey - 2.6, ey - 1.5, ey - 1.5, ey - 2.6);
      else if (ex === 'surprised') brow(ey - 2.9, ey - 3.1, ey - 3.1, ey - 2.9);
    }
    const my = -23.9;
    if (o.beard && ex !== 'talk' && ex !== 'surprised') return;
    c.lineWidth = 1.1; c.strokeStyle = '#1a0606'; c.beginPath();
    if (ex === 'happy') { c.moveTo(-1.9, my - 0.6); c.quadraticCurveTo(0, my + 1.6, 1.9, my - 0.6); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.stroke(); }
    else if (ex === 'sad') { c.arc(0, my + 1.2, 1.9, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
    else if (ex === 'talk') { E(c, 0, my, 1.5, 1.1, '#7a1414', 0.8); L(c, [-0.9, my - 0.5, 0.9, my - 0.5], 0.6, '#ffffff'); }
    else if (ex === 'surprised') { E(c, 0, my, 1, 1.35, '#7a1414', 0.8); }
    else { c.moveTo(-1.1, my); c.lineTo(1.1, my); c.stroke(); }
    if (o.tears) { E(c, -2.3, ey + 1.9, 0.6, 1, '#5bc0eb', 0); E(c, 2.3, ey + 2.4, 0.6, 1, '#5bc0eb', 0); }
  }

  function bbOf(o) {
    switch (o.type) {
      case 'building': return [o.x - 10, o.y - 10, o.x + o.w + 12, o.y + o.d + 12];
      case 'church': return [o.x - 10, o.y - 140, o.x + o.w + 12, o.y + o.d + 12];
      case 'person': return [o.x - 22, o.y - 50, o.x + 22, o.y + 8];
      case 'tree': return [o.x - o.r * 1.6, o.y - o.r * 2.9, o.x + o.r * 1.6, o.y + o.r];
      case 'banner': return [o.x1 - 80, o.y - 80, o.x2 + 80, o.y + 10];
      case 'fort': return [o.x - 50, o.y - 100, o.x + o.w + 50, o.y + o.h + 50];
      case 'tower': return [o.x - 10, o.y - (o.tall || 160) - 20, o.x + o.w + 12, o.y + o.d + 12];
      case 'temple': return [o.x - 10, o.y - 90, o.x + o.w + 12, o.y + o.d + 12];
      case 'ironchurch': return [o.x - 10, o.y - 110, o.x + o.w + 12, o.y + o.d + 12];
      case 'mall': case 'markethall': case 'stadium': return [o.x - 20, o.y - 40, o.x + o.w + 20, o.y + o.d + 60];
      case 'railing': return [o.x - 5, o.y - 20, o.x + o.w + 5, o.y + 8];
      case 'ruins': return [o.x - 10, o.y - o.h - 10, o.x + o.w + 10, o.y + 30];
      case 'bridge': return [o.x - o.w / 2 - 10, o.y - 70, o.x + o.w / 2 + 10, o.y + 40];
      case 'plane': return [o.x - 60, o.y - 45, o.x + 65, o.y + 45];
      case 'lighthouse': case 'turbine': return [o.x - 50, o.y - 125, o.x + 50, o.y + 30];
      case 'rocket': return [o.x - 60, o.y - 150, o.x + 60, o.y + 30];
      case 'mosque': return [o.x - 10, o.y - 80, o.x + o.w + 12, o.y + o.d + 12];
      default: return [o.x - 90, o.y - 100, o.x + 90, o.y + 40];
    }
  }

  // ---------- Scène ----------
  function Scene(canvas, world) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.world = world;
    this.cam = { x: world.W / 2, y: world.H / 2, z: 0.3 };
    this.marks = []; this.pins = []; this.selectedPin = null; this.zone = null; this.ripples = []; this.anim = null;
    this.dirty = true; this.onTap = null; this.vw = 0; this.vh = 0;
    world.objects.forEach(o => { if (o.sy == null) o.sy = o.y; if (!o.bb) o.bb = bbOf(o); });
    world.objects.sort((a, b) => a.sy - b.sy);
    world.ground.forEach(g => {
      if (g.bb) return;
      g.bb = g.type === 'path'
        ? [Math.min(g.x1, g.x2) - 20, Math.min(g.y1, g.y2) - 20, Math.max(g.x1, g.x2) + 20, Math.max(g.y1, g.y2) + 20]
        : [g.x, g.y, g.x + g.w, g.y + g.h];
    });
    this._bind();
    // Réajuste la zone de dessin dès que sa taille change (panneau, rotation du téléphone…)
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
    const loop = () => { this._tick(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // Change de commune sans recréer la scène
  Scene.prototype.setWorld = function (world) {
    world.objects.forEach(o => { if (o.sy == null) o.sy = o.y; if (!o.bb) o.bb = bbOf(o); });
    if (!world._sorted) { world.objects.sort((a, b) => a.sy - b.sy); world._sorted = true; }
    world.ground.forEach(g => {
      if (g.bb) return;
      g.bb = g.type === 'path'
        ? [Math.min(g.x1, g.x2) - 20, Math.min(g.y1, g.y2) - 20, Math.max(g.x1, g.x2) + 20, Math.max(g.y1, g.y2) + 20]
        : [g.x, g.y, g.x + g.w, g.y + g.h];
    });
    this.world = world; this.marks = []; this.pins = []; this.zone = null; this.anim = null;
    this.cam = { x: world.W / 2, y: world.H / 2, z: this.vw ? this.vw / world.W : 0.3 };
    if (this.vw) { this.minZ = Math.min(this.vw / world.W, this.vh / world.H); this.clamp(); }
    this.dirty = true;
  };

  Scene.prototype.resize = function () {
    const r = this.c.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    this.vw = r.width; this.vh = r.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.c.width = Math.round(this.vw * this.dpr); this.c.height = Math.round(this.vh * this.dpr);
    this.minZ = Math.min(this.vw / this.world.W, this.vh / this.world.H);
    this.maxZ = 5.5;
    if (!this._init) { this._init = true; this.cam.z = this.vw / this.world.W; }
    this.clamp(); this.dirty = true;
  };

  Scene.prototype.clamp = function () {
    const cam = this.cam, W = this.world.W, H = this.world.H;
    cam.z = Math.max(this.minZ || 0.1, Math.min(this.maxZ || 3, cam.z));
    const hw = this.vw / 2 / cam.z, hh = this.vh / 2 / cam.z;
    cam.x = W <= 2 * hw ? W / 2 : Math.max(hw, Math.min(W - hw, cam.x));
    cam.y = H <= 2 * hh ? H / 2 : Math.max(hh, Math.min(H - hh, cam.y));
  };

  Scene.prototype.toWorld = function (sx, sy) {
    return { x: this.cam.x + (sx - this.vw / 2) / this.cam.z, y: this.cam.y + (sy - this.vh / 2) / this.cam.z };
  };

  Scene.prototype._zoomAt = function (sx, sy, f) {
    const b = this.toWorld(sx, sy);
    this.cam.z = Math.max(this.minZ, Math.min(this.maxZ, this.cam.z * f));
    const a = this.toWorld(sx, sy);
    this.cam.x += b.x - a.x; this.cam.y += b.y - a.y;
    this.clamp(); this.dirty = true;
  };

  Scene.prototype.zoomBy = function (f) {
    this.flyTo(this.cam.x, this.cam.y, this.cam.z * f, 250);
  };

  Scene.prototype.flyTo = function (x, y, z, ms) {
    z = Math.max(this.minZ, Math.min(this.maxZ, z));
    this.anim = { from: { x: this.cam.x, y: this.cam.y, z: this.cam.z }, to: { x, y, z }, t0: performance.now(), ms: ms || 600 };
  };

  Scene.prototype._bind = function () {
    const c = this.c, P = new Map();
    let tap = null, pinch = null;
    const local = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pinchState = () => {
      const v = [...P.values()]; const a = v[0], b = v[1];
      return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) };
    };
    c.addEventListener('pointerdown', e => {
      try { c.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
      P.set(e.pointerId, local(e)); this.anim = null;
      if (P.size === 1) { const p = local(e); tap = { x: p.x, y: p.y, t: performance.now(), moved: false }; }
      else { tap = null; pinch = pinchState(); }
    });
    c.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return;
      const prev = P.get(e.pointerId), cur = local(e); P.set(e.pointerId, cur);
      if (P.size === 1) {
        this.cam.x -= (cur.x - prev.x) / this.cam.z; this.cam.y -= (cur.y - prev.y) / this.cam.z;
        this.clamp(); this.dirty = true;
        if (tap && Math.hypot(cur.x - tap.x, cur.y - tap.y) > 9) tap.moved = true;
      } else if (P.size >= 2) {
        const s = pinchState();
        if (pinch) {
          this._zoomAt(s.cx, s.cy, s.d / pinch.d);
          this.cam.x -= (s.cx - pinch.cx) / this.cam.z; this.cam.y -= (s.cy - pinch.cy) / this.cam.z;
          this.clamp();
        }
        pinch = s; this.dirty = true;
      }
    });
    const up = e => {
      if (!P.has(e.pointerId)) return;
      const p = local(e); P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      if (P.size === 0) {
        if (tap && !tap.moved && performance.now() - tap.t < 650 && this.onTap) {
          const w = this.toWorld(p.x, p.y); this.onTap(w.x, w.y);
        }
        tap = null;
      }
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', e => { P.delete(e.pointerId); tap = null; pinch = null; });
    c.addEventListener('wheel', e => {
      e.preventDefault(); this.anim = null;
      const p = local(e); this._zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0016));
    }, { passive: false });
  };

  Scene.prototype.hitTest = function (wx, wy) {
    let best = null, bestScore = 1;
    const hs = this.world.hotspots;
    for (const id in hs) {
      const h = hs[id];
      const reff = Math.max(h.r, Math.min(22 / this.cam.z, 45));
      const s = Math.hypot(wx - h.x, wy - h.y) / reff;
      if (s < bestScore) { bestScore = s; best = id; }
    }
    return best;
  };

  Scene.prototype.setPins = function (p, sel) { this.pins = p || []; this.selectedPin = sel || null; this.dirty = true; };
  Scene.prototype.hitPin = function (wx, wy) {
    const s = Math.max(14, 13 / this.cam.z);
    let best = null, bd = s * 1.6;
    for (const p of this.pins) { const d = Math.hypot(wx - p.x, wy - (p.y - s * 1.5)); if (d < bd) { bd = d; best = p; } }
    return best;
  };
  Scene.prototype.ripple = function (x, y) { this.ripples.push({ x, y, t0: performance.now() }); this.dirty = true; };
  Scene.prototype.setMarks = function (m) { this.marks = m; this.dirty = true; };
  Scene.prototype.setZone = function (z) { this.zone = z; this.dirty = true; };

  Scene.prototype._tick = function () {
    const now = performance.now();
    if (this.anim) {
      const a = this.anim, t = Math.min(1, (now - a.t0) / a.ms), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.cam.x = a.from.x + (a.to.x - a.from.x) * e;
      this.cam.y = a.from.y + (a.to.y - a.from.y) * e;
      this.cam.z = Math.exp(Math.log(a.from.z) + (Math.log(a.to.z) - Math.log(a.from.z)) * e);
      this.clamp(); this.dirty = true;
      if (t >= 1) this.anim = null;
    }
    if (this.ripples.length) { this.ripples = this.ripples.filter(r => now - r.t0 < 450); this.dirty = true; }
    if (this.dirty && this.vw) { this.dirty = false; this._draw(now); }
  };

  Scene.prototype._draw = function (now) {
    const c = this.ctx, z = this.cam.z, d = this.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#3f93c9'; c.fillRect(0, 0, this.c.width, this.c.height);
    c.setTransform(d * z, 0, 0, d * z, d * (this.vw / 2 - this.cam.x * z), d * (this.vh / 2 - this.cam.y * z));
    // Au-delà des bords du plan : prolonge la mer ou la terre selon le côté
    const ed = this.world.edges || { n: '#7fb85e', s: '#3f93c9', w: '#7fb85e', e: '#7fb85e' }, Wd = this.world.W, Hd = this.world.H;
    c.fillStyle = ed.n; c.fillRect(-5000, -5000, Wd + 10000, 5000);
    c.fillStyle = ed.s; c.fillRect(-5000, Hd, Wd + 10000, 5000);
    c.fillStyle = ed.w; c.fillRect(-5000, 0, 5000, Hd);
    c.fillStyle = ed.e; c.fillRect(Wd, 0, 5000, Hd);
    const v = [this.cam.x - this.vw / 2 / z, this.cam.y - this.vh / 2 / z, this.cam.x + this.vw / 2 / z, this.cam.y + this.vh / 2 / z];
    const vis = b => !(b[2] < v[0] || b[0] > v[2] || b[3] < v[1] || b[1] > v[3]);
    for (const g of this.world.ground) if (vis(g.bb)) G[g.type](c, g);
    for (const o of this.world.objects) if (vis(o.bb)) O[o.type](c, o);
    if (window.MK_SAISON) for (const o of this.world.objects) if (o.type === 'building' && vis(o.bb)) MK_SAISON_DECO(c, o, MK_SAISON.id);

    if (this.zone) {
      c.setLineDash([14 / z, 9 / z]); C(c, this.zone.x, this.zone.y, this.zone.r, 'rgba(244,163,0,.12)', 0);
      c.lineWidth = 4 / z; c.strokeStyle = '#f4a300'; c.beginPath(); c.arc(this.zone.x, this.zone.y, this.zone.r, 0, 6.2832); c.stroke();
      c.setLineDash([]);
    }
    // Traits de trajet : relient les étapes trouvées d'un même personnage, dans l'ordre
    const groups = {};
    for (const m of this.marks) if (m.trail) (groups[m.trail] = groups[m.trail] || []).push(m);
    for (const k in groups) {
      const g = groups[k].sort((a, b) => a.n - b.n), col = g[0].color || '#2a9d8f', r = Math.max(24, 16 / z);
      for (let i = 0; i < g.length - 1; i++) {
        const a = g[i], b = g[i + 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
        if (len < 2 * r + 4) continue;
        const ux = dx / len, uy = dy / len, ax = a.x + ux * r, ay = a.y + uy * r, bx = b.x - ux * r, by = b.y - uy * r;
        c.setLineDash([Math.max(10, 12 / z), Math.max(7, 8 / z)]);
        L(c, [ax, ay, bx, by], Math.max(6, 6 / z), 'rgba(255,255,255,.85)');
        L(c, [ax, ay, bx, by], Math.max(3.5, 3.5 / z), col);
        c.setLineDash([]);
        const h = Math.max(14, 13 / z);
        poly(c, [bx, by, bx - ux * h - uy * h * 0.6, by - uy * h + ux * h * 0.6, bx - ux * h + uy * h * 0.6, by - uy * h - ux * h * 0.6], col, Math.max(1.2, 1.2 / z));
      }
    }
    for (const m of this.marks) {
      const r = Math.max(24, 16 / z), col = m.color || '#2a9d8f';
      c.lineWidth = Math.max(3, 3 / z); c.strokeStyle = col; c.beginPath(); c.arc(m.x, m.y, r, 0, 6.2832); c.stroke();
      const br = Math.max(9, 9 / z);
      C(c, m.x + r * 0.75, m.y - r * 0.75, br, col, Math.max(1.5, 1.5 / z));
      c.font = `bold ${br * 1.3}px system-ui, sans-serif`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(m.n), m.x + r * 0.75, m.y - r * 0.75 + br * 0.05);
    }
    // Dossiers d'enquête (plan de la commune)
    for (const p of this.pins) {
      const s = Math.max(14, 13 / z), cy = p.y - s * 1.5, col = p.done ? '#2a9d8f' : p.playable ? '#f4a300' : '#bdb5a6';
      E(c, p.x, p.y, s * 0.6, s * 0.25, 'rgba(0,0,0,.25)', 0);
      poly(c, [p.x - s * 0.55, cy + s * 0.6, p.x, p.y, p.x + s * 0.55, cy + s * 0.6], col, Math.max(1.5, 1.6 / z));
      C(c, p.x, cy, s, col, Math.max(1.8, 2 / z));
      if (p === this.selectedPin) { c.lineWidth = Math.max(3, 3 / z); c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(p.x, cy, s * 1.3, 0, 6.2832); c.stroke(); }
      c.font = `900 ${s * 1.15}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = p.playable ? INK : '#6d6d6d'; c.fillText(p.done ? '✓' : String(p.n), p.x, cy + s * 0.06);
    }
    for (const rp of this.ripples) {
      const t = (now - rp.t0) / 450;
      c.globalAlpha = 1 - t; c.lineWidth = 3 / z; c.strokeStyle = '#ffffff';
      c.beginPath(); c.arc(rp.x, rp.y, (8 + 26 * t) / z, 0, 6.2832); c.stroke();
      c.globalAlpha = 1;
    }
  };

  window.MK_Scene = Scene;
})();
