// La silhouette de la Dame des brumes : pose, tissus et dessin.
// Repère local : (0, 0) au sol sous elle, y vers le bas, z vers le joueur.
import { COUPS } from './dame.js';

export const C = {
  indigo: '#17335c', nuit: '#0d2040', encre: '#0a172e', vermillon: '#c4321f',
  mer: '#3d7f97', brume: '#dfe9e4', blanc: '#ffffff', peau: '#f4ece1',
};

const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k;
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lisse = (x) => { x = borne(x); return x * x * (3 - 2 * x); };
const sortie = (x) => 1 - (1 - borne(x)) ** 3;
const norme = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// Longueurs du naginata, mesurées depuis la prise.
const HAMPE = 124, LAME = 104, TALON = -140;
const FOCALE = 620, OEIL = -330;
const proj = ([x, y, z]) => {
  const s = FOCALE / (FOCALE - Math.min(z, 470));
  return [x * s, OEIL + (y - OEIL) * s, s];
};

const pose = (o) => ({ hx: 0, hy: -272, lean: 0, tx: 0, ty: 0, tilt: 0, av: 1, G: [8, -330, 60], d: norme([0.52, -0.84, 0.05]), e: [0.6, 0.6, 0], ...o });

const POSES = {
  garde: pose({ lean: -0.04, tilt: 0.03 }),
  ouverture: pose({ hx: -10, hy: -238, lean: 0.17, tx: 6, ty: 12, tilt: 0.24, G: [34, -250, 40], d: norme([0.56, 0.66, -0.1]) }),
  rupture: pose({ hx: -14, hy: -205, lean: 0.24, tx: 10, ty: 20, tilt: 0.36, G: [24, -205, 40], d: norme([0.8, 0.42, -0.2]) }),
  agonie: pose({ hx: 0, hy: -172, lean: 0.1, tx: 4, ty: 24, tilt: 0.3, G: [52, -238, 40], d: norme([0.1, -0.98, 0.1]) }),
  chute: pose({ hx: 24, hy: -120, lean: 0.75, tx: 22, ty: 34, tilt: 0.7, G: [92, -120, 40], d: norme([0.95, 0.25, 0.1]) }),
  metamorphose: pose({ hy: -286, lean: -0.05, ty: -6, tilt: -0.16, G: [0, -372, 60], d: norme([0.8, -0.16, -0.5]) }),
};

function poseArme(cle) {
  const c = COUPS[cle];
  if (c.estoc) return pose({ hx: 24, hy: -236, lean: 0.2, tx: -6, ty: 4, tilt: -0.1, G: [-50, -300, -60], d: norme([0.36, 0.12, 0.8]), e: [0.3, 1, 0] });
  const [x, y] = c.sens;
  if (c.lourd) return pose({ hy: -284, lean: -0.05, ty: -4, G: [-34, -412, 30], d: norme([-0.62, -0.64, -0.42]), e: [-0.7, 0.7, 0], av: 1.02 });
  const bas = y < -0.1;
  const plat = Math.abs(y) < 0.1;
  return pose({
    hx: -x * 18, hy: bas ? -240 : -268, lean: -x * (bas ? 0.12 : 0.17), tx: x * 8, tilt: -x * 0.1,
    G: [-x * (plat ? 20 : 52), plat ? -330 : -342 - y * (bas ? 70 : 62), 20],
    d: norme([-x * (plat ? 1 : 0.8), plat ? -0.12 : -y * 0.86, -0.45]),
    // Tranchant de profil pendant la préparation, pour que la lame reste bien visible.
    e: plat ? [0, 1, 0] : [-x * 0.7, 0.7, 0],
  });
}
function poseMilieu(cle) {
  const c = COUPS[cle];
  if (c.estoc) return pose({ hx: 4, hy: -250, lean: 0.03, ty: 10, av: 1.13, G: [0, -318, 150], d: norme([0.02, 0.06, 1]), e: [0, 1, 0] });
  const [x, y] = c.sens;
  return pose({ hy: -256, lean: x * 0.04, ty: 8, av: 1.1, G: [x * 6, -335, 78], d: norme([x * 0.12, 0.14 + y * 0.1, 0.98]), e: [x, y, 0] });
}
function poseFin(cle) {
  const c = COUPS[cle];
  if (c.estoc) return pose({ hx: 4, hy: -250, ty: 10, av: 1.13, G: [0, -318, 120], d: norme([0.05, 0.08, 1]), e: [0, 1, 0] });
  const [x, y] = c.sens;
  return pose({
    hx: x * 14, hy: -250, lean: x * 0.17, tx: x * 4, ty: 8, tilt: x * 0.1, av: 1.05,
    G: [x * 62, -318 + y * 48, 46], d: norme([x * 0.88, y * 0.88 + (x ? 0 : 0.1), -0.1]), e: x ? [-y, x, 0] : [1, 0, 0],
  });
}

