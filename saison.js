// Makrelaj — épisodes de saison : les villes changent de décor selon la période.
// Noël (chanté Nwel) 26/11 → 6/01 · Carnaval 7/01 → mercredi des Cendres · Toussaint 28/10 → 2/11.
// Test : ajouter ?saison=noel (ou carnaval, toussaint, aucune) à l'adresse.
var MK_SAISONS = {
  noel: { id: 'noel', emoji: '🎄', nom: 'Épisode de Noël', texte: "C'est la saison des chanté Nwel : les communes s'illuminent !" },
  carnaval: { id: 'carnaval', emoji: '🎭', nom: 'Épisode du Carnaval', texte: 'Vidés, mas et banderoles : le Carnaval est dans les rues !' },
  toussaint: { id: 'toussaint', emoji: '🕯️', nom: 'Épisode de la Toussaint', texte: 'Les bougies éclairent la nuit… et les contes de revenants reviennent !' }
};
function MK_cendres(y) { // mercredi des Cendres = Pâques − 46 jours
  var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da - 46);
}
function MK_saisonDe(d) {
  var m = d.getMonth() + 1, j = d.getDate(), md = m * 100 + j;
  if (md >= 1126 || md <= 106) return MK_SAISONS.noel;
  if (md >= 107 && d <= MK_cendres(d.getFullYear())) return MK_SAISONS.carnaval;
  if (md >= 1028 && md <= 1102) return MK_SAISONS.toussaint;
  return null;
}
var MK_SAISON = (function () {
  var q = /[?&]saison=(\w+)/.exec(location.search);
  if (q) return MK_SAISONS[q[1]] || null;
  return MK_saisonDe(new Date());
})();
// Décor ajouté sur chaque maison : guirlandes lumineuses (Noël), banderoles (Carnaval), bougies (Toussaint).
function MK_SAISON_DECO(c, o, id) {
  var y = o.y + (o.d - o.h), x0 = o.x + 3, x1 = o.x + o.w - 3, n = Math.max(3, Math.round(o.w / 14)), i, xm;
  if (id === 'toussaint') {
    if ((Math.round(o.x) % 3) !== 0) return;
    var by = o.y + o.d + 6;
    for (i = 0; i < 3; i++) {
      xm = o.x + o.w * (0.3 + 0.2 * i);
      c.fillStyle = 'rgba(255,200,60,.35)'; c.beginPath(); c.arc(xm, by - 8, 6, 0, 7); c.fill();
      c.fillStyle = '#fffbe8'; c.fillRect(xm - 1.6, by - 6, 3.2, 7);
      c.fillStyle = '#ffb703'; c.beginPath(); c.ellipse(xm, by - 8.5, 1.7, 2.8, 0, 0, 7); c.fill();
    }
    return;
  }
  c.beginPath(); c.moveTo(x0, y + 2);
  for (i = 1; i <= n; i++) c.quadraticCurveTo(x0 + (x1 - x0) * (i - 0.5) / n, y + 9, x0 + (x1 - x0) * i / n, y + 2);
  c.strokeStyle = id === 'noel' ? '#1b4332' : '#444'; c.lineWidth = 1.1; c.stroke();
  var cols = id === 'noel' ? ['#e63946', '#ffd60a', '#4cc9f0', '#80ed99'] : ['#e63946', '#ffd60a', '#06d6a0', '#118ab2', '#ef476f'];
  for (i = 0; i < n; i++) {
    xm = x0 + (x1 - x0) * (i + 0.5) / n;
    c.fillStyle = cols[i % cols.length]; c.beginPath();
    if (id === 'noel') { c.arc(xm, y + 6.5, 3.4, 0, 7); }
    else { c.moveTo(xm - 4.5, y + 3); c.lineTo(xm + 4.5, y + 3); c.lineTo(xm, y + 12); c.closePath(); }
    c.fill();
  }
  if (id === 'noel' && o.w >= 70) { // étoile sur le toit
    var sx = o.x + o.w / 2, sy = o.y + 6, r = 6;
    c.beginPath();
    for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = '#ffd60a'; c.fill(); c.strokeStyle = '#b08900'; c.lineWidth = 0.8; c.stroke();
  }
}
