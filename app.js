// Makrelaj — prototype : écrans, carte, plan de la commune, carnet d'enquête, sauvegarde.
(function () {
  const KEY = 'makrelaj_proto_v1';
  // Tous les territoires : Martinique + autres (js\territoires.js). Les identifiants de communes sont uniques.
  const EXTRA = window.MK_TERRITOIRES_EXTRA || {};
  const ALL_DATA = MK_COMMUNES_DATA.concat(...Object.values(EXTRA).map(t => t.data));
  const DATA = {}; ALL_DATA.forEach(d => { DATA[d.id] = d; });
  const CACHE = {};
  // Une commune = son plan (world) + ses enquêtes. Fort-de-France a son plan dessiné à la main.
  function getCommune(id) {
    if (CACHE[id]) return CACHE[id];
    const d = DATA[id], name = d.name || MK_MARTINIQUE.communes.find(c => c.id === id).name;
    let world;
    if (id === 'fdf') {
      world = MK_FDF;
      world.enquetes.forEach((e, i) => { const b = d.enquetes[i]; if (b && !e.playable) { e.titre = b.titre; e.pitch = b.pitch; } });
    } else world = MK_buildCommune(d);
    return (CACHE[id] = { id, name, world, enquetes: world.enquetes, anecdote: d.anecdote });
  }
  let COMMUNE = getCommune('fdf'), WORLD = COMMUNE.world;
  const TRAILC = { albert: '#3a6ea5', fifi: '#e07aa8', lea: '#e0a800' };
  const $ = s => document.querySelector(s);

  let E = null;            // enquête en cours
  let mode = 'hub';        // 'hub' = plan de la commune, 'case' = enquête
  let selected = null;     // dossier choisi sur le plan

  // ---------- Sauvegarde ----------
  let save = {};
  try { save = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { save = {}; }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* stockage indisponible */ } }
  let DAILY = null, pendingCase = null; // enquête du jour en cours (sauvegarde séparée)
  const skey = () => (DAILY && E && E.id === DAILY.caseId ? DAILY.key : E.id);
  function state(id) {
    id = id || skey();
    if (!save[id]) save[id] = { qi: 0, found: [], hints: {}, done: false, intro: false };
    return save[id];
  }
  function caseStatus(c) {
    if (!c.playable) return 'Bientôt';
    const s = save[c.id];
    if (s && s.done) return 'Résolue ✔';
    if (s && s.qi > 0) return `En cours : ${s.qi} / ${c.data.questions.length}`;
    return 'À jouer';
  }
  const solvedCount = (id) => {
    id = id || COMMUNE.id;
    const n = N_ENQ;
    let s = 0; for (let i = 1; i <= n; i++) if (save[id + i] && save[id + i].done) s++;
    return s;
  };

  // ---------- Écrans ----------
  function show(name) {
    document.querySelectorAll('.screen').forEach(el => el.classList.toggle('active', el.id === 'screen-' + name));
    if (name === 'map') { buildMap(); $('#commune-card').classList.add('hidden'); }
    if (name === 'territoires') buildTerritoires();
    if (name === 'scene') enterScene();
    if (name === 'title') renderTitle();
  }
  $('#btn-play').addEventListener('click', () => show('territoires'));
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => show(b.dataset.back)));

  // ---------- Fenêtre ----------
  function modal(html, buttons) {
    const box = $('#modal-box');
    box.innerHTML = html + '<div class="row"></div>';
    const row = box.querySelector('.row:last-child');
    (buttons || [{ label: 'OK' }]).forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn' + (b.primary ? ' primary' : ''); el.textContent = b.label;
      el.addEventListener('click', () => { if (!b.keep) closeModal(); if (b.fn) b.fn(); });
      row.appendChild(el);
    });
    $('#modal').classList.remove('hidden');
    return box;
  }
  function closeModal() { $('#modal').classList.add('hidden'); }

  // ---------- Carte de la Martinique ----------
  const MQ_MAP = { viewBox: MK_MARTINIQUE.viewBox, paths: [MK_MARTINIQUE.path], proj: MK_MARTINIQUE.proj, communes: MK_MARTINIQUE.communes, labels: [] };
  const TERS = Object.assign({ martinique: { code: 'mq', name: 'Martinique', map: MQ_MAP, data: MK_COMMUNES_DATA, start: 'fdf', couleur: '#d62828', accroche: 'Fort-de-France, la Pelée et 34 communes', faune: null } }, EXTRA);
  let TER = TERS.martinique, M = TER.map;
  const TER_OF = {}; Object.values(TERS).forEach(t => t.data.forEach(d => { TER_OF[d.id] = t; }));
  // ---------- Avancement et verrouillage des communes ----------
  // On commence à Fort-de-France. Une commune s'ouvre quand une commune VOISINE est terminée
  // (toutes ses enquêtes jouables résolues) : le jeu s'étend autour de Fort-de-France.
  // Test : ajouter ?test=1 à l'adresse pour tout ouvrir.
  const COL = { todo: '#d62828', doing: '#f4a300', done: '#2a9d8f', soon: '#fdf3e1', locked: '#8d877c' };
  const N_ENQ = 10; // enquêtes par commune (toutes jouables)
  const PLAYABLE_IDS = {}; ALL_DATA.forEach(d => { PLAYABLE_IDS[d.id] = Array.from({ length: N_ENQ }, (_, i) => d.id + (i + 1)); });
  const PLAYABLE = {}; Object.keys(PLAYABLE_IDS).forEach(k => { PLAYABLE[k] = PLAYABLE_IDS[k].length; });
  const START = 'fdf', TEST_ALL = /[?&]test=1/.test(location.search) || location.hash === '#test';
  const NB = {
    fdf: ['schoelcher', 'lamentin', 'sjoseph'], schoelcher: ['cpilote', 'sjoseph', 'fsd', 'mvert'],
    cpilote: ['bellef', 'mvert'], bellef: ['carbet', 'mvert'], carbet: ['spierre', 'mvert', 'fsd'],
    spierre: ['precheur', 'mrouge', 'fsd'], precheur: ['mrouge', 'grandriv'], grandriv: ['macouba'],
    macouba: ['bpointe', 'mrouge'], bpointe: ['ajoupa', 'lorrain', 'mrouge'], ajoupa: ['lorrain', 'mrouge'],
    mrouge: ['fsd', 'lorrain'], lorrain: ['marigot'], marigot: ['smarie', 'mrouge'], smarie: ['trinite', 'grosmorne'],
    trinite: ['grosmorne', 'robert'], grosmorne: ['robert', 'sjoseph', 'fsd'], fsd: ['sjoseph', 'mvert', 'mrouge'],
    sjoseph: ['robert', 'lamentin'], robert: ['lamentin', 'francois'], lamentin: ['francois', 'ducos', 'sesprit'],
    francois: ['sesprit', 'vauclin'], ducos: ['rsalee', 'sesprit'], sesprit: ['vauclin', 'rpilote', 'rsalee'],
    troisilets: ['rsalee', 'arlet', 'diamant'], arlet: ['diamant'], diamant: ['rsalee', 'sluce'],
    rsalee: ['sluce', 'rpilote'], sluce: ['rpilote'], rpilote: ['vauclin', 'marin'], marin: ['vauclin', 'sanne'], vauclin: [], sanne: []
  };
  Object.keys(NB).forEach(a => NB[a].forEach(b => { NB[b] = NB[b] || []; if (!NB[b].includes(a)) NB[b].push(a); }));
  Object.values(EXTRA).forEach(t => Object.assign(NB, t.nb));
  const nameOf = id => M.communes.find(c => c.id === id).name;
  function communeDone(id) { const ids = PLAYABLE_IDS[id]; return !!ids && ids.length > 0 && ids.every(e => save[e] && save[e].done); }
  function isUnlocked(id) { return TEST_ALL || id === START || id === (TER_OF[id] || {}).start || (NB[id] || []).some(communeDone); }
  const unlockedSet = () => M.communes.filter(c => isUnlocked(c.id)).map(c => c.id);
  function communeProgress(id) {
    const total = N_ENQ, solved = solvedCount(id);
    if (!isUnlocked(id)) return { state: 'locked', solved, total };
    if (!PLAYABLE[id]) return { state: 'soon', solved, total };
    let started = false; for (let i = 1; i <= total; i++) if (save[id + i] && (save[id + i].qi > 0 || save[id + i].done)) started = true;
    return { state: communeDone(id) ? 'done' : (started ? 'doing' : 'todo'), solved, total };
  }
  function buildMap() {
    const svg = $('#map-svg');
    svg.setAttribute('viewBox', M.viewBox);
    let h = '<defs><pattern id="waves" width="40" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M0 10 q10 -6 20 0 t20 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/></pattern></defs>';
    h += '<rect x="-300" y="-300" width="1040" height="1125" fill="url(#waves)"/>';
    M.paths.forEach(d => { h += `<path d="${d}" fill="#86c46a" stroke="#2b2118" stroke-width="2.5" stroke-linejoin="round"/>`; });
    $('#map-title').textContent = TER.name;
    if (TER.code === 'mq') {
      const [px, py] = M.proj(-61.165, 14.81), [cx, cy] = M.proj(-61.10, 14.705);
      h += `<ellipse cx="${px}" cy="${py}" rx="34" ry="24" fill="#5f9e4a" stroke="#2b2118" stroke-width="1" stroke-dasharray="3 3"/>`;
      h += `<text x="${px}" y="${py + 3}" font-size="9" text-anchor="middle" fill="#1f3d17" font-style="italic">Montagne Pelée</text>`;
      h += `<ellipse cx="${cx}" cy="${cy}" rx="26" ry="18" fill="#6aa953" stroke="#2b2118" stroke-width="1" stroke-dasharray="3 3"/>`;
      h += `<text x="${cx}" y="${cy + 3}" font-size="8" text-anchor="middle" fill="#1f3d17" font-style="italic">Pitons du Carbet</text>`;
      h += '<text x="70" y="420" font-size="13" fill="rgba(255,255,255,.85)" font-style="italic">Mer des Caraïbes</text>';
      h += '<text x="300" y="70" font-size="13" fill="rgba(255,255,255,.85)" font-style="italic" text-anchor="middle">Océan Atlantique</text>';
    } else {
      M.labels.forEach(l => { h += `<text x="${l.x}" y="${l.y}" font-size="${l.sea ? 13 : 9}" text-anchor="middle" fill="${l.sea ? 'rgba(255,255,255,.85)' : '#1f3d17'}" font-style="italic">${l.text}</text>`; });
    }
    // Position du nom de chaque commune (décalages pour éviter les chevauchements)
    const LP = { grandriv: [-6, -7, 'end'], macouba: [0, -8, 'middle'], bpointe: [5, 11, 'start'], francois: [7, 3, 'start'],
      diamant: [0, 13, 'middle'], sluce: [0, 13, 'middle'], rpilote: [0, -8, 'middle'], marin: [7, 3, 'start'], mvert: [0, 13, 'middle'],
      lamentin: [7, 3, 'start'], ajoupa: [7, 3, 'start'] };
    const mapMidX = (M.W || 440) * (TER.code === 'mq' ? 0.68 : 0.55);
    const lp = c => (TER.code === 'mq' && LP[c.id]) || (c.x < mapMidX ? [7, 3, 'start'] : [-7, 3, 'end']);
    const big = c => { const s = communeProgress(c.id).state; return s === 'todo' || s === 'doing' || s === 'done'; };
    M.communes.filter(c => !big(c)).forEach(c => {
      const st = communeProgress(c.id).state;
      h += `<g class="commune" data-id="${c.id}" data-state="${st}"><circle cx="${c.x}" cy="${c.y}" r="13" fill="transparent"/>` +
        `<circle class="dot" cx="${c.x}" cy="${c.y}" r="${st === 'locked' ? 4.5 : 6}" fill="${COL[st]}" stroke="#2b2118" stroke-width="1.5"/>` +
        (st === 'locked' ? `<path d="M${c.x - 2} ${c.y - 1} v-1.6 a2 2 0 0 1 4 0 v1.6" fill="none" stroke="#fdf3e1" stroke-width="1"/>` : '') +
        `<text x="${c.x + lp(c)[0]}" y="${c.y + lp(c)[1]}" font-size="8.5" font-weight="700" text-anchor="${lp(c)[2]}" ` +
        `fill="${st === 'locked' ? '#5a554d' : '#2b2118'}" stroke="#fdf3e1" stroke-width="2.4" paint-order="stroke">${c.name}</text></g>`;
    });
    M.communes.filter(big).forEach(c => {
      const pr = communeProgress(c.id), col = COL[pr.state];
      h += `<g class="commune" data-id="${c.id}" data-state="${pr.state}"><circle cx="${c.x}" cy="${c.y}" r="18" fill="transparent"/>` +
        (pr.state !== 'done' ? `<circle cx="${c.x}" cy="${c.y}" r="14" fill="none" stroke="${col}" stroke-width="2"><animate attributeName="r" values="10;20;10" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="2s" repeatCount="indefinite"/></circle>` : '') +
        `<circle class="dot" cx="${c.x}" cy="${c.y}" r="10" fill="${col}" stroke="#2b2118" stroke-width="2"/>` +
        `<text x="${c.x}" y="${c.y + 3.5}" font-size="9" font-weight="900" fill="#fff" text-anchor="middle">${pr.solved}/${pr.total}</text>` +
        `<text x="${c.x - 14}" y="${c.y + 26}" font-size="13" font-weight="800" fill="#2b2118" stroke="#fdf3e1" stroke-width="3" paint-order="stroke" text-anchor="middle">${c.name}</text></g>`;
    });
    svg.innerHTML = h;
    svg.querySelectorAll('.commune').forEach(g => g.addEventListener('click', () => openCommune(g.dataset.id)));
    const all = M.communes.filter(c => DATA[c.id]).reduce((a, c) => { const p = communeProgress(c.id); a.s += p.solved; a.t += p.total; return a; }, { s: 0, t: 0 });
    $('#map-progress').textContent = `Communes ouvertes : ${unlockedSet().length} / ${M.communes.length} · Enquêtes résolues : ${all.s} / ${all.t}`;
  }
  // ---------- Choix du territoire ----------
  // Une carte marine : chaque île dessinée avec sa vraie silhouette, rangée par région du monde.
  const OY = 212; // hauteur de la carte du monde au-dessus des îles
  const TER_LAYOUT = [
    { k: 'guadeloupe', n: 1, x: 12, y: OY + 58, w: 190, h: 200 }, { k: 'martinique', n: 2, x: 214, y: OY + 58, w: 172, h: 220 },
    { k: 'guyane', n: 3, x: 70, y: OY + 352, w: 260, h: 230 },
    { k: 'mayotte', n: 4, x: 22, y: OY + 666, w: 150, h: 170 }, { k: 'reunion', n: 5, x: 196, y: OY + 672, w: 190, h: 160 }
  ];
  // Petite carte du monde (contours très simplifiés) pour situer les îles : Amériques, Afrique, Madagascar
  const WMAP = {
    proj: (lon, lat) => [14 + (lon + 95) * 2.4, 44 + (28 - lat) * 2.4],
    lands: [
      [[-95, 28], [-97, 25], [-97, 21], [-94, 18.5], [-91, 18.6], [-90.3, 21], [-87, 21.5], [-88, 16], [-84, 15.5], [-83.5, 11], [-81, 9], [-79, 9.3], [-77.5, 8.5], [-75.5, 10.8], [-72, 12], [-70, 11.6], [-66, 10.6], [-62, 10.7], [-60.5, 8.5], [-57.5, 6], [-54, 5.8], [-52, 4.9], [-50.5, 2], [-49.5, -0.5], [-44.5, -2.4], [-40, -2.8], [-35.2, -5.3], [-34.9, -8], [-37, -11], [-39, -14], [-39.7, -19], [-41.5, -22.5], [-44.7, -23.4], [-48.5, -26], [-49, -32], [-71.5, -32], [-71.2, -24], [-70.2, -18.5], [-76, -14], [-79.5, -7], [-81, -4.5], [-80, -1], [-79, 1.5], [-77.5, 4], [-77.5, 7], [-79.5, 7.5], [-82, 8.2], [-85.5, 11], [-87.5, 13], [-91, 13.9], [-94.5, 16], [-95, 16]],
      [[-84.9, 21.9], [-82, 23.1], [-79, 22.5], [-76, 21], [-74.2, 20.2], [-77.5, 19.9], [-80, 21.7], [-83, 21.4]],
      [[-74.4, 19.9], [-72.5, 19.9], [-70, 19.7], [-68.4, 18.5], [-70.5, 18.2], [-71.6, 17.7], [-74.4, 18.3]],
      [[-67.2, 18.5], [-65.6, 18.4], [-65.8, 17.95], [-67.2, 17.95]],
      [[-17.2, 21], [-16.9, 15], [-15, 10.8], [-13.2, 8.6], [-11, 6.8], [-7.5, 4.4], [-2, 5], [2, 6.3], [5.5, 4.4], [8.8, 4], [9.6, 2], [9.2, -1], [12.2, -6], [13.3, -12], [11.8, -17.5], [14.5, -23], [16.5, -28.6], [17.8, -32], [28, -32], [32.5, -28.5], [35.5, -23.5], [35.3, -20], [40.4, -15.5], [40.5, -10.5], [39.2, -5], [41.5, -1.7], [46, 2], [49.5, 7], [51.2, 11.8], [44.5, 10.4], [43.3, 12.6], [41.5, 13.5], [39.5, 15.7], [37.3, 18.8], [36, 22.5], [35, 25], [34.6, 28], [-13, 28], [-16, 24]],
      [[49.3, -12], [50.4, -15.4], [49.6, -17.3], [48.6, -20.5], [47.1, -24.9], [45.2, -25.6], [43.7, -23.4], [43.9, -20.6], [44.4, -17.2], [46.2, -15.7], [47.6, -14.3]],
      [[42.6, 28], [42.8, 16.5], [43.4, 12.8], [45, 12.9], [52, 15.8], [55.4, 17.7], [59.8, 22.4], [60, 28]]
    ],
    labels: [['Amérique du Sud', -60, -14], ['Afrique', 18, 4], ['Madagascar', 47, -21], ['Océan Atlantique', -32, 10], ['Océan Indien', 72, -6]],
    pins: { guadeloupe: [-61.5, 16.2, -26, -16], martinique: [-61, 14.6, 22, 10], guyane: [-53, 4, 0, 0], mayotte: [45.15, -12.8, -20, -10], reunion: [55.5, -21.1, 6, 6] }
  };
  function worldMap() {
    const P = WMAP.proj, path = pts => 'M' + pts.map(p => P(p[0], p[1]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
    let h = '<rect x="8" y="34" width="384" height="164" rx="12" fill="#2f7fb3" stroke="rgba(255,255,255,.55)"/>';
    h += '<text x="200" y="24" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">Où sont nos îles ?</text>';
    const eq = P(-95, 0)[1];
    h += `<line x1="10" y1="${eq}" x2="390" y2="${eq}" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 5"/><text x="386" y="${eq - 3}" text-anchor="end" font-size="7.5" fill="rgba(255,255,255,.7)">équateur</text>`;
    WMAP.lands.forEach(pts => { h += `<path d="${path(pts)}" fill="#c9b27c" stroke="#5a4a2a" stroke-width="1" stroke-linejoin="round"/>`; });
    WMAP.labels.forEach(([t, lon, lat]) => {
      const [x, y] = P(lon, lat), sea = /Océan/.test(t);
      h += `<text x="${x}" y="${y}" text-anchor="middle" font-size="${sea ? 9 : 8.5}" font-style="${sea ? 'italic' : 'normal'}" font-weight="700" fill="${sea ? 'rgba(255,255,255,.85)' : '#5a4a2a'}">${t}</text>`;
    });
    TER_LAYOUT.forEach(c => {
      const t = TERS[c.k], pin = WMAP.pins[c.k]; if (!t || !pin) return;
      const [x, y] = P(pin[0], pin[1]), bx = x + pin[2], by = y + pin[3];
      if (pin[2] || pin[3]) h += `<line x1="${x}" y1="${y}" x2="${bx}" y2="${by}" stroke="#fff" stroke-width="1"/>`;
      h += `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff"/>`;
      h += `<g class="ter-island" data-ter="${c.k}" role="button" aria-label="${t.name}"><circle cx="${bx}" cy="${by}" r="8" fill="${t.couleur}" stroke="#fff" stroke-width="1.5"/>` +
        `<text x="${bx}" y="${by + 3.2}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff">${c.n}</text></g>`;
    });
    return h;
  }
  function buildTerritoires() {
    const list = $('#ter-list');
    let h = `<svg class="ter-svg" viewBox="0 0 400 ${OY + 900}" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">` +
      '<defs><pattern id="twaves" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 q10 -6 20 0 t20 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/></pattern></defs>' +
      `<rect x="-50" y="-50" width="500" height="${OY + 1000}" fill="#3f93c9"/><rect x="-50" y="-50" width="500" height="${OY + 1000}" fill="url(#twaves)"/>`;
    h += worldMap();
    const region = (txt, y) => `<text x="200" y="${y}" text-anchor="middle" font-size="15" font-style="italic" font-weight="700" fill="rgba(255,255,255,.9)">${txt}</text>`;
    h += region('Antilles · Mer des Caraïbes', OY + 36) + region('Amérique du Sud', OY + 336) + region('Océan Indien · près de Madagascar', OY + 650);
    h += `<line x1="20" y1="${OY + 318}" x2="380" y2="${OY + 318}" stroke="rgba(255,255,255,.35)" stroke-dasharray="4 6"/><line x1="20" y1="${OY + 626}" x2="380" y2="${OY + 626}" stroke="rgba(255,255,255,.35)" stroke-dasharray="4 6"/>`;
    TER_LAYOUT.forEach(c => {
      const t = TERS[c.k]; if (!t) return;
      const ids = t.data.map(d => d.id), solved = ids.reduce((s, id) => s + solvedCount(id), 0), tot = ids.length * N_ENQ;
      const labH = 36, mh = c.h - labH;
      h += `<g class="ter-island" data-ter="${c.k}" tabindex="0" role="button" aria-label="${t.name}">` +
        `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="14" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.35)"/>` +
        `<circle cx="${c.x + 16}" cy="${c.y + 16}" r="11" fill="${t.couleur}" stroke="#fff" stroke-width="2"/><text x="${c.x + 16}" y="${c.y + 20.5}" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">${c.n}</text>` +
        `<svg x="${c.x + 6}" y="${c.y + 6}" width="${c.w - 12}" height="${mh - 8}" viewBox="${t.map.viewBox}" preserveAspectRatio="xMidYMid meet">` +
        t.map.paths.map(d => `<path d="${d}" fill="#86c46a" stroke="#2b2118" stroke-width="3" stroke-linejoin="round"/>`).join('') + '</svg>' +
        `<rect x="${c.x + 8}" y="${c.y + c.h - labH}" width="${c.w - 16}" height="${labH - 6}" rx="9" fill="#fdf3e1" stroke="#2b2118" stroke-width="2"/>` +
        `<rect x="${c.x + 8}" y="${c.y + c.h - labH}" width="8" height="${labH - 6}" rx="3" fill="${t.couleur || '#2a9d8f'}"/>` +
        `<text x="${c.x + c.w / 2 + 4}" y="${c.y + c.h - labH + 14}" text-anchor="middle" font-size="13" font-weight="900" fill="#1d3557">${t.name}</text>` +
        `<text x="${c.x + c.w / 2 + 4}" y="${c.y + c.h - labH + 26}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#2b2118">${ids.length} communes · ${solved}/${tot} résolues</text>` +
        '</g>';
    });
    list.innerHTML = h + '</svg>';
    list.querySelectorAll('[data-ter]').forEach(g => {
      const go = () => { TER = TERS[g.dataset.ter]; M = TER.map; show('map'); };
      g.addEventListener('click', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }
  buildMap();

  function markSelected(id) {
    document.querySelectorAll('.commune').forEach(g => {
      const d = g.querySelector('.dot'), st = g.dataset.state;
      if (st === 'todo' || st === 'doing' || st === 'done') return;
      d.setAttribute('fill', g.dataset.id === id ? '#f4a300' : COL[st]);
    });
  }

  function openCommune(id) {
    const c = M.communes.find(x => x.id === id), card = $('#commune-card');
    markSelected(id);
    const n = N_ENQ, sc = solvedCount(id), pl = PLAYABLE[id] || 0;
    if (!isUnlocked(id)) {
      const opens = (NB[id] || []).map(nameOf).join(', ');
      card.innerHTML = `<h2>🔒 ${c.name}</h2><p>Commune verrouillée. Termine les enquêtes d'une commune voisine pour l'ouvrir : <b>${opens}</b>.</p>` +
        '<div class="row"><button class="btn" id="cc-close">Fermer</button></div>';
    } else {
      card.innerHTML = `<h2>${c.name}</h2><p><b>${n} enquêtes</b> · ${sc} résolue${sc > 1 ? 's' : ''} · ` +
        `${pl ? pl + ' jouable' + (pl > 1 ? 's' : '') : 'en préparation'}</p>` +
        '<div class="row"><button class="btn" id="cc-close">Fermer</button><button class="btn primary" id="cc-go">Entrer dans la ville</button></div>';
      card.querySelector('#cc-go').addEventListener('click', () => {
        COMMUNE = getCommune(id); WORLD = COMMUNE.world; mode = 'hub'; selected = null; show('scene');
      });
    }
    card.querySelector('#cc-close').addEventListener('click', () => { card.classList.add('hidden'); markSelected(null); });
    card.classList.remove('hidden');
  }

  // ---------- Scène ----------
  let scene = null, collapsed = false, toastTimer = null, lastUnlocked = [];
  window.MK_debug = { scene: () => scene, world: () => WORLD, getCommune }; // pour les tests

  function enterScene() {
    if (scene && scene.world !== WORLD) scene.setWorld(WORLD);
    if (!scene) {
      scene = new MK_Scene($('#scene'), WORLD);
      scene.onTap = onTap;
      $('#btn-zin').addEventListener('click', () => scene.zoomBy(1.6));
      $('#btn-zout').addEventListener('click', () => scene.zoomBy(1 / 1.6));
      $('#btn-scene-back').addEventListener('click', () => { if (mode === 'case') enterHub(); else show('map'); });
      $('#btn-carnet').addEventListener('click', openCarnet);
    }
    requestAnimationFrame(() => {
      scene.resize();
      if (mode === 'case') enterCase(E.id);
      else if (pendingCase) { const id = pendingCase; pendingCase = null; enterCase(id); }
      else {
        enterHub();
        const k = 'anecdote_' + COMMUNE.id;
        if (COMMUNE.anecdote && !save[k]) { save[k] = 1; persist(); openAnecdote(); }
      }
    });
  }
  function openAnecdote() {
    modal(`<h2>Le saviez-vous ? · ${COMMUNE.name}</h2><p>${COMMUNE.anecdote}</p>`, [{ label: 'Voir les enquêtes', primary: true }]);
  }

  function overviewZoom() { return scene.vw / WORLD.W; }

  // ----- Plan de la commune : les dossiers d'enquête -----
  function pinsData() {
    return COMMUNE.enquetes.map(c => ({ x: c.pin.x, y: c.pin.y, n: c.n, id: c.id, playable: !!c.playable, done: !!(save[c.id] && save[c.id].done) }));
  }
  function enterHub() {
    mode = 'hub'; E = null; collapsed = false; DAILY = null;
    $('#btn-carnet').classList.add('hidden');
    $('#scene-title').textContent = COMMUNE.name;
    scene.setMarks([]); scene.setZone(null);
    const pins = pinsData();
    scene.setPins(pins, selected ? pins.find(p => p.id === selected) : null);
    scene.flyTo(WORLD.W / 2, WORLD.H / 2, overviewZoom(), 500);
    renderHubPanel();
  }
  function selectCase(id) {
    selected = id;
    const pins = pinsData(), p = pins.find(x => x.id === id);
    scene.setPins(pins, p);
    scene.flyTo(p.x, p.y, Math.max(scene.cam.z, overviewZoom() * 1.6), 500);
    renderHubPanel();
  }
  function renderHubPanel() {
    const p = $('#question-panel'), n = COMMUNE.enquetes.length, sc = solvedCount();
    p.classList.remove('collapsed');
    let h = `<div class="inner"><div class="phead"><span class="qnum">${COMMUNE.name}</span>` +
      `<span class="ctitle">${n} enquêtes · ${sc} résolue${sc > 1 ? 's' : ''}</span></div>`;
    const c = selected && COMMUNE.enquetes.find(x => x.id === selected);
    if (c) {
      h += `<p class="qtext"><b>Enquête ${c.n}${c.titre ? ' : ' + c.titre : ''}</b><br>` +
        (c.pitch ? `${c.pitch}<br>` : '') + `<span style="opacity:.75">${c.playable ? caseStatus(c) : 'En préparation'}</span></p>`;
      h += c.playable
        ? `<div class="row"><button class="btn primary" id="hb-go">${save[c.id] && save[c.id].qi > 0 && !save[c.id].done ? 'Continuer' : (save[c.id] && save[c.id].done ? 'Revoir' : 'Commencer')}</button><button class="btn" id="hb-list">Toutes les enquêtes</button></div>`
        : '<div class="row"><button class="btn" id="hb-list">Toutes les enquêtes</button></div>';
    } else {
      h += '<p class="qtext">Touche un dossier sur le plan, ou choisis ci-dessous.</p><div class="row">';
      COMMUNE.enquetes.forEach(e => {
        h += `<button class="btn${e.playable ? ' primary' : ''}" data-case="${e.id}" ${e.playable ? '' : 'style="opacity:.6"'}>${e.n}${e.playable && save[e.id] && save[e.id].done ? ' ✔' : ''}${e.playable ? '' : ' · bientôt'}</button>`;
      });
      if (COMMUNE.anecdote) h += '<button class="btn" id="hb-anec">Le saviez-vous ?</button>';
      h += '</div>';
    }
    p.innerHTML = h + '</div>';
    const go = p.querySelector('#hb-go'); if (go) go.addEventListener('click', () => enterCase(c.id));
    const an = p.querySelector('#hb-anec'); if (an) an.addEventListener('click', openAnecdote);
    const li = p.querySelector('#hb-list'); if (li) li.addEventListener('click', () => { selected = null; scene.setPins(pinsData(), null); renderHubPanel(); });
    p.querySelectorAll('[data-case]').forEach(b => b.addEventListener('click', () => selectCase(b.dataset.case)));
  }

  // ----- Enquête -----
  function enterCase(id) {
    const c = COMMUNE.enquetes.find(x => x.id === id);
    if (!c || !c.playable) return;
    const fresh = mode !== 'case';
    mode = 'case'; E = c.data; selected = id;
    $('#btn-carnet').classList.remove('hidden');
    $('#scene-title').textContent = `${COMMUNE.name} · Enquête ${c.n}`;
    scene.setPins([]);
    refreshMarks(); renderPanel();
    if (fresh) scene.flyTo(c.pin.x, c.pin.y + 150, overviewZoom() * 2.2, 600);
    const s = state();
    if (!s.t0 && !s.done) { s.t0 = Date.now(); persist(); }
    if (!s.intro) { s.intro = true; persist(); openIntro(); }
  }

  function refreshMarks() {
    const s = state();
    scene.setMarks(s.found.map((id, i) => {
      const t = E.questions[i] && E.questions[i].trail;
      return { x: WORLD.hotspots[id].x, y: WORLD.hotspots[id].y, n: i + 1, trail: t, color: (E.trails && E.trails[t]) || TRAILC[t] };
    }));
  }

  function toast(msg, kind, ms) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, ms || 2600);
  }

  const MISS = ["Hmm… pas ici. Cherche encore.", "Intéressant, mais ce n'est pas la réponse.", "Ce n'est pas ça… regarde mieux !"];
  let missN = 0;

  function onTap(x, y) {
    scene.ripple(x, y);
    if (mode === 'hub') { const p = scene.hitPin(x, y); if (p) selectCase(p.id); return; }
    const s = state();
    if (s.done) return;
    const id = scene.hitTest(x, y);
    if (!id) return;
    const Q = E.questions[s.qi];
    if (Q.answers.includes(id)) {
      s.found.push(id); s.qi++;
      scene.setZone(null); refreshMarks();
      toast('Bien vu ! ' + Q.ok, 'ok', 4200);
      if (s.qi >= E.questions.length) {
        const before = unlockedSet();
        s.done = true; s.time = Math.round((Date.now() - (s.t0 || Date.now())) / 1000); persist();
        lastUnlocked = unlockedSet().filter(x => !before.includes(x)).map(nameOf);
        // si le joueur a quitté l'enquête entre-temps, on n'ouvre pas la fin (évitait une erreur E = null)
        renderPanel(); const endE = E, endFn = DAILY ? dailyDone : openEnd; setTimeout(() => { if (E === endE) endFn(); }, 1600);
      }
      else { persist(); renderPanel(); }
    } else if (Q.decoys && Q.decoys[id]) {
      dailyErr(s.qi); toast(Q.decoys[id], 'warn', 4200);
    } else {
      dailyErr(s.qi); toast(MISS[missN++ % MISS.length], '', 2200);
    }
  }

  function renderPanel() {
    const p = $('#question-panel'), s = state(), n = E.questions.length;
    p.classList.toggle('collapsed', collapsed);
    if (s.done) {
      scene.setZone(null);
      p.innerHTML = `<div class="inner"><div class="phead"><span class="qnum">Enquête résolue ✔</span><span class="ctitle">${E.titre}</span></div>` +
        '<p class="qtext">Bravo ! Les traits montrent le chemin de chaque personnage.</p>' +
        '<div class="row"><button class="btn primary" id="pb-end">Revoir la solution</button><button class="btn" id="pb-hub">Autres enquêtes</button></div></div>';
      p.querySelector('#pb-end').addEventListener('click', openEnd);
      p.querySelector('#pb-hub').addEventListener('click', enterHub);
      return;
    }
    // UN SEUL INDICE PAR ENQUÊTE (décision de NicosS) : on choisit à quelle question l'utiliser.
    // Il montre le texte de l'indice ET entoure la zone. Au-delà : publicité (à venir).
    const Q = E.questions[s.qi], used = s.hintQ != null, here = s.hintQ === s.qi;
    let hints = '';
    if (here) hints += `<div class="hint">💡 ${Q.hint}</div><div class="hint">🔶 Regarde dans le cercle orange.</div>`;
    p.innerHTML = `<div class="inner"><div class="phead" id="pb-head"><span class="qnum">Question ${s.qi + 1} / ${n}</span>` +
      `<span class="ctitle">${E.titre}</span><span class="chev">${collapsed ? '▴' : '▾'}</span></div>` +
      `<p class="qtext">${Q.q}</p>${hints}` +
      `<div class="row"><button class="btn primary" id="pb-hint" ${used ? 'disabled' : ''}>${used ? 'Indice utilisé' : 'Indice (1 pour toute l\'enquête)'}</button>` +
      (used ? '<button class="btn" id="pb-pub">+ Indice (pub, bientôt)</button>' : '') +
      '<button class="btn" id="pb-help">Comment jouer</button></div></div>';
    scene.setZone(here ? Q.zone : null);
    p.querySelector('#pb-head').addEventListener('click', () => { collapsed = !collapsed; renderPanel(); });
    p.querySelector('#pb-hint').addEventListener('click', () => {
      if (s.hintQ != null) return;
      s.hintQ = s.qi; persist(); renderPanel();
      scene.flyTo(Q.zone.x, Q.zone.y, Math.max(scene.cam.z, Math.min(scene.vw, scene.vh) / (Q.zone.r * 2.6)), 700);
    });
    const pub = p.querySelector('#pb-pub');
    if (pub) pub.addEventListener('click', () => toast("Bientôt : regarder une courte publicité pour obtenir un indice de plus.", '', 3200));
    p.querySelector('#pb-help').addEventListener('click', openHelp);
  }

  function openIntro() {
    modal(`<h2>${E.titre}</h2><p>${E.intro}</p>`, [{ label: 'Comment jouer', fn: () => openHelp() }, { label: 'Commencer', primary: true }]);
  }
  function openHelp() {
    modal('<h2>Comment jouer</h2>' +
      '<p>👆 <b>Glisse un doigt</b> pour te déplacer dans la ville.</p>' +
      '<p>🤏 <b>Pince avec deux doigts</b> pour zoomer (sur ordinateur : molette ou boutons + et −). Zoome bien : les visages, les lunettes et les tenues t\'aident à reconnaître les gens.</p>' +
      '<p>🔎 <b>Touche un personnage ou un objet</b> pour répondre à la question.</p>' +
      "<p>Les mêmes personnes apparaissent plusieurs fois dans la ville, à différents moments de la journée : suis-les pour reconstituer l'histoire. Les traits en pointillés gardent la trace de ton chemin.</p>" +
      '<p>📒 Le carnet garde tes découvertes.</p>', [{ label: 'Compris', primary: true }]);
  }
  function openEnd() {
    const news = lastUnlocked.length
      ? `<p style="background:#d8f3dc;border:2px solid #2a9d8f;border-radius:10px;padding:8px 10px">🔓 <b>Nouvelles communes ouvertes :</b> ${lastUnlocked.join(', ')} !</p>` : '';
    modal(`<h2>Enquête résolue !</h2><p>${E.fin}</p>${news}`,
      [{ label: 'Voir la ville' }, { label: '📤 Défie un ami', fn: openChallenge }, lastUnlocked.length
        ? { label: 'Voir la carte', primary: true, fn: () => show('map') }
        : { label: 'Autres enquêtes', primary: true, fn: enterHub }]);
  }
  function openCarnet() {
    if (mode !== 'case') return;
    const s = state();
    let h = `<h2>Carnet d'enquête</h2><p style="opacity:.75">${E.titre} — ${caseStatus(COMMUNE.enquetes.find(c => c.id === E.id))}</p>`;
    if (!s.found.length) h += '<p>Aucune découverte pour le moment.</p>';
    s.found.forEach((id, i) => {
      h += `<div class="carnet-item"><span class="n">${i + 1}</span><span class="t">${E.questions[i].ok}</span>` +
        `<button class="btn" data-see="${id}">Voir</button></div>`;
    });
    const box = modal(h, [{ label: 'Recommencer l\'enquête', keep: true, fn: confirmReset }, { label: 'Fermer', primary: true }]);
    box.querySelectorAll('[data-see]').forEach(b => b.addEventListener('click', () => {
      closeModal(); const hs = WORLD.hotspots[b.dataset.see]; scene.flyTo(hs.x, hs.y, 3, 700);
    }));
  }
  function confirmReset() {
    modal("<h2>Recommencer ?</h2><p>Tes découvertes de cette enquête seront effacées.</p>",
      [{ label: 'Annuler' }, { label: 'Recommencer', primary: true, fn: () => {
        delete save[skey()]; state().intro = true; persist(); refreshMarks(); renderPanel(); openIntro();
      } }]);
  }

  // ================= ENQUÊTE DU JOUR · SÉRIE DE JOURS · DÉFI DES ÎLES =================
  // La même enquête pour tout le monde chaque jour (tirée de la date), partage WhatsApp sans dévoiler la solution.
  const SITE = 'https://nicoqs97220.github.io/makrelaj/';
  const ILE_EMO = { mq: '🌺', gp: '🦋', re: '🌋', gf: '🚀', yt: '🐢' };
  const ileLabel = k => { const t = TERS[k]; return t ? (ILE_EMO[t.code] || '🏝️') + ' ' + t.name : ''; };
  function dayNum() {
    const d = new Date();
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 10, 29)) / 86400000) + 1;
  }
  function dailyPick(n) {
    const ids = ALL_DATA.map(d => d.id);
    let h = Math.imul(n + 7, 2654435761) >>> 0;
    for (let k = 0; k < 40; k++, h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0) {
      const cid = ids[h % ids.length], c = getCommune(cid);
      const e = c.enquetes[(h >>> 9) % c.enquetes.length];
      if (e && e.playable) return { cid, caseId: e.id, titre: e.titre || '', name: c.name };
    }
    return { cid: 'fdf', caseId: 'fdf1', titre: '', name: 'Fort-de-France' };
  }
  const dsave = () => { save.daily = save.daily || {}; const n = dayNum(); return save.daily[n] || (save.daily[n] = { t0: 0, err: {} }); };
  function dailyErr(qi) {
    const s = state(); s.errN = (s.errN || 0) + 1;
    if (DAILY) { const d = dsave(); d.err[qi] = (d.err[qi] || 0) + 1; }
    persist();
  }
  function streak() { return save.streak || (save.streak = { n: 0, best: 0, last: 0, gel: 1 }); }
  function streakAlive() { const s = streak(), gap = dayNum() - s.last; return s.n > 0 && (gap <= 1 || gap - 1 <= s.gel); }
  function startDaily() {
    const n = dayNum(), p = dailyPick(n), d = dsave();
    DAILY = { n, key: 'daily_' + n, caseId: p.caseId, cid: p.cid };
    if (!d.t0) { d.t0 = Date.now(); persist(); }
    if (TER_OF[p.cid]) { TER = TER_OF[p.cid]; M = TER.map; }
    COMMUNE = getCommune(p.cid); WORLD = COMMUNE.world; mode = 'hub'; selected = null; pendingCase = p.caseId;
    show('scene');
  }
  function dailyDone() {
    const d = dsave(), n = dayNum(), s = state();
    if (!d.done) {
      d.done = true; d.time = Math.round((Date.now() - d.t0) / 1000); d.hint = s.hintQ != null ? s.hintQ : -1; d.nq = E.questions.length;
      const errs = Object.values(d.err).reduce((a, b) => a + b, 0);
      d.pts = Math.max(100, 1000 - d.time * 2 - errs * 50 - (d.hint >= 0 ? 200 : 0));
      const st = streak(), gap = n - st.last;
      if (st.last !== n) {
        if (st.last && gap === 1) st.n++;
        else if (st.last && st.n && gap - 1 <= st.gel) { st.gel -= gap - 1; st.n++; d.gelUsed = gap - 1; }
        else st.n = 1;
        st.last = n; st.best = Math.max(st.best, st.n);
        if (st.n % 7 === 0 && st.gel < 2) { st.gel++; d.gelWon = 1; }
      }
      save.ilePts = (save.ilePts || 0) + d.pts;
      if (!save[DAILY.caseId] || !save[DAILY.caseId].done) save[DAILY.caseId] = JSON.parse(JSON.stringify(s));
      persist();
    }
    if (!save.ile) chooseIle(openDailyEnd); else openDailyEnd();
  }
  function chooseIle(then) {
    const box = modal('<h2>Tu joues pour quelle île ?</h2><p>Chaque enquête du jour rapporte des points à ton île. Défends tes couleurs !</p><div class="row">' +
      Object.keys(TERS).map(k => `<button class="btn" data-ile="${k}">${ileLabel(k)}</button>`).join('') + '</div>', []);
    box.querySelectorAll('[data-ile]').forEach(b => b.addEventListener('click', () => { save.ile = b.dataset.ile; persist(); closeModal(); if (then) then(); }));
  }
  function fmtTime(t) { return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
  function shareText() {
    const n = dayNum(), d = (save.daily || {})[n] || {}, p = dailyPick(n), st = streak();
    const errs = Object.values(d.err || {}).reduce((a, b) => a + b, 0);
    let sq = ''; for (let i = 0; i < (d.nq || 0); i++) sq += i === d.hint ? '💡' : (d.err[i] >= 3 ? '🟥' : d.err[i] ? '🟨' : '🟩');
    const ter = TER_OF[p.cid];
    return `Makrelaj #${n} · Enquête du jour 🔎\n📍 ${p.name}${ter ? ' (' + ter.name + ')' : ''}\n⏱ ${fmtTime(d.time || 0)} · ❌ ${errs} · 💡 ${d.hint >= 0 ? 1 : 0}\n${sq}\n` +
      `🔥 Série : ${st.n} jour${st.n > 1 ? 's' : ''}\n${save.ile ? ileLabel(save.ile) + ' : +' + (d.pts || 0) + ' pts pour mon île !\n' : ''}Qui fait mieux ? ${SITE}?jour`;
  }
  // « Défie un ami » : lien qui ouvre directement cette enquête chez l'ami (?e=identifiant).
  function openChallenge() {
    const s = state(), t = s.time ? fmtTime(s.time) : null, er = s.errN || 0;
    const txt = `🔎 Makrelaj : « ${E.titre} » (${COMMUNE.name})\n` +
      (t ? `Je l'ai résolue en ${t} avec ${er} erreur${er > 1 ? 's' : ''}.` : "J'ai résolu cette enquête.") +
      ` À toi de jouer, si tu es plus fort ! 😏\n👉 ${SITE}?e=${encodeURIComponent(E.id)}`;
    openShare(txt, 'Défie un ami');
  }
  function startLink(caseId) {
    const cid = ALL_DATA.map(d => d.id).filter(id => caseId.startsWith(id) && /^\d+$/.test(caseId.slice(id.length)))
      .sort((a, b) => b.length - a.length)[0];
    if (!cid) return false;
    const c = getCommune(cid), e = c.enquetes.find(x => x.id === caseId);
    if (!e || !e.playable) return false;
    DAILY = null;
    if (TER_OF[cid]) { TER = TER_OF[cid]; M = TER.map; }
    COMMUNE = c; WORLD = c.world; mode = 'hub'; selected = null; pendingCase = caseId;
    show('scene');
    return true;
  }
  function openShare(txt, title) {
    txt = txt || shareText();
    const box = modal(`<h2>${title || 'Partage ton résultat'}</h2><pre class="share-pre">${txt.replace(/</g, '&lt;')}</pre><p style="opacity:.75">La solution n'est pas dévoilée : seulement ton temps, tes erreurs et ta série.</p>`,
      [{ label: '📋 Copier', keep: true, fn: () => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copié !', 'ok'), () => toast('Copie impossible ici')); } },
       { label: '🟢 WhatsApp', primary: true, fn: () => window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank') }]);
    if (navigator.share) {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = '📤 Autre appli';
      b.addEventListener('click', () => navigator.share({ text: txt }).catch(() => {}));
      const row = box.querySelector('.row') || box; row.appendChild(b);
    }
  }
  function openDailyEnd() {
    const d = dsave(), st = streak();
    modal(`<h2>Enquête du jour réussie ! 🎉</h2><p>${E ? E.fin : ''}</p>` +
      `<p class="daily-stats">⏱ ${fmtTime(d.time || 0)} · ⭐ ${d.pts || 0} pts${save.ile ? ' pour ' + ileLabel(save.ile) : ''}</p>` +
      `<p class="streak-big">🔥 ${st.n} jour${st.n > 1 ? 's' : ''} d'affilée</p>` +
      (d.gelUsed ? `<p>🧊 Un gel a sauvé ta série !</p>` : '') + (d.gelWon ? `<p>🧊 7 jours : tu gagnes un gel de série !</p>` : '') +
      '<p>Reviens demain pour une nouvelle enquête, dans une autre commune des Antilles, de Guyane ou de l\'océan Indien.</p>',
      [{ label: 'Voir la ville' }, { label: '📤 Partager', primary: true, fn: openShare }]);
  }
  function openIles() {
    const tot = save.ilePts || 0;
    modal('<h2>Défi des îles 🏆</h2>' + (save.ile ? `<p>Tu joues pour <b>${ileLabel(save.ile)}</b>. Tu lui as rapporté <b>${tot} points</b>.</p>` : '<p>Tu n\'as pas encore choisi ton île.</p>') +
      '<p>Chaque jour, partage ton résultat : tes amis voient pour quelle île tu joues et doivent faire mieux.</p>' +
      '<p style="opacity:.75">Le classement en direct entre toutes les îles arrive bientôt.</p>',
      [{ label: 'Changer d\'île', fn: () => chooseIle(renderTitle) }, { label: 'OK', primary: true }]);
  }
  function renderTitle() {
    const box = $('#daily-box'); if (!box) return;
    const n = dayNum(), d = (save.daily || {})[n], st = streak(), S = window.MK_SAISON;
    const alive = streakAlive();
    box.innerHTML = (S ? `<div class="season-banner">${S.emoji} <b>${S.nom}</b><br><small>${S.texte}</small></div>` : '') +
      `<button id="btn-daily" class="btn primary big daily-btn">${d && d.done ? '✔ Enquête du jour #' + n + ' réussie<br><small>Partager mon résultat</small>' : '🔎 Enquête du jour #' + n + '<br><small>La même pour tout le monde</small>'}</button>` +
      `<div class="title-stats"><span class="streak-pill ${alive ? '' : 'off'}">🔥 ${alive ? st.n : 0} jour${(alive ? st.n : 0) > 1 ? 's' : ''}</span>` +
      `<span class="streak-pill">🧊 ${st.gel}</span><button class="streak-pill" id="btn-iles">${save.ile ? ileLabel(save.ile) : '🏆 Défi des îles'}</button></div>`;
    $('#btn-daily').addEventListener('click', () => (d && d.done ? openShare() : startDaily()));
    $('#btn-iles').addEventListener('click', openIles);
  }
  renderTitle();
  window.MK_debug.daily = { dayNum, dailyPick, shareText, startDaily, startLink };
  // Lien reçu d'un ami : ?e=enquête ou ?jour (enquête du jour) → on ouvre directement le jeu dessus.
  (function () {
    const q = new URLSearchParams(location.search);
    if (q.get('e')) startLink(q.get('e'));
    else if (q.has('jour')) { const d = (save.daily || {})[dayNum()]; if (d && d.done) openShare(); else startDaily(); }
  })();
})();