function melange(a, b, k) {
  const r = {};
  for (const c of ['hx', 'hy', 'lean', 'tx', 'ty', 'tilt', 'av']) r[c] = mix(a[c], b[c], k);
  r.G = mix3(a.G, b.G, k);
  let d = mix3(a.d, b.d, k);
  if (Math.hypot(...d) < 0.5) d[2] += 0.6; // directions opposées : passer par l'avant
  r.d = norme(d);
  r.e = mix3(a.e, b.e, k);
  return r;
}

// Ruban de tissu ou de cheveux : une chaîne de points qui traîne derrière son attache.
class Ruban {
  constructor(n, pas, { poids = 500, frein = 0.94, vent = 40 } = {}) {
    Object.assign(this, { n, pas, poids, frein, vent });
    this.p = null;
    this.ph = Math.random() * 9;
  }
  avancer(x, y, dt, t, pousse = 0) {
    if (!this.p) this.p = Array.from({ length: this.n }, (_, i) => ({ x, y: y + i * this.pas, px: x, py: y + i * this.pas }));
    const p = this.p;
    for (let i = 1; i < this.n; i++) {
      const q = p[i];
      const vx = (q.x - q.px) * this.frein, vy = (q.y - q.py) * this.frein;
      q.px = q.x; q.py = q.y;
      const f = Math.sin(t * 1.3 + this.ph - i * 0.55) * this.vent + pousse;
      q.x += vx + f * dt * dt * i; q.y += vy + this.poids * dt * dt;
    }
    p[0].x = x; p[0].y = y;
    for (let k = 0; k < 3; k++) {
      for (let i = 1; i < this.n; i++) {
        const a = p[i - 1], b = p[i];
        const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, m = (l - this.pas) / l;
        if (i === 1) { b.x -= dx * m; b.y -= dy * m; } else { a.x += dx * m / 2; a.y += dy * m / 2; b.x -= dx * m / 2; b.y -= dy * m / 2; }
      }
      p[0].x = x; p[0].y = y;
    }
  }
  tracer(ctx, largeur) { // largeur(k), k de 0 à 1 le long du ruban
    const p = this.p, g = [], d = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = largeur(i / (p.length - 1));
      const nx = -(b.y - a.y) / l * w, ny = (b.x - a.x) / l * w;
      g.push([p[i].x + nx, p[i].y + ny]); d.push([p[i].x - nx, p[i].y - ny]);
    }
    const c = [...g, ...d.reverse()];
    ctx.beginPath();
    ctx.moveTo(...c[0]);
    for (let i = 1; i < c.length - 1; i++) ctx.quadraticCurveTo(c[i][0], c[i][1], (c[i][0] + c[i + 1][0]) / 2, (c[i][1] + c[i + 1][1]) / 2);
    ctx.lineTo(...c[c.length - 1]);
    ctx.closePath();
  }
}

function motifVagues() { // seigaiha
  const k = 3, l = 40, h = 20, c = document.createElement('canvas');
  c.width = l * k; c.height = h * k;
  const x = c.getContext('2d');
  x.scale(k, k);
  x.lineWidth = 1.3; x.strokeStyle = C.brume;
  for (const [cx, cy] of [[0, 10], [40, 10], [20, 20], [0, 30], [40, 30]]) {
    x.save();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(cx, cy, 20, 0, TAU); x.fill();
    x.restore();
    for (const r of [19, 13, 7]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); }
  }
  return { c, k };
}

