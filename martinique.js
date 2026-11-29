// Carte stylisée de la Martinique (contour simplifié, pas un relevé exact).
window.MK_MARTINIQUE = (function () {
  const proj = (lon, lat) => [(lon + 61.25) * 968, (14.90 - lat) * 1000];

  // Contour approximatif (longitude, latitude), dans le sens des aiguilles d'une montre.
  const OUTLINE = [
    [-61.225, 14.835], [-61.20, 14.865], [-61.17, 14.878], [-61.13, 14.872], [-61.10, 14.865],
    [-61.065, 14.845], [-61.04, 14.825], [-61.01, 14.80], [-60.995, 14.78], [-60.975, 14.765],
    [-60.96, 14.75], [-60.93, 14.762], [-60.895, 14.772], [-60.865, 14.772], [-60.89, 14.757],
    [-60.925, 14.742], [-60.94, 14.72], [-60.93, 14.695], [-60.92, 14.675], [-60.89, 14.66],
    [-60.875, 14.64], [-60.89, 14.62], [-60.86, 14.60], [-60.84, 14.575], [-60.83, 14.55],
    [-60.82, 14.52], [-60.825, 14.49], [-60.84, 14.465], [-60.85, 14.44], [-60.865, 14.41],
    [-60.875, 14.395], [-60.89, 14.41], [-60.875, 14.44], [-60.87, 14.465], [-60.895, 14.47],
    [-60.92, 14.465], [-60.95, 14.47], [-60.99, 14.47], [-61.03, 14.468], [-61.06, 14.46],
    [-61.085, 14.475], [-61.085, 14.50], [-61.07, 14.525], [-61.045, 14.545], [-61.02, 14.555],
    [-61.00, 14.575], [-60.995, 14.595], [-61.03, 14.598], [-61.06, 14.597], [-61.09, 14.61],
    [-61.11, 14.625], [-61.14, 14.645], [-61.16, 14.67], [-61.175, 14.70], [-61.18, 14.73],
    [-61.185, 14.745], [-61.205, 14.78], [-61.225, 14.81]
  ].map(p => proj(p[0], p[1]));

  function smooth(pts) {
    const n = pts.length, f = v => v.toFixed(1);
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
    }
    return d + 'Z';
  }

  // Les 34 communes (positions approximatives). Seule Fort-de-France est ouverte.
  const COMMUNES = [
    ['fdf', 'Fort-de-France', -61.07, 14.607, true],
    ['ajoupa', 'Ajoupa-Bouillon', -61.14, 14.82], ['arlet', "Les Anses-d'Arlet", -61.075, 14.495],
    ['bpointe', 'Basse-Pointe', -61.115, 14.86], ['bellef', 'Bellefontaine', -61.155, 14.67],
    ['carbet', 'Le Carbet', -61.17, 14.71], ['cpilote', 'Case-Pilote', -61.13, 14.65],
    ['diamant', 'Le Diamant', -61.02, 14.48], ['ducos', 'Ducos', -60.97, 14.575],
    ['fsd', 'Fonds-Saint-Denis', -61.11, 14.73], ['francois', 'Le François', -60.91, 14.615],
    ['grandriv', "Grand'Rivière", -61.18, 14.865], ['grosmorne', 'Gros-Morne', -61.01, 14.71],
    ['lamentin', 'Le Lamentin', -60.99, 14.612], ['lorrain', 'Le Lorrain', -61.06, 14.83],
    ['macouba', 'Macouba', -61.145, 14.865], ['marigot', 'Le Marigot', -61.03, 14.805],
    ['marin', 'Le Marin', -60.875, 14.48], ['mrouge', 'Le Morne-Rouge', -61.13, 14.77],
    ['mvert', 'Le Morne-Vert', -61.13, 14.70], ['precheur', 'Le Prêcheur', -61.21, 14.80],
    ['rpilote', 'Rivière-Pilote', -60.90, 14.485], ['rsalee', 'Rivière-Salée', -60.97, 14.53],
    ['robert', 'Le Robert', -60.94, 14.68], ['sesprit', 'Saint-Esprit', -60.93, 14.56],
    ['sjoseph', 'Saint-Joseph', -61.04, 14.67], ['spierre', 'Saint-Pierre', -61.172, 14.745],
    ['sanne', 'Sainte-Anne', -60.87, 14.435], ['sluce', 'Sainte-Luce', -60.93, 14.48],
    ['smarie', 'Sainte-Marie', -61.005, 14.77], ['schoelcher', 'Schœlcher', -61.10, 14.63],
    ['trinite', 'La Trinité', -60.965, 14.735], ['troisilets', 'Les Trois-Îlets', -61.04, 14.535],
    ['vauclin', 'Le Vauclin', -60.85, 14.545]
  ];

  return {
    viewBox: '0 0 440 525',
    path: smooth(OUTLINE),
    proj,
    communes: COMMUNES.map(([id, name, lon, lat, active]) => {
      const [x, y] = proj(lon, lat);
      return { id, name, x, y, active: !!active };
    })
  };
})();
