// Générateur de scène : construit le plan d'une commune selon SA géographie.
// Plan stylisé et fictionnalisé, pas un relevé exact.
// Formes (MK_COMMUNES_FORME dans communes-data.js) :
//  ville   : grand bourg en quadrillage le long de la mer
//  cotier  : bourg en long sur la route du bord de mer, mornes derrière
//  falaise : bourg sur le plateau, falaises, route en lacets jusqu'à l'anse
//  plaine  : bourg dans la plaine, champs de canne, mangrove sur la côte
//  foret   : commune de l'intérieur, forêt dense, routes qui serpentent
// mer : 'sud' | 'nord' | 'ouest' | 'est' (côté où se trouve la mer)
// vert : 0 à 1 (quantité de verdure) ; taille : petit | moyen | grand
window.MK_buildCommune = function (cfg) {
  const F = Object.assign({ forme: 'cotier', mer: 'sud', taille: 'petit', vert: 0.5 }, cfg, (window.MK_COMMUNES_FORME || {})[cfg.id] || {});
  // Identité visuelle de chaque île : maisons, toits, mer, sable, routes, arbres, véhicules, tenues.
  const THEMES = {
    mq: { roofs: ['#c0392b', '#2e7d5b', '#8a8f96', '#b5651d', '#3d6fa8', '#a0522d'], walls: ['#f6d365', '#9fd3c7', '#f7a8b8', '#fbe7c6', '#b8e0f6', '#f4b183', '#d5e8a4', '#ffffff'],
      styles: [null, null, null, 'lambrequin'], sea: '#3f93c9', sand: '#f3e2b3', trees: [null, null, null, 'palm', 'flamboyant'] },
    gp: { roofs: ['#8a8f96', '#3d6fa8', '#2e7d5b', '#e9e5dc', '#c0392b'], walls: ['#ffffff', '#f7c8d8', '#b8e0f6', '#fdf0a6', '#c7f0db', '#ffd6a5'],
      styles: ['colonial', 'colonial', null, 'lambrequin'], sea: '#22b3c6', sand: '#fbf3dd', trees: ['palm', 'palm', null, 'flamboyant'] },
    re: { roofs: ['#c0392b', '#2e7d5b', '#8a8f96', '#3d6fa8'], walls: ['#ffffff', '#fdf0a6', '#c7f0db', '#f7c8d8', '#b8e0f6'],
      styles: ['lambrequin', 'lambrequin', 'lambrequin', null], sea: '#1f62a8', sand: '#6f6a66', land: '#6fa85a', trees: ['tamarin', 'filao', 'fougere', 'palm', null], bus: true },
    gf: { roofs: ['#8a8f96', '#a0522d', '#6d6d6d', '#3d6fa8'], walls: ['#d5b48a', '#e8d5b5', '#9fd3c7', '#f4b183', '#ffffff'],
      styles: ['stilts', 'stilts', null], sea: '#8f7d55', sand: '#c9a874', dirtColor: '#b5552a', land: '#5f9b48', trees: ['fromager', 'palm', null, null], carbet: true, pirogue: true },
    yt: { roofs: ['#d9d4cb', '#c9c2b5', '#bdb5a6', '#e2ddd3'], walls: ['#ffffff', '#f7c8d8', '#c7f0db', '#fdf0a6', '#b8e0f6', '#ffd6a5'],
      styles: ['cube', 'cube', 'cube', null], sea: '#17b5bf', sand: '#fff6e0', trees: ['baobab', 'palm', null, 'palm'], banga: true, mahorais: true }
  };
  const TH = THEMES[F.theme || 'mq'] || THEMES.mq;
  const W = 1400, H = 2000;
  const rng = MK_rng(cfg.seed || 1);
  const R = (a, b) => a + rng() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const pick = a => a[Math.floor(rng() * a.length)];
  const ground = [], objects = [], hotspots = {};
  const add = o => { objects.push(o); return o; };
  const g = o => { ground.push(o); return o; };

  // ---------- Repère « le long de la côte » (s) / « depuis la mer » (d) ----------
  const side = F.forme === 'foret' ? null : F.mer;
  const lateral = side === 'ouest' || side === 'est';
  const LEN = lateral ? H : W, DEP = lateral ? W : H;
  const P = (s, d) => !side || side === 'sud' ? [s, H - d] : side === 'nord' ? [s, d] : side === 'ouest' ? [d, s] : [W - d, s];
  const RECT = (s0, d0, s1, d1) => { const a = P(s0, d0), b = P(s1, d1); return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) }; };

  const occ = [], roads = [];
  const hit = (r, pad) => occ.some(o => r.x < o.x + o.w + pad && r.x + r.w + pad > o.x && r.y < o.y + o.h + pad && r.y + r.h + pad > o.y);
  const segDist = (x, y, a, b, c2, d2) => { const vx = c2 - a, vy = d2 - b, l = vx * vx + vy * vy || 1; let t = ((x - a) * vx + (y - b) * vy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a - t * vx, y - b - t * vy); };
  const nearRoad = (x, y, m) => roads.some(rd => { for (let i = 0; i < rd.pts.length - 2; i += 2) if (segDist(x, y, rd.pts[i], rd.pts[i + 1], rd.pts[i + 2], rd.pts[i + 3]) < rd.w / 2 + m) return true; return false; });
  const rectFree = (r, pad) => !hit(r, pad) && !nearRoad(r.x + r.w / 2, r.y + r.h / 2, Math.max(r.w, r.h) / 2 + 2) && r.x > 0 && r.y > 0 && r.x + r.w < W && r.y + r.h < H;
  function road(sdPts, w, dirt) {
    const pts = []; for (let i = 0; i < sdPts.length; i += 2) { const p = P(sdPts[i], sdPts[i + 1]); pts.push(p[0], p[1]); }
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    const rd = { type: 'roadpath', pts, w, dirt, dirtColor: TH.dirtColor, bb: [Math.min(...xs) - w, Math.min(...ys) - w, Math.max(...xs) + w, Math.max(...ys) + w] };
    roads.push(rd); return rd;
  }
  function wiggle(s0, d0, s1, d1, amp, n) {
    const out = []; for (let k = 0; k <= n; k++) { const t = k / n; out.push(s0 + (s1 - s0) * t + (k && k < n ? Math.sin(t * 7 + s0) * amp : 0), d0 + (d1 - d0) * t); } return out;
  }

  const ROOFS = TH.roofs;
  const WALLS = TH.walls;
  const SHUT = ['#2e7d5b', '#3b6e8f', '#8b3a3a', '#2b4f81'];
  const buildings = [];
  function bld(x, y, w, d, o) {
    o = o || {};
    const h = o.h || Math.round(Math.max(20, Math.min(46, d * 0.38)));
    const style = o.style !== undefined ? o.style : pick(TH.styles);
    const b = add(Object.assign({ type: 'building', x, y, w, d, h: style === 'colonial' ? Math.max(h, 40) : h, roof: pick(ROOFS), wall: pick(WALLS), shut: pick(SHUT), doorAt: rng(), sy: y + d, style, tank: style === 'cube' && rng() < 0.4, rebar: style === 'cube' && rng() < 0.25 }, o));
    occ.push({ x, y, w, h: d }); buildings.push(b); return b;
  }
  function fillLot(r) { // remplit un îlot (rectangle monde) de maisons sur deux rangées
    g({ type: 'lot', x: r.x, y: r.y, w: r.w, h: r.h });
    const rows = r.h > 150 ? 2 : 1, depth = r.h / rows;
    for (let k = 0; k < rows; k++) {
      let x = r.x;
      while (r.x + r.w - x >= 40) {
        let w = RI(62, 115); if (r.x + r.w - x - w < 42) w = r.x + r.w - x;
        const d = Math.min(depth - 6, RI(60, 100)), y = k === rows - 1 && rows > 1 ? r.y + r.h - d - 3 : r.y + 3;
        if (rng() < 0.1 + F.vert * 0.15) add({ type: 'tree', x: x + w / 2, y: y + d - 4, r: R(12, 17) });
        else bld(x + 3, y, w - 6, d);
        x += w;
      }
    }
    occ.push(r);
  }

  // ---------- Profil de la commune ----------
  const plaine = F.forme === 'plaine', falaise = F.forme === 'falaise', foret = F.forme === 'foret';
  const S = side ? (falaise ? 200 : 240) : 0;
  const BEACH = !side || falaise ? 0 : (F.port ? 60 : 80);
  const CLIFF = falaise ? 110 : 0;
  const RW = 54;
  const dRoad = S + BEACH + CLIFF + 34;
  const townDepth = { petit: 300, moyen: 560, grand: 820 }[F.taille] || 300;
  const townHalf = Math.min(LEN / 2 - 40, ({ petit: 300, moyen: 460, grand: 640 }[F.taille] || 300) * (F.forme === 'cotier' ? 1.35 : 1));
  const sc = LEN / 2 + R(-70, 70);
  const d0 = !side ? DEP * 0.4 : dRoad + RW / 2;

  // Sol : terre verte plus ou moins boisée
  g({ type: 'fill', x: 0, y: 0, w: W, h: H, fill: plaine ? '#c9d690' : TH.land || (F.vert > 0.7 ? '#7fb85e' : '#93c472') });
  if (F.relief === 'pelee') g({ type: 'volcano', x: lateral ? W * 0.62 : W * 0.5, y: 10, w: 1000, h: 320, bb: [0, 0, W, 340] });
  if (side) {
    const sea = RECT(0, 0, LEN, S); g(Object.assign({ type: 'sea', color: TH.sea }, sea));
    if (falaise) g(Object.assign({ type: 'cliff' }, RECT(0, S, LEN, S + CLIFF)));
    else if (F.port) g(Object.assign({ type: 'quay' }, RECT(0, S, LEN, S + BEACH)));
    else g(Object.assign({ type: 'beach', black: F.plage === 'noir', sand: TH.sand }, RECT(0, S, LEN, S + BEACH)));
    if (plaine) g(Object.assign({ type: 'mangrove' }, RECT(0, S - 60, LEN * 0.38, S + BEACH + 40)));
    occ.push(RECT(0, 0, LEN, S + BEACH + CLIFF));
  }
  // Zone du bourg
  const town = RECT(sc - townHalf, d0 - (side ? 10 : 0), sc + townHalf, d0 + townDepth);
  g(Object.assign({ type: 'fill', fill: '#d8ccb2' }, town));

  // ---------- Routes ----------
  if (side) road([0, dRoad, LEN, dRoad], RW);
  const streetsD = [d0 - (side ? RW / 2 : 0)];
  const nRows = Math.max(1, Math.round(townDepth / 290));
  for (let k = 1; k <= nRows; k++) { const d = d0 + k * townDepth / nRows; streetsD.push(d); road([sc - townHalf, d, sc + townHalf, d], k === nRows ? 40 : 46); }
  if (!side) road([sc - townHalf, d0, sc + townHalf, d0], 46);
  const streetsS = [];
  for (let s = sc - townHalf; s <= sc + townHalf + 1; s += R(250, 340)) streetsS.push(Math.min(s, sc + townHalf));
  if (streetsS[streetsS.length - 1] < sc + townHalf - 60) streetsS.push(sc + townHalf);
  streetsS.forEach(s => road([s, side ? dRoad : d0, s, d0 + townDepth], 42));
  // Routes vers les mornes ou à travers la forêt
  const far = [];
  const exitS = streetsS[Math.floor(streetsS.length / 2)];
  far.push(road(wiggle(exitS, d0 + townDepth, exitS + R(-260, 260), DEP, 120 + F.vert * 80, 10), 34, F.vert > 0.75));
  if (foret) {
    far.push(road(wiggle(0, d0 + townDepth * 0.5, sc - townHalf, d0 + townDepth * 0.5, 0, 1), 40));
    far.push(road(wiggle(sc + townHalf, d0 + townDepth * 0.5, LEN, d0 + townDepth * 0.5 + R(-120, 120), 60, 6), 40));
    far.push(road(wiggle(exitS - 100, d0, exitS - 260, 0, 140, 8), 34));
  } else if (F.taille !== 'petit' || rng() < 0.6) {
    const s2 = streetsS[0];
    far.push(road(wiggle(s2, d0 + townDepth, s2 - R(80, 300), DEP, 160, 9), 28, true));
  }
  // Route en lacets vers l'anse (falaise)
  let anseS = null;
  if (falaise) {
    anseS = sc + townHalf * 0.6;
    g(Object.assign({ type: 'beach', black: F.plage === 'noir' }, RECT(anseS - 110, S - 10, anseS + 110, S + CLIFF)));
    road([anseS - 40, dRoad, anseS + 40, S + CLIFF * 0.7, anseS - 30, S + CLIFF * 0.35, anseS + 20, S + 10], 26, true);
  }
  // Rivière
  let riverS = null;
  if (F.riviere) {
    riverS = Math.min(LEN - 60, sc + townHalf * (0.35 + rng() * 0.3));
    const pts = []; for (let k = 0; k <= 12; k++) { const d = DEP - k * (DEP - S + 20) / 12; const p = P(riverS + Math.sin(k * 1.3) * 26, Math.max(S - 30, d)); pts.push(p[0], p[1]); }
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    g({ type: 'river', pts, w: 42, bb: [Math.min(...xs) - 40, Math.min(...ys) - 40, Math.max(...xs) + 40, Math.max(...ys) + 40] });
    occ.push(RECT(riverS - 46, S, riverS + 46, DEP));
  }
  roads.forEach(r => g(r));

  // ---------- Place du bourg : église, marché, kiosque ----------
  const lieux = (typeof MK_lieuxConnus === 'function') ? MK_lieuxConnus(cfg.id, cfg.lieux || []) : (cfg.lieux || []), lieuxPos = [];
  const churchLieu = lieux.find(l => l.t === 'eglise');
  const churchAtSea = churchLieu && churchLieu.mer && side;
  const iMid = Math.max(0, Math.floor(streetsS.length / 2) - 1);
  const pl = RECT(streetsS[iMid] + 26, streetsD[0] + RW / 2 + 6, streetsS[iMid + 1 < streetsS.length ? iMid + 1 : iMid] - 26, streetsD[1] - 26);
  g(Object.assign({ type: 'plaza' }, pl));
  occ.push(pl);
  const placeC = [pl.x + pl.w / 2, pl.y + pl.h / 2];
  if (!churchAtSea) {
    const cw = Math.min(240, pl.w - 30), cd = Math.min(190, pl.h * 0.55);
    add({ type: F.culte === 'mosquee' ? 'mosque' : 'church', x: placeC[0] - cw / 2, y: pl.y + 10, w: cw, d: cd, h: 62, roof: F.culte === 'mosquee' ? '#e9e4d8' : '#8a8f96', wall: '#fff2d9', shut: '#3b6e8f', doorAt: 0.5, sy: pl.y + 10 + cd });
    add({ type: 'bubble', x: placeC[0], y: pl.y + cd + 32, text: churchLieu ? churchLieu.l : 'Église', sy: pl.y + cd + 20 });
  }
  const FRUITS = ['#f28c28', '#f4c430', '#7cb342', '#d62828', '#8d6e63', '#ff7043'];
  const stallY = pl.y + pl.h - 22;
  for (let x = pl.x + 50; x < pl.x + pl.w - 40; x += 95) add({ type: 'stall', x, y: stallY, w: 66, cloth: pick(['#d62828', '#2a9d8f', '#3d6fa8', '#f4a300']), fruits: FRUITS.slice(RI(0, 3)) });

  // ---------- Îlots du bourg ----------
  for (let i = 0; i < streetsD.length - 1; i++) for (let j = 0; j < streetsS.length - 1; j++) {
    const r = RECT(streetsS[j] + 26, streetsD[i] + (i === 0 && side ? RW / 2 : 23) + 4, streetsS[j + 1] - 26, streetsD[i + 1] - 24);
    if (r.w < 60 || r.h < 60 || hit(r, -4)) continue;
    if (rng() < F.vert * 0.3) { g(Object.assign({ type: 'grass' }, r)); for (let k = 0; k < 5; k++) add({ type: 'tree', x: r.x + R(15, r.w - 15), y: r.y + R(25, r.h - 5), r: R(13, 19) }); occ.push(r); }
    else fillLot(r);
  }
  // Maisons du bord de mer (côté plage de la route), pour les bourgs côtiers
  if (side && F.forme !== 'plaine') {
    for (let s = 40; s < LEN - 40; s += R(110, 220)) {
      if (Math.abs(s - sc) < townHalf) continue;
      const r = RECT(s, dRoad + RW / 2 + 8, s + R(60, 90), dRoad + RW / 2 + 8 + R(60, 80));
      if (rectFree(r, 6)) bld(r.x, r.y, r.w, r.h);
    }
  }

  // ---------- Lieux de la commune ----------
  const farD0 = d0 + townDepth + 120;
  const slot = {
    mer: side ? [[LEN * 0.22, S * 0.5], [LEN * 0.8, S * 0.45], [LEN * 0.52, S * 0.3], [LEN * 0.66, S * 0.62]] : [],
    cote: side ? [[LEN * 0.1, S + BEACH + CLIFF * 0.5], [LEN * 0.9, S + BEACH + CLIFF * 0.5], [LEN * 0.3, S + BEACH + CLIFF * 0.5], [LEN * 0.72, S + BEACH + CLIFF * 0.5]] : [],
    morne: [], campagne: []
  };
  // points le long des routes des mornes, bien espacés
  far.forEach(rd => {
    for (let i = 2; i < rd.pts.length - 2; i += 4) {
      const x = rd.pts[i] + R(70, 110) * (rng() < 0.5 ? -1 : 1), y = rd.pts[i + 1];
      if (x > 60 && x < W - 60 && y > 80 && y < H - 40 && !occ.some(o => x > o.x - 20 && x < o.x + o.w + 20 && y > o.y - 20 && y < o.y + o.h + 20)) slot.morne.push([x, y]);
    }
  });
  for (let k = 0; k < 6; k++) { const p = P(R(80, LEN - 80), R(farD0, DEP - 100)); slot.morne.push(p); }
  slot.campagne = slot.morne;
  slot.mer = slot.mer.map(([s, d]) => P(s, d)); slot.cote = slot.cote.map(([s, d]) => P(s, d));
  const used = [];
  // un bâtiment nommé prend la forme qui le fait reconnaître
  function landmarkType(b, l) {
    const s = l.l || '';
    if (/cathédrale de fer/i.test(s)) b.type = 'ironchurch';
    else if (/temple/i.test(s)) b.type = 'temple';
    else if (/mosquée/i.test(s)) b.type = 'mosque';
    else if (/marché/i.test(s) || l.t === 'marche') { b.type = 'markethall'; b.h = Math.max(b.h, 30); }
    else if (/centre commercial|galleria|destreland|génipa/i.test(s)) b.type = 'mall';
    else if (/^tour |tours /i.test(s)) { b.type = 'tower'; b.tall = 150; }
    if (b.type !== 'building') b.style = null;
    return b;
  }
  const take = z => {
    const L0 = slot[z] || [];
    while (L0.length) { const p = L0.shift(); if (used.every(u => Math.hypot(u[0] - p[0], u[1] - p[1]) > 170)) { used.push(p); return p; } }
    return null;
  };
  let nStatue = 0;
  const statueSpots = [[pl.x + 30, pl.y + pl.h * 0.6], [pl.x + pl.w - 30, pl.y + pl.h * 0.6], [placeC[0], pl.y + pl.h * 0.72]];
  const labelPool = buildings.filter(b => b.w > 70 && Math.abs(b.x - placeC[0]) + Math.abs(b.y - placeC[1]) < 700).sort((a, b) => (Math.abs(a.x - placeC[0]) + Math.abs(a.y - placeC[1])) - (Math.abs(b.x - placeC[0]) + Math.abs(b.y - placeC[1])));
  lieux.forEach((l, i) => {
    let p = null;
    const z = l.z || ({ phare: 'cote', fort: 'cote', rocher: side ? 'mer' : 'morne', ilet: 'mer', yoles: 'mer' })[l.t] || 'morne';
    switch (l.t) {
      case 'eglise':
        if (churchAtSea) {
          const ps = sc, b = RECT(ps - 100, S + BEACH * 0.2, ps + 100, S + BEACH * 0.2 + 120);
          add({ type: 'church', x: b.x, y: b.y, w: b.w, d: b.h, h: 54, roof: '#8a8f96', wall: '#ffffff', shut: '#3b6e8f', doorAt: 0.5, sy: b.y + b.h });
          g(Object.assign({ type: 'pier' }, RECT(ps - 14, S * 0.2, ps + 14, S + BEACH * 0.2)));
          p = [b.x + b.w / 2, b.y + b.h];
        } else p = [placeC[0], pl.y + 40];
        break;
      case 'bat': case 'marche': case 'habitation': {
        if (l.z === 'morne' || l.z === 'campagne' || l.t === 'habitation') {
          const s = take('morne');
          if (s) { const r = { x: s[0] - 65, y: s[1] - 75, w: 130, h: 75 }; landmarkType(bld(r.x, r.y, r.w, r.h, { h: 28, label: l.l, sy: s[1] }), l); if (l.t === 'habitation') for (let k = 1; k <= 3; k++) add({ type: 'tree', kind: 'palm', x: s[0] - 50 + k * 25, y: s[1] + 20 + k * 6, r: 13 }); p = s; }
        } else {
          const b = labelPool.shift();
          if (b) { b.label = l.l; b.h = Math.max(b.h, 30); landmarkType(b, l); p = [b.x + b.w / 2, b.y + b.d]; }
        }
        break;
      }
      case 'tour': { // grande tour (ex. Tour Lumina) : remplace un immeuble du bourg
        const b = labelPool.shift();
        if (b) { b.type = 'tower'; b.label = l.l; b.tall = 150; b.wall = '#7fb3d5'; b.h = 40; p = [b.x + b.w / 2, b.y + b.d]; }
        break;
      }
      case 'mall': { const s = take('morne'); if (s) { add({ type: 'mall', x: s[0] - 120, y: s[1] - 110, w: 240, d: 110, h: 40, label: l.l, sy: s[1] }); occ.push({ x: s[0] - 130, y: s[1] - 120, w: 260, h: 180 }); p = [s[0], s[1] + 20]; } break; }
      case 'stade': { const s = take('morne'); if (s) { add({ type: 'stadium', x: s[0] - 100, y: s[1] - 70, w: 200, d: 130, label: l.l, sy: s[1] + 60 }); occ.push({ x: s[0] - 110, y: s[1] - 80, w: 220, h: 160 }); p = [s[0], s[1] + 60]; } break; }
      case 'fusee': { const s = take('morne'); if (s) { add({ type: 'rocket', x: s[0], y: s[1], label: l.l }); p = s; } break; }
      case 'phare': { const s = take('cote') || take('morne'); if (s) { add({ type: 'lighthouse', x: s[0], y: s[1], label: l.l }); p = s; } break; }
      case 'rocher': { const s = take(z) || take('morne'); if (s) { add({ type: 'rock', x: s[0], y: s[1], w: 140, h: 100, label: l.l }); p = s; } break; }
      case 'ilet': { const s = take('mer'); if (s) { g({ type: 'islet', x: s[0], y: s[1], r: 70, bb: [s[0] - 90, s[1] - 70, s[0] + 90, s[1] + 70] }); add({ type: 'bubble', x: s[0], y: s[1] + 52, text: l.l }); if (l.tombolo) { const c0 = P((side === 'ouest' || side === 'est') ? s[1] : s[0], S); g({ type: 'path', x1: c0[0], y1: c0[1], x2: s[0], y2: s[1], w: 24, color: '#f3e2b3' }); } p = s; } break; }
      case 'ruines': { const s = take('morne'); if (s) { add({ type: 'ruins', x: s[0] - 80, y: s[1], w: 160, h: 70, label: l.l }); p = s; } break; }
      case 'cascade': { const s = take('morne'); if (s) { add({ type: 'waterfall', x: s[0], y: s[1], label: l.l }); p = s; } break; }
      case 'pont': {
        if (riverS != null) { const b = P(riverS, dRoad > 0 && side ? dRoad : streetsD[streetsD.length - 1]); add({ type: 'bridge', x: b[0], y: b[1] + 10, w: 110, metal: l.metal, label: l.l, sy: b[1] + 22 }); p = b; }
        else { const s = take('morne'); if (s) { g({ type: 'river', pts: [s[0] - 10, s[1] - 130, s[0], s[1] + 70], w: 34, bb: [s[0] - 40, s[1] - 140, s[0] + 40, s[1] + 80] }); add({ type: 'bridge', x: s[0], y: s[1], w: 110, metal: l.metal, label: l.l }); p = s; } }
        break;
      }
      case 'eoliennes': { const s = take('morne'); if (s) { [-60, 0, 60].forEach((dx, k) => add({ type: 'turbine', x: s[0] + dx, y: s[1] - k * 10, a: k })); add({ type: 'bubble', x: s[0], y: s[1] + 16, text: l.l }); p = s; } break; }
      case 'moulin': { const s = take('morne'); if (s) { add({ type: 'mill', x: s[0], y: s[1], label: l.l }); p = s; } break; }
      case 'calvaire': { const s = take('morne'); if (s) { add({ type: 'calvary', x: s[0], y: s[1], label: l.l }); p = s; } break; }
      case 'statue': { const s = l.z === 'mer' ? take('mer') : statueSpots[nStatue++ % 3]; if (s) { add({ type: 'statue', x: s[0], y: s[1], kind: l.kind, label: l.l, sy: s[1] }); p = s; } break; }
      case 'fort': { const s = take('cote') || take('morne'); if (s) { add({ type: 'fort', x: s[0] - 100, y: s[1] - 60, w: 200, h: 110, sy: s[1] - 60 }); add({ type: 'bubble', x: s[0], y: s[1] + 62, text: l.l }); p = s; } break; }
      case 'avion': { const s = take('morne'); if (s) { g({ type: 'fill', x: s[0] - 200, y: s[1] - 25, w: 400, h: 50, fill: '#6d6d6d' }); add({ type: 'plane', x: s[0], y: s[1] }); add({ type: 'bubble', x: s[0], y: s[1] + 48, text: l.l }); p = s; } break; }
      case 'mangrove': {
        if (!(plaine && side)) { const s = side ? P(LEN * 0.82, S + 10) : take('morne'); if (s) g({ type: 'mangrove', x: s[0] - 160, y: s[1] - 70, w: 320, h: 140 }); p = s; }
        else p = P(LEN * 0.18, S + BEACH);
        if (p) add({ type: 'bubble', x: p[0], y: p[1] + 20, text: l.l });
        break;
      }
      case 'yoles': { const cols = ['#d62828', '#f4c430', '#2a9d8f', '#3d6fa8']; let c0 = null; for (let k = 0; k < 4; k++) { const q = P(LEN * (0.25 + k * 0.15), S * (0.45 + (k % 2) * 0.2)); if (!c0) c0 = q; add({ type: 'yole', x: q[0], y: q[1], color: cols[k], sail: pick(['#ffffff', '#f4c430', '#e07aa8', '#a8dadc']), num: k + 1, flip: k % 2 === 1 }); } add({ type: 'bubble', x: c0[0], y: c0[1] + 40, text: l.l }); p = c0; break; }
      case 'plage': { const s = side ? (falaise && anseS != null ? P(anseS, S + CLIFF * 0.4) : take('cote')) : take('morne'); if (s) { add({ type: 'bubble', x: s[0], y: s[1], text: l.l }); p = s; } break; }
      case 'champs': { const s = take('morne'); if (s) { g({ type: 'field', x: s[0] - 150, y: s[1] - 70, w: 300, h: 140, kind: pick(['canne', 'banane']) }); occ.push({ x: s[0] - 150, y: s[1] - 70, w: 300, h: 140 }); add({ type: 'bubble', x: s[0], y: s[1] + 76, text: l.l }); p = s; } break; }
      default: { const s = take('morne'); if (s) { add({ type: 'bubble', x: s[0], y: s[1], text: l.l }); p = s; } }
    }
    if (p) occ.push({ x: p[0] - 80, y: p[1] - 90, w: 160, h: 110 });
    lieuxPos[i] = p;
  });

  // ---------- Campagne : cases le long des routes, champs, forêt ----------
  far.forEach(rd => {
    for (let i = 0; i < rd.pts.length - 2; i += 2) {
      const ax = rd.pts[i], ay = rd.pts[i + 1], bx = rd.pts[i + 2], by = rd.pts[i + 3], len = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t < len; t += R(70, 130)) {
        const x = ax + (bx - ax) * t / len, y = ay + (by - ay) * t / len, sd = rng() < 0.5 ? -1 : 1;
        const nx = -(by - ay) / len, ny = (bx - ax) / len, off = rd.w / 2 + 40;
        const r = { x: x + nx * off * sd - 24, y: y + ny * off * sd - 22, w: RI(40, 58), h: RI(36, 46) };
        if (rng() < 0.75 - F.vert * 0.35 && rectFree(r, 8)) bld(r.x, r.y, r.w, r.h, { h: 18 });
      }
    }
  });
  if (plaine || F.forme === 'cotier' && F.vert < 0.6) {
    for (let k = 0, n = 0; k < 120 && n < (plaine ? 14 : 6); k++) {
      const p = P(R(20, LEN - 20), R(farD0 - 80, DEP - 20)), r = { x: p[0] - 110, y: p[1] - 60, w: RI(180, 300), h: RI(110, 160) };
      if (rectFree(r, 10)) { g(Object.assign({ type: 'field', kind: plaine ? pick(['canne', 'canne', 'banane']) : pick(['canne', 'banane']) }, r)); occ.push(r); n++; }
    }
  }
  let nForest = Math.round(F.vert * (foret ? 26 : 12));
  for (let k = 0; k < nForest * 3 && k < 90; k++) {
    const p = P(R(0, LEN - 200), R(foret ? 0 : farD0 - 60, DEP - 40)), r = { x: p[0] - 20, y: p[1] - 20, w: RI(160, 320), h: RI(110, 220) };
    if (rectFree(r, 14)) { g(Object.assign({ type: 'forest' }, r)); occ.push(r); if (--nForest <= 0) break; }
  }
  const nTrees = Math.round(60 + F.vert * 260);
  for (let k = 0, placed = 0; k < nTrees * 4 && placed < nTrees; k++) {
    const x = R(20, W - 20), y = R(30, H - 20), r = { x: x - 10, y: y - 30, w: 20, h: 30 };
    if (!hit(r, 4) && !nearRoad(x, y, 14)) { add({ type: 'tree', x, y, r: R(11, 19), kind: (k => k === 'flamboyant' ? null : k)(pick(TH.trees)), color: rng() < 0.08 ? '#d8452b' : null }); occ.push(r); placed++; }
  }
  if (side && !falaise) for (let s = 60; s < LEN; s += R(150, 260)) { const p = P(s, S + BEACH * 0.6); if (!hit({ x: p[0] - 8, y: p[1] - 30, w: 16, h: 30 }, 2)) add({ type: 'tree', kind: 'palm', x: p[0], y: p[1], r: 14 }); }
  if (side) for (let k = 0; k < 3; k++) { const p = P(R(80, LEN - 80), S * R(0.2, 0.75)); add({ type: 'boat', x: p[0], y: p[1], color: pick(['#d62828', '#2a9d8f', '#f4c430', '#ffffff']), flip: rng() < 0.5 }); }

  // ---------- Détails propres à chaque île ----------
  if (TH.banga) buildings.forEach(b => { if (b.type === 'building' && b.w < 70 && !b.label && rng() < 0.18) { b.type = 'banga'; b.style = null; b.roof = '#a0522d'; } });
  if (TH.bus) {
    let nb = 0;
    for (const rd of roads) {
      if (rd.w < 40 || nb >= 3) continue;
      const i = 2 * Math.floor(rng() * (rd.pts.length / 2 - 1)), ax = rd.pts[i], ay = rd.pts[i + 1], bx = rd.pts[i + 2], by = rd.pts[i + 3];
      if (Math.hypot(bx - ax, by - ay) < 140) continue;
      const x = (ax + bx) / 2, y = (ay + by) / 2;
      add({ type: 'bus', x, y, dir: Math.abs(bx - ax) > Math.abs(by - ay) ? 'h' : 'v', flip: rng() < 0.5, sy: y + 12 }); nb++;
    }
  }
  if (TH.carbet) {
    let nc = 0;
    for (let k = 0; k < 40 && nc < 4; k++) {
      const x = R(80, W - 80), y = R(200, H - 120), r = { x: x - 30, y: y - 50, w: 64, h: 56 };
      if (rectFree(r, 10)) { add({ type: 'carbet', x: x - 26, y, w: 52 }); occ.push(r); nc++; }
    }
  }
  if (TH.pirogue) {
    if (side) for (let k = 0; k < 3; k++) { const p = P(R(100, LEN - 100), S * R(0.55, 0.85)); add({ type: 'pirogue', x: p[0], y: p[1], color: pick(['#8b5a2b', '#2a9d8f', '#d62828']), flip: rng() < 0.5 }); }
  }

  // ---------- Passants (tous différents) ----------
  const SKINS = ['#3b2416', '#4a2c1a', '#5c3a21', '#7a4a2a', '#8d5a3b', '#a86b45', '#c68e64', '#e0b48c'];
  const SHIRTS = ['#d62828', '#2a9d8f', '#f4a300', '#ffffff', '#264653', '#e76f51', '#8ab17d', '#9b5de5',
    '#111111', '#f15bb5', '#06d6a0', '#bc6c25', '#606c38', '#ef476f', '#a8dadc', '#ffd6a5', '#7b2cbf', '#80b918', '#3a6ea5', '#f4c430'];
  const PANTS = ['#2b2d42', '#c9b28a', '#5e548e', '#6d6d6d', '#0077b6', '#e9edc9', '#000000', '#bc4749', '#386641'];
  const DRESSES = ['#2a9d8f', '#d62828', '#9b5de5', '#3d6fa8', '#ffffff', '#f28c28', '#8ab17d', '#264653',
    '#06d6a0', '#ef476f', '#7b2cbf', '#80b918', '#bc6c25', '#a8dadc', '#111111', '#f4c430', '#e07aa8'];
  const HATCOLS = ['#d62828', '#2a9d8f', '#264653', '#ffffff', '#111111', '#9b5de5', '#f28c28', '#06d6a0', '#bc6c25'];
  const PATTERNS = [null, null, null, 'stripes', 'vstripes', 'dots', 'flowers', 'half'];
  const usedSig = new Set();
  function randomPerson(x, y, pose) {
    let p = null;
    for (let t = 0; t < 40; t++) {
      p = { type: 'person', x, y, skin: pick(SKINS), pose: pose || pick(['stand', 'walk', 'walk', 'talk']), flip: rng() < 0.5 };
      const woman = rng() < 0.5;
      if (woman) { p.dress = pick(DRESSES); p.hair = pick(['bun', 'short', 'locks', 'long', 'puff', 'braids']); if (rng() < 0.35) p.earrings = true; }
      else { p.shirt = pick(SHIRTS); p.pants = pick(PANTS); p.hair = pick(['short', 'short', 'locks', 'bald', 'puff']); if (rng() < 0.3) p.shorts = true; const f = rng(); if (f < 0.2) p.beard = true; else if (f < 0.35) p.moustache = true; }
      const pat = pick(PATTERNS); if (pat) { p.pattern = pat; p.patternColor = pick(['#ffffff', '#111111', '#f4c430', '#d62828', '#2a9d8f']); }
      const h = rng();
      if (h < 0.08) p.hat = 'madras';
      else if (h < 0.16 && !woman) p.hat = 'bakoua';
      else if (h < 0.26) { p.hat = 'cap'; p.capColor = pick(HATCOLS); }
      else if (h < 0.33) { p.hat = 'straw'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.39) { p.hat = 'bob'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.43) { p.hat = 'beret'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.50 && woman) { p.hat = 'headwrap'; p.hatColor = pick(HATCOLS); }
      if (rng() < 0.18) p.sunglasses = true; else if (rng() < 0.12) p.glasses = true;
      if (rng() < 0.12) p.hairColor = pick(['#d4d0c8', '#8a3b12', '#c9a227']);
      if (rng() < 0.1) p.necklace = true;
      if (rng() < 0.1) p.strap = pick(['#6b4423', '#111111', '#d62828']);
      if (rng() < 0.08) p.s = 0.78;
      if (rng() < 0.16) { p.item = pick(['bag', 'coco', 'umbrella', 'phone', 'cane', 'baguette']); p.itemColor = pick(HATCOLS); }
      if (p.item === 'umbrella' && p.hat) p.item = 'phone';
      if (TH.mahorais) { // tenues de Mayotte : salouva et kishali, kofia et kandzu, masque msindzano
        if (woman) { p.pattern = pick(['flowers', 'dots', 'stripes', 'half']); p.patternColor = pick(['#ffffff', '#f4c430', '#d62828', '#06d6a0']); if (rng() < 0.6) { p.hat = 'headwrap'; p.hatColor = pick(HATCOLS); } if (rng() < 0.3) p.msindzano = true; }
        else { if (rng() < 0.45) p.hat = 'kofia'; if (rng() < 0.3) { p.dress = '#fbfbf5'; p.pattern = null; } }
      }
      p.expr = p.pose === 'talk' ? 'talk' : pick(['neutral', 'neutral', 'happy', 'happy', 'surprised', 'angry']);
      const sig = [p.dress || p.shirt, p.pants || '-', p.hat ? p.hat + (p.hatColor || p.capColor || '') : p.hair + (p.hairColor || ''), p.pattern || '-', p.sunglasses ? 'S' : p.glasses ? 'G' : '-'].join('|');
      const coarse = [p.dress || p.shirt, p.pants || '-', p.hat || p.hair].join('|');
      if (usedSig.has(sig) || usedSig.has('c:' + coarse)) continue;
      usedSig.add(sig); usedSig.add('c:' + coarse); break;
    }
    return p;
  }
  // ---------- Points de passage et enquêtes générées ----------
  const spots = [];
  roads.forEach(rd => {
    for (let i = 0; i < rd.pts.length - 2; i += 2) {
      const ax = rd.pts[i], ay = rd.pts[i + 1], bx = rd.pts[i + 2], by = rd.pts[i + 3], len = Math.hypot(bx - ax, by - ay);
      if (len < 40) continue;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      for (let t = 30; t < len - 30; t += 55) for (const sg of [-1, 1]) {
        const x = ax + (bx - ax) * t / len + nx * (rd.w / 2 - 6) * sg, y = ay + (by - ay) * t / len + ny * (rd.w / 2 - 6) * sg;
        if (x > 60 && x < W - 60 && y > 80 && y < H - 40) spots.push([x, y]);
      }
    }
  });
  for (let k = 0; k < 12; k++) spots.push([R(pl.x + 25, pl.x + pl.w - 25), R(pl.y + pl.h * 0.55, pl.y + pl.h - 30)]);
  if (side && BEACH) for (let k = 0; k < 24; k++) spots.push(P(R(60, LEN - 60), S + R(14, BEACH - 10)));
  const keyPos = [];
  const lieuxNamed = lieux.map((l, i) => lieuxPos[i] ? { label: l.l, x: lieuxPos[i][0], y: lieuxPos[i][1] } : null).filter(Boolean);
  const communeName = cfg.name || ((window.MK_MARTINIQUE && MK_MARTINIQUE.communes.find(c => c.id === cfg.id)) || {}).name || cfg.id;
  const gen = window.MK_genEnquetes
    ? MK_genEnquetes({ id: cfg.id, name: communeName, W, H, rng, R, RI, add, g, hotspots, spots, lieux: lieuxNamed, keyPos, faune: cfg.faune, legende: cfg.legende })
    : { enquetes: [] };
  const pinAvoid = lieuxPos.filter(Boolean).concat(keyPos);
  const okPerson = (x, y) => x > 10 && x < W - 10 && y > 40 && y < H - 10 && pinAvoid.every(p => Math.hypot(p[0] - x, p[1] - y) > 70);
  // sur les routes (au bord), plus nombreux en ville
  roads.forEach(rd => {
    const town2 = rd.w >= 40;
    for (let i = 0; i < rd.pts.length - 2; i += 2) {
      const ax = rd.pts[i], ay = rd.pts[i + 1], bx = rd.pts[i + 2], by = rd.pts[i + 3], len = Math.hypot(bx - ax, by - ay);
      const n = Math.round(len / (town2 ? 110 : 260));
      for (let k = 0; k < n; k++) {
        const t = rng(), nx = -(by - ay) / len, ny = (bx - ax) / len, o = (rd.w / 2 - 5) * (rng() < 0.5 ? -1 : 1);
        const x = ax + (bx - ax) * t + nx * o, y = ay + (by - ay) * t + ny * o;
        if (okPerson(x, y)) add(randomPerson(x, y));
      }
    }
  });
  for (let k = 0; k < 14; k++) { const x = R(pl.x + 20, pl.x + pl.w - 20), y = R(pl.y + pl.h * 0.55, pl.y + pl.h - 30); if (okPerson(x, y)) add(randomPerson(x, y)); }
  if (side && BEACH) for (let k = 0; k < 14; k++) { const p = P(R(40, LEN - 40), S + R(10, BEACH - 8)); if (okPerson(p[0], p[1])) add(randomPerson(p[0], p[1])); }

  // ---------- Enquêtes (dossiers sur le plan) ----------
  const enquetes = gen.enquetes;

  const land = plaine ? '#c9d690' : TH.land || (F.vert > 0.7 ? '#7fb85e' : '#93c472'), seaC = TH.sea;
  const edges = { n: land, s: land, w: land, e: land };
  if (side) edges[{ sud: 's', nord: 'n', ouest: 'w', est: 'e' }[side]] = seaC;
  return { W, H, ground, objects, hotspots, enquetes, edges };
};