export class Figure {
  constructor() {
    this.p = POSES.garde;
    this.depart = POSES.garde;
    this.cle = '';
    this.elan = null;
    this.trainee = [];
    this.eclat = null;
    this.secousse = { x: 0, v: 0, r: 0, w: 0 };
    this.decalage = 0; // glissement latéral quand elle change de côté dans la brume
    this.opacite = 1;
    this.rouge = 0;
    this.queues = 0;
    const cheveux = { poids: 420, frein: 0.95, vent: 55 };
    this.cheveux = [-26, -14, 0, 14, 26].map((x) => ({ x, r: new Ruban(8, 27, cheveux) }));
    this.meches = [-1, 1].map((s) => ({ s, r: new Ruban(6, 23, cheveux) }));
    this.obi = [-1, 1].map((s) => ({ s, r: new Ruban(7, 25, { poids: 380, vent: 80 }) }));
    this.manches = [new Ruban(4, 36, { poids: 700, frein: 0.9, vent: 30 }), new Ruban(4, 36, { poids: 700, frein: 0.9, vent: 30 })];
    this.motif = null;
  }

  evenement(e, duel) {
    if (e.type === 'eclat') this.eclat = { t: duel.t, ...e };
    if (e.type === 'impact') this.elan = { t: duel.t, coup: e.coup, recul: e.reponse === 'parade' || e.reponse === 'parfaite' };
    if (e.type === 'esquisse') { this.opacite = 0.15; this.decalage = COUPS[duel.coup].sens ? -COUPS[duel.coup].sens[0] * 46 : 0; }
    if (e.type === 'metamorphose') this.opacite = 0;
    if (e.type === 'coupe') { this.secousse.v += e.sens[0] * 420; this.secousse.w += e.sens[0] * 3.2; }
    if (e.type === 'rupture') this.rompue = true;
    if (e.type === 'referme' || e.type === 'metamorphose') this.rompue = false;
  }

  frappe(cle, s, depart) {
    const m = poseMilieu(cle);
    return s < 0.5 ? melange(depart, m, s * 2) : melange(m, poseFin(cle), s * 2 - 1);
  }

  avancer(duel, dt) {
    const T = duel.t;
    const cle = duel.phase + duel.debut;
    if (cle !== this.cle) { this.cle = cle; this.depart = this.p; }
    if (this.elan) {
      const k = (T - this.elan.t) / 165;
      if (k >= 1) { this.elan = null; this.depart = this.p; }
      else this.p = this.elan.recul
        ? melange(poseMilieu(this.elan.coup), poseArme(this.elan.coup), sortie(k) * 0.8)
        : this.frappe(this.elan.coup, 0.5 + 0.5 * sortie(k), this.depart);
    }
    if (!this.elan) {
      const ecoule = T - duel.debut;
      if (duel.phase === 'frappe') {
        const u = duel.progression;
        const recul = Math.sin(borne(u / 0.42) * Math.PI) * 0.05;
        const s = u < 0.42 ? 0 : 0.5 * ((u - 0.42) / 0.58) ** 1.9;
        const a = poseArme(duel.coup);
        this.p = this.frappe(duel.coup, s, a);
        this.p.G = [this.p.G[0], this.p.G[1], this.p.G[2] - recul * 500];
      } else {
        let but = POSES.garde, duree = 420;
        if (duel.phase === 'arme' || duel.phase === 'feinte') { but = poseArme(duel.coup); duree = Math.min(400, (duel.fin - duel.debut) * 0.62); }
        else if (duel.phase === 'ouverture') { but = this.rompue ? POSES.rupture : POSES.ouverture; duree = 230; }
        else if (duel.phase === 'agonie') { but = POSES.agonie; duree = 900; }
        else if (duel.phase === 'metamorphose') { but = POSES.metamorphose; duree = 700; }
        else if (duel.phase === 'fini') { but = duel.issue === 'victoire' ? POSES.chute : POSES.garde; duree = 800; }
        else if (duel.phase === 'suite') { but = this.p; }
        this.p = melange(this.depart, but, lisse(ecoule / duree));
      }
    }

    // Amortis indépendants du temps du duel, pour rester souples pendant un arrêt sur image.
    this.temps = (this.temps || 0) + dt;
    const s = this.secousse;
    s.v += (-s.x * 260 - s.v * 17) * dt; s.x += s.v * dt;
    s.w += (-s.r * 240 - s.w * 15) * dt; s.r += s.w * dt;
    this.decalage *= Math.exp(-dt * 1.6);
    this.opacite = Math.min(1, this.opacite + dt * 3.2);
    const lourd = duel.infos?.lourd && (duel.phase === 'arme' || duel.phase === 'frappe' || duel.phase === 'feinte');
    this.rouge = borne(this.rouge + (lourd ? 4 : -7) * dt);
    this.queues = borne(this.queues + (duel.stade === 2 && duel.phase !== 'agonie' && duel.phase !== 'fini' ? 0.7 : -1.2) * dt);

    this.calculer();
    const pas = Math.min(dt, 1 / 40), t = this.temps, o = this.os;
    for (const c of this.cheveux) { const [x, y] = this.tete(c.x, 6); c.r.avancer(x, y, pas, t, c.x * 3); }
    for (const m of this.meches) { const [x, y] = this.tete(m.s * 38, -8); m.r.avancer(x, y, pas, t, m.s * 40); }
    for (const b of this.obi) b.r.avancer(o.hx + b.s * 26, o.hy - 34, pas, t, b.s * 150);
    this.manches[0].avancer(o.mg[0], o.mg[1] + 6, pas, t);
    this.manches[1].avancer(o.md[0], o.md[1] + 6, pas, t);

    // Traînée de la lame, seulement quand elle fend l'air.
    const vif = (duel.phase === 'frappe' && duel.progression > 0.45) || this.elan;
    if (vif && !(this.elan && this.elan.recul)) this.trainee.push({ a: o.pointe, b: o.garde, v: 1 });
    for (const q of this.trainee) q.v -= dt * 6.5;
    this.trainee = this.trainee.filter((q) => q.v > 0);
  }

