// Territoires du jeu : Martinique (données existantes) + Guadeloupe, La Réunion, Guyane, Mayotte.
// Cartes et plans STYLISÉS (contours simplifiés, positions approximatives).
// Lieux et anecdotes : connaissances générales, À VÉRIFIER (voir Recherche\Territoires-a-verifier.md).
// Commune : [id, nom, lon, lat, forme, mer, taille, vert, options]
//   forme : ville | cotier | falaise | plaine | foret ; mer : nord | sud | est | ouest | null
//   options : { relief:'pelee' (volcan), riviere, port, plage:'noir', lieux:'type:Nom|type:Nom', a: anecdote }
(function () {
  function smooth(pts) {
    const n = pts.length, f = v => v.toFixed(1);
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d + 'Z';
  }
  // Carte : projette les contours dans un cadre d'environ 440 de large
  function makeMap(rings, communes, labels) {
    const all = rings.flat().concat(communes.map(c => [c[2], c[3]]));
    const lon0 = Math.min(...all.map(p => p[0])), lon1 = Math.max(...all.map(p => p[0]));
    const lat0 = Math.min(...all.map(p => p[1])), lat1 = Math.max(...all.map(p => p[1]));
    const k = Math.cos((lat0 + lat1) / 2 * Math.PI / 180);
    const wDeg = (lon1 - lon0) * k, hDeg = lat1 - lat0, sc = 380 / Math.max(wDeg, hDeg * 0.85);
    const proj = (lon, lat) => [30 + (lon - lon0) * k * sc, 30 + (lat1 - lat) * sc];
    const W = Math.round(60 + wDeg * sc), H = Math.round(60 + hDeg * sc);
    return {
      viewBox: `0 0 ${W} ${H}`, W, H, proj,
      paths: rings.map(r => smooth(r.map(p => proj(p[0], p[1])))),
      labels: (labels || []).map(l => { const [x, y] = proj(l[1], l[2]); return { text: l[0], x, y, sea: !!l[3] }; }),
      communes: communes.map(c => { const [x, y] = proj(c[2], c[3]); return { id: c[0], name: c[1], x, y }; })
    };
  }
  function parseLieux(s) { return (s || '').split('|').filter(Boolean).map(t => { const [ty, l, z] = t.split(':'); return z ? { t: ty, l, z } : { t: ty, l }; }); }
  // voisins : les 3 communes les plus proches (et réciproquement)
  function neighbours(list) {
    const nb = {}; list.forEach(c => { nb[c[0]] = []; });
    list.forEach(a => {
      list.filter(b => b !== a).map(b => [b[0], Math.hypot(a[2] - b[2], a[3] - b[3])]).sort((x, y) => x[1] - y[1]).slice(0, 3)
        .forEach(([id]) => { if (!nb[a[0]].includes(id)) nb[a[0]].push(id); if (!nb[id].includes(a[0])) nb[id].push(a[0]); });
    });
    return nb;
  }
  function territory(code, name, rings, list, opts) {
    const map = makeMap(rings, list, opts.labels);
    let seed = 1000 + code.charCodeAt(0) * 37;
    const data = list.map(c => {
      const o = c[8] || {};
      return { id: c[0], name: c[1], seed: seed++, forme: c[4], mer: c[5], taille: c[6], vert: c[7], relief: o.relief, riviere: o.riviere, port: o.port, plage: o.plage,
        lieux: [{ t: 'eglise', l: opts.lieuCulte || 'Église' }].concat(parseLieux(o.lieux)), anecdote: o.a || opts.anecdoteDefaut(c[1]),
        faune: opts.faune, legende: opts.legende, culte: opts.culte, theme: code, enquetes: [] };
    });
    return { code, name, map, data, start: opts.start, nb: neighbours(list), faune: opts.faune, couleur: opts.couleur, accroche: opts.accroche };
  }

  // ======================= GUADELOUPE =======================
  const GP_RINGS = [
    [[-61.80, 16.33], [-61.74, 16.36], [-61.69, 16.35], [-61.63, 16.31], [-61.58, 16.27], [-61.56, 16.22], [-61.58, 16.15], [-61.55, 16.08], [-61.55, 16.03], [-61.60, 15.98], [-61.66, 15.95], [-61.71, 15.94], [-61.75, 15.98], [-61.77, 16.04], [-61.78, 16.10], [-61.79, 16.17], [-61.80, 16.24]],
    [[-61.555, 16.25], [-61.52, 16.22], [-61.47, 16.20], [-61.40, 16.21], [-61.33, 16.23], [-61.25, 16.24], [-61.18, 16.25], [-61.20, 16.28], [-61.28, 16.30], [-61.33, 16.34], [-61.40, 16.40], [-61.46, 16.47], [-61.51, 16.51], [-61.55, 16.47], [-61.54, 16.40], [-61.52, 16.34], [-61.555, 16.30]],
    [[-61.33, 15.92], [-61.30, 15.99], [-61.24, 16.00], [-61.19, 15.96], [-61.20, 15.90], [-61.26, 15.86], [-61.31, 15.87]],
    [[-61.62, 15.875], [-61.58, 15.88], [-61.56, 15.86], [-61.60, 15.85]], [[-61.66, 15.86], [-61.63, 15.87], [-61.62, 15.85], [-61.65, 15.84]],
    [[-61.12, 16.30], [-61.06, 16.33], [-61.00, 16.34], [-61.03, 16.31], [-61.09, 16.29]]
  ];
  const GP = [
    ['gp_pap', 'Pointe-à-Pitre', -61.535, 16.24, 'ville', 'sud', 'grand', 0.3, { port: true, lieux: 'bat:Cathédrale de fer|marche:Marché de la Darse|bat:Mémorial ACTe|statue:Place de la Victoire', a: "À Pointe-à-Pitre, la cathédrale Saint-Pierre-et-Saint-Paul est surnommée la « cathédrale de fer » à cause de sa charpente métallique." }],
    ['gp_abymes', 'Les Abymes', -61.50, 16.275, 'plaine', null, 'grand', 0.35, { lieux: 'avion:Aéroport Pôle Caraïbes|stade:Stade René-Serge-Nabajoth|marche:Marché|champs:Champs de canne', a: "Les Abymes est la commune la plus peuplée de Guadeloupe." }],
    ['gp_gosier', 'Le Gosier', -61.49, 16.205, 'cotier', 'sud', 'moyen', 0.5, { lieux: 'ilet:Îlet du Gosier|phare:Phare de l\'îlet|plage:Plage de la Datcha', a: "Face au Gosier, un petit îlet porte un phare qu'on rejoint en barque." }],
    ['gp_sanne', 'Sainte-Anne', -61.38, 16.225, 'cotier', 'sud', 'moyen', 0.5, { lieux: 'plage:Plage de la Caravelle|yoles:Pêcheurs|marche:Marché', a: "Sainte-Anne est célèbre pour ses plages de sable blanc, comme celle de la Caravelle." }],
    ['gp_sfrancois', 'Saint-François', -61.27, 16.25, 'cotier', 'sud', 'moyen', 0.4, { port: true, lieux: 'rocher:Pointe des Châteaux|calvaire:Grande croix|yoles:Marina', a: "À l'extrême est de la Grande-Terre, la Pointe des Châteaux est surmontée d'une grande croix face à l'océan." }],
    ['gp_moule', 'Le Moule', -61.35, 16.33, 'cotier', 'est', 'moyen', 0.45, { lieux: 'plage:Spot de surf|yoles:Pêcheurs|marche:Marché', a: "Le Moule est réputé pour ses vagues, très appréciées des surfeurs." }],
    ['gp_mae', 'Morne-à-l\'Eau', -61.46, 16.33, 'plaine', 'ouest', 'moyen', 0.4, { lieux: 'bat:Cimetière en damier|mangrove:Mangrove|champs:Canne', a: "Le cimetière de Morne-à-l'Eau est célèbre pour ses tombes carrelées en damier noir et blanc." }],
    ['gp_pcanal', 'Petit-Canal', -61.48, 16.38, 'cotier', 'ouest', 'petit', 0.5, { lieux: 'bat:Marches du souvenir|mangrove:Mangrove|champs:Canne', a: "À Petit-Canal, un grand escalier de pierre, les « Marches », est un lieu de mémoire." }],
    ['gp_plouis', 'Port-Louis', -61.53, 16.42, 'cotier', 'ouest', 'petit', 0.45, { lieux: 'plage:Plage du Souffleur|yoles:Pêcheurs', a: "La plage du Souffleur, à Port-Louis, est l'une des plus belles de la Grande-Terre." }],
    ['gp_abertrand', 'Anse-Bertrand', -61.51, 16.47, 'falaise', 'nord', 'petit', 0.45, { lieux: 'rocher:Pointe de la Grande Vigie|phare:Pointe nord', a: "La Pointe de la Grande Vigie, à Anse-Bertrand, est le point le plus au nord de la Guadeloupe." }],
    ['gp_bmahault', 'Baie-Mahault', -61.59, 16.27, 'plaine', 'est', 'grand', 0.35, { lieux: 'mall:Centre commercial Destreland|pont:Pont de la Rivière Salée|mangrove:Mangrove|bat:Zone de Jarry', a: "Baie-Mahault est au bord de la Rivière Salée, le bras de mer qui sépare la Basse-Terre de la Grande-Terre." }],
    ['gp_lamentin', 'Lamentin', -61.635, 16.27, 'plaine', 'est', 'moyen', 0.55, { riviere: true, lieux: 'bat:Bains de Ravine Chaude|champs:Canne', a: "Au Lamentin, on se baigne dans les eaux chaudes de Ravine Chaude." }],
    ['gp_srose', 'Sainte-Rose', -61.70, 16.33, 'cotier', 'nord', 'moyen', 0.65, { lieux: 'ilet:Îlets Kahouanne|plage:Plage de Clugny|yoles:Pêcheurs', a: "Au large de Sainte-Rose, des îlets sauvages comme Kahouanne attirent plongeurs et tortues." }],
    ['gp_deshaies', 'Deshaies', -61.79, 16.305, 'cotier', 'ouest', 'petit', 0.75, { lieux: 'bat:Jardin botanique:morne|plage:Grande Anse|yoles:Pêcheurs', a: "Le bourg de Deshaies sert de décor à une célèbre série télévisée policière britannique." }],
    ['gp_pnoire', 'Pointe-Noire', -61.79, 16.23, 'cotier', 'ouest', 'petit', 0.85, { plage: 'noir', lieux: 'bat:Maison du cacao:morne|cascade:Rivière des Mamelles', a: "À Pointe-Noire, une maison du cacao raconte la fabrication du chocolat, de la fève à la tablette." }],
    ['gp_bouillante', 'Bouillante', -61.77, 16.13, 'cotier', 'ouest', 'petit', 0.8, { plage: 'noir', lieux: 'ilet:Îlets Pigeon|bat:Centrale géothermique', a: "Au large de Bouillante, la réserve Cousteau, autour des îlets Pigeon, est un haut lieu de la plongée." }],
    ['gp_vhabitants', 'Vieux-Habitants', -61.76, 16.06, 'cotier', 'ouest', 'petit', 0.8, { plage: 'noir', riviere: true, lieux: 'habitation:Habitation du café|pont:Pont de la rivière', a: "Vieux-Habitants est connue pour son café cultivé sur les pentes." }],
    ['gp_baillif', 'Baillif', -61.745, 16.02, 'cotier', 'ouest', 'petit', 0.7, { plage: 'noir', riviere: true, lieux: 'ruines:Tour du père Labat|pont:Rivière', a: "Baillif conserve une vieille tour de pierre attribuée au père Labat." }],
    ['gp_bterre', 'Basse-Terre', -61.73, 15.995, 'ville', 'ouest', 'moyen', 0.5, { relief: 'pelee', lieux: 'fort:Fort Delgrès|bat:Préfecture|marche:Marché', a: "Basse-Terre est le chef-lieu de la Guadeloupe, au pied du volcan de la Soufrière." }],
    ['gp_sclaude', 'Saint-Claude', -61.70, 16.03, 'foret', null, 'petit', 0.95, { relief: 'pelee', lieux: 'cascade:Bains Jaunes|bat:Maison du volcan|calvaire:Sentier de la Soufrière', a: "La Soufrière (1 467 m), au-dessus de Saint-Claude, est le plus haut sommet des Petites Antilles." }],
    ['gp_gourbeyre', 'Gourbeyre', -61.685, 15.99, 'foret', null, 'petit', 0.9, { lieux: 'cascade:Source chaude|champs:Jardins', a: "Gourbeyre, sur les hauteurs, offre une vue sur l'archipel des Saintes." }],
    ['gp_vfort', 'Vieux-Fort', -61.70, 15.955, 'falaise', 'sud', 'petit', 0.75, { lieux: 'phare:Phare de Vieux-Fort|bat:Atelier de broderie', a: "Vieux-Fort, à la pointe sud de la Basse-Terre, est connue pour sa broderie fine et son phare." }],
    ['gp_trivieres', 'Trois-Rivières', -61.645, 15.975, 'cotier', 'sud', 'petit', 0.85, { plage: 'noir', lieux: 'rocher:Roches gravées|yoles:Embarcadère des Saintes', a: "Le parc des Roches Gravées de Trois-Rivières garde des dessins taillés dans la pierre par les premiers habitants." }],
    ['gp_capesterre', 'Capesterre-Belle-Eau', -61.565, 16.045, 'cotier', 'est', 'moyen', 0.85, { riviere: true, lieux: 'cascade:Chutes du Carbet|bat:Allée Dumanoir|champs:Bananeraies', a: "L'allée Dumanoir, à Capesterre-Belle-Eau, est bordée de centaines de grands palmiers royaux." }],
    ['gp_goyave', 'Goyave', -61.575, 16.13, 'cotier', 'est', 'petit', 0.8, { riviere: true, lieux: 'cascade:Saut de la Lézarde|champs:Bananeraies', a: "Goyave est une commune verte, entre mer et forêt, traversée de rivières." }],
    ['gp_pbourg', 'Petit-Bourg', -61.59, 16.19, 'cotier', 'est', 'moyen', 0.7, { riviere: true, lieux: 'bat:Domaine de Valombreuse:morne|mangrove:Mangrove', a: "Petit-Bourg abrite un grand parc floral planté de fleurs tropicales." }],
    ['gp_gbourg', 'Grand-Bourg', -61.31, 15.885, 'cotier', 'sud', 'moyen', 0.55, { port: true, lieux: 'moulin:Moulin à vent|habitation:Habitation Murat|yoles:Port', a: "Marie-Galante est surnommée l'« île aux cent moulins » : on y voit encore beaucoup de vieux moulins à vent." }],
    ['gp_capmg', 'Capesterre-de-Marie-Galante', -61.23, 15.90, 'cotier', 'est', 'petit', 0.55, { lieux: 'plage:Plage de la Feuillère|moulin:Moulin', a: "Capesterre de Marie-Galante est bordée de plages protégées par la barrière de corail." }],
    ['gp_slouis', 'Saint-Louis', -61.31, 15.955, 'cotier', 'ouest', 'petit', 0.55, { port: true, lieux: 'moulin:Moulin|plage:Anse Canot', a: "Saint-Louis accueille les bateaux qui arrivent à Marie-Galante." }],
    ['gp_tdh', 'Terre-de-Haut', -61.585, 15.865, 'cotier', 'ouest', 'petit', 0.55, { port: true, lieux: 'fort:Fort Napoléon|plage:Baie des Saintes|yoles:Saintoises', a: "La baie des Saintes, à Terre-de-Haut, est considérée comme l'une des plus belles baies du monde." }],
    ['gp_tdb', 'Terre-de-Bas', -61.64, 15.855, 'cotier', 'est', 'petit', 0.7, { lieux: 'plage:Grande Anse|yoles:Pêcheurs', a: "Terre-de-Bas est une petite île calme des Saintes, où l'on vit de la pêche." }],
    ['gp_desirade', 'La Désirade', -61.06, 16.315, 'falaise', 'sud', 'petit', 0.35, { lieux: 'phare:Phare|plage:Plage de Souffleur', a: "La Désirade serait la première terre aperçue par Christophe Colomb lors de son deuxième voyage, en 1493." }]
  ];

  // ======================= LA RÉUNION =======================
  const RE_RINGS = [[[55.29, -20.92], [55.45, -20.87], [55.57, -20.89], [55.70, -20.98], [55.80, -21.12], [55.84, -21.25], [55.78, -21.36], [55.65, -21.39], [55.50, -21.36], [55.35, -21.28], [55.25, -21.15], [55.22, -21.03]]];
  const RE = [
    ['re_sdenis', 'Saint-Denis', 55.45, -20.885, 'ville', 'nord', 'grand', 0.4, { lieux: 'bat:Mosquée Noor-e-Islam|bat:Jardin de l\'État|fort:Canons du Barachois|marche:Petit marché|stade:Stade de l\'Est|bat:Temple tamoul', a: "À Saint-Denis, cathédrale, mosquée, temple tamoul et pagode se trouvent à quelques rues les unes des autres." }],
    ['re_smarie', 'Sainte-Marie', 55.55, -20.90, 'plaine', 'nord', 'moyen', 0.5, { lieux: 'avion:Aéroport Roland-Garros|champs:Canne', a: "L'aéroport Roland-Garros, porte d'entrée de l'île, se trouve à Sainte-Marie." }],
    ['re_ssuzanne', 'Sainte-Suzanne', 55.61, -20.905, 'cotier', 'nord', 'petit', 0.7, { riviere: true, lieux: 'phare:Phare de Bel-Air|cascade:Cascade Niagara', a: "Le phare de Bel-Air, à Sainte-Suzanne, est le plus ancien phare de La Réunion." }],
    ['re_sandre', 'Saint-André', 55.65, -20.96, 'plaine', 'est', 'moyen', 0.6, { lieux: 'bat:Temple tamoul|champs:Canne|bat:Maison Valliamé', a: "Saint-André fête le Dipavali, la fête des lumières, avec un grand défilé." }],
    ['re_bpanon', 'Bras-Panon', 55.68, -21.00, 'plaine', 'est', 'petit', 0.7, { riviere: true, lieux: 'bat:Coopérative de la vanille|champs:Vanille', a: "Bras-Panon est connue pour sa vanille, que l'on fait sécher au soleil." }],
    ['re_sbenoit', 'Saint-Benoît', 55.71, -21.035, 'cotier', 'est', 'moyen', 0.75, { riviere: true, lieux: 'pont:Rivière des Marsouins|bat:Temple', a: "Saint-Benoît est traversée par la rivière des Marsouins, où l'on pêche les bichiques." }],
    ['re_pdp', 'La Plaine-des-Palmistes', 55.63, -21.13, 'foret', null, 'petit', 0.95, { lieux: 'cascade:Cascade Biberon|bat:Maison du volcan', a: "La Plaine-des-Palmistes est un village de montagne frais, entouré de forêts de fougères." }],
    ['re_srose', 'Sainte-Rose', 55.79, -21.125, 'cotier', 'est', 'petit', 0.7, { relief: 'pelee', plage: 'noir', lieux: 'bat:Notre-Dame-des-Laves|yoles:Marine', a: "À Sainte-Rose, l'église Notre-Dame-des-Laves a été épargnée de justesse par une coulée de lave en 1977." }],
    ['re_sphilippe', 'Saint-Philippe', 55.77, -21.355, 'cotier', 'sud', 'petit', 0.85, { relief: 'pelee', plage: 'noir', lieux: 'bat:Jardin des épices:morne|rocher:Grand Brûlé', a: "À Saint-Philippe, le Grand Brûlé est couvert de coulées de lave du Piton de la Fournaise." }],
    ['re_sjoseph', 'Saint-Joseph', 55.62, -21.375, 'cotier', 'sud', 'moyen', 0.8, { riviere: true, plage: 'noir', lieux: 'plage:Bassin de Manapany|pont:Rivière Langevin', a: "Saint-Joseph est surnommée la ville verte du Sud." }],
    ['re_pile', 'Petite-Île', 55.57, -21.355, 'cotier', 'sud', 'petit', 0.7, { lieux: 'ilet:Petite île|champs:Canne', a: "Petite-Île tient son nom d'un îlet rocheux, le seul au large de La Réunion." }],
    ['re_spierre', 'Saint-Pierre', 55.48, -21.34, 'ville', 'sud', 'grand', 0.4, { port: true, lieux: 'marche:Marché couvert|plage:Plage du front de mer|yoles:Port|stade:Stade Michel-Volnay', a: "Saint-Pierre est surnommée la capitale du Sud." }],
    ['re_tampon', 'Le Tampon', 55.52, -21.28, 'foret', null, 'moyen', 0.7, { lieux: 'bat:Route du volcan|champs:Plaine des Cafres', a: "Du Tampon part la route qui mène au volcan du Piton de la Fournaise." }],
    ['re_e2', 'L\'Entre-Deux', 55.47, -21.245, 'foret', null, 'petit', 0.85, { lieux: 'bat:Cases créoles|champs:Jardins', a: "L'Entre-Deux est réputée pour ses cases créoles colorées et fleuries." }],
    ['re_slouis', 'Saint-Louis', 55.41, -21.29, 'plaine', 'sud', 'moyen', 0.45, { riviere: true, lieux: 'bat:Usine sucrière|champs:Canne', a: "Saint-Louis est l'une des grandes communes de la canne à sucre." }],
    ['re_cilaos', 'Cilaos', 55.47, -21.135, 'foret', null, 'petit', 1, { lieux: 'cascade:Bassin bleu|bat:Maison de la broderie|champs:Lentilles', a: "Les lentilles de Cilaos, cultivées dans le cirque, sont réputées dans toute l'île." }],
    ['re_esale', 'L\'Étang-Salé', 55.365, -21.265, 'cotier', 'ouest', 'petit', 0.6, { plage: 'noir', lieux: 'plage:Plage de sable noir|bat:Forêt de l\'Étang-Salé', a: "L'Étang-Salé possède une plage de sable noir d'origine volcanique." }],
    ['re_avirons', 'Les Avirons', 55.34, -21.24, 'cotier', 'ouest', 'petit', 0.65, { lieux: 'champs:Géraniums|bat:Mairie', a: "Les Avirons sont connus pour la culture du géranium, dont on tire un parfum." }],
    ['re_sleu', 'Saint-Leu', 55.29, -21.17, 'cotier', 'ouest', 'moyen', 0.55, { lieux: 'bat:Centre des tortues|plage:Lagon|calvaire:Notre-Dame-de-la-Salette', a: "À Saint-Leu, un centre de soins accueille les tortues marines." }],
    ['re_3bassins', 'Les Trois-Bassins', 55.30, -21.10, 'cotier', 'ouest', 'petit', 0.7, { lieux: 'cascade:Trois bassins|champs:Jardins', a: "Les Trois-Bassins doivent leur nom à trois bassins creusés par la rivière." }],
    ['re_spaul', 'Saint-Paul', 55.27, -21.01, 'ville', 'ouest', 'grand', 0.45, { lieux: 'marche:Marché forain|bat:Cimetière marin|plage:Baie de Saint-Paul', a: "Le cimetière marin de Saint-Paul abriterait la tombe du pirate La Buse." }],
    ['re_port', 'Le Port', 55.29, -20.94, 'ville', 'nord', 'moyen', 0.3, { port: true, lieux: 'yoles:Grand port|bat:Docks', a: "Le Port abrite le plus grand port de La Réunion." }],
    ['re_possession', 'La Possession', 55.34, -20.93, 'cotier', 'nord', 'moyen', 0.55, { lieux: 'bat:Route du littoral|plage:Front de mer', a: "C'est à La Possession que les premiers Français ont pris possession de l'île, d'où son nom." }],
    ['re_salazie', 'Salazie', 55.53, -21.03, 'foret', null, 'petit', 1, { lieux: 'cascade:Voile de la Mariée|bat:Hell-Bourg|champs:Chouchous', a: "Dans le cirque de Salazie, la cascade du Voile de la Mariée tombe en fins filets blancs." }]
  ];

  // ======================= GUYANE =======================
  const GF_RINGS = [[[-54.45, 5.75], [-53.95, 5.76], [-53.5, 5.6], [-53.0, 5.5], [-52.6, 5.25], [-52.3, 4.95], [-52.0, 4.75], [-51.8, 4.55], [-51.65, 4.3], [-51.68, 4.0], [-51.9, 3.8], [-52.2, 3.3], [-52.4, 2.9], [-52.6, 2.5], [-52.9, 2.2], [-53.3, 2.3], [-53.8, 2.25], [-54.1, 2.15], [-54.5, 2.35], [-54.4, 2.8], [-54.2, 3.2], [-54.0, 3.7], [-54.2, 4.2], [-54.45, 4.6], [-54.4, 5.1], [-54.5, 5.5]]];
  const GF = [
    ['gf_cayenne', 'Cayenne', -52.33, 4.94, 'ville', 'nord', 'grand', 0.45, { lieux: 'bat:Place des Palmistes|marche:Marché de Cayenne|fort:Fort Cépérou', a: "Au cœur de Cayenne, la place des Palmistes est plantée de grands palmiers." }],
    ['gf_remire', 'Rémire-Montjoly', -52.27, 4.89, 'cotier', 'nord', 'moyen', 0.6, { lieux: 'plage:Plage des Salines|rocher:Rochers de Montjoly', a: "Les plages de Rémire-Montjoly accueillent des tortues marines qui viennent y pondre." }],
    ['gf_matoury', 'Matoury', -52.33, 4.85, 'plaine', null, 'grand', 0.55, { lieux: 'avion:Aéroport Félix-Éboué|champs:Abattis', a: "L'aéroport de la Guyane, à Matoury, porte le nom de Félix Éboué, né à Cayenne." }],
    ['gf_macouria', 'Macouria', -52.46, 5.0, 'cotier', 'nord', 'moyen', 0.65, { lieux: 'bat:Zoo de Guyane:morne|mangrove:Mangrove', a: "Le zoo de Guyane, à Macouria, présente les animaux de la forêt amazonienne." }],
    ['gf_kourou', 'Kourou', -52.65, 5.16, 'ville', 'nord', 'moyen', 0.55, { lieux: 'fusee:Centre spatial|ilet:Îles du Salut|plage:Plage de la Cocoteraie', a: "Les fusées Ariane décollent du Centre spatial guyanais, à Kourou." }],
    ['gf_sinnamary', 'Sinnamary', -52.95, 5.38, 'cotier', 'nord', 'petit', 0.7, { riviere: true, lieux: 'mangrove:Mangrove|pont:Fleuve Sinnamary', a: "Sinnamary est un vieux bourg de la côte, au bord du fleuve du même nom." }],
    ['gf_iracoubo', 'Iracoubo', -53.20, 5.48, 'cotier', 'nord', 'petit', 0.75, { lieux: 'bat:Église peinte|mangrove:Savanes', a: "L'église d'Iracoubo est entièrement décorée de peintures à l'intérieur." }],
    ['gf_mana', 'Mana', -53.78, 5.66, 'plaine', 'nord', 'petit', 0.7, { riviere: true, lieux: 'pont:Fleuve Mana|champs:Rizières', a: "Mana est connue pour ses rizières au bord du fleuve." }],
    ['gf_awala', 'Awala-Yalimapo', -53.92, 5.74, 'cotier', 'nord', 'petit', 0.65, { lieux: 'plage:Plage des Hattes|bat:Maison de la nature', a: "La plage des Hattes, à Awala-Yalimapo, est l'un des grands sites de ponte des tortues luth." }],
    ['gf_slm', 'Saint-Laurent-du-Maroni', -54.03, 5.50, 'ville', 'ouest', 'moyen', 0.6, { lieux: 'yoles:Pirogues du Maroni|marche:Marché', a: "À Saint-Laurent, on traverse le fleuve Maroni en pirogue pour rejoindre le Suriname." }],
    ['gf_apatou', 'Apatou', -54.35, 5.15, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Maroni|bat:Village', a: "Apatou est un village au bord du Maroni, où l'on se déplace en pirogue." }],
    ['gf_gsanti', 'Grand-Santi', -54.38, 4.25, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Lawa|bat:Village', a: "Grand-Santi se trouve sur le fleuve, au cœur de la forêt amazonienne." }],
    ['gf_papaichton', 'Papaïchton', -54.15, 3.80, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Lawa|bat:Village', a: "Papaïchton est un village du fleuve, accessible en pirogue." }],
    ['gf_maripasoula', 'Maripasoula', -54.03, 3.64, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Maroni|avion:Piste', a: "Maripasoula est la plus grande commune de France par sa superficie." }],
    ['gf_saul', 'Saül', -53.20, 3.62, 'foret', null, 'petit', 1, { lieux: 'avion:Piste d\'aviation|bat:Sentiers', a: "Saül, au centre de la Guyane, n'est accessible que par avion ou à pied à travers la forêt." }],
    ['gf_montsinery', 'Montsinéry-Tonnegrande', -52.50, 4.88, 'foret', null, 'petit', 0.9, { riviere: true, lieux: 'bat:Réserve animalière|pont:Rivière', a: "À Montsinéry, une réserve permet d'observer caïmans et animaux de la forêt." }],
    ['gf_roura', 'Roura', -52.33, 4.73, 'foret', null, 'petit', 0.95, { riviere: true, lieux: 'marche:Marché de Cacao|bat:Village de Cacao', a: "Le village de Cacao, à Roura, est célèbre pour son marché du dimanche." }],
    ['gf_regina', 'Régina', -52.13, 4.31, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Approuague|bat:Réserve des Nouragues', a: "Près de Régina, la réserve des Nouragues protège une forêt où travaillent des scientifiques." }],
    ['gf_sgeorges', 'Saint-Georges', -51.80, 3.89, 'foret', null, 'petit', 0.9, { riviere: true, lieux: 'pont:Pont de l\'Oyapock|yoles:Pirogues', a: "À Saint-Georges, un grand pont sur l'Oyapock relie la Guyane au Brésil." }],
    ['gf_ouanary', 'Ouanary', -51.67, 4.21, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Rivière|bat:Village', a: "Ouanary est l'un des villages les plus isolés de Guyane, près de l'embouchure de l'Oyapock." }],
    ['gf_camopi', 'Camopi', -52.33, 3.17, 'foret', null, 'petit', 1, { riviere: true, lieux: 'pont:Fleuve Oyapock|bat:Village', a: "Camopi, sur l'Oyapock, est un village au cœur du parc amazonien." }],
    ['gf_selie', 'Saint-Élie', -53.12, 4.82, 'foret', null, 'petit', 1, { lieux: 'bat:Ancien village d\'orpailleurs|avion:Piste', a: "Saint-Élie est né de la recherche de l'or, au milieu de la forêt." }]
  ];

  // ======================= MAYOTTE =======================
  const YT_RINGS = [
    [[45.04, -12.70], [45.08, -12.655], [45.13, -12.68], [45.20, -12.70], [45.235, -12.75], [45.23, -12.82], [45.20, -12.88], [45.18, -12.95], [45.12, -12.99], [45.08, -12.96], [45.07, -12.90], [45.10, -12.85], [45.08, -12.80], [45.05, -12.75]],
    [[45.265, -12.77], [45.29, -12.775], [45.295, -12.805], [45.275, -12.81], [45.262, -12.795]]
  ];
  const YT = [
    ['yt_mamoudzou', 'Mamoudzou', 45.225, -12.78, 'ville', 'est', 'grand', 0.45, { port: true, lieux: 'marche:Grand marché|yoles:Quai de la barge|bat:Mairie|stade:Stade de Cavani', a: "À Mamoudzou, la barge fait la navette entre Grande-Terre et Petite-Terre." }],
    ['yt_dzaoudzi', 'Dzaoudzi', 45.28, -12.785, 'cotier', 'ouest', 'petit', 0.5, { lieux: 'rocher:Rocher de Dzaoudzi|bat:Lac Dziani:morne', a: "Sur Petite-Terre, le lac Dziani occupe le cratère d'un ancien volcan." }],
    ['yt_pamandzi', 'Pamandzi', 45.28, -12.80, 'cotier', 'sud', 'petit', 0.45, { lieux: 'avion:Aéroport|plage:Plage de Moya', a: "L'aéroport de Mayotte se trouve à Pamandzi, sur Petite-Terre." }],
    ['yt_koungou', 'Koungou', 45.20, -12.735, 'cotier', 'est', 'moyen', 0.6, { lieux: 'plage:Plage|yoles:Pirogues', a: "Koungou s'étend le long du lagon, au nord de Mamoudzou." }],
    ['yt_bandraboua', 'Bandraboua', 45.12, -12.70, 'cotier', 'nord', 'petit', 0.65, { lieux: 'yoles:Pirogues|champs:Ylang-ylang', a: "À Bandraboua, on cultive l'ylang-ylang, une fleur au parfum puissant." }],
    ['yt_mtsamboro', 'Mtsamboro', 45.07, -12.70, 'cotier', 'nord', 'petit', 0.7, { lieux: 'ilet:Îlot Mtsamboro|yoles:Pirogues', a: "Au large de Mtsamboro, un grand îlot vert ferme le nord du lagon." }],
    ['yt_acoua', 'Acoua', 45.06, -12.725, 'cotier', 'ouest', 'petit', 0.75, { lieux: 'plage:Plage|yoles:Pêcheurs', a: "Acoua est un petit village de pêcheurs face au lagon." }],
    ['yt_mtsangamouji', 'M\'Tsangamouji', 45.09, -12.75, 'cotier', 'ouest', 'petit', 0.75, { lieux: 'plage:Plage|champs:Bananiers', a: "M'Tsangamouji est entourée de collines couvertes de bananiers." }],
    ['yt_tsingoni', 'Tsingoni', 45.10, -12.79, 'cotier', 'ouest', 'petit', 0.7, { lieux: 'bat:Mosquée ancienne|mangrove:Mangrove', a: "La mosquée de Tsingoni, construite au XVIe siècle, est considérée comme la plus ancienne mosquée de France." }],
    ['yt_sada', 'Sada', 45.10, -12.85, 'cotier', 'ouest', 'petit', 0.65, { lieux: 'plage:Plage|yoles:Pirogues', a: "Sada est un village de la côte ouest, connu pour ses danses traditionnelles." }],
    ['yt_chiconi', 'Chiconi', 45.13, -12.83, 'cotier', 'ouest', 'petit', 0.65, { lieux: 'plage:Baie|champs:Ylang-ylang', a: "Chiconi s'ouvre sur une baie calme du lagon." }],
    ['yt_ouangani', 'Ouangani', 45.14, -12.85, 'foret', null, 'petit', 0.85, { lieux: 'champs:Cultures|cascade:Rivière', a: "Ouangani est l'une des rares communes de Mayotte sans accès à la mer." }],
    ['yt_dembeni', 'Dembeni', 45.18, -12.84, 'cotier', 'est', 'petit', 0.6, { lieux: 'mangrove:Mangrove|bat:Université', a: "Dembeni accueille le centre universitaire de Mayotte." }],
    ['yt_bandrele', 'Bandrélé', 45.19, -12.91, 'cotier', 'est', 'petit', 0.65, { lieux: 'ilet:Îlot de sable blanc|yoles:Pirogues', a: "Au large de Bandrélé, un îlot de sable blanc apparaît au milieu du lagon." }],
    ['yt_chirongui', 'Chirongui', 45.14, -12.92, 'cotier', 'ouest', 'petit', 0.75, { lieux: 'rocher:Mont Choungui|mangrove:Mangrove', a: "Le mont Choungui, au sud de Mayotte, a une forme de pain de sucre reconnaissable de loin." }],
    ['yt_boueni', 'Bouéni', 45.08, -12.90, 'cotier', 'ouest', 'petit', 0.7, { lieux: 'plage:Baie de Bouéni|yoles:Pêcheurs', a: "La baie de Bouéni est l'une des plus grandes baies du lagon." }],
    ['yt_kanikeli', 'Kani-Kéli', 45.10, -12.96, 'cotier', 'sud', 'petit', 0.7, { lieux: 'plage:Plage de N\'Gouja|ilet:Îlot', a: "Sur la plage de N'Gouja, à Kani-Kéli, on nage souvent à côté des tortues marines." }]
  ];

  const T = {};
  T.guadeloupe = territory('gp', 'Guadeloupe', GP_RINGS, GP, {
    start: 'gp_pap', couleur: '#2a9d8f', accroche: 'Basse-Terre, Grande-Terre, Marie-Galante, Les Saintes, La Désirade',
    faune: { kind: 'raton', nom: 'un raton laveur', vole: 'ses fruits', objet: 'un fruit', fruit: '#f28c28', cachette: 'Une famille de ratons laveurs !' },
    legende: { creature: 'la Diablesse', eau: 'Manman Dlo' },
    labels: [['Mer des Caraïbes', -61.45, 16.06, 1], ['Océan Atlantique', -61.15, 16.55, 1]],
    anecdoteDefaut: n => `${n} fait partie des 32 communes de Guadeloupe.`
  });
  T.reunion = territory('re', 'La Réunion', RE_RINGS, RE, {
    start: 're_sdenis', couleur: '#e76f51', accroche: 'Cirques, volcan, lagons et 24 communes',
    faune: { kind: 'tangue', nom: 'un tangue', vole: 'ses vers de terre', objet: 'un ver', fruit: '#d4a373', cachette: 'Un terrier avec des petits tangues !' },
    legende: { creature: 'Grand-Mère Kal', eau: 'la dame du bassin', portrait: 'une vieille femme en noir, au foulard blanc, qui rôde la nuit', look: { skin: '#5c3a21', dress: '#111111', hat: 'headwrap', hatColor: '#ffffff', hair: 'long', hairColor: '#d4d0c8' }, desc: 'robe noire et foulard blanc' },
    labels: [['Océan Indien', 55.30, -21.40, 1], ['Piton des Neiges', 55.48, -21.10], ['Piton de la Fournaise', 55.71, -21.24]],
    anecdoteDefaut: n => `${n} fait partie des 24 communes de La Réunion.`
  });
  T.guyane = territory('gf', 'Guyane', GF_RINGS, GF, {
    start: 'gf_cayenne', couleur: '#2dc653', accroche: 'Forêt amazonienne, fleuves et fusées',
    faune: { kind: 'agouti', nom: 'un agouti', vole: 'ses fruits', objet: 'un fruit', fruit: '#e76f51', cachette: 'Un terrier d\'agoutis sous les racines !' },
    legende: { creature: 'la Diablesse', eau: 'Manman Dlo' },
    labels: [['Océan Atlantique', -52.6, 5.75, 1], ['Forêt amazonienne', -53.3, 3.4]],
    anecdoteDefaut: n => `${n} fait partie des 22 communes de Guyane.`
  });
  T.mayotte = territory('yt', 'Mayotte', YT_RINGS, YT, {
    start: 'yt_mamoudzou', couleur: '#9b5de5', accroche: 'Grande-Terre, Petite-Terre et le lagon', culte: 'mosquee', lieuCulte: 'Mosquée',
    faune: { kind: 'maki', nom: 'un maki', vole: 'ses bananes', objet: 'une banane', fruit: '#f4c430', cachette: 'Une famille de makis dans les arbres !' },
    legende: { creature: 'le djinn du baobab', eau: 'l\'esprit du lagon', portrait: 'une grande silhouette tout en blanc sous le baobab', look: { skin: '#3b2416', shirt: '#ffffff', pants: '#ffffff', hat: 'cap', capColor: '#2a9d8f' }, desc: 'grand habit blanc et calotte verte' },
    labels: [['Lagon', 45.30, -12.88, 1], ['Canal du Mozambique', 45.02, -12.98, 1]],
    anecdoteDefaut: n => `${n} fait partie des 17 communes de Mayotte.`
  });
  window.MK_TERRITOIRES_EXTRA = T;
})();
