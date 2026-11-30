// Makrelaj — lieux connus des habitants, ajoutés à chaque commune (E10).
// Source : connaissances générales, à vérifier (voir Recherche\Lieux-connus.md).
// Format : id de commune -> "type:Nom|type:Nom". Les doublons avec les lieux déjà présents sont ignorés.
var MK_LIEUX_CONNUS = {
  // ---- Martinique (Fort-de-France est dessinée à la main) ----
  schoelcher: "mall:Madiana|bat:Campus universitaire|plage:Anse Madame",
  lamentin: "avion:Aéroport Aimé-Césaire|stade:Stade Georges-Gratiant",
  sjoseph: "pont:Pont de la Rivière Blanche",
  robert: "ilet:Îlet Chancel|yoles:Front de mer",
  francois: "ilet:Baignoire de Joséphine|habitation:Habitation Clément|yoles:Marina",
  ducos: "marche:Marché de Ducos",
  sesprit: "bat:Musée des Arts et Traditions",
  spierre: "ruines:Ruines du théâtre|ruines:Cachot de Cyparis|habitation:Distillerie Depaz",
  precheur: "plage:Anse Couleuvre|habitation:Habitation Céron",
  carbet: "plage:Anse Turin|bat:Centre Paul-Gauguin|habitation:Distillerie Neisson",
  bellef: "bat:Maison-bateau Torgiléo|yoles:Pêcheurs",
  cpilote: "yoles:Port de pêche",
  mrouge: "calvaire:Notre-Dame de la Délivrande|bat:Maison de la Montagne Pelée",
  fsd: "cascade:Saut Gendarme|bat:Observatoire du Morne des Cadets",
  ajoupa: "cascade:Gorges de la Falaise|bat:Les Ombrages",
  bpointe: "habitation:Plantation Leyritz|habitation:Habitation Pécoul",
  macouba: "habitation:Distillerie JM",
  smarie: "ilet:Tombolo de Sainte-Marie|habitation:Musée du Rhum Saint-James|bat:Musée de la Banane",
  trinite: "phare:Phare de la Caravelle|ruines:Château Dubuc|plage:Plage de Tartane",
  grosmorne: "habitation:Habitation Saint-Étienne",
  troisilets: "yoles:Marina de la Pointe du Bout|bat:Village de la Poterie|habitation:Domaine de la Pagerie",
  arlet: "plage:Grande Anse d'Arlet|plage:Anse Dufour",
  diamant: "rocher:Rocher du Diamant|statue:Mémorial de l'Anse Cafard|plage:Plage du Diamant",
  sluce: "habitation:Distillerie Trois-Rivières|yoles:Port de pêche",
  rsalee: "pont:Pont de Rivière-Salée",
  rpilote: "habitation:Distillerie La Mauny|bat:Pitt Cléry",
  marin: "yoles:Marina du Marin|mall:Centre commercial du Marin",
  sanne: "plage:Plage des Salines|rocher:Savane des Pétrifications",
  vauclin: "plage:Pointe Faula|marche:Marché aux poissons|calvaire:Montagne du Vauclin",
  // ---- Guadeloupe ----
  gp_pap: "marche:Marché Saint-Antoine|bat:Musée Saint-John Perse",
  gp_abymes: "mall:Centre commercial Milénis",
  gp_gosier: "fort:Fort Fleur d'Épée|yoles:Marina du Bas-du-Fort|bat:Aquarium de la Guadeloupe",
  gp_sanne: "marche:Marché aux épices",
  gp_sfrancois: "bat:Golf de Saint-François",
  gp_moule: "habitation:Habitation Zévallos|habitation:Distillerie Damoiseau",
  gp_abertrand: "plage:Anse Laborde|rocher:Porte d'Enfer",
  gp_bmahault: "stade:Vélodrome Amédée-Détraux",
  gp_srose: "habitation:Musée du Rhum Reimonenq",
  gp_deshaies: "plage:Plage de la Perle",
  gp_pnoire: "bat:Parc des Mamelles",
  gp_bouillante: "plage:Plage de Malendure",
  gp_trivieres: "bat:Parc des Roches gravées|yoles:Embarcadère des Saintes",
  gp_capesterre: "cascade:Chutes du Carbet|bat:Temple hindou de Changy",
  gp_goyave: "cascade:Cascade Moreau",
  gp_pbourg: "cascade:Saut de la Lézarde",
  gp_gbourg: "habitation:Château Murat|yoles:Port de Grand-Bourg",
  gp_capmg: "rocher:Gueule Grand Gouffre|plage:Plage de la Feuillère",
  gp_slouis: "plage:Anse Canot",
  gp_tdh: "fort:Fort Napoléon|rocher:Pain de Sucre|plage:Baie de Pompierre",
  gp_desirade: "ruines:Ancienne léproserie",
  // ---- La Réunion ----
  re_sdenis: "bat:Le Barachois|bat:Mosquée Noor-e-Islam|mall:Centre commercial du Chaudron",
  re_smarie: "avion:Aéroport Roland-Garros|mall:Centre commercial Duparc",
  re_ssuzanne: "phare:Phare de Bel-Air|cascade:Cascade Niagara",
  re_sandre: "habitation:Maison Valliamé",
  re_bpanon: "bat:Coopérative de la vanille",
  re_sbenoit: "cascade:Grand Étang|pont:Pont des Marsouins",
  re_pdp: "bat:Domaine des Tourelles",
  re_srose: "calvaire:Notre-Dame-des-Laves|pont:Pont suspendu de la Rivière de l'Est",
  re_sphilippe: "rocher:Puits arabe|bat:Jardin des épices",
  re_sjoseph: "plage:Bassin de Manapany",
  re_spierre: "yoles:Port de Saint-Pierre|plage:Plage de Saint-Pierre|marche:Marché couvert",
  re_tampon: "bat:Cité du Volcan|calvaire:Plaine des Cafres",
  re_e2: "bat:Cases créoles|calvaire:Le Dimitile",
  re_esale: "plage:Plage de sable noir|rocher:Le Gouffre",
  re_slouis: "bat:Sucrerie du Gol",
  re_cilaos: "bat:Thermes de Cilaos|calvaire:Piton des Neiges",
  re_sleu: "bat:Kélonia, les tortues|bat:Musée Stella Matutina|calvaire:Notre-Dame-de-la-Salette",
  re_3bassins: "plage:Souris Chaude",
  re_spaul: "plage:Plage de Boucan Canot|yoles:Port de Saint-Gilles|marche:Marché forain",
  re_port: "yoles:Port Est",
  re_possession: "bat:Chemin des Anglais",
  re_salazie: "cascade:Voile de la Mariée|bat:Hell-Bourg",
  // ---- Guyane ----
  gf_cayenne: "fort:Fort Cépérou|marche:Marché de Cayenne|bat:Place des Palmistes",
  gf_remire: "plage:Plage des Salines|bat:Sentier du Rorota",
  gf_matoury: "avion:Aéroport Félix-Éboué",
  gf_macouria: "bat:Zoo de Guyane",
  gf_kourou: "ilet:Îles du Salut|ruines:Ancien bagne",
  gf_sinnamary: "bat:Barrage de Petit-Saut",
  gf_mana: "plage:Plage des tortues",
  gf_awala: "plage:Plage des Hattes",
  gf_slm: "ruines:Camp de la Transportation|marche:Marché de Saint-Laurent",
  gf_montsinery: "bat:Réserve animalière",
  gf_roura: "pont:Pont de Roura",
  gf_sgeorges: "pont:Pont de l'Oyapock",
  // ---- Mayotte ----
  yt_mamoudzou: "marche:Marché couvert|yoles:Barge",
  yt_dzaoudzi: "rocher:Rocher de Dzaoudzi|yoles:Barge",
  yt_pamandzi: "avion:Aéroport de Pamandzi|rocher:Lac Dziani",
  yt_mtsamboro: "ilet:Îlot Mtsamboro",
  yt_sada: "plage:Plage de Sada",
  yt_tsingoni: "bat:Mosquée de Tsingoni",
  yt_bandrele: "plage:Plage de Sakouli",
  yt_kanikeli: "plage:Plage de N'Gouja|rocher:Mont Choungui"
};
function MK_lieuxConnus(id, lieux) {
  var s = MK_LIEUX_CONNUS[id]; if (!s) return lieux;
  var out = lieux.slice(), have = out.map(function (l) { return (l.l || '').toLowerCase(); });
  s.split('|').forEach(function (p) {
    var i = p.indexOf(':'), t = p.slice(0, i), l = p.slice(i + 1), k = l.toLowerCase();
    if (out.length >= 8) return;
    if (have.some(function (h) { return h && (h.indexOf(k) >= 0 || k.indexOf(h) >= 0); })) return;
    out.push({ t: t, l: l }); have.push(k);
  });
  return out;
}