  // Points du corps et du naginata, une fois par image.
  calculer() {
    const p = this.p, t = this.temps || 0;
    const souffle = Math.sin(t * 1.7);
    const hx = p.hx + this.secousse.x * 0.5, hy = p.hy + souffle * 1.5;
    const lean = p.lean + this.secousse.r * 0.3;
    const sin = Math.sin(lean), cos = Math.cos(lean);
    const haut = 142 + souffle * 1.5;
    const ex = hx + sin * haut + this.secousse.x * 0.4, ey = hy - cos * haut;
    const tx = ex + sin * 62 + p.tx, ty = ey - cos * 62 + p.ty;
    const g = [p.G[0] + this.secousse.x * 0.6, p.G[1] + souffle * 1.5, p.G[2]];
    const d = p.d;
    const k = p.e[0] * d[0] + p.e[1] * d[1] + p.e[2] * d[2];
    const e = norme([p.e[0] - d[0] * k, p.e[1] - d[1] * k, p.e[2] - d[2] * k]);
    const long = (l, c = 0) => proj([g[0] + d[0] * l + e[0] * c, g[1] + d[1] * l + e[1] * c, g[2] + d[2] * l + e[2] * c]);
    // Main la plus à gauche pour l'épaule gauche, pour ne pas croiser les bras.
    const m1 = long(42), m2 = long(-38);
    const inv = m1[0] < m2[0];
    const mg = inv ? m1 : m2, md = inv ? m2 : m1;
    this.os = { hx, hy, lean, ex, ey, tx, ty, tilt: p.tilt + this.secousse.r * 0.5, mg, md, long, garde: long(HAMPE), pointe: long(HAMPE + LAME, -14) };
  }

  tete(x, y) {
    const o = this.os, c = Math.cos(o.tilt), s = Math.sin(o.tilt);
    return [o.tx + x * c - y * s, o.ty + x * s + y * c];
  }

  dessiner(ctx, duel) {
    const o = this.os;
    if (!o) return;
    if (!this.motif) {
      const { c, k } = motifVagues();
      this.motif = ctx.createPattern(c, 'repeat');
      this.motif.setTransform(new DOMMatrix().scale(1 / k));
      const g = this.degrade = ctx.createLinearGradient(0, -300, 0, 10);
      g.addColorStop(0, C.indigo); g.addColorStop(0.45, C.indigo); g.addColorStop(0.8, C.mer); g.addColorStop(1, C.brume);
    }
    ctx.save();
    ctx.translate(this.decalage, 0);
    ctx.scale(this.p.av, this.p.av);
    ctx.globalAlpha = this.opacite;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (this.queues > 0) this.dessinerQueues(ctx);
    ctx.fillStyle = C.encre;
    for (const c of this.cheveux) { c.r.tracer(ctx, (k) => 17 * (1 - k * k) + 1.5); ctx.fill(); }
    ctx.fillStyle = C.vermillon;
    for (const b of this.obi) { b.r.tracer(ctx, (k) => 4 + k * 5); ctx.fill(); }
    this.dessinerRobe(ctx);
    this.dessinerTete(ctx, duel);
    this.dessinerTrainee(ctx);
    this.dessinerManche(ctx, -1, o.mg, this.manches[0]);
    this.dessinerManche(ctx, 1, o.md, this.manches[1]);
    this.dessinerNaginata(ctx, duel);
    ctx.restore();
  }

