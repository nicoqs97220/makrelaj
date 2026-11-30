// Générateur d'enquêtes : 10 enquêtes jouables par commune, à partir de modèles
// (vol, braquage, voiture volée, cabri fugueur, animal chapardeur, milan, objet perdu,
// Diablesse, colis égaré, grand-père perdu, concours saboté). Chaque enquête place ses
// personnages (tenue unique) aux quatre coins de la commune, avec fausses pistes,
// indices décrivant la tenue et l'endroit, et traits de trajet. Personnages fictifs.
window.MK_genEnquetes = function (ctx) {
  const { id, name, W, H, rng, R, add, hotspots, lieux, keyPos } = ctx;
  const LEG = Object.assign({ creature: 'la Diablesse', eau: 'Manman Dlo', portrait: 'une belle dame en blanc, au grand chapeau… et peut-être un sabot sous la robe', desc: 'robe blanche et grand chapeau de paille', look: null }, ctx.legende || {});
  const CRE = LEG.creature, Cre = CRE[0].toUpperCase() + CRE.slice(1), EAU = LEG.eau;
  const pick = a => a[Math.floor(rng() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Points de passage ----------
  const pool = shuffle(ctx.spots.filter(p => lieux.every(l => Math.hypot(l.x - p[0], l.y - p[1]) > 55)));
  const used = [];
  let gap = 85;
  const okSpot = p => used.every(u => Math.hypot(u[0] - p[0], u[1] - p[1]) > gap);
  function takeAny() {
    for (let k = 0; k < 2; k++) { const c = pool.filter(okSpot); if (c.length) { const p = c[Math.floor(rng() * c.length)]; used.push(p); return p; } gap = 55; }
    return [R(100, W - 100), R(150, H - 150)];
  }
  function takeNear(x, y) {
    let best = null, bd = 1e9;
    for (const p of pool) { if (!okSpot(p)) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = p; } }
    if (best) { used.push(best); return best; } return takeAny();
  }
  function takeFar(from, minD) {
    const c = pool.filter(p => okSpot(p) && Math.hypot(p[0] - from[0], p[1] - from[1]) > minD);
    if (!c.length) return takeAny();
    const p = c[Math.floor(rng() * c.length)]; used.push(p); return p;
  }

  function beside(p) {
    let best = null, bd = 1e9;
    for (const q of pool) { if (!okSpot(q)) continue; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 140 && d < bd) { bd = d; best = q; } }
    if (best) { used.push(best); return best; }
    const r = [[40, 8], [-40, 8], [0, 44], [0, -44], [64, 0], [-64, 0], [56, 40], [-56, -40]].map(([dx, dy]) => [p[0] + dx, p[1] + dy])
      .find(q => q[0] > 40 && q[0] < W - 40 && q[1] > 60 && q[1] < H - 30 && used.every(u => Math.hypot(u[0] - q[0], u[1] - q[1]) > 44));
    if (r) { used.push(r); return r; }
    return takeAny();
  }

  // ---------- Où ? (pour les indices) ----------
  function where(p) {
    const v = p[1] < H * 0.33 ? 'en haut' : p[1] > H * 0.66 ? 'en bas' : 'au milieu';
    const h = p[0] < W * 0.33 ? 'à gauche' : p[0] > W * 0.66 ? 'à droite' : 'au centre';
    let near = null, nd = 280; lieux.forEach(l => { const d = Math.hypot(l.x - p[0], l.y - p[1]); if (d < nd) { nd = d; near = l; } });
    return `${v} ${h} du plan` + (near ? `, près de « ${near.label} »` : '');
  }
  const zoneAt = p => ({ x: p[0] + R(-80, 80), y: p[1] - 16 + R(-80, 80), r: 210 });

  // ---------- Personnages à tenue unique ----------
  const KC = [['#00b4d8', 'bleu ciel'], ['#ff69b4', 'rose vif'], ['#ffd60a', 'jaune citron'], ['#2dc653', 'vert pomme'], ['#fb5607', 'orange vif'],
    ['#3a86ff', 'bleu roi'], ['#c77dff', 'lilas'], ['#ff006e', 'fuchsia'], ['#4cc9f0', 'turquoise'], ['#7f5539', 'marron chocolat'], ['#e9c46a', 'couleur sable']];
  const SKINS = ['#3b2416', '#4a2c1a', '#5c3a21', '#7a4a2a', '#8d5a3b', '#a86b45', '#c68e64', '#e0b48c'];
  const HATS = ['straw', 'bob', 'beret', 'cap'];
  const hatTxt = (h, c) => h === 'straw' ? `un chapeau de paille à ruban ${c}` : h === 'bob' ? `un bob ${c}` : h === 'beret' ? `un béret ${c}` : `une casquette ${c}`;
  const usedLook = new Set();
  function character(sexe, extra) {
    for (let t = 0; t < 80; t++) {
      const woman = sexe ? sexe === 'f' : rng() < 0.5, col = pick(KC), hat = pick(HATS), hc = pick(KC);
      if (hc === col || usedLook.has(col[0] + hat + hc[0]) || usedLook.has('c' + col[0] + hat)) continue;
      usedLook.add(col[0] + hat + hc[0]); usedLook.add('c' + col[0] + hat);
      const look = { skin: pick(SKINS), hat };
      let desc;
      if (woman) { look.dress = col[0]; look.hair = pick(['bun', 'braids', 'puff', 'long']); desc = `robe ${col[1]}`; }
      else { look.shirt = col[0]; look.pants = pick(['#2b2d42', '#c9b28a', '#6d6d6d', '#0077b6']); look.hair = pick(['short', 'locks', 'bald']); desc = `chemise ${col[1]}`; }
      if (hat === 'cap') look.capColor = hc[0]; else look.hatColor = hc[0];
      desc += `, ${hatTxt(hat, hc[1])}`;
      const a = rng();
      if (a < 0.3) { look.sunglasses = true; desc += ', lunettes de soleil'; }
      else if (a < 0.45 && !woman) { look.moustache = true; desc += ', moustache'; }
      else if (a < 0.6) { look.glasses = true; desc += ', lunettes'; }
      return Object.assign({ look, desc, woman, col, hat, hc }, extra || {});
    }
    return { look: { skin: '#7a4a2a', shirt: '#e9c46a', pants: '#2b2d42', hair: 'short' }, desc: 'chemise couleur sable', woman: false };
  }
  // sosie : même couleur de vêtement, autre chapeau (fausse piste)
  function lookalike(ch) {
    const hat = HATS.find(h => h !== ch.hat) || 'cap', hc = KC.find(k => k !== ch.hc && k !== ch.col && !usedLook.has(ch.col[0] + hat + k[0])) || KC[0];
    const look = Object.assign({}, ch.look, { hat, hatColor: hc[0], capColor: hc[0], sunglasses: !ch.look.sunglasses, glasses: false, moustache: false });
    usedLook.add(ch.col[0] + hat + hc[0]);
    return { look, desc: `${ch.woman ? 'robe' : 'chemise'} ${ch.col[1]}, ${hatTxt(hat, hc[1])}` };
  }
  const F_NAMES = ['Man Ida', 'Man Josépha', 'Man Clotilde', 'Man Germaine', 'Man Rose', 'Man Mélanie', 'Man Jeanne', 'Man Lucette', 'Man Paulette', 'Man Hélène', 'Man Odette', 'Man Suzette'];
  const M_NAMES = ['Tonton Gérard', 'Tonton Félix', 'Tonton Ernest', 'Tonton Marcel', 'Tonton René', 'Tonton Lucien', 'Tonton Victor', 'Tonton Émile', 'Tonton Hector', 'Tonton Raymond'];
  const KIDS = ['Ti-Paul', 'Ti-Lou', 'Ti-Jean', 'Ti-Marc', 'Ti-Sonia', 'Ti-Nono', 'Ti-Max', 'Ti-Léa'];
  const usedNames = new Set();
  const nameOf = list => { for (let k = 0; k < 30; k++) { const n = pick(list); if (!usedNames.has(n)) { usedNames.add(n); return n; } } return pick(list); };

  // ---------- Pose d'un personnage / objet avec point de réponse ----------
  let EID = '';
  function put(hid, ch, p, o) {
    const pr = add(Object.assign({ type: 'person' }, ch.look, { x: p[0], y: p[1] }, o || {}));
    if (hid) hotspots[EID + hid] = { x: p[0], y: p[1] - 16, r: 20 };
    keyPos.push(p); used.push(p); return pr;
  }
  function crowd(p, look, o) { const q = add(Object.assign({ type: 'person' }, look, { x: p[0], y: p[1] }, o || {})); keyPos.push(p); used.push(p); return q; }
  const bubble = (p, text, big) => add({ type: 'bubble', x: p[0], y: p[1] - 48, text, big, sy: p[1] + 1 });
  const hs = (hid, x, y, r) => { hotspots[EID + hid] = { x, y, r: r || 20 }; keyPos.push([x, y + 16]); used.push([x, y + 16]); };
  const A = list => list.map(h => EID + h);
  const D = obj => { const o = {}; Object.keys(obj).forEach(k => { o[EID + k] = obj[k]; }); return o; };
  const Q = (q, answers, ch, p, ok, extra) => Object.assign({ q, answers: A(answers), hint: ch ? `Cherche : ${ch.desc} — ${where(p)}.` : `Regarde ${where(p)}.`, zone: zoneAt(p), ok }, extra || {});
  const generic = { skin: '#8d5a3b', shirt: '#ffffff', pants: '#2b2d42', hair: 'short' };
  const police = (p) => {
    add({ type: 'car', x: p[0] + 40, y: p[1] - 6, color: '#ffffff', police: true, sy: p[1] - 2 });
    crowd([p[0] - 34, p[1] + 6], { skin: '#7a4a2a', shirt: '#9bb7d4', pants: '#1d3557', hat: 'police', hair: 'short' }, { pose: 'point', expr: 'angry' });
  };

  // ---------- Modèles d'enquête ----------
  const T = {};
  T.vol = (L) => {
    const vic = character('f'), th = character('h'), wit = character(), vn = nameOf(F_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 260), c = takeFar(b, 260), d = takeAny(), e = takeFar(c, 260), f = takeAny();
    put('vic', vic, a, { pose: 'armsup', expr: 'sad' }); bubble(a, 'Au voleur !');
    put('th_b', th, b, { pose: 'walk', item: 'moneybag', expr: 'happy', flip: rng() < 0.5 });
    const lk = lookalike(th); put('sosie', lk, f, { pose: 'walk', item: 'bag', expr: 'neutral' });
    const tp = beside(c); add({ type: 'tree', kind: 'hollow', x: tp[0], y: tp[1] + 2, r: 20, bag: true }); hs('arbre', tp[0], tp[1] - 10, 22);
    put('th_c', th, c, { pose: 'look', expr: 'happy' });
    put('wit', wit, d, { pose: 'binocs', expr: 'surprised' });
    police(e); put('th_e', th, e, { pose: 'armsup', expr: 'sad' });
    return {
      titre: `Vol près de « ${L.label} »`, trails: { th: th.col[0] },
      intro: `À ${name}, près de « ${L.label} », on a volé la caisse de ${vn} ! Un voleur s'enfuit dans les rues avec un sac. Suis-le et retrouve l'argent.`,
      fin: `Le voleur a été vu par un témoin aux jumelles en train de cacher le sac dans un arbre creux. La police l'a arrêté, et ${vn} a retrouvé sa caisse. À ${name}, rien n'échappe aux makrels !`,
      questions: [
        Q(`Trouve ${vn}, qui crie au voleur.`, ['vic'], vic, a, `${vn} vient de se faire voler sa caisse !`),
        Q(`Trouve le voleur qui s'enfuit avec le sac.`, ['th_b'], th, b, 'Le voilà, avec le sac sur le dos !', { trail: 'th', decoys: D({ sosie: `Même couleur de vêtement… mais regarde son chapeau : ce n'est pas lui.`, th_c: "C'est bien lui, mais plus tard.", th_e: "C'est bien lui, mais beaucoup plus tard." }) }),
        Q(`Où a-t-il caché le sac ?`, ['arbre', 'th_c'], th, c, 'Dans le tronc d\'un arbre creux !', { trail: 'th', decoys: D({ th_b: "Là, il a encore le sac sur lui." }) }),
        Q(`Quelqu'un l'a vu faire avec des jumelles. Trouve ce témoin.`, ['wit'], wit, d, 'Un témoin aux jumelles a tout vu !'),
        Q(`Trouve le voleur arrêté par la police.`, ['th_e'], th, e, 'Arrêté ! La caisse est sauvée.', { trail: 'th' })
      ], pin: a
    };
  };
  T.braquage = (L) => {
    const g1 = character('h'), g2 = character('h'), vic = character();
    const a = takeNear(L.x, L.y), b = takeFar(a, 200), c = takeFar(b, 250), d = takeFar(c, 300), e = takeFar(d, 250);
    put('vic', vic, a, { pose: 'armsup', expr: 'surprised' }); bubble(a, 'Braquage !', true);
    put('g1_b', Object.assign({}, g1, { look: Object.assign({}, g1.look, { hat: 'balaclava' }) }), b, { pose: 'walk', item: 'moneybag', expr: 'angry' });
    put('g2_b', Object.assign({}, g2, { look: Object.assign({}, g2.look, { hat: 'balaclava' }) }), beside(b), { pose: 'walk', expr: 'angry' });
    const bp = beside(c); add({ type: 'bin', x: bp[0], y: bp[1], cagoules: true, sy: bp[1] }); hs('poubelle', bp[0], bp[1] - 14, 18);
    put('g1_c', g1, c, { pose: 'hold', item: 'moneybag', expr: 'happy' });
    const tp = beside(d); add({ type: 'tree', kind: 'hollow', x: tp[0], y: tp[1] + 2, r: 20, bag: true }); hs('arbre', tp[0], tp[1] - 10, 22);
    put('g1_d', g1, d, { pose: 'look', expr: 'happy' });
    police(e); put('g1_e', g1, e, { pose: 'armsup', expr: 'sad' }); put('g2_e', g2, beside(e), { pose: 'armsup', expr: 'sad' });
    return {
      titre: `Le braquage de ${name}`, trails: { g1: g1.col[0] },
      intro: `Braquage à ${name} ! Deux bandits cagoulés ont dévalisé une boutique près de « ${L.label} » et se sont enfuis avec le magot. Suis leur trace !`,
      fin: `Les deux bandits ont jeté leurs cagoules dans une poubelle… mais leurs vêtements les ont trahis ! Le magot était caché dans un arbre creux. La police les a arrêtés : bravo, détective !`,
      questions: [
        Q(`Trouve la personne qui donne l'alerte.`, ['vic'], vic, a, '« Braquage ! » crie-t-on.'),
        Q(`Trouve les deux bandits CAGOULÉS qui s'enfuient.`, ['g1_b', 'g2_b'], null, b, `Les voilà ! L'un porte une ${g1.desc.replace(/, .*/, '')}.`, { trail: 'g1' }),
        Q(`Ils ont jeté leurs cagoules. Trouve où.`, ['poubelle', 'g1_c'], g1, c, 'Dans une poubelle verte… on voit leurs vrais habits !', { trail: 'g1' }),
        Q(`Où est caché le magot ?`, ['arbre', 'g1_d'], g1, d, 'Dans un arbre creux !', { trail: 'g1', decoys: D({ g1_c: "Il a encore le sac ici." }) }),
        Q(`Trouve les bandits arrêtés.`, ['g1_e', 'g2_e'], g1, e, 'Menottes ! Le magot est rendu.', { trail: 'g1' })
      ], pin: a
    };
  };
  T.voiture = (L) => {
    const own = character(), th = character('h'), on = nameOf(M_NAMES);
    const carCol = pick([['#f4c430', 'jaune'], ['#d62828', 'rouge'], ['#2a9d8f', 'verte'], ['#3d6fa8', 'bleue']]);
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 150), e = takeFar(d, 250), f = takeAny();
    put('own', own, a, { pose: 'point', expr: 'angry' }); bubble(a, 'Ma voiture !');
    add({ type: 'car', x: b[0], y: b[1] - 4, color: carCol[0], vintage: true, sy: b[1] + 6 }); hs('car_b', b[0], b[1] - 4, 28);
    add({ type: 'car', x: f[0], y: f[1] - 4, color: carCol[0], sy: f[1] + 6 }); hs('car_moderne', f[0], f[1] - 4, 26);
    add({ type: 'car', x: c[0] + 34, y: c[1] - 4, color: carCol[0], vintage: true, sy: c[1] + 6 });
    put('th_c', th, c, { pose: 'hold', expr: 'neutral' });
    add({ type: 'plate', x: d[0], y: d[1], sy: d[1] + 1 }); hs('plaque', d[0], d[1] - 3, 16);
    const cp = beside(e); add({ type: 'car', x: cp[0], y: cp[1] - 4, tarp: true, sy: cp[1] + 6 }); hs('bache', cp[0], cp[1] - 4, 28);
    put('th_e', th, e, { pose: 'look', expr: 'happy' });
    return {
      titre: `La voiture volée de ${on}`, trails: { car: carCol[0] },
      intro: `${on} sort de chez lui, près de « ${L.label} »… sa vieille voiture ${carCol[1]} au toit blanc a disparu ! Retrouve-la avant qu'elle ne quitte ${name}.`,
      fin: `Le voleur a roulé à travers ${name}, s'est arrêté, a jeté la vraie plaque, puis a caché la voiture sous une bâche. Mais un bout de carrosserie dépassait ! ${on} a récupéré sa voiture.`,
      questions: [
        Q(`Trouve ${on}, dont la voiture a disparu.`, ['own'], own, a, '« Ma voiture était garée là ! »'),
        Q(`Trouve la voiture ancienne ${carCol[1].toUpperCase()} AU TOIT BLANC qui roule.`, ['car_b'], null, b, 'La voilà !', { trail: 'car', decoys: D({ car_moderne: `Elle est ${carCol[1]}, mais moderne, sans toit blanc.`, bache: "Là, elle est déjà cachée." }) }),
        Q(`Le voleur s'est arrêté. Trouve-le à côté de la voiture.`, ['th_c'], th, c, 'Le voleur, à côté de la voiture !', { trail: 'car' }),
        Q(`Il a jeté la vraie plaque. Trouve-la.`, ['plaque'], null, d, 'La plaque AB-972 !'),
        Q(`Où a-t-il caché la voiture ?`, ['bache', 'th_e'], th, e, 'Sous une bâche ! Un bout de carrosserie dépasse.', { trail: 'car' })
      ], pin: a
    };
  };
  T.cabri = (L) => {
    const own = character('h'), vic = character('h'), on = nameOf(M_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 200), d = takeFar(c, 250), e = takeFar(d, 250), f = takeAny();
    put('own', own, a, { pose: 'armsup', expr: 'sad' }); bubble(a, 'Mon cabri !');
    add({ type: 'animal', kind: 'cabri', x: b[0], y: b[1], hat: true, sy: b[1] }); hs('cabri_b', b[0], b[1] - 14, 20);
    put('vic', vic, c, { pose: 'point', expr: 'angry', hat: null, hair: 'bald' }); bubble(c, 'Mon chapeau !');
    add({ type: 'animal', kind: 'cabri', x: d[0], y: d[1], color: '#c9a27a', sy: d[1] }); hs('cabri_d', d[0], d[1] - 14, 20);
    add({ type: 'animal', kind: 'cabri', x: e[0], y: e[1], flower: true, flip: true, sy: e[1] }); hs('cabri_e', e[0], e[1] - 14, 20);
    add({ type: 'animal', kind: 'cabri', x: f[0], y: f[1], color: '#8b5a2b', rope: true, sy: f[1] }); hs('attache', f[0], f[1] - 14, 20);
    return {
      titre: `Le cabri de ${on}`, trails: { cabri: '#8b5a2b' },
      intro: `Le cabri de ${on} a cassé sa corde près de « ${L.label} » ! Depuis, il mange tout ce qu'il trouve dans ${name}. Rattrape-le !`,
      fin: `Le cabri a mangé un chapeau, s'est promené dans tout ${name}, puis s'est régalé de fleurs. ${on} l'a ramené à la maison… et a payé un chapeau neuf !`,
      questions: [
        Q(`Trouve ${on}, dont le cabri s'est sauvé.`, ['own'], own, a, '« Mon cabri s\'est sauvé ! »'),
        Q(`Trouve le cabri en train de manger un chapeau de paille.`, ['cabri_b'], null, b, 'Miam, un chapeau !', { trail: 'cabri', decoys: D({ attache: "Celui-là est attaché à son piquet.", cabri_e: "C'est bien lui, mais plus tard." }) }),
        Q(`Trouve la personne qui a perdu son chapeau.`, ['vic'], null, c, '« Ce cabri a mangé mon chapeau ! »'),
        Q(`Le cabri continue sa promenade. Trouve-le sans son chapeau.`, ['cabri_d'], null, d, 'Le revoilà !', { trail: 'cabri', decoys: D({ attache: "Celui-là est attaché, il ne bouge pas." }) }),
        Q(`Le cabri a trouvé un festin. Trouve-le.`, ['cabri_e'], null, e, 'Il mange des fleurs !', { trail: 'cabri' })
      ], pin: a
    };
  };
  T.chapardeur = (L) => {
    const FA = ctx.faune;
    if (FA) { // animal propre au territoire (raton laveur, tangue, agouti, maki…)
      const own = character('f'), on = nameOf(F_NAMES);
      const a = takeNear(L.x, L.y), b = takeFar(a, 150), c = takeFar(a, 200), d = takeFar(c, 250), e = takeFar(d, 250), f = takeAny();
      put('own', own, a, { pose: 'armsup', expr: 'sad' });
      add({ type: 'animal', kind: 'chien', x: b[0], y: b[1], sy: b[1] }); hs('chien', b[0], b[1] - 8, 20); add({ type: 'bubble', x: b[0] + 6, y: b[1] - 30, text: 'Zzz…', sy: b[1] + 1 });
      add({ type: 'animal', kind: FA.kind, x: c[0], y: c[1], fruit: FA.fruit, sy: c[1] }); hs('ani_c', c[0], c[1] - 8, 18);
      add({ type: 'animal', kind: FA.kind, x: d[0], y: d[1], flip: true, sy: d[1] }); hs('ani_d', d[0], d[1] - 8, 18);
      add({ type: 'animal', kind: FA.kind, x: e[0], y: e[1], sy: e[1] }); add({ type: 'animal', kind: FA.kind, x: e[0] + 18, y: e[1] + 6, s: 0.6, sy: e[1] + 6 }); hs('fin', e[0] + 6, e[1] - 8, 20);
      add({ type: 'animal', kind: 'chat', x: f[0], y: f[1], sy: f[1] }); hs('autre', f[0], f[1] - 8, 16);
      const Nom = FA.nom[0].toUpperCase() + FA.nom.slice(1);
      return {
        titre: (() => { const fem = /^une /i.test(FA.nom), base = FA.nom.replace(/^(un|une) /i, ''); const art = /^[aeiouyéèêh]/i.test(base) ? "L'" : (fem ? 'La ' : 'Le '); return `${art}${base} ${fem ? 'chapardeuse' : 'chapardeur'}`; })(), trails: { ani: '#7f5539' },
        intro: `Chaque jour, ${FA.vole} disparaissent de chez ${on}, près de « ${L.label} ». Le voisin accuse son chien… Mais à ${name}, ${FA.nom} rôde.`,
        fin: `Ce n'était pas le chien, qui dormait, mais ${FA.nom} ! Il nourrissait ses petits. ${on} a tout compris… et a mis ${FA.vole} à l'abri.`,
        questions: [
          Q(`Trouve ${on} : ${FA.vole} ont disparu.`, ['own'], own, a, `${FA.vole[0].toUpperCase() + FA.vole.slice(1)} ont encore disparu !`),
          Q(`Le voisin accuse son chien. Trouve le chien : est-il coupable ?`, ['chien'], null, b, 'Il dort profondément : innocent !'),
          Q(`Trouve ${FA.nom} qui file avec ${FA.objet}.`, ['ani_c'], null, c, 'Le voleur !', { trail: 'ani', decoys: D({ autre: `C'est un chat, pas ${FA.nom}.`, ani_d: "C'est bien lui, mais plus tard : il n'a plus rien." }) }),
          Q(`Trouve-le plus tard, les mains… les pattes vides.`, ['ani_d'], null, d, 'Le revoilà !', { trail: 'ani' }),
          Q(`Où va-t-il ? Trouve sa cachette.`, ['fin'], null, e, FA.cachette, { trail: 'ani' })
        ], pin: a
      };
    }
    const own = character('f'), on = nameOf(F_NAMES), chat = rng() < 0.4;
    const a = takeNear(L.x, L.y), b = takeFar(a, 150), c = takeFar(a, 200), d = takeFar(c, 250), e = takeFar(d, 250), f = takeAny();
    put('own', own, a, { pose: 'armsup', expr: 'sad' });
    if (!chat) [[24, 10, '#b5651d'], [44, 2, '#ffffff'], [60, 12, '#111111']].forEach(([dx, dy, color]) => add({ type: 'animal', kind: 'poule', x: a[0] + dx, y: a[1] + dy, color }));
    add({ type: 'animal', kind: 'chien', x: b[0], y: b[1], sy: b[1] }); hs('chien', b[0], b[1] - 8, 20); add({ type: 'bubble', x: b[0] + 6, y: b[1] - 30, text: 'Zzz…', sy: b[1] + 1 });
    const kind = chat ? 'chat' : 'mangouste';
    add({ type: 'animal', kind, x: c[0], y: c[1], egg: !chat, fish: chat, sy: c[1] }); hs('ani_c', c[0], c[1] - 8, 18);
    add({ type: 'animal', kind, x: d[0], y: d[1], flip: true, sy: d[1] }); hs('ani_d', d[0], d[1] - 8, 18);
    if (chat) { add({ type: 'animal', kind: 'chat', x: e[0], y: e[1], fish: true, sy: e[1] }); add({ type: 'animal', kind: 'chat', x: e[0] + 16, y: e[1] + 6, s: 0.6, sy: e[1] + 6 }); hs('fin', e[0] + 6, e[1] - 8, 20); }
    else { add({ type: 'animal', kind: 'nid', x: e[0], y: e[1], sy: e[1] }); hs('fin', e[0], e[1] - 6, 18); }
    add({ type: 'animal', kind: chat ? 'mangouste' : 'chat', x: f[0], y: f[1], sy: f[1] }); hs('autre', f[0], f[1] - 8, 16);
    const what = chat ? 'ses poissons' : 'ses œufs', who = chat ? 'un chat noir' : 'une mangouste';
    return {
      titre: chat ? `Le chat voleur de poisson` : `La mangouste de ${name}`, trails: { ani: chat ? '#222222' : '#9a7650' },
      intro: `Chaque jour, ${what} disparaissent de chez ${on}, près de « ${L.label} ». Le voisin accuse son chien… Mais à ${name}, un petit animal rusé rôde.`,
      fin: `Ce n'était pas le chien, qui dormait, mais ${who} ! ${chat ? 'Une maman chatte nourrissait son petit' : 'Elle nourrissait ses petits dans un nid caché'}. ${on} a tout compris… et a pardonné.`,
      questions: [
        Q(`Trouve ${on} : ${what} ont disparu.`, ['own'], own, a, `${what[0].toUpperCase() + what.slice(1)} ont encore disparu !`),
        Q(`Le voisin accuse son chien. Trouve le chien : est-il coupable ?`, ['chien'], null, b, 'Il dort profondément : innocent !'),
        Q(`Trouve ${who} qui file avec ${chat ? 'un poisson' : 'un œuf'}.`, ['ani_c'], null, c, 'La voleuse !', { trail: 'ani', decoys: D({ autre: chat ? "C'est une mangouste, pas un chat." : "C'est un chat, pas une mangouste.", ani_d: "C'est bien elle, mais plus tard : elle n'a plus rien." }) }),
        Q(`Trouve-${chat ? 'le' : 'la'} plus tard, sans ${chat ? 'son poisson' : 'son œuf'}.`, ['ani_d'], null, d, 'La revoilà !', { trail: 'ani' }),
        Q(`Où va-t-${chat ? 'il' : 'elle'} ? Trouve sa cachette.`, ['fin'], null, e, chat ? 'Une maman chatte et son petit !' : 'Un nid avec des petits !', { trail: 'ani' })
      ], pin: a
    };
  };
  T.milan = (L) => {
    const x = character(), mk = character('f'), xn = x.woman ? nameOf(F_NAMES) : nameOf(M_NAMES), mn = nameOf(F_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 200), c = takeFar(b, 300), d = takeFar(c, 250), e = takeFar(d, 250);
    put('x_a', x, a, { pose: 'carry', item: 'cakebox', expr: 'happy' });
    put('mk_b', mk, b, { pose: 'binocs', expr: 'surprised' });
    put('mk_c', mk, c, { pose: 'talk', expr: 'talk' }); bubble(c, `${xn} ? Un voleur !!`, true);
    crowd([c[0] - 30, c[1] + 6], { skin: '#5c3a21', dress: '#ffffff', hair: 'bun' }, { pose: 'stand', expr: 'surprised' });
    put('x_d', x, d, { pose: 'walk', item: 'cakebox', expr: 'happy' });
    add({ type: 'banner', x1: e[0] - 50, x2: e[0] + 60, y: e[1] - 10, text: 'SURPRISE !', sy: e[1] - 10 });
    add({ type: 'table', x: e[0] + 5, y: e[1] + 8, w: 80, sy: e[1] + 8 }); hs('fete', e[0] + 5, e[1] - 4, 36);
    return {
      titre: `Le secret de ${xn}`, trails: { x: x.col[0], mk: mk.col[0] },
      intro: `À ${name}, la rumeur court : ${xn} aurait volé un gâteau près de « ${L.label} » ! Mais d'où vient ce milan ?`,
      fin: `${xn} préparait en secret une fête surprise ! ${mn}, la makrel du quartier, l'a vu avec la boîte et a crié au voleur… pour rien. Moralité : pa kouté milan !`,
      questions: [
        Q(`Trouve ${xn} qui sort avec une boîte à gâteau.`, ['x_a'], x, a, 'Une boîte à gâteau avec un ruban rose…', { trail: 'x', decoys: D({ x_d: "C'est bien lui (ou elle), mais plus tard." }) }),
        Q(`Quelqu'un l'espionne avec des jumelles. Trouve la makrel.`, ['mk_b'], mk, b, `${mn}, la makrel, a tout vu !`, { trail: 'mk', decoys: D({ mk_c: "C'est bien elle, mais là elle raconte déjà la rumeur." }) }),
        Q(`Trouve la makrel en train de faire du milan.`, ['mk_c'], mk, c, '« Un voleur !! »', { trail: 'mk' }),
        Q(`Trouve ${xn} qui continue son chemin avec la boîte.`, ['x_d'], x, d, 'Où va-t-il (ou elle) ?', { trail: 'x' }),
        Q(`Où le gâteau arrive-t-il ?`, ['fete'], null, e, 'Une fête surprise !', { trail: 'x' })
      ], pin: a
    };
  };
  T.peigne = (L) => {
    const kid = character(null, {}), own = character('f'), kn = nameOf(KIDS), on = nameOf(F_NAMES);
    kid.look.s = 0.78;
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 200), e = takeFar(d, 250);
    put('kid_a', kid, a, { pose: 'hold', item: 'comb', expr: 'happy' });
    put('kid_b', kid, b, { pose: 'talk', item: 'comb', expr: 'talk' }); bubble(b, `Le peigne de ${EAU} !`, true);
    put('own_c', own, c, { pose: 'look', expr: 'sad' });
    put('own_d', own, d, { pose: 'point', expr: 'happy' });
    put('kid_e', kid, e, { pose: 'talk', item: 'comb', expr: 'happy' }); bubble(e, `Pour toi, ${EAU} !`);
    return {
      titre: `Le peigne de ${EAU}`, trails: { kid: kid.col[0], own: own.col[0] },
      intro: `À ${name}, ${kn} a trouvé un peigne doré près de « ${L.label} ». Pour lui, c'est le peigne de ${EAU} ! Mais à qui est-il vraiment ?`,
      fin: `Le peigne appartenait à ${on}, qui l'avait perdu. ${kn} voulait le rendre à ${EAU} ! ${on} l'a récupéré et lui a raconté la vraie légende.`,
      questions: [
        Q(`Trouve ${kn} qui a trouvé le peigne doré.`, ['kid_a'], kid, a, 'Un peigne doré !', { trail: 'kid', decoys: D({ kid_b: "C'est bien lui, mais plus tard.", kid_e: "C'est bien lui, mais beaucoup plus tard." }) }),
        Q(`Il raconte à tout le monde que c'est le peigne de ${EAU}. Trouve-le.`, ['kid_b'], kid, b, '« Le peigne de ${EAU} ! »', { trail: 'kid' }),
        Q(`Quelqu'un cherche quelque chose par terre. Trouve cette personne.`, ['own_c'], own, c, `${on} a perdu… son peigne !`, { trail: 'own' }),
        Q(`Trouve ${on} un peu plus tard : elle a compris qui a son peigne.`, ['own_d'], own, d, 'Elle part à sa recherche !', { trail: 'own' }),
        Q(`${kn} veut rendre le peigne à ${EAU} ! Trouve-le vite.`, ['kid_e'], kid, e, 'Stop ! On rend le peigne à sa vraie propriétaire !', { trail: 'kid' })
      ], pin: a
    };
  };
  T.diablesse = (L) => {
    const sc = character('h'), mk = character('f'), dia = { look: LEG.look || { skin: '#8d5a3b', dress: '#fefae0', hat: 'straw', hatColor: '#fdf0d5', hair: 'long', earrings: true }, desc: LEG.desc };
    const sn = nameOf(M_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 250), e = takeFar(d, 250);
    put('sc', sc, a, { pose: 'armsup', expr: 'surprised' }); bubble(a, `Ah ! ${Cre} !!`, true);
    put('dia_b', dia, b, { pose: 'walk', expr: 'happy' });
    put('mk', mk, c, { pose: 'talk', expr: 'talk' }); bubble(c, `${Cre} est en ville !`);
    put('dia_d', dia, d, { pose: 'hold', item: 'bag', expr: 'happy' });
    put('dia_e', dia, e, { pose: 'talk', expr: 'happy' }); bubble(e, 'Répétition du carnaval !', true);
    crowd([e[0] + 34, e[1] + 6], { skin: '#4a2c1a', shirt: '#d62828', pants: '#f4c430', hat: 'balaclava' }, { pose: 'talk', expr: 'happy' });
    crowd([e[0] - 34, e[1] + 8], { skin: '#a86b45', dress: '#f4c430', hair: 'puff' }, { pose: 'talk', expr: 'happy' });
    return {
      titre: `${Cre} de ${name}`, trails: { dia: '#bfa980' },
      intro: `${sn} jure avoir vu ${CRE} près de « ${L.label} » : ${LEG.portrait} ! Panique à ${name}.`,
      fin: `Ce « ${CRE} » répétait son costume pour le carnaval ! ${sn} a eu très peur pour rien… et toute la ville est invitée au défilé.`,
      questions: [
        Q(`Trouve ${sn}, mort de peur.`, ['sc'], sc, a, `« ${Cre} !! »`),
        Q(`Trouve la dame en blanc au grand chapeau.`, ['dia_b'], dia, b, 'La voilà… mais a-t-elle un sabot ?', { trail: 'dia', decoys: D({ dia_d: "C'est bien elle, mais plus tard.", dia_e: "C'est bien elle, mais beaucoup plus tard." }) }),
        Q(`Trouve la makrel qui répand la nouvelle.`, ['mk'], mk, c, `« ${Cre} est en ville ! »`),
        Q(`Retrouve la dame en blanc qui fait une course.`, ['dia_d'], dia, d, 'Elle a un sac… de costume ?', { trail: 'dia' }),
        Q(`Où va-t-elle ? Trouve la vérité.`, ['dia_e'], dia, e, 'Une répétition du carnaval !', { trail: 'dia' })
      ], pin: a
    };
  };
  T.colis = (L) => {
    const fac = character('h'), wr = character('f'), rc = character('f'), rn = nameOf(F_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 250), e = takeFar(d, 200);
    put('fac', fac, a, { pose: 'hold', item: 'papers', expr: 'sad' }); bubble(a, 'Où est ce colis ?');
    put('wr_b', wr, b, { pose: 'carry', item: 'box', expr: 'surprised' });
    put('wr_c', wr, c, { pose: 'carry', item: 'box', expr: 'surprised' });
    put('rc', rc, d, { pose: 'stand', expr: 'sad' }); bubble(d, 'Mon colis…');
    put('wr_e', wr, e, { pose: 'carry', item: 'box', expr: 'happy' }); put('rc_e', rc, beside(e), { pose: 'armsup', expr: 'happy' });
    return {
      titre: `Le colis égaré`, trails: { wr: wr.col[0] },
      intro: `Le facteur de ${name} a livré un colis à la mauvaise adresse, près de « ${L.label} » ! ${rn} attend son cadeau d'anniversaire…`,
      fin: `La personne qui a reçu le colis par erreur l'a rapporté elle-même à ${rn}. Le facteur est soulagé, et ${rn} a eu son cadeau à temps !`,
      questions: [
        Q(`Trouve le facteur qui cherche le colis.`, ['fac'], fac, a, 'Le facteur est inquiet !'),
        Q(`Trouve la personne qui a reçu le colis par erreur.`, ['wr_b'], wr, b, 'Elle porte le colis, l\'air étonné.', { trail: 'wr', decoys: D({ wr_c: "C'est bien elle, mais plus tard.", wr_e: "C'est bien elle, mais beaucoup plus tard." }) }),
        Q(`Elle cherche le bon destinataire. Trouve-la.`, ['wr_c'], wr, c, 'Elle lit l\'adresse…', { trail: 'wr' }),
        Q(`Trouve ${rn}, qui attend son colis.`, ['rc'], rc, d, '« Mon colis… »'),
        Q(`Trouve le moment où le colis arrive enfin.`, ['wr_e', 'rc_e'], wr, e, 'Joyeux anniversaire !', { trail: 'wr' })
      ], pin: a
    };
  };
  T.grandpere = (L) => {
    const gp = character('h'), fille = character('f'), gn = nameOf(M_NAMES).replace('Tonton', 'Papy'), fn = nameOf(F_NAMES);
    gp.look.item = 'cane'; gp.look.hairColor = '#d4d0c8';
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 200), e = takeFar(d, 250);
    put('fille', fille, a, { pose: 'armsup', expr: 'sad' }); bubble(a, `${gn} ?!`);
    put('gp_b', gp, b, { pose: 'walk', expr: 'happy' });
    put('gp_c', gp, c, { pose: 'hold', item: 'coco', expr: 'happy' });
    const w = character(); put('w', w, d, { pose: 'point', expr: 'happy' }); bubble(d, 'Il est passé par là !');
    put('gp_e', gp, e, { pose: 'crouch', expr: 'happy' }); add({ type: 'bubble', x: e[0] + 8, y: e[1] - 34, text: 'Zzz…', sy: e[1] + 1 });
    return {
      titre: `Où est passé ${gn} ?`, trails: { gp: gp.col[0] },
      intro: `${fn} cherche son grand-père, ${gn}, parti se promener près de « ${L.label} » sans prévenir. Il n'a pas de téléphone… Aide-la à le retrouver dans ${name} !`,
      fin: `${gn} s'est promené dans tout ${name}, a bu un coco… puis s'est endormi tranquillement. ${fn} est soulagée !`,
      questions: [
        Q(`Trouve ${fn} qui cherche son grand-père.`, ['fille'], fille, a, `« ${gn} ?! »`),
        Q(`Trouve ${gn} qui se promène, sa canne à la main.`, ['gp_b'], gp, b, 'Le voilà en promenade !', { trail: 'gp', decoys: D({ gp_c: "C'est bien lui, mais plus tard.", gp_e: "C'est bien lui, mais beaucoup plus tard." }) }),
        Q(`Il a soif. Trouve-le en train de boire un coco.`, ['gp_c'], gp, c, 'Un bon coco frais !', { trail: 'gp' }),
        Q(`Quelqu'un l'a vu passer. Trouve ce témoin.`, ['w'], w, d, '« Il est passé par là ! »'),
        Q(`Où est ${gn} maintenant ?`, ['gp_e'], gp, e, 'Il fait la sieste !', { trail: 'gp' })
      ], pin: a
    };
  };
  T.concours = (L) => {
    const vic = character('f'), sab = character('f'), jury = character(), vn = nameOf(F_NAMES);
    const a = takeNear(L.x, L.y), b = takeFar(a, 250), c = takeFar(b, 250), d = takeFar(c, 200), e = takeFar(d, 250);
    put('vic', vic, a, { pose: 'armsup', expr: 'sad' }); bubble(a, 'Mon panier a disparu !');
    put('sab_b', sab, b, { pose: 'walk', item: 'basket', expr: 'happy' });
    add({ type: 'car', x: c[0] + 36, y: c[1] - 4, color: '#9aa3ab', trunkOpen: true, sy: c[1] + 6 });
    put('sab_c', sab, c, { pose: 'carry', item: 'basket', expr: 'neutral' });
    put('jury', jury, d, { pose: 'hold', item: 'papers', expr: 'surprised' });
    put('sab_e', sab, e, { pose: 'talk', expr: 'sad' }); put('vic_e', vic, beside(e), { pose: 'hold', item: 'basket', expr: 'happy' });
    return {
      titre: `Le concours saboté`, trails: { sab: sab.col[0] },
      intro: `Grand concours du plus beau panier de fruits à ${name} ! Mais le panier de ${vn}, favori du jury, a disparu près de « ${L.label} ».`,
      fin: `Un concurrent jaloux avait caché le panier dans le coffre de sa voiture. Il s'est excusé, et ${vn} a gagné le concours !`,
      questions: [
        Q(`Trouve ${vn}, dont le panier a disparu.`, ['vic'], vic, a, '« Mon panier a disparu ! »'),
        Q(`Trouve la personne qui part avec un panier jaune.`, ['sab_b'], sab, b, 'Un panier jaune… suspect !', { trail: 'sab', decoys: D({ sab_e: "C'est bien elle, mais plus tard.", sab_c: "C'est bien elle, mais un peu plus tard." }) }),
        Q(`Où cache-t-elle le panier ?`, ['sab_c'], sab, c, 'Dans le coffre d\'une voiture !', { trail: 'sab' }),
        Q(`Trouve le membre du jury qui cherche le panier.`, ['jury'], jury, d, 'Le jury attend…'),
        Q(`Trouve le moment où le panier est rendu.`, ['sab_e', 'vic_e'], sab, e, 'Excuses et victoire !', { trail: 'sab' })
      ], pin: a
    };
  };

  // ---------- 10 enquêtes pour cette commune ----------
  const order = shuffle(Object.keys(T)).slice(0, 10);
  const enquetes = [], pinsSoFar = [];
  const nearestLieu = (x, y) => { let best = null, bd = 1e9; lieux.forEach(l => { const d = Math.hypot(l.x - x, l.y - y); if (d < bd) { bd = d; best = l; } }); return best; };
  order.forEach((tk, i) => {
    EID = id + (i + 1) + '_';
    let L = lieux.length ? lieux[i % lieux.length] : { label: name, x: W / 2, y: H / 2 };
    // dossiers bien répartis : si ce lieu est déjà pris par un dossier, partir d'un autre coin du plan
    if (pinsSoFar.some(p => Math.hypot(p[0] - L.x, p[1] - L.y) < 260)) {
      const far = pool.filter(p => okSpot(p) && pinsSoFar.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 260));
      if (far.length) { const p = far[Math.floor(rng() * far.length)]; const nl = nearestLieu(p[0], p[1]); L = { label: nl && Math.hypot(nl.x - p[0], nl.y - p[1]) < 450 ? nl.label : `l'entrée de ${name}`, x: p[0], y: p[1] }; }
    }
    const e = T[tk](L);
    e.id = id + (i + 1);
    enquetes.push({ id: e.id, n: i + 1, titre: e.titre, pitch: e.intro, pin: { x: e.pin[0], y: e.pin[1] - 34 }, playable: true, data: e, modele: tk });
    pinsSoFar.push(e.pin);
  });
  return { enquetes };
};