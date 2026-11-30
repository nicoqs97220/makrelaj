// Fort-de-France (prototype) : un quartier fictif inspiré de la ville, pas un plan exact.
// Enquête 1 : « Le gâteau coco de Man Léa ». Tous les personnages sont inventés.
window.MK_FDF = (function () {
  const W = 1600, H = 2200;
  const rng = MK_rng(97200);
  const R = (a, b) => a + rng() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const pick = a => a[Math.floor(rng() * a.length)];
  const ground = [], objects = [], hotspots = {};
  const add = o => { objects.push(o); return o; };

  const ROOFS = ['#c0392b', '#2e7d5b', '#8a8f96', '#b5651d', '#3d6fa8', '#a0522d'];
  const WALLS = ['#f6d365', '#9fd3c7', '#f7a8b8', '#fbe7c6', '#b8e0f6', '#f4b183', '#d5e8a4', '#ffffff'];
  const SHUT = ['#2e7d5b', '#3b6e8f', '#8b3a3a', '#2b4f81'];

  // ---------- Plan du quartier ----------
  const VR = [[120, 190, 330, 1960], [540, 610, 330, 1960], [980, 1050, 330, 1690], [1420, 1490, 330, 1690]];
  const HR = [[330, 400], [760, 830], [1190, 1260], [1620, 1690]];
  const FRONT = [1960, 2030];
  const COLS = [[0, 120], [190, 540], [610, 980], [1050, 1420], [1490, 1600]];
  const ROWS = [[400, 760], [830, 1190], [1260, 1620]];

  ground.push({ type: 'fill', x: 0, y: 0, w: W, h: H, fill: '#d8ccb2' });
  ground.push({ type: 'hill', x: 0, y: 0, w: W, h: 330 });
  ground.push({ type: 'plaza', x: 610, y: 400, w: 370, h: 360 });          // place du marché
  ground.push({ type: 'grass', x: 610, y: 1690, w: 990, h: 270 });         // la Savane
  ground.push({ type: 'grass', x: 190, y: 1690, w: 350, h: 270 });         // pelouse du vieux fort
  ground.push({ type: 'quay', x: 0, y: 2030, w: W, h: 55 });
  ground.push({ type: 'sea', x: 0, y: 2085, w: W, h: 115 });
  ground.push({ type: 'fill', x: 820, y: 2085, w: 40, h: 90, fill: '#bdb5a6' }); // ponton
  ground.push({ type: 'path', x1: 625, y1: 1700, x2: 1590, y2: 1950, w: 16 });
  ground.push({ type: 'path', x1: 625, y1: 1950, x2: 1590, y2: 1700, w: 16 });
  ground.push({ type: 'path', x1: 1105, y1: 1690, x2: 1105, y2: 1960, w: 16 });
  HR.forEach(([a, b]) => ground.push({ type: 'road', dir: 'h', x: 0, y: a, w: W, h: b - a }));
  ground.push({ type: 'road', dir: 'h', x: 0, y: FRONT[0], w: W, h: FRONT[1] - FRONT[0] });
  VR.forEach(([a, b, y0, y1]) => ground.push({ type: 'road', dir: 'v', x: a, y: y0, w: b - a, h: y1 - y0 }));

  function bld(x, y, w, d, o) {
    o = o || {};
    const h = o.h || Math.round(Math.max(22, Math.min(46, d * 0.38)));
    return add(Object.assign({ type: 'building', x, y, w, d, h, roof: pick(ROOFS), wall: pick(WALLS), shut: pick(SHUT), doorAt: rng(), sy: y + d }, o));
  }
  function fillRow(x0, x1, y0, depth, bottom, labels) {
    labels = labels || [];
    let x = x0, li = 0;
    while (x1 - x >= 40) {
      let w = RI(70, 125); if (x1 - x - w < 45) w = x1 - x;
      const d = depth - RI(6, 22);
      const y = bottom ? y0 + depth - d - 3 : y0 + 3;
      bld(x + 3, y, w - 6, d, labels[li] ? { label: labels[li] } : null);
      li++; x += w;
    }
  }
  function fillBlock(ci, ri, o) {
    o = o || {};
    const [x0, x1] = COLS[ci], [y0, y1] = ROWS[ri], m = 10;
    ground.push({ type: 'lot', x: x0 + m, y: y0 + m, w: x1 - x0 - 2 * m, h: y1 - y0 - 2 * m });
    const depth = (y1 - y0 - 2 * m) / 2;
    if (!o.noTop) fillRow(x0 + m, x1 - m, y0 + m, depth, false, o.topLabels);
    if (!o.noBottom) fillRow(x0 + m, x1 - m, y0 + m + depth, depth, true, o.labels);
  }

  // Maisons sur les mornes (on laisse libres le bal des Terres-Sainville et le bassin)
  const RESERVED = [[1140, 110, 1490, 335], [110, 80, 430, 300], [540, 130, 790, 335], [860, 120, 1110, 335], [1495, 110, 1600, 335]];
  const inReserved = (x, y, w, d) => RESERVED.some(([a, b, c2, d2]) => x < c2 && x + w > a && y < d2 && y + d > b);
  for (let row = 0; row < 4; row++) {
    let x = R(0, 40);
    while (x < W - 50) {
      if (rng() < 0.22) { const ty = 70 + row * 70 + R(-6, 6), tr = R(12, 17); if (!inReserved(x + 5, ty - 30, 30, 30)) add({ type: 'tree', x: x + 20, y: ty, r: tr }); }
      else { const by = 22 + row * 70 + R(-6, 6), bw = RI(40, 60), bd = RI(38, 46); if (!inReserved(x, by, bw, bd)) bld(x, by, bw, bd, { h: 18 }); }
      x += RI(62, 95);
    }
  }

  // Îlots ordinaires
  const LABELS = { '3,0': ['Boulangerie'], '2,1': ['Pharmacie', 'Lolo Chez Tatie'], '1,2': ['Bibliothèque', 'Coiffure'], '2,2': ['Quincaillerie'], '3,2': ['Snack Accras', 'Mairie'], '4,1': ['Bijouterie'], '1,0': ['Garage'] };
  for (let ri = 0; ri < 3; ri++) for (let ci = 0; ci < 5; ci++) {
    if ((ci === 2 && ri === 0) || (ci === 1 && ri === 1) || (ci === 3 && ri === 1)) continue;
    fillBlock(ci, ri, { labels: LABELS[ci + ',' + ri] });
  }
  // Bande sud-ouest (près du front de mer)
  // Tours Lumina, au bord de la baie (repère que tout le monde connaît)
  add({ type: 'tower', x: 12, y: 1790, w: 48, d: 150, h: 40, tall: 220, wall: '#8fc1e3', roof: '#2b4f81', sy: 1940 });
  add({ type: 'tower', x: 66, y: 1800, w: 42, d: 140, h: 36, tall: 175, wall: '#a9d3ee', roof: '#2b4f81', label: 'Tours Lumina', sy: 1941 });
  ground.push({ type: 'plaza', x: 5, y: 1700, w: 110, h: 255 });

  // Église (fictive) et son parvis
  ground.push({ type: 'lot', x: 200, y: 840, w: 330, h: 340 });
  add({ type: 'church', x: 225, y: 870, w: 280, d: 278, h: 80, roof: '#8a8f96', wall: '#fff2d9', shut: '#3b6e8f', doorAt: 0.5, sy: 1148 });
  add({ type: 'tree', x: 212, y: 1000, r: 14 });

  // Îlot de Man Fifi
  ground.push({ type: 'lot', x: 1060, y: 840, w: 350, h: 340 });
  fillRow(1060, 1410, 840, 170, false);
  add({ type: 'tree', x: 1078, y: 1150, r: 13 });
  bld(1098, 1027, 150, 150, { h: 60, roof: '#2e7d5b', wall: '#f7a8b8', shut: '#2e7d5b', doorAt: 0.15 });
  fillRow(1252, 1410, 1010, 170, true);

  // Vieux fort (fictif)
  add({ type: 'fort', x: 222, y: 1722, w: 290, h: 200, label: 'Fort Saint-Louis', sy: 1712 });
  // (le fort dessine lui-même son donjon, sa garnison, ses canons et son drapeau)
  add({ type: 'tree', x: 460, y: 1880, r: 14 }); add({ type: 'tree', x: 250, y: 1905, r: 12 });

  // ---------- Marché ----------
  const FRUITS = ['#f28c28', '#f4c430', '#7cb342', '#d62828', '#8d6e63', '#ff7043'];
  const CLOTHS = ['#d62828', '#2a9d8f', '#3d6fa8', '#f4a300', '#9b5de5'];
  const STALLS = [[660, 470], [770, 470], [900, 470, 'lea'], [660, 590], [770, 590], [880, 590], [790, 700], [900, 700]];
  const SKINS = ['#3b2416', '#4a2c1a', '#5c3a21', '#7a4a2a', '#8d5a3b', '#a86b45', '#c68e64', '#e0b48c'];
  // Couleurs volontairement très différentes les unes des autres.
  // Réservées aux personnages de l'enquête : bleu d'Albert, jaune de Man Léa, rose de Man Fifi.
  const SHIRTS = ['#d62828', '#2a9d8f', '#f4a300', '#ffffff', '#264653', '#e76f51', '#8ab17d', '#9b5de5',
    '#111111', '#f15bb5', '#06d6a0', '#bc6c25', '#606c38', '#ef476f', '#a8dadc', '#ffd6a5', '#7b2cbf', '#80b918'];
  const PANTS = ['#2b2d42', '#c9b28a', '#5e548e', '#6d6d6d', '#0077b6', '#e9edc9', '#000000', '#bc4749', '#386641'];
  const DRESSES = ['#2a9d8f', '#d62828', '#9b5de5', '#3d6fa8', '#ffffff', '#f28c28', '#8ab17d', '#264653',
    '#06d6a0', '#ef476f', '#7b2cbf', '#80b918', '#bc6c25', '#a8dadc', '#111111'];
  const HATCOLS = ['#d62828', '#2a9d8f', '#264653', '#ffffff', '#111111', '#9b5de5', '#f28c28', '#06d6a0', '#bc6c25'];
  const PATTERNS = [null, null, null, 'stripes', 'vstripes', 'dots', 'flowers', 'half'];
  const used = new Set();

  function randomPerson(x, y, pose) {
    let p = null;
    for (let t = 0; t < 40; t++) {
      p = { type: 'person', x, y, skin: pick(SKINS), pose: pose || pick(['stand', 'walk', 'walk', 'talk']), flip: rng() < 0.5 };
      const woman = rng() < 0.5;
      if (woman) {
        p.dress = pick(DRESSES); p.hair = pick(['bun', 'short', 'locks', 'long', 'puff', 'braids']);
        if (rng() < 0.35) p.earrings = true;
      } else {
        p.shirt = pick(SHIRTS); p.pants = pick(PANTS); p.hair = pick(['short', 'short', 'locks', 'bald', 'puff']);
        if (rng() < 0.3) p.shorts = true;
        const f = rng(); if (f < 0.2) p.beard = true; else if (f < 0.35) p.moustache = true;
      }
      const pat = pick(PATTERNS); if (pat) { p.pattern = pat; p.patternColor = pick(['#ffffff', '#111111', '#f4c430', '#d62828', '#2a9d8f']); }
      const h = rng();
      if (h < 0.08) { p.hat = 'madras'; }
      else if (h < 0.16 && !woman) { p.hat = 'bakoua'; }
      else if (h < 0.26) { p.hat = 'cap'; p.capColor = pick(HATCOLS); }
      else if (h < 0.33) { p.hat = 'straw'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.39) { p.hat = 'bob'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.43) { p.hat = 'beret'; p.hatColor = pick(HATCOLS); }
      else if (h < 0.50 && woman) { p.hat = 'headwrap'; p.hatColor = pick(HATCOLS); }
      if (rng() < 0.18) p.sunglasses = true; else if (rng() < 0.12) p.glasses = true;
      if (rng() < 0.12) p.hairColor = pick(['#d4d0c8', '#8a3b12', '#c9a227']);
      if (rng() < 0.1) p.necklace = true;
      if (rng() < 0.1) p.strap = pick(['#6b4423', '#111111', '#d62828']);
      if (rng() < 0.08) p.s = 0.78; // enfant
      if (rng() < 0.16) { p.item = pick(['bag', 'coco', 'umbrella', 'phone', 'cane', 'baguette']); p.itemColor = pick(HATCOLS); }
      if (p.item === 'umbrella' && p.hat) p.item = 'phone';
      p.expr = p.pose === 'talk' ? 'talk' : pick(['neutral', 'neutral', 'happy', 'happy', 'surprised', 'angry']);
      // pas de ressemblance avec les personnages de l'enquête
      if (p.hat === 'bakoua' && ['#264653', '#a8dadc'].includes(p.shirt)) continue;
      if (p.hat === 'madras' && p.dress === '#ffffff') continue;
      if (p.hat === 'cap' && p.shirt === '#ffffff') continue;
      if (p.glasses && p.hairColor === '#d4d0c8') continue;
      // allure générale unique : haut + bas + coiffe + motif + lunettes
      const sig = [p.dress || p.shirt, p.pants || '-', p.hat ? p.hat + (p.hatColor || p.capColor || '') : p.hair + (p.hairColor || ''),
        p.pattern || '-', p.sunglasses ? 'S' : p.glasses ? 'G' : '-'].join('|');
      const sigCoarse = [p.dress || p.shirt, p.pants || '-', p.hat || p.hair].join('|');
      if (used.has(sig) || used.has('c:' + sigCoarse)) continue;
      used.add(sig); used.add('c:' + sigCoarse);
      break;
    }
    return p;
  }

  STALLS.forEach(([x, y, who]) => {
    if (who !== 'lea') add(randomPerson(x + R(-10, 10), y - 24, 'stand'));
    add({ type: 'stall', x, y, w: 70, cloth: who === 'lea' ? '#f4c430' : pick(CLOTHS), fruits: FRUITS.slice(RI(0, 3)), empty: who === 'lea' });
  });
  add({ type: 'parasol', x: 718, y: 540, r: 20, color: '#d62828', sy: 541 });
  add({ type: 'parasol', x: 832, y: 650, r: 20, color: '#2a9d8f', sy: 651 });
  add({ type: 'parasol', x: 955, y: 545, r: 18, color: '#f4a300', sy: 546 });
  add({ type: 'cart', x: 650, y: 712 });
  add({ type: 'person', x: 652, y: 690, skin: '#4a2c1a', shirt: '#ffffff', pants: '#3d405b', hat: 'cap', capColor: '#2a9d8f', pose: 'stand' });

  // ---------- Personnages de l'enquête ----------
  // Signes distinctifs uniques : personne d'autre ne les porte.
  const ALBERT = { skin: '#7a4a2a', shirt: '#3a6ea5', pants: '#c9b28a', hat: 'bakoua', moustache: true, hairColor: '#1a1410', shoes: '#ffffff' };
  const LEA = { skin: '#5c3a21', dress: '#f4c430', pattern: 'flowers', patternColor: '#d62828', hat: 'madras', earrings: true };
  const FIFI = { skin: '#8d5a3b', dress: '#e07aa8', pattern: 'dots', patternColor: '#ffffff', hair: 'bun-grey', glasses: true, necklace: true };
  const SIMEON = { skin: '#4a2c1a', shirt: '#f5f5f5', pants: '#6d6d6d', shorts: true, hat: 'cap', capColor: '#1d3557', beard: true, hairColor: '#d4d0c8' };
  function key(id, base, o, r) {
    const p = add(Object.assign({ type: 'person' }, base, o));
    hotspots[id] = { x: p.x, y: p.y - 16, r: r || 20 };
    return p;
  }

  key('lea_etal', LEA, { x: 905, y: 512, pose: 'armsup', expr: 'sad', tears: true });
  key('lea_coco', LEA, { x: 690, y: 724, pose: 'hold', item: 'coco', flip: true, expr: 'happy' });
  key('albert_marche', ALBERT, { x: 1015, y: 650, pose: 'walk', item: 'cakebox', expr: 'happy' });
  // voiture rouge d'Albert, sous le balcon de Man Fifi
  add({ type: 'car', x: 1200, y: 1212, color: '#d62828', roofColor: '#a61e1e', trunkOpen: true, sy: 1222 });
  hotspots.voiture_rouge = { x: 1200, y: 1212, r: 28 };
  key('albert_voiture', ALBERT, { x: 1147, y: 1226, pose: 'carry', item: 'cakebox', expr: 'happy' });
  key('fifi_balcon', FIFI, { x: 1180, y: 1150, pose: 'binocs', expr: 'surprised', sy: 1178 }, 18);
  add({ type: 'railing', x: 1108, y: 1150, w: 130, sy: 1179 });
  // Man Fifi fait du milan sur le parvis de l'église
  key('fifi_milan', FIFI, { x: 330, y: 1178, pose: 'talk', expr: 'talk' });
  add({ type: 'bubble', x: 352, y: 1120, text: 'Albert ? Un voleur !!', big: true, sy: 1200 });
  add({ type: 'bubble', x: 300, y: 1138, text: 'Non ?!', sy: 1201 });
  add({ type: 'bubble', x: 392, y: 1144, text: 'Pas possible !', sy: 1202 });
  add(Object.assign(randomPerson(298, 1185, 'stand'), { flip: false, expr: 'surprised' }));
  add(Object.assign(randomPerson(364, 1187, 'stand'), { flip: true, expr: 'surprised' }));
  add(Object.assign(randomPerson(350, 1162, 'stand'), { flip: true, expr: 'angry' }));
  // la fête surprise à la Savane
  add({ type: 'banner', x1: 1160, x2: 1272, y: 1812, text: 'BON ANNIV LÉA !', sy: 1812 });
  add({ type: 'balloons', x: 1150, y: 1813 }); add({ type: 'balloons', x: 1282, y: 1813 });
  add({ type: 'table', x: 1215, y: 1846, w: 96 });
  hotspots.table_fete = { x: 1215, y: 1834, r: 40 };
  key('albert_savane', ALBERT, { x: 1158, y: 1868, pose: 'carry', item: 'cakebox', expr: 'happy' });
  add({ type: 'kiosk', x: 1392, y: 1780, r: 36 });
  add({ type: 'person', x: 1446, y: 1792, skin: '#5c3a21', dress: '#2a9d8f', hair: 'long', pose: 'crouch', expr: 'happy', earrings: true });
  add({ type: 'person', x: 1462, y: 1808, skin: '#a86b45', shirt: '#f4a300', pants: '#2b2d42', hair: 'short', pose: 'crouch', flip: true, expr: 'happy', sunglasses: true });
  add({ type: 'person', x: 1438, y: 1814, skin: '#3b2416', shirt: '#ffffff', pants: '#5e548e', hair: 'locks', pose: 'crouch', expr: 'happy', beard: true });
  // fausses pistes
  key('simeon', SIMEON, { x: 470, y: 2066, pose: 'hold', item: 'glaciere' });
  key('cliente_boulangerie', { skin: '#c68e64', dress: '#ffffff', hair: 'bun' }, { x: 1102, y: 778, pose: 'carry', item: 'box' });

  // ================= Enquêtes 2 à 6 : lieux et personnages =================
  const byLabel = l => objects.find(o => o.type === 'building' && o.label === l);
  const door = b => [b.x + b.w / 2, b.y + b.d];
  const extraAvoid = [];
  const crowd = (x, y, o) => add(Object.assign(randomPerson(x, y, (o && o.pose) || 'stand'), o || {}));

  // --- Enquête 2 : le carnet perdu de la bibliothèque ---
  const ODILE = { skin: '#a86b45', dress: '#7b2cbf', pattern: 'vstripes', patternColor: '#ffffff', hair: 'braids', glasses: true, earrings: true };
  const RODRIGUE = { skin: '#5c3a21', shirt: '#f4c430', pants: '#0077b6', hat: 'bob', hatColor: '#3f8f3a', strap: '#6b4423', item: 'book' };
  const MAXIME = { skin: '#3b2416', shirt: '#ffffff', pattern: 'stripes', patternColor: '#8b3a3a', pants: '#6d6d6d', hat: 'beret', hatColor: '#8b3a3a', hairColor: '#d4d0c8', item: 'cane', moustache: true };
  const lib = byLabel('Bibliothèque'), snack = byLabel('Snack Accras');
  key('odile_biblio', ODILE, { x: door(lib)[0] - 14, y: 1640, pose: 'armsup', expr: 'surprised' });
  key('rodrigue_sortie', RODRIGUE, { x: 158, y: 1520, pose: 'walk', expr: 'happy' });
  key('casquette_journal', { skin: '#c68e64', shirt: '#2a9d8f', pants: '#2b2d42', hat: 'cap', capColor: '#3f8f3a', item: 'papers' }, { x: 470, y: 1236, pose: 'hold', expr: 'neutral' });
  key('rodrigue_snack', RODRIGUE, { x: door(snack)[0] + 22, y: 1640, pose: 'hold', expr: 'happy' });
  key('maxime', MAXIME, { x: 575, y: 1500, pose: 'point', expr: 'angry' });
  add({ type: 'bubble', x: 585, y: 1452, text: 'Au voleur !', sy: 1501 });
  key('rodrigue_conte', RODRIGUE, { x: 760, y: 1760, pose: 'talk', expr: 'talk' });
  add({ type: 'bubble', x: 760, y: 1710, text: 'Krik ? — Krak !', big: true, sy: 1790 });
  [[728, 1786], [792, 1788], [748, 1803], [776, 1806]].forEach(([x, y], k) => crowd(x, y, { pose: 'crouch', s: 0.78, expr: 'happy', flip: k % 2 === 0, hat: null }));
  extraAvoid.push([760, 1780, 70]);

  // --- Enquête 3 : la navette en retard ---
  const HORTENSE = { skin: '#4a2c1a', dress: '#1d3557', hat: 'headwrap', hatColor: '#ffffff', earrings: true, item: 'basket' };
  const JOSETTE = { skin: '#e0b48c', shirt: '#ff8fab', pants: '#e9edc9', shorts: true, hat: 'straw', hatColor: '#ff8fab', sunglasses: true, item: 'basket' };
  const CAPITAINE = { skin: '#8d5a3b', shirt: '#ffffff', pattern: 'stripes', patternColor: '#1d3557', pants: '#1d3557', hat: 'cap', capColor: '#ffffff', beard: true };
  key('hortense_quai', HORTENSE, { x: 790, y: 2064, pose: 'armsup', expr: 'sad' });
  key('josette_route', JOSETTE, { x: 1180, y: 1995, pose: 'walk', expr: 'happy' });
  key('sac_jaune', { skin: '#7a4a2a', dress: '#2a9d8f', hair: 'bun', item: 'bag', itemColor: '#f4c430' }, { x: 320, y: 1995, pose: 'walk', expr: 'neutral' });
  add({ type: 'cart', x: 640, y: 2056 }); add({ type: 'bubble', x: 640, y: 2010, text: 'Sorbet coco', sy: 2057 });
  crowd(640, 2040, { pose: 'stand', expr: 'happy' });
  key('hortense_sorbet', HORTENSE, { x: 602, y: 2072, pose: 'hold', expr: 'happy' });
  key('josette_sorbet', JOSETTE, { x: 680, y: 2072, pose: 'hold', expr: 'happy', flip: true });
  bld(900, 2036, 84, 44, { h: 22, label: 'Navettes', roof: '#2a9d8f', wall: '#ffffff', sy: 2080 });
  key('josette_navettes', JOSETTE, { x: 1005, y: 2074, pose: 'hold', item: 'ticket', expr: 'surprised' });
  add({ type: 'ferry', x: 935, y: 2150, label: 'Navette Trois-Îlets', sy: 2150 });
  key('capitaine', CAPITAINE, { x: 840, y: 2168, pose: 'talk', expr: 'happy' });
  extraAvoid.push([640, 2056, 70], [940, 2058, 60], [935, 2150, 90]);

  // --- Enquête 4 : les canons du vieux fort ---
  const TIJO = { skin: '#7a4a2a', shirt: '#ffffff', pattern: 'dots', patternColor: '#ff69b4', pants: '#ffffff', hat: 'bob', hatColor: '#d62828', item: 'paint', itemColor: '#ff69b4' };
  add({ type: 'canon', x: 300, y: 1918 }); add({ type: 'canon', x: 420, y: 1918, color: '#ff69b4' }); add({ type: 'canon', x: 482, y: 1748, flip: true });
  hotspots.canon_rose = { x: 420, y: 1908, r: 24 };
  key('tijo_route', TIJO, { x: 576, y: 1805, pose: 'walk', expr: 'happy' });
  key('peintre_bleu', { skin: '#3b2416', shirt: '#ffffff', pattern: 'dots', patternColor: '#3d6fa8', pants: '#2b2d42', hat: 'cap', capColor: '#3d6fa8', item: 'paint', itemColor: '#3d6fa8' }, { x: 820, y: 392, pose: 'hold', expr: 'neutral' });
  const quinc = byLabel('Quincaillerie'), mairie = byLabel('Mairie');
  key('tijo_quinc', TIJO, { x: door(quinc)[0] + 24, y: 1642, pose: 'hold', expr: 'happy' });
  hotspots.quinc_door = { x: door(quinc)[0], y: door(quinc)[1] - 14, r: 26 };
  key('agent_mairie', { skin: '#c68e64', shirt: '#b8c0ff', pants: '#2b2d42', glasses: true, hair: 'short', item: 'papers' }, { x: door(mairie)[0], y: 1640, pose: 'hold', expr: 'surprised' });
  key('fleuriste', { skin: '#5c3a21', dress: '#80b918', pattern: 'flowers', patternColor: '#d62828', hat: 'headwrap', hatColor: '#d62828', item: 'flowers' }, { x: 588, y: 1712, pose: 'hold', expr: 'happy' });

  // --- Enquête 5 : biguine aux Terres-Sainville ---
  const LEONCE = { skin: '#3b2416', shirt: '#ffffff', pattern: 'half', patternColor: '#111111', pants: '#111111', hat: 'straw', hatColor: '#111111', hairColor: '#d4d0c8', moustache: true };
  const MAELLE = { skin: '#8d5a3b', dress: '#06d6a0', pattern: 'stripes', patternColor: '#ffffff', hair: 'puff', earrings: true };
  ground.push({ type: 'plaza', x: 1160, y: 150, w: 300, h: 160 });
  add({ type: 'banner', x1: 1190, x2: 1430, y: 200, text: 'BAL BIGUINE — TERRES-SAINVILLE', sy: 200 });
  key('leonce_bal', LEONCE, { x: 1250, y: 262, pose: 'armsup', expr: 'sad' });
  add({ type: 'bubble', x: 1250, y: 222, text: 'Ma clarinette ?!', sy: 263 });
  crowd(1330, 270, { pose: 'talk', expr: 'surprised' }); crowd(1375, 282, { pose: 'stand', expr: 'neutral', flip: true }); crowd(1200, 290, { pose: 'stand', expr: 'sad' });
  key('maelle_descend', MAELLE, { x: 1350, y: 368, pose: 'walk', item: 'case', expr: 'happy' });
  key('guitare', { skin: '#a86b45', shirt: '#264653', pants: '#c9b28a', hair: 'locks', item: 'case', itemColor: '#8b5a2b' }, { x: 900, y: 1232, pose: 'walk', expr: 'neutral' });
  key('maelle_quai', MAELLE, { x: 1490, y: 2064, pose: 'play', expr: 'happy' });
  key('pecheur_peur', { skin: '#4a2c1a', shirt: '#e76f51', pants: '#2b2d42', shorts: true, hat: 'bob', hatColor: '#ffffff', beard: true }, { x: 1385, y: 2070, pose: 'armsup', expr: 'surprised' });
  add({ type: 'bubble', x: 1385, y: 2015, text: 'Un zombi joue de la biguine ?!', sy: 2071 });
  key('leonce_duo', LEONCE, { x: 690, y: 1885, pose: 'play', expr: 'happy' });
  key('maelle_duo', MAELLE, { x: 728, y: 1887, pose: 'play', expr: 'happy', flip: true });
  crowd(655, 1898, { pose: 'talk', expr: 'happy' }); crowd(765, 1900, { pose: 'talk', expr: 'happy', flip: true });
  extraAvoid.push([710, 1890, 80], [1300, 240, 160]);

  // --- Enquête 6 : le bassin de Manman Dlo ---
  const GARCON = { skin: '#5c3a21', shirt: '#e63946', pattern: 'stripes', patternColor: '#ffffff', pants: '#0077b6', shorts: true, hair: 'short', s: 0.78, item: 'comb' };
  const YOLANDE = { skin: '#7a4a2a', dress: '#ffd6a5', pattern: 'flowers', patternColor: '#9b5de5', hair: 'long', hairColor: '#8a3b12', earrings: true, necklace: true };
  ground.push({ type: 'pond', x: 260, y: 185, rx: 110, ry: 52, bb: [130, 120, 390, 250] });
  add({ type: 'bubble', x: 260, y: 112, text: 'Bassin de Manman Dlo', sy: 120 });
  key('garcon_bassin', GARCON, { x: 300, y: 268, pose: 'hold', expr: 'happy' });
  key('garcon_milan', GARCON, { x: 860, y: 396, pose: 'talk', expr: 'talk' });
  add({ type: 'bubble', x: 868, y: 352, text: 'Le peigne de Manman Dlo !', big: true, sy: 397 });
  crowd(828, 392, { pose: 'stand', s: 0.78, expr: 'surprised', hat: null }); crowd(893, 398, { pose: 'stand', s: 0.78, expr: 'surprised', flip: true, hat: null });
  key('yolande', YOLANDE, { x: 460, y: 352, pose: 'look', expr: 'sad' });
  const coif = byLabel('Coiffure');
  hotspots.salon_coiffure = { x: door(coif)[0], y: door(coif)[1] - 14, r: 26 };
  key('garcon_quai', GARCON, { x: 300, y: 2072, pose: 'talk', expr: 'happy' });
  add({ type: 'bubble', x: 300, y: 2030, text: 'Pour toi, Manman Dlo !', sy: 2073 });

  // --- Enquête 7 : le braquage de la bijouterie ---
  const G1 = { skin: '#4a2c1a', shirt: '#f28c28', pattern: 'flowers', patternColor: '#ffffff', pants: '#c9b28a', shorts: true, hair: 'locks', s: 1.08 };
  const G2 = { skin: '#a86b45', shirt: '#7b2cbf', pattern: 'vstripes', patternColor: '#ffffff', pants: '#7b2cbf', hair: 'bald', s: 0.92 };
  const POLICE = { skin: '#7a4a2a', shirt: '#9bb7d4', pants: '#1d3557', hat: 'police', dress: null, hair: 'short', earrings: false, sunglasses: false, glasses: false, strap: null, necklace: false, hairColor: null, shorts: false, beard: false };
  const bij = byLabel('Bijouterie');
  key('bijoutiere', { skin: '#c68e64', dress: '#264653', hair: 'bun', earrings: true, necklace: true }, { x: door(bij)[0] - 10, y: 1206, pose: 'armsup', expr: 'surprised' });
  add({ type: 'bubble', x: door(bij)[0] - 20, y: 1160, text: 'Au secours !', sy: 1207 });
  key('g1_fuite', Object.assign({}, G1, { hat: 'balaclava', item: 'moneybag' }), { x: 1455, y: 1228, pose: 'walk', expr: 'angry', flip: true });
  key('g2_fuite', Object.assign({}, G2, { hat: 'balaclava' }), { x: 1412, y: 1243, pose: 'walk', expr: 'angry', flip: true });
  key('casquette_noire', { skin: '#5c3a21', shirt: '#111111', pants: '#2b2d42', hat: 'cap', capColor: '#111111' }, { x: 1300, y: 1206, pose: 'walk', expr: 'neutral' });
  add({ type: 'bin', x: 1482, y: 1490, cagoules: true, sy: 1490 });
  hotspots.poubelle = { x: 1482, y: 1476, r: 18 };
  key('g1_poubelle', Object.assign({}, G1, { item: 'moneybag' }), { x: 1447, y: 1468, pose: 'hold', expr: 'happy' });
  key('g2_poubelle', G2, { x: 1450, y: 1522, pose: 'look', expr: 'neutral' });
  add({ type: 'tree', kind: 'hollow', x: 1550, y: 300, r: 22, bag: true });
  hotspots.arbre_magot = { x: 1550, y: 288, r: 22 };
  key('g1_arbre', G1, { x: 1515, y: 314, pose: 'look', expr: 'happy' });
  add({ type: 'car', x: 1527, y: 1985, color: '#ffffff', police: true, sy: 1995 });
  key('g1_arrest', G1, { x: 1446, y: 1996, pose: 'armsup', expr: 'sad' });
  key('g2_arrest', G2, { x: 1560, y: 2012, pose: 'armsup', expr: 'sad' });
  crowd(1478, 2006, Object.assign({}, POLICE, { pose: 'point', expr: 'angry', hat: 'police', item: null, pattern: null, s: 1 }));
  crowd(1592, 2004, Object.assign({}, POLICE, { pose: 'stand', expr: 'neutral', flip: true, hat: 'police', item: null, pattern: null, s: 1 }));
  extraAvoid.push([1527, 1990, 80], [1482, 1490, 50], [1550, 300, 50]);

  // --- Enquête 8 : la voiture volée du docteur ---
  const VOLEUR = { skin: '#7a4a2a', shirt: '#80b918', pants: '#80b918', hat: 'cap', capColor: '#111111', sunglasses: true, necklace: true };
  const pharm = byLabel('Pharmacie'), gar = byLabel('Garage');
  key('docteur', { skin: '#e0b48c', shirt: '#e8f4fb', pants: '#6d6d6d', glasses: true, hair: 'bald', beard: true, hairColor: '#d4d0c8', item: 'papers' }, { x: door(pharm)[0], y: 1207, pose: 'point', expr: 'angry' });
  add({ type: 'bubble', x: door(pharm)[0] + 10, y: 1160, text: 'Ma voiture !', sy: 1208 });
  add({ type: 'car', x: 1015, y: 1420, dir: 'v', color: '#f4c430', vintage: true, sy: 1446 });
  hotspots.voiture_route = { x: 1015, y: 1420, r: 30 };
  add({ type: 'car', x: 290, y: 1213, color: '#f4c430', sy: 1223 });
  hotspots.voiture_jaune_moderne = { x: 290, y: 1213, r: 28 };
  bld(590, 188, 150, 72, { h: 28, label: 'Station', roof: '#d62828', wall: '#ffffff', shut: '#d62828', sy: 260 });
  add({ type: 'pump', x: 625, y: 296 }); add({ type: 'pump', x: 690, y: 296 });
  add({ type: 'car', x: 655, y: 322, color: '#f4c430', vintage: true, sy: 332 });
  hotspots.voiture_station = { x: 655, y: 322, r: 26 };
  key('voleur_station', VOLEUR, { x: 728, y: 322, pose: 'hold', expr: 'neutral' });
  add({ type: 'plate', x: 765, y: 330, sy: 331 });
  hotspots.plaque = { x: 765, y: 327, r: 16 };
  add({ type: 'car', x: door(gar)[0], y: 790, tarp: true, sy: 800 });
  hotspots.voiture_bache = { x: door(gar)[0], y: 790, r: 30 };
  key('voleur_garage', VOLEUR, { x: door(gar)[0] + 48, y: 806, pose: 'look', expr: 'happy' });
  extraAvoid.push([665, 300, 80], [door(gar)[0], 790, 60], [1015, 1420, 50], [290, 1213, 45]);

  // --- Enquête 9 : la mangouste chapardeuse ---
  const ROSETTE = { skin: '#3b2416', dress: '#ef476f', pattern: 'stripes', patternColor: '#f4c430', hat: 'straw', hatColor: '#2a9d8f', earrings: true };
  bld(880, 168, 112, 70, { h: 26, label: 'Poulailler', roof: '#a0522d', wall: '#e9d8b4', shut: '#8b5a2b', sy: 238 });
  [[935, 282, '#b5651d'], [966, 296, '#ffffff'], [1012, 288, '#111111']].forEach(([x, y, color], k) => add({ type: 'animal', kind: 'poule', x, y, color, flip: k === 1 }));
  key('rosette', ROSETTE, { x: 898, y: 302, pose: 'armsup', expr: 'sad' });
  add({ type: 'animal', kind: 'chien', x: 1065, y: 304 });
  hotspots.chien = { x: 1065, y: 296, r: 20 };
  add({ type: 'bubble', x: 1072, y: 272, text: 'Zzz…', sy: 305 });
  crowd(1035, 250, { pose: 'point', expr: 'angry' });
  add({ type: 'animal', kind: 'mangouste', x: 1120, y: 370, egg: true, sy: 370 });
  hotspots.mangouste_oeuf = { x: 1120, y: 364, r: 18 };
  add({ type: 'animal', kind: 'chat', x: 965, y: 797, sy: 797 });
  hotspots.chat = { x: 965, y: 786, r: 16 };
  add({ type: 'animal', kind: 'mangouste', x: 1455, y: 1062, flip: true, sy: 1062 });
  hotspots.mangouste_route = { x: 1455, y: 1056, r: 18 };
  add({ type: 'animal', kind: 'nid', x: 245, y: 1902, sy: 1902 });
  hotspots.nid = { x: 245, y: 1896, r: 18 };
  extraAvoid.push([960, 280, 90], [1120, 370, 40], [965, 797, 40], [1455, 1062, 40], [245, 1902, 40]);

  // --- Enquête 10 : le cabri gourmand ---
  const JULIEN = { skin: '#5c3a21', shirt: '#bc6c25', pattern: 'vstripes', patternColor: '#f4c430', pants: '#386641', hat: 'straw', hatColor: '#386641', moustache: true };
  add({ type: 'truck', x: 1335, y: 793, color: '#3d6fa8', rope: true, sy: 805 });
  key('julien', JULIEN, { x: 1262, y: 806, pose: 'armsup', expr: 'sad' });
  add({ type: 'animal', kind: 'cabri', x: 1015, y: 940, hat: true, sy: 940 });
  hotspots.cabri_chapeau = { x: 1015, y: 925, r: 20 };
  key('monsieur_chapeau', { skin: '#8d5a3b', shirt: '#ffffff', pattern: 'half', patternColor: '#2a9d8f', pants: '#2b2d42', hair: 'bald' }, { x: 575, y: 1062, pose: 'point', expr: 'angry' });
  add({ type: 'bubble', x: 585, y: 1016, text: 'Mon chapeau !', sy: 1063 });
  add({ type: 'animal', kind: 'cabri', x: 1392, y: 1734, sy: 1781 });
  hotspots.cabri_kiosque = { x: 1392, y: 1720, r: 20 };
  add({ type: 'animal', kind: 'cabri', x: 642, y: 1740, flower: true, flip: true, sy: 1740 });
  hotspots.cabri_roses = { x: 642, y: 1726, r: 18 };
  add({ type: 'animal', kind: 'cabri', x: 1540, y: 1905, color: '#8b5a2b', rope: true, sy: 1905 });
  hotspots.cabri_attache = { x: 1540, y: 1890, r: 20 };
  extraAvoid.push([1320, 795, 90], [1015, 940, 40], [642, 1740, 40], [1540, 1905, 50]);

  // ---------- Décor : arbres, bateaux, voitures ----------
  const avoid = [[1215, 1840, 95], [1392, 1780, 80], [1200, 1212, 90]];
  Object.values(hotspots).forEach(h => avoid.push([h.x, h.y + 16, 55]));
  extraAvoid.forEach(a => avoid.push(a));
  const free = (x, y, extra) => avoid.every(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) > ar + (extra || 0));

  for (let x = 650; x < 1590; x += 92) if (free(x, 1950)) add({ type: 'tree', kind: 'palm', x, y: 1950, r: 16 });
  for (let i = 0, n = 0; i < 60 && n < 14; i++) {
    const x = R(640, 1580), y = R(1720, 1920);
    if (free(x, y, 30)) { add({ type: 'tree', x, y, r: R(14, 20), color: rng() < 0.25 ? '#d8452b' : null }); avoid.push([x, y, 40]); n++; }
  }
  for (let x = 60; x < W; x += 220) { const px = x + R(-20, 20); if (free(px, 2042)) add({ type: 'tree', kind: 'palm', x: px, y: 2042, r: 14 }); }

  [[300, 2140, '#d62828'], [690, 2150, '#f4c430'], [1180, 2150, '#2a9d8f'], [1380, 2160, '#3d6fa8'], [1540, 2120, '#ffffff']]
    .forEach(([x, y, color], i) => add({ type: 'boat', x, y, color, flip: i % 2 === 1 }));

  const CARS = ['#f4f4f4', '#2b4f81', '#f4c430', '#3c3c3c', '#2a9d8f', '#9aa3ab'];
  HR.concat([FRONT]).forEach(([a, b]) => {
    for (let k = 0; k < 3; k++) {
      const x = R(60, W - 60), y = (a + b) / 2 + (rng() < 0.5 ? -15 : 15);
      if (free(x, y, 40)) add({ type: 'car', x, y, color: pick(CARS), flip: rng() < 0.5, sy: y + 10 });
    }
  });
  VR.forEach(([a, b, y0, y1]) => {
    for (let k = 0; k < 3; k++) {
      const x = (a + b) / 2 + (rng() < 0.5 ? -15 : 15), y = R(y0 + 80, y1 - 80);
      if (free(x, y, 40)) add({ type: 'car', x, y, dir: 'v', color: pick(CARS), flip: rng() < 0.5, sy: y + 26 });
    }
  });

  // ---------- Passants ----------
  function scatter(n, gen) {
    for (let i = 0, placed = 0; i < n * 6 && placed < n; i++) {
      const [x, y] = gen();
      if (free(x, y)) { add(randomPerson(x, y)); placed++; }
    }
  }
  HR.forEach(([a, b]) => scatter(14, () => [R(20, W - 20), rng() < 0.5 ? a + R(6, 12) : b - R(2, 6)]));
  scatter(10, () => [R(20, W - 20), FRONT[0] + R(6, 12)]);
  VR.forEach(([a, b, y0, y1]) => scatter(9, () => [rng() < 0.5 ? a + R(6, 12) : b - R(6, 12), R(y0 + 20, y1 - 20)]));
  const stallFree = (x, y) => STALLS.every(([sx, sy]) => Math.abs(x - sx) > 45 || y < sy - 40 || y > sy + 30);
  scatter(16, () => { let x, y; do { x = R(625, 965); y = R(420, 750); } while (!stallFree(x, y)); return [x, y]; });
  scatter(26, () => [R(630, 1580), R(1710, 1945)]);
  scatter(9, () => [R(30, W - 30), R(2040, 2078)]);
  scatter(10, () => [R(210, 520), R(1880, 1955)]);

  // ---------- Enquête ----------
  const zone = (id, dx, dy) => ({ x: hotspots[id].x + dx, y: hotspots[id].y + dy, r: 210 });
  const enquete = {
    id: 'fdf1',
    titre: 'Le gâteau coco de Man Léa',
    intro: "Samedi matin, à Fort-de-France. Man Léa vend ses fruits au marché. Elle avait aussi apporté un gâteau coco… et il a disparu de son étal ! Dans le quartier, une rumeur court déjà : quelqu'un l'aurait volé. Observe la ville, zoome, suis les gens, et découvre ce qui s'est vraiment passé.",
    fin: "Albert, le mari de Man Léa, a emporté le gâteau en cachette pour lui préparer une fête d'anniversaire surprise à la Savane. Ses amis l'attendent, cachés derrière le kiosque. Man Fifi l'a vu ranger la boîte dans sa voiture… et elle a fait du milan dans tout le quartier pour rien ! Moralité : ne crois pas tout ce que racontent les makrels.",
    questions: [
      {
        q: "Le gâteau coco de Man Léa a disparu ! Trouve Man Léa, désespérée, devant son étal au marché.",
        answers: ['lea_etal'], trail: 'lea',
        decoys: { lea_coco: "C'est bien Man Léa ! Mais là, elle achète encore des cocos : le gâteau n'a pas encore disparu." },
        hint: "Man Léa porte un foulard madras rouge et jaune et une robe jaune.",
        zone: zone('lea_etal', -60, 70),
        ok: "La voilà, les mains sur la tête : la place du gâteau est vide !"
      },
      {
        q: "Pendant que Man Léa achetait des cocos, quelqu'un est reparti avec la boîte du gâteau : une boîte blanche avec un ruban rose. Trouve cette personne, juste à la sortie du marché.",
        answers: ['albert_marche'], trail: 'albert',
        decoys: {
          simeon: "Siméon porte une glacière de poissons, pas un gâteau.",
          cliente_boulangerie: "Sa boîte n'a pas de ruban rose : ce sont les pains au beurre de la boulangerie.",
          albert_voiture: "C'est bien lui… mais un peu plus tard. Trouve-le juste à la sortie du marché.",
          albert_savane: "C'est bien lui… mais beaucoup plus tard. Trouve-le juste à la sortie du marché."
        },
        hint: "Cherche un ruban rose dans la rue tout près du marché.",
        zone: zone('albert_marche', -80, -40),
        ok: "Un homme au chapeau bakoua et à la chemise bleue file avec la boîte !"
      },
      {
        q: "Suis l'homme au chapeau bakoua. Où range-t-il la boîte ?",
        answers: ['albert_voiture', 'voiture_rouge'], trail: 'albert',
        decoys: {
          albert_marche: "Oui, c'est lui. Mais où va-t-il ensuite ?",
          albert_savane: "Pas encore ! Avant ça, il range la boîte quelque part."
        },
        hint: "Il a une voiture rouge, garée dans une rue plus bas.",
        zone: zone('albert_voiture', 70, -60),
        ok: "Il met la boîte dans le coffre de sa voiture rouge."
      },
      {
        q: "Quelqu'un l'a vu faire, et raconte déjà partout qu'il est un voleur. Trouve la makrel qui l'espionnait.",
        answers: ['fifi_balcon'], trail: 'fifi',
        decoys: { fifi_milan: "C'est bien elle ! Mais ici, elle raconte déjà la rumeur. D'où l'a-t-elle espionné ?" },
        hint: "Une makrel aime regarder la rue de haut… avec des jumelles.",
        zone: zone('fifi_balcon', -50, 60),
        ok: "Man Fifi, sur son balcon, avec ses jumelles !"
      },
      {
        q: "Trouve maintenant Man Fifi en train de faire du milan dans le quartier.",
        answers: ['fifi_milan'], trail: 'fifi',
        decoys: { fifi_balcon: "Là, elle espionne. Trouve-la quand elle raconte tout aux voisins." },
        hint: "Les nouvelles se racontent souvent à la sortie de l'église.",
        zone: zone('fifi_milan', 80, -70),
        ok: "Elle raconte à tout le monde qu'Albert est un voleur…"
      },
      {
        q: "Mais Albert est-il vraiment un voleur ? Trouve où le gâteau est arrivé.",
        answers: ['table_fete', 'albert_savane'], trail: 'albert',
        decoys: { albert_voiture: "Il ne reste pas là : il emmène le gâteau ailleurs." },
        hint: "Des ballons, une banderole… quelque chose se prépare à la Savane.",
        zone: zone('table_fete', -90, -50),
        ok: "Une fête surprise pour l'anniversaire de Man Léa !"
      }
    ]
  };

  // Les enquêtes de la commune : une jouable, les autres à écrire (titres provisoires).
  // ---------- Enquêtes 2 à 6 ----------
  const E2 = {
    id: 'fdf2', titre: 'Le carnet perdu de la bibliothèque',
    trails: { odile: '#7b2cbf', rodrigue: '#3f8f3a' },
    intro: "À la bibliothèque, Mademoiselle Odile range les livres anciens. Ce matin, le précieux cahier rouge des contes de Grand-Mère Sidonie a disparu ! Qui l'a emporté, et pourquoi ?",
    fin: "Rodrigue avait emprunté le cahier pour lire les contes de Grand-Mère Sidonie aux enfants de la Savane… mais il avait oublié de le noter au registre. Tonton Maxime a crié au voleur bien trop vite ! Mademoiselle Odile lui fait sa carte de lecteur, et l'heure du conte aura lieu à la Savane chaque samedi.",
    questions: [
      { q: "Trouve Mademoiselle Odile, la bibliothécaire, devant la bibliothèque : elle cherche le cahier partout.", answers: ['odile_biblio'], trail: 'odile',
        hint: "Robe violette à rayures, tresses et lunettes rondes, devant la bibliothèque (en bas de la ville).", zone: zone('odile_biblio', 70, -60), ok: "La voilà, affolée : le cahier de contes a disparu !" },
      { q: "Un lecteur au CHAPEAU VERT est sorti avec un cahier rouge sous le bras. Trouve-le, juste après sa sortie.", answers: ['rodrigue_sortie'], trail: 'rodrigue',
        decoys: { casquette_journal: "Il a une casquette verte, pas un chapeau… et c'est un journal, pas un cahier.", rodrigue_snack: "C'est bien lui, mais un peu plus tard. Trouve-le juste à la sortie de la bibliothèque.", rodrigue_conte: "C'est bien lui, mais beaucoup plus tard !" },
        hint: "Un chapeau vert et un t-shirt jaune, dans la rue à gauche de la bibliothèque.", zone: zone('rodrigue_sortie', 60, 60), ok: "Rodrigue, avec son chapeau vert et le cahier rouge !" },
      { q: "Rodrigue s'est arrêté pour acheter à manger. Trouve-le.", answers: ['rodrigue_snack'], trail: 'rodrigue',
        decoys: { rodrigue_sortie: "Là, il sort de la bibliothèque. Où s'arrête-t-il ensuite ?" },
        hint: "Ça sent bon les accras…", zone: zone('rodrigue_snack', -70, -50), ok: "Il achète des accras… pour beaucoup de monde !" },
      { q: "Un vieux monsieur l'a vu passer avec le cahier et crie au voleur. Trouve-le.", answers: ['maxime'],
        hint: "Béret bordeaux, canne, il pointe du doigt.", zone: zone('maxime', -60, 70), ok: "Tonton Maxime est sûr que Rodrigue est un voleur…" },
      { q: "Où le cahier a-t-il fini ? Trouve Rodrigue avec le cahier.", answers: ['rodrigue_conte'], trail: 'rodrigue',
        decoys: { rodrigue_snack: "Pas encore : il lui reste un peu de chemin.", rodrigue_sortie: "Pas encore : il vient juste de sortir." },
        hint: "« Krik ? — Krak ! » : on raconte des contes à la Savane.", zone: zone('rodrigue_conte', 80, 40), ok: "Il lit les contes de Grand-Mère Sidonie aux enfants !" }
    ]
  };
  const E3 = {
    id: 'fdf3', titre: 'La navette en retard',
    trails: { hortense: '#1d3557', josette: '#ff5c8a' },
    intro: "Madame Hortense doit prendre la navette pour les Trois-Îlets : c'est le baptême de sa petite-fille. Mais son billet a disparu avec son panier ! Et la navette va bientôt partir…",
    fin: "Chez le marchand de sorbet, Madame Hortense et Josette avaient posé leurs paniers jaunes côte à côte… et chacune est repartie avec celui de l'autre ! Josette a rapporté le billet au guichet, et le capitaine a retardé la navette de cinq minutes. Madame Hortense arrivera à temps au baptême.",
    questions: [
      { q: "Trouve Madame Hortense, sur le quai, qui cherche son billet.", answers: ['hortense_quai'], trail: 'hortense',
        decoys: { hortense_sorbet: "C'est bien elle, mais plus tôt : là, elle mange encore son sorbet." },
        hint: "Robe bleu marine, foulard blanc et panier jaune, sur le quai près du ponton.", zone: zone('hortense_quai', 60, -60), ok: "La voilà… mais ce panier n'est pas le sien !" },
      { q: "Quelqu'un d'autre porte exactement le même panier jaune tressé. Trouve cette personne.", answers: ['josette_route'], trail: 'josette',
        decoys: { sac_jaune: "Son sac est jaune, mais ce n'est pas un panier tressé.", josette_navettes: "C'est bien elle, mais plus tard. Trouve-la quand elle se promène avec le panier.", josette_sorbet: "C'est bien elle, mais plus tôt. Trouve-la quand elle se promène avec le panier." },
        hint: "Une touriste en rose avec un chapeau de paille et des lunettes de soleil, sur le front de mer.", zone: zone('josette_route', -80, 40), ok: "Josette, une touriste, a le même panier !" },
      { q: "Où les deux paniers ont-ils été échangés ? Trouve l'endroit où les deux dames étaient côte à côte.", answers: ['hortense_sorbet', 'josette_sorbet'], trail: 'josette',
        hint: "Il faisait chaud : elles ont acheté un sorbet coco sur le front de mer.", zone: zone('hortense_sorbet', 40, -40), ok: "Elles ont posé leurs paniers côte à côte chez le marchand de sorbet !" },
      { q: "Josette a trouvé le billet dans le panier. Où attend-elle pour le rendre ?", answers: ['josette_navettes'], trail: 'josette',
        decoys: { josette_route: "Là, elle ne s'est pas encore rendu compte de l'erreur." },
        hint: "Devant le guichet des navettes, un billet à la main.", zone: zone('josette_navettes', -60, -50), ok: "Elle attend au guichet avec le billet." },
      { q: "La navette va partir ! Trouve le capitaine qui accepte d'attendre Madame Hortense.", answers: ['capitaine'],
        hint: "Il porte une marinière, au bout du ponton.", zone: zone('capitaine', 70, -50), ok: "Le capitaine attend : Madame Hortense ne manquera pas le baptême !" }
    ]
  };
  const E4 = {
    id: 'fdf4', titre: 'Les canons du vieux fort',
    trails: { tijo: '#d62828' },
    intro: "Au vieux fort, un canon a été peint en rose pendant la nuit ! Le gardien est furieux, et la visite du dimanche approche. Qui a fait ça… et pourquoi ?",
    fin: "La mairie avait commandé « du rose pour le fort »… en pensant à des roses à planter près des canons ! Ti-Jo le peintre a compris « de la peinture rose ». Il repeindra le canon en noir, et la fleuriste plantera ses roses pour la visite du dimanche.",
    questions: [
      { q: "Trouve le canon peint en rose.", answers: ['canon_rose'],
        hint: "Les canons sont dans le vieux fort, près de la mer.", zone: zone('canon_rose', 60, -60), ok: "Un canon tout rose… quelle idée !" },
      { q: "Trouve le peintre qui a encore de la peinture rose sur ses vêtements.", answers: ['tijo_route'], trail: 'tijo',
        decoys: { peintre_bleu: "Lui peint en bleu : ses taches sont bleues.", tijo_quinc: "C'est bien lui, mais plus tôt, au magasin. Trouve-le après le travail." },
        hint: "Salopette blanche tachée de rose et bob rouge, pas loin du fort.", zone: zone('tijo_route', 70, -60), ok: "Ti-Jo le peintre, couvert de taches roses !" },
      { q: "Où a-t-il acheté sa peinture rose ? Trouve le magasin.", answers: ['tijo_quinc', 'quinc_door'], trail: 'tijo',
        hint: "Un magasin qui vend outils et peinture, en bas de la ville.", zone: zone('quinc_door', 60, 60), ok: "À la quincaillerie : il a acheté trois pots de rose." },
      { q: "Ti-Jo a reçu une commande. Trouve l'employé de mairie avec le bon de commande.", answers: ['agent_mairie'],
        hint: "Devant la mairie, un employé à lunettes avec des papiers.", zone: zone('agent_mairie', -60, 60), ok: "Sur le bon, il est écrit : « Pour le fort : du rose »." },
      { q: "Que fallait-il vraiment mettre près des canons ? Trouve la réponse près du fort.", answers: ['fleuriste'],
        hint: "Quelqu'un attend avec un bouquet, à l'entrée de la Savane.", zone: zone('fleuriste', 60, 60), ok: "Des ROSES ! La mairie voulait des fleurs, pas de la peinture !" }
    ]
  };
  const E5 = {
    id: 'fdf5', titre: 'Biguine aux Terres-Sainville',
    trails: { leonce: '#444444', maelle: '#06d6a0' },
    intro: "Ce soir, bal biguine aux Terres-Sainville ! Mais Papa Léonce, le vieux clarinettiste, ne trouve plus sa clarinette. Sans elle, pas de biguine…",
    fin: "Maëlle avait emprunté la clarinette de son grand-père pour répéter en secret au bord de l'eau. Elle voulait lui faire une surprise : jouer sa première biguine avec lui ! Le pêcheur qui croyait entendre un zombi danse maintenant au premier rang.",
    questions: [
      { q: "Trouve Papa Léonce, au bal des Terres-Sainville, sans sa clarinette.", answers: ['leonce_bal'], trail: 'leonce',
        decoys: { leonce_duo: "C'est bien lui, mais le soir. Trouve-le au bal, quand il cherche sa clarinette." },
        hint: "Chapeau de paille à ruban noir, moustache grise, gilet noir, en haut de la ville.", zone: zone('leonce_bal', 60, 60), ok: "Papa Léonce est désespéré : sa clarinette a disparu !" },
      { q: "Quelqu'un descend du morne avec un étui NOIR. Trouve cette personne.", answers: ['maelle_descend'], trail: 'maelle',
        decoys: { guitare: "Son étui est marron : c'est une guitare." },
        hint: "Une jeune fille en robe verte à rayures, cheveux en boule, sur la route sous le bal.", zone: zone('maelle_descend', -70, 40), ok: "Maëlle, la petite-fille de Papa Léonce, a l'étui !" },
      { q: "Maëlle s'est cachée pour jouer en secret. Trouve-la.", answers: ['maelle_quai'], trail: 'maelle',
        decoys: { maelle_duo: "C'est bien elle, mais plus tard, le soir." },
        hint: "Loin des maisons, au bord de l'eau, au bout du quai.", zone: zone('maelle_quai', -80, -50), ok: "Elle répète une biguine en cachette !" },
      { q: "Quelqu'un l'a entendue et croit qu'un zombi joue de la musique ! Trouve-le.", answers: ['pecheur_peur'],
        hint: "Un pêcheur effrayé, pas loin d'elle.", zone: zone('pecheur_peur', 60, -40), ok: "Le pêcheur a eu peur… pour rien !" },
      { q: "Le soir venu, trouve Papa Léonce et Maëlle qui jouent ensemble.", answers: ['leonce_duo', 'maelle_duo'], trail: 'leonce',
        hint: "À la Savane, près du vieux fort.", zone: zone('leonce_duo', 70, -50), ok: "Grand-père et petite-fille jouent leur première biguine ensemble !" }
    ]
  };
  const E6 = {
    id: 'fdf6', titre: 'Le bassin de Manman Dlo',
    trails: { garcon: '#e63946', yolande: '#bc6c25' },
    intro: "Dans les hauteurs, au bord d'un bassin, un garçon a trouvé un peigne doré. Pour lui, pas de doute : c'est le peigne de Manman Dlo, la mère des eaux ! Mais à qui est-il vraiment ?",
    fin: "Le peigne doré appartenait à Man Yolande, la coiffeuse, qui l'avait perdu en allant chercher de l'eau au bassin. Ti-Marc voulait le rendre à Manman Dlo en le jetant à la mer ! Man Yolande lui offre une coupe gratuite… et lui raconte la vraie légende de la mère des eaux.",
    questions: [
      { q: "Trouve le garçon qui a trouvé le peigne doré au bord du bassin.", answers: ['garcon_bassin'], trail: 'garcon',
        decoys: { garcon_milan: "C'est bien lui, mais plus tard. Trouve-le au bord du bassin.", garcon_quai: "C'est bien lui, mais beaucoup plus tard !" },
        hint: "Un petit garçon en maillot rayé rouge et blanc, dans les hauteurs à gauche.", zone: zone('garcon_bassin', 60, -50), ok: "Ti-Marc a trouvé un peigne doré !" },
      { q: "Il raconte à tout le monde que c'est le peigne de Manman Dlo. Trouve-le en train de faire du milan.", answers: ['garcon_milan'], trail: 'garcon',
        hint: "Près du marché, entouré d'autres enfants.", zone: zone('garcon_milan', -70, 50), ok: "« C'est le peigne de Manman Dlo ! » crie-t-il." },
      { q: "Quelqu'un cherche quelque chose par terre, pas loin du bassin. Trouve cette personne.", answers: ['yolande'], trail: 'yolande',
        hint: "Une dame aux cheveux roux, robe à fleurs, qui regarde le sol.", zone: zone('yolande', 70, -40), ok: "Man Yolande a perdu… son peigne !" },
      { q: "Où travaille Man Yolande ? Trouve son salon.", answers: ['salon_coiffure'], trail: 'yolande',
        hint: "Un salon où l'on se fait coiffer, en bas de la ville, à côté de la bibliothèque.", zone: zone('salon_coiffure', -50, -60), ok: "Elle est coiffeuse : ce peigne, c'est son outil préféré." },
      { q: "Ti-Marc veut rendre le peigne à Manman Dlo… en le jetant à la mer ! Trouve-le vite.", answers: ['garcon_quai'], trail: 'garcon',
        decoys: { garcon_milan: "Pas là : il est déjà reparti vers la mer !" },
        hint: "Au bord du quai, le bras levé.", zone: zone('garcon_quai', 70, -60), ok: "Stop ! On rend le peigne à Man Yolande !" }
    ]
  };
  // ---------- Enquêtes 7 à 10 ----------
  const E7 = {
    id: 'fdf7', titre: 'Le braquage de la bijouterie',
    trails: { g1: '#f28c28' },
    intro: "Panique en ville ! Deux braqueurs cagoulés viennent de dévaliser la bijouterie et se sont enfuis avec un sac plein de bijoux. La police compte sur toi : suis leur trace et retrouve le magot !",
    fin: "Le Grand, en chemise à fleurs, et Ti-Bob, en survêtement violet, ont braqué la bijouterie. Ils ont jeté leurs cagoules dans une poubelle pour passer inaperçus… mais leurs habits les ont trahis ! Le magot était caché dans un arbre creux, en haut de la ville. La police les a arrêtés sur le front de mer, et la bijoutière a retrouvé tous ses bijoux.",
    questions: [
      { q: "Trouve la bijoutière qui donne l'alerte devant sa boutique.", answers: ['bijoutiere'],
        hint: "La bijouterie est tout à droite de la ville, à mi-hauteur.", zone: zone('bijoutiere', -70, 50), ok: "« Au secours, on m'a volée ! »" },
      { q: "Trouve les deux braqueurs CAGOULÉS qui s'enfuient avec le sac.", answers: ['g1_fuite', 'g2_fuite'], trail: 'g1',
        decoys: { casquette_noire: "Il porte une casquette noire, pas une cagoule." },
        hint: "Deux têtes noires cagoulées, dans la rue juste devant la bijouterie.", zone: zone('g1_fuite', -60, -40), ok: "Les voilà ! Un grand en chemise orange à fleurs et un petit en violet." },
      { q: "Pour passer inaperçus, ils ont enlevé leurs cagoules. Trouve où ils les ont jetées.", answers: ['poubelle', 'g1_poubelle', 'g2_poubelle'], trail: 'g1',
        hint: "Une poubelle verte, un peu plus bas dans la rue de droite.", zone: zone('poubelle', -60, 60), ok: "Les cagoules dépassent de la poubelle… et on reconnaît leurs habits !" },
      { q: "Où le magot est-il caché ? Suis le grand à la chemise à fleurs.", answers: ['arbre_magot', 'g1_arbre'], trail: 'g1',
        decoys: { g1_poubelle: "Il a encore le sac ici : où va-t-il le cacher ?", g1_fuite: "Là, il s'enfuit encore avec le sac." },
        hint: "Tout en haut à droite de la ville, un arbre creux…", zone: zone('arbre_magot', -70, 60), ok: "Le sac de bijoux est caché dans le tronc d'un arbre creux !" },
      { q: "Trouve les deux braqueurs arrêtés par la police.", answers: ['g1_arrest', 'g2_arrest'], trail: 'g1',
        hint: "Une voiture de police sur le front de mer, à droite.", zone: zone('g1_arrest', 60, -40), ok: "Menottes ! Le Grand et Ti-Bob sont arrêtés." }
    ]
  };
  const E8 = {
    id: 'fdf8', titre: 'La voiture volée du docteur',
    trails: { auto: '#e0a800' },
    intro: "Le docteur Bellay sort de la pharmacie… et sa belle voiture ancienne, jaune au toit blanc, a disparu ! Un voleur rôde en ville. Retrouve la voiture avant qu'elle ne quitte l'île !",
    fin: "Le voleur au survêtement vert a démarré la voiture du docteur devant la pharmacie. Il s'est arrêté faire le plein à la station, a jeté la vraie plaque pour en mettre une fausse, puis a caché la voiture sous une bâche devant un garage. Mais un bout de carrosserie jaune dépassait… Le docteur Bellay a récupéré sa voiture, et le voleur, des ennuis !",
    questions: [
      { q: "Trouve le docteur Bellay devant la pharmacie : sa voiture a disparu.", answers: ['docteur'],
        hint: "Blouse bleu clair, lunettes, barbe grise, devant la pharmacie (au milieu de la ville).", zone: zone('docteur', 60, -60), ok: "« Ma voiture ! Elle était garée juste là ! »" },
      { q: "Trouve la voiture ancienne JAUNE AU TOIT BLANC qui roule dans la ville.", answers: ['voiture_route'], trail: 'auto',
        decoys: { voiture_jaune_moderne: "Elle est jaune, mais moderne, sans toit blanc.", voiture_station: "C'est bien elle, mais là elle est arrêtée. Trouve-la quand elle roule.", voiture_bache: "Pas encore : là, elle est déjà cachée." },
        hint: "Elle roule sur une grande rue verticale, au milieu de la ville, vers le bas.", zone: zone('voiture_route', -60, -60), ok: "La voilà qui file !" },
      { q: "Le voleur s'est arrêté faire le plein. Trouve-le.", answers: ['voleur_station', 'voiture_station'], trail: 'auto',
        hint: "Une station-service, en haut de la ville.", zone: zone('voleur_station', -60, -50), ok: "Un homme en survêtement vert, casquette et lunettes noires." },
      { q: "Pour ne pas être reconnu, il a changé la plaque. Trouve la vraie plaque jetée.", answers: ['plaque'],
        hint: "Elle traîne par terre, juste à côté de la station.", zone: zone('plaque', -50, -40), ok: "La plaque AB-972 : c'est bien celle du docteur !" },
      { q: "Où a-t-il caché la voiture ? Trouve-la.", answers: ['voiture_bache', 'voleur_garage'], trail: 'auto',
        hint: "Sous une bâche, devant un garage… un bout de jaune dépasse.", zone: zone('voiture_bache', 70, -40), ok: "Sous la bâche, la voiture du docteur !" }
    ]
  };
  const E9 = {
    id: 'fdf9', titre: 'La mangouste chapardeuse',
    trails: { mangouste: '#9a7650' },
    intro: "Chaque matin, des œufs disparaissent du poulailler de Man Rosette ! Son voisin accuse son chien. Mais en Martinique, un petit animal rapide adore les œufs…",
    fin: "Ce n'était pas le chien, qui dormait tranquillement, mais une mangouste ! Elle volait les œufs un par un pour nourrir ses petits, dans un nid caché au pied du vieux fort. Man Rosette a réparé son grillage, et le voisin a présenté ses excuses… à son chien.",
    questions: [
      { q: "Trouve Man Rosette devant son poulailler : les œufs ont disparu.", answers: ['rosette'],
        hint: "Un poulailler en haut de la ville, avec des poules.", zone: zone('rosette', 70, -40), ok: "Encore un œuf de moins !" },
      { q: "Un petit animal s'enfuit avec un œuf dans la gueule. Trouve-le.", answers: ['mangouste_oeuf'], trail: 'mangouste',
        decoys: { chat: "C'est un chat noir, et il n'a pas d'œuf.", mangouste_route: "C'est bien elle, mais plus tard : là, elle n'a plus d'œuf." },
        hint: "Une mangouste brune à longue queue, sur la route juste sous le poulailler.", zone: zone('mangouste_oeuf', -60, -50), ok: "Une mangouste, avec un œuf !" },
      { q: "Le voisin accuse son chien. Trouve le chien… est-il vraiment coupable ?", answers: ['chien'],
        hint: "Près du poulailler, quelqu'un dort profondément.", zone: zone('chien', -60, 30), ok: "Le chien dort à poings fermés : il est innocent !" },
      { q: "La mangouste traverse la ville. Trouve-la sur une grande rue.", answers: ['mangouste_route'], trail: 'mangouste',
        decoys: { mangouste_oeuf: "Là, elle vient juste de quitter le poulailler." },
        hint: "Sur la grande rue de droite, au milieu de la ville.", zone: zone('mangouste_route', -50, 60), ok: "La voilà qui traverse sans regarder !" },
      { q: "Où est son nid ? Trouve-le.", answers: ['nid'], trail: 'mangouste',
        hint: "Dans un coin tranquille du vieux fort.", zone: zone('nid', 70, -50), ok: "Un nid avec des bébés mangoustes… et des œufs !" }
    ]
  };
  const E10 = {
    id: 'fdf10', titre: 'Le cabri gourmand',
    trails: { cabri: '#8b5a2b' },
    intro: "Tonton Julien amenait son cabri au marché… mais la corde a cassé ! Depuis, un cabri gourmand se promène en ville et mange tout ce qu'il trouve. Retrouve-le avant qu'il ne dévore la ville !",
    fin: "Le cabri de Tonton Julien a mangé le chapeau de paille d'un monsieur, grimpé sur le toit du kiosque de la Savane… puis dévoré les roses de la fleuriste près du fort ! Tonton Julien a tout remboursé, et le cabri est rentré à la maison, le ventre plein.",
    questions: [
      { q: "Trouve Tonton Julien devant son camion : la corde du cabri a cassé.", answers: ['julien'],
        hint: "Un camion avec une corde cassée, dans la rue au-dessus des maisons, à droite.", zone: zone('julien', 60, -50), ok: "« Mon cabri s'est sauvé ! »" },
      { q: "Trouve le cabri en train de manger un chapeau de paille.", answers: ['cabri_chapeau'], trail: 'cabri',
        decoys: { cabri_attache: "Celui-là est attaché à son piquet : il n'a pas bougé de la journée.", cabri_roses: "C'est bien lui, mais plus tard." },
        hint: "Sur la grande rue verticale, juste sous le marché.", zone: zone('cabri_chapeau', -60, 50), ok: "Miam… un chapeau de paille !" },
      { q: "Trouve le monsieur qui a perdu son chapeau.", answers: ['monsieur_chapeau'],
        hint: "Un monsieur chauve et furieux, à côté de l'église.", zone: zone('monsieur_chapeau', 60, 50), ok: "« Mon chapeau ! Ce cabri l'a mangé ! »" },
      { q: "Le cabri a grimpé très haut. Trouve-le !", answers: ['cabri_kiosque'], trail: 'cabri',
        decoys: { cabri_attache: "Celui-là est attaché : ce n'est pas le fugueur." },
        hint: "À la Savane, sur un toit rouge.", zone: zone('cabri_kiosque', -60, 50), ok: "Il est monté sur le toit du kiosque !" },
      { q: "Le cabri a trouvé un vrai festin. Trouve-le !", answers: ['cabri_roses'], trail: 'cabri',
        decoys: { cabri_attache: "Celui-là est attaché : ce n'est pas le gourmand." },
        hint: "À l'entrée de la Savane, près des fleurs.", zone: zone('cabri_roses', 70, -40), ok: "Il mange les roses de la fleuriste !" }
    ]
  };
  const pinOf = id => [hotspots[id].x, hotspots[id].y - 30];
  const enquetes = [
    { id: 'fdf1', n: 1, titre: enquete.titre, pin: { x: 800, y: 560 }, playable: true, data: enquete },
    { id: 'fdf2', n: 2, titre: E2.titre, pin: { x: pinOf('odile_biblio')[0], y: pinOf('odile_biblio')[1] }, playable: true, data: E2 },
    { id: 'fdf3', n: 3, titre: E3.titre, pin: { x: 790, y: 2020 }, playable: true, data: E3 },
    { id: 'fdf4', n: 4, titre: E4.titre, pin: { x: 370, y: 1815 }, playable: true, data: E4 },
    { id: 'fdf5', n: 5, titre: E5.titre, pin: { x: 1300, y: 205 }, playable: true, data: E5 },
    { id: 'fdf6', n: 6, titre: E6.titre, pin: { x: 260, y: 160 }, playable: true, data: E6 },
    { id: 'fdf7', n: 7, titre: E7.titre, pin: { x: pinOf('bijoutiere')[0], y: pinOf('bijoutiere')[1] }, playable: true, data: E7 },
    { id: 'fdf8', n: 8, titre: E8.titre, pin: { x: pinOf('docteur')[0], y: pinOf('docteur')[1] }, playable: true, data: E8 },
    { id: 'fdf9', n: 9, titre: E9.titre, pin: { x: 935, y: 175 }, playable: true, data: E9 },
    { id: 'fdf10', n: 10, titre: E10.titre, pin: { x: 1330, y: 760 }, playable: true, data: E10 }
  ];

  return { W, H, ground, objects, hotspots, enquete, enquetes };
})();