  dessinerQueues(ctx) {
    const o = this.os, t = this.temps;
    ctx.save();
    ctx.globalAlpha *= this.queues;
    ctx.lineWidth = 2;
    for (const k of [-2, 2, -1, 1, 0]) {
      // Ligne centrale sinueuse, épaissie comme une queue de renard
      let a = k * 0.4 + Math.sin(t * 0.8 + k * 1.7) * 0.08, x = o.hx, y = o.hy + 10;
      const p = [], L = 29 - Math.abs(k) * 1.2;
      for (let i = 0; i <= 12; i++) {
        p.push({ x, y });
        a += (k || 0.6) * -0.022 + Math.sin(i * 0.62 - t * 1.5 + k) * 0.13;
        x += Math.sin(a) * L; y -= Math.cos(a) * L;
      }
      const l = (u) => 4 + 25 * Math.sin(Math.min(1, u * 1.02) ** 1.5 * Math.PI) ** 0.9;
      Ruban.prototype.tracer.call({ p }, ctx, l);
      ctx.fillStyle = k % 2 ? C.brume : C.blanc; ctx.fill();
      ctx.strokeStyle = C.mer; ctx.stroke();
      Ruban.prototype.tracer.call({ p: p.slice(8) }, ctx, (u) => l(0.667 + u * 0.333));
      ctx.fillStyle = C.indigo; ctx.fill();
    }
    ctx.restore();
  }

  dessinerRobe(ctx) {
    const { hx, hy, lean, ex, ey } = this.os, t = this.temps;
    const v = (i) => Math.sin(t * 1.4 + i) * 5;
    // Jupe
    ctx.beginPath();
    ctx.moveTo(hx - 42, hy - 26);
    ctx.bezierCurveTo(hx - 70, hy + 40, -92, hy * 0.42, -134 + v(0), 6);
    ctx.quadraticCurveTo(-90, 18 + v(1), -46, 8);
    ctx.quadraticCurveTo(0, 22 + v(2), 48, 8);
    ctx.quadraticCurveTo(92, 18 + v(3), 128 + v(4), 4);
    ctx.bezierCurveTo(90, hy * 0.42, hx + 68, hy + 40, hx + 42, hy - 26);
    ctx.closePath();
    ctx.fillStyle = this.degrade; ctx.fill();
    ctx.save();
    ctx.globalAlpha *= 0.26;
    ctx.fillStyle = this.motif; ctx.fill();
    ctx.restore();
    // Pan croisé et doublure
    ctx.beginPath();
    ctx.moveTo(hx + 14, hy + 10);
    ctx.bezierCurveTo(hx + 6, hy + 90, -8, hy * 0.35, -34 + v(1), 8);
    ctx.lineTo(4 + v(2), 12);
    ctx.bezierCurveTo(8, hy * 0.3, hx + 14, hy + 110, hx + 14, hy + 10);
    ctx.fillStyle = C.vermillon; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + 14, hy + 10);
    ctx.bezierCurveTo(hx + 6, hy + 90, -8, hy * 0.35, -34 + v(1), 8);
    ctx.lineWidth = 3; ctx.strokeStyle = C.brume; ctx.stroke();

    // Buste
    ctx.save();
    ctx.translate(hx, hy);
    ctx.transform(1, 0, 0, 1, 0, 0);
    const dx = ex - hx, dy = ey - hy, c = Math.cos(lean), s = Math.sin(lean);
    ctx.beginPath();
    ctx.moveTo(-44, -6);
    ctx.quadraticCurveTo(-46 + dx * 0.4, dy * 0.5, dx - 62 * c, dy - 62 * s + 14);
    ctx.quadraticCurveTo(dx - 44 * c, dy - 44 * s - 8, dx - 14, dy - 20);
    ctx.lineTo(dx + 14, dy - 20);
    ctx.quadraticCurveTo(dx + 44 * c, dy + 44 * s - 8, dx + 62 * c, dy + 62 * s + 14);
    ctx.quadraticCurveTo(46 + dx * 0.4, dy * 0.5, 44, -6);
    ctx.closePath();
    ctx.fillStyle = C.indigo; ctx.fill();
    ctx.save(); ctx.globalAlpha *= 0.2; ctx.fillStyle = this.motif; ctx.fill(); ctx.restore();
    // Col : peau, puis bandes blanche et vermillon
    const bx = dx * 0.45, by = dy * 0.5;
    ctx.beginPath(); ctx.moveTo(dx - 17, dy - 22); ctx.lineTo(dx + 17, dy - 22); ctx.lineTo(bx + 2, by); ctx.closePath();
    ctx.fillStyle = C.peau; ctx.fill();
    for (const [coul, l, e] of [[C.vermillon, 13, 5], [C.blanc, 6, 0]]) {
      ctx.strokeStyle = coul; ctx.lineWidth = l;
      ctx.beginPath(); ctx.moveTo(dx + 18 + e, dy - 20); ctx.lineTo(bx - 6 + e * 0.6, by + 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx - 18 - e, dy - 20); ctx.lineTo(bx + 14 - e * 0.6, by + 26); ctx.stroke();
    }
    // Obi
    ctx.rotate(lean * 0.6);
    ctx.beginPath();
    ctx.moveTo(-46, -64); ctx.quadraticCurveTo(0, -56, 46, -64);
    ctx.lineTo(46, -4); ctx.quadraticCurveTo(0, 6, -46, -4);
    ctx.closePath();
    ctx.fillStyle = C.vermillon; ctx.fill();
    ctx.strokeStyle = C.brume; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-46, -33); ctx.quadraticCurveTo(0, -25, 46, -33); ctx.stroke();
    ctx.fillStyle = C.blanc;
    ctx.beginPath(); ctx.arc(0, -29, 7, 0, TAU); ctx.fill();
    ctx.restore();
  }

  dessinerTete(ctx, duel) {
    const o = this.os;
    // Cou
    ctx.strokeStyle = C.peau; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(o.ex, o.ey - 14); ctx.lineTo(o.tx, o.ty + 20); ctx.stroke();
    ctx.fillStyle = C.encre;
    for (const m of this.meches) { m.r.tracer(ctx, (k) => 9 * (1 - k) + 1.2); ctx.fill(); }
    ctx.save();
    ctx.translate(o.tx, o.ty);
    ctx.rotate(o.tilt);
    // Chevelure
    ctx.fillStyle = C.encre;
    ctx.beginPath();
    ctx.moveTo(-46, 40);
    ctx.bezierCurveTo(-60, -10, -50, -62, 0, -64);
    ctx.bezierCurveTo(50, -62, 60, -10, 46, 40);
    ctx.quadraticCurveTo(0, 56, -46, 40);
    ctx.fill();
    // Masque de renard
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.quadraticCurveTo(-8, -46, -14, -46);
    ctx.quadraticCurveTo(-22, -74, -42, -98);
    ctx.quadraticCurveTo(-50, -64, -43, -30);
    ctx.quadraticCurveTo(-47, -4, -32, 16);
    ctx.quadraticCurveTo(-18, 28, -12, 44);
    ctx.quadraticCurveTo(0, 58, 12, 44);
    ctx.quadraticCurveTo(18, 28, 32, 16);
    ctx.quadraticCurveTo(47, -4, 43, -30);
    ctx.quadraticCurveTo(50, -64, 42, -98);
    ctx.quadraticCurveTo(22, -74, 14, -46);
    ctx.quadraticCurveTo(8, -46, 0, -42);
    ctx.closePath();
    ctx.fillStyle = C.blanc; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = C.encre; ctx.stroke();
    // Ombre en aplat sur un côté
    ctx.beginPath();
    ctx.moveTo(43, -30); ctx.quadraticCurveTo(47, -4, 32, 16); ctx.quadraticCurveTo(18, 28, 12, 44);
    ctx.quadraticCurveTo(6, 52, 0, 51); ctx.quadraticCurveTo(12, 30, 20, 10); ctx.quadraticCurveTo(38, -4, 43, -30);
    ctx.fillStyle = C.brume; ctx.fill();
    const furie = duel.stade === 2;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1);
      ctx.fillStyle = C.vermillon;
      ctx.beginPath(); ctx.moveTo(37, -84); ctx.quadraticCurveTo(43, -62, 38, -42); ctx.quadraticCurveTo(28, -50, 23, -56); ctx.quadraticCurveTo(28, -72, 37, -84); ctx.fill();
      // Œil : fente oblique soulignée de vermillon
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.quadraticCurveTo(18, -20, 38, -22); ctx.quadraticCurveTo(28, -2, 7, 0); ctx.fill();
      ctx.fillStyle = C.encre;
      ctx.beginPath(); ctx.moveTo(9, -1); ctx.quadraticCurveTo(19, -14, 32, -16); ctx.quadraticCurveTo(24, -2, 9, -1); ctx.fill();
      if (furie) { ctx.fillStyle = '#ff6a4d'; ctx.beginPath(); ctx.arc(20, -8, 2.8, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = C.vermillon; ctx.lineWidth = 2.4;
      for (const [y, l] of [[8, 13], [15, 10]]) { ctx.beginPath(); ctx.moveTo(33 - y * 0.3, y - 2); ctx.quadraticCurveTo(26, y + 1, 33 - l - 4, y + 3); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = C.vermillon; // flamme du front
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.quadraticCurveTo(8, -26, 0, -14); ctx.quadraticCurveTo(-8, -26, 0, -38); ctx.fill();
    ctx.fillStyle = C.encre;
    ctx.beginPath(); ctx.ellipse(0, 36, 5.5, 3.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = C.encre; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, 44); ctx.quadraticCurveTo(0, 50, 9, 44); ctx.stroke();
    if (furie) {
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-26, -46); ctx.lineTo(-18, -28); ctx.lineTo(-24, -16); ctx.lineTo(-12, 6); ctx.lineTo(-17, 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, -28); ctx.lineTo(-9, -24); ctx.stroke();
    }
    ctx.restore();
  }

  dessinerManche(ctx, s, main, ruban) {
    const o = this.os, c = Math.cos(o.lean), n = Math.sin(o.lean);
    const ax = o.ex + s * 50 * c, ay = o.ey + s * 50 * n + 6;
    const mx = main[0], my = main[1];
    // Coude : à mi-chemin, écarté vers l'extérieur et le bas quand le bras est replié.
    const l = Math.hypot(mx - ax, my - ay);
    const pli = Math.sqrt(Math.max(0, 82 * 82 - (l / 2) ** 2)) * 0.8;
    const cx = (ax + mx) / 2 + s * pli * 0.75, cy = (ay + my) / 2 + pli * 0.6;
    const q = ruban.p, f = q[3], g = q[2];
    ctx.beginPath();
    ctx.moveTo(ax - s * 16, ay - 12);
    ctx.quadraticCurveTo(cx + s * 6, cy - 22, mx, my - 13);
    ctx.lineTo(mx + s * 4, my + 10);
    ctx.quadraticCurveTo(g.x + s * 12, g.y, f.x + s * 6, f.y);
    ctx.quadraticCurveTo(f.x - s * 34, f.y + 10, (f.x + cx) / 2 - s * 40, (f.y + cy) / 2 + 40);
    ctx.quadraticCurveTo(ax - s * 6, ay + 62, ax - s * 26, ay + 44);
    ctx.closePath();
    ctx.fillStyle = '#1f4170'; ctx.fill();
    ctx.save(); ctx.globalAlpha *= 0.24; ctx.fillStyle = this.motif; ctx.fill(); ctx.restore();
    ctx.lineWidth = 1.6; ctx.strokeStyle = C.nuit; ctx.stroke();
    ctx.beginPath(); // doublure à l'ouverture
    ctx.moveTo(mx, my - 12); ctx.lineTo(mx + s * 4, my + 10);
    ctx.quadraticCurveTo(g.x + s * 12, g.y, f.x + s * 6, f.y);
    ctx.lineWidth = 6; ctx.strokeStyle = C.vermillon; ctx.stroke();
  }

  dessinerTrainee(ctx) {
    const q = this.trainee;
    if (q.length < 2) return;
    ctx.save();
    const rouge = this.rouge > 0.4;
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i];
      ctx.globalAlpha = b.v * 0.75;
      ctx.fillStyle = rouge ? C.vermillon : C.blanc;
      ctx.beginPath(); ctx.moveTo(a.a[0], a.a[1]); ctx.lineTo(b.a[0], b.a[1]); ctx.lineTo(b.b[0], b.b[1]); ctx.lineTo(a.b[0], a.b[1]); ctx.fill();
    }
    ctx.restore();
  }

  dessinerNaginata(ctx, duel) {
    const o = this.os, L = o.long;
    // Hampe, en tronçons pour garder la perspective
    const bout = (a, b, coul, w) => {
      const p = L(a), q = L(b), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      ctx.beginPath();
      ctx.moveTo(p[0] + nx * w * p[2], p[1] + ny * w * p[2]); ctx.lineTo(q[0] + nx * w * q[2], q[1] + ny * w * q[2]);
      ctx.lineTo(q[0] - nx * w * q[2], q[1] - ny * w * q[2]); ctx.lineTo(p[0] - nx * w * p[2], p[1] - ny * w * p[2]);
      ctx.closePath(); ctx.fillStyle = coul; ctx.fill();
    };
    bout(TALON, HAMPE, C.encre, 5);
    bout(TALON, TALON + 16, C.vermillon, 6);
    bout(HAMPE - 54, HAMPE - 6, C.vermillon, 5.6);
    bout(HAMPE - 34, HAMPE - 26, C.blanc, 5.8);
    // Mains
    for (const m of [o.mg, o.md]) {
      ctx.beginPath(); ctx.ellipse(m[0], m[1], 9.5 * m[2], 8.5 * m[2], 0, 0, TAU);
      ctx.fillStyle = C.peau; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.encre; ctx.stroke();
    }
    // Lame courbe : tranchant tourné dans le sens du coup
    const dos = [[0, -7], [35, -8], [70, -12], [LAME, -22]];
    const fil = [[88, 0], [60, 10], [30, 11], [0, 7]];
    const pts = [...dos, ...fil].map(([l, c]) => L(HAMPE + l, c));
    // Vue par la pointe, la lame serait un trait : on lui garde une épaisseur minimale.
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.lineWidth = (this.rouge > 0.5 ? 5 : 3.5) * pts[0][2]; ctx.strokeStyle = this.rouge > 0.5 ? C.blanc : C.encre; ctx.stroke();
    ctx.fillStyle = C.blanc; ctx.fill();
    if (this.rouge > 0) { ctx.save(); ctx.globalAlpha *= this.rouge; ctx.fillStyle = C.vermillon; ctx.fill(); ctx.restore(); }
    else {
      ctx.beginPath(); [[6, 3], [40, 5], [72, 0], [96, -12]].forEach(([l, c], i) => { const p = L(HAMPE + l, c); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.lineWidth = 1.6; ctx.strokeStyle = C.mer; ctx.stroke();
    }
    const g = L(HAMPE);
    ctx.beginPath(); ctx.arc(g[0], g[1], 8.5 * g[2], 0, TAU); ctx.fillStyle = C.encre; ctx.fill();
    // Éclat : le signal qu'un coup est vraiment lancé
    if (this.eclat && duel.phase === 'frappe') {
      const k = (duel.t - this.eclat.t) / 300;
      if (k >= 0 && k < 1) this.dessinerEclat(ctx, o.pointe[0], o.pointe[1], k, this.eclat);
    }
  }

  dessinerEclat(ctx, x, y, k, { lourd, estoc }) {
    const r = (estoc ? 84 : 72) * Math.sin(Math.min(1, k * 1.6 + 0.25) * Math.PI * 0.75);
    const etoile = (R, w) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + (estoc ? Math.PI / 4 : 0), q = i % 2 ? w : R;
        ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.globalAlpha = 1 - k * k;
    etoile(r, r * 0.13);
    ctx.lineWidth = 5; ctx.strokeStyle = lourd ? C.vermillon : C.indigo; ctx.stroke();
    ctx.fillStyle = C.blanc; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 14 + k * 58, 0, TAU);
    ctx.lineWidth = 3 * (1 - k); ctx.strokeStyle = lourd ? C.vermillon : C.blanc; ctx.stroke();
    ctx.restore();
  }
}
