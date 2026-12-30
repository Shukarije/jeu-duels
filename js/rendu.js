// Décor, caméra, traits de pinceau et effets.
import { Figure, C } from './figure.js';

const TAU = Math.PI * 2;
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const MARGE = 60; // décor débordant, pour les pas de côté et les secousses

function toile(l, h, k) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(l * k); c.height = Math.ceil(h * k);
  const x = c.getContext('2d');
  x.scale(k, k);
  return [c, x];
}
function hasard(g) { return () => { g = (g * 16807) % 2147483647; return g / 2147483647; }; }

export class Rendu {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reinitialiser();
  }

  reinitialiser() {
    this.figure = new Figure();
    this.cam = { x: 0, v: 0, choc: 0 };
    this.traits = [];
    this.particules = [];
    this.mots = [];
    this.voile = 0; // bord vermillon quand on est touché
    this.eclair = 0;
    this.sabre = { a: 0, x: 0, y: 0, coup: 0 };
    this.fente = null;
    this.t = 0;
  }

  taille(l, h) {
    // Densité 2 : au-delà, la différence ne se voit pas et la fluidité en souffre.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(l * dpr); this.canvas.height = Math.round(h * dpr);
    this.ech = Math.min(h / 900, l / 400);
    this.k = this.ech * dpr;
    this.W = l / this.ech; this.H = h / this.ech;
    this.cx = this.W / 2; this.sol = this.H * 0.835;
    this.peindreDecor();
  }

  versMonde(x, y) { return [x / this.ech, y / this.ech]; }

  // ---- Décor peint une seule fois ----

  peindreDecor() {
    const { W, H, k, cx } = this, L = W + MARGE * 2, h = H + MARGE * 2;
    const [fond, x] = toile(L, h, k);
    x.translate(MARGE, MARGE);
    const eau = H * 0.66;
    let g = x.createLinearGradient(0, -MARGE, 0, eau);
    g.addColorStop(0, C.indigo); g.addColorStop(0.15, C.indigo); g.addColorStop(0.36, C.mer);
    g.addColorStop(0.62, C.brume); g.addColorStop(1, '#f2f1e6');
    x.fillStyle = g; x.fillRect(-MARGE, -MARGE, L, eau + MARGE + 2);
    const soleil = [cx + 34, this.sol - 505, 128];
    x.fillStyle = C.vermillon;
    x.beginPath(); x.arc(...soleil, 0, TAU); x.fill();
    // Montagne
    const mb = eau + 4, ms = H * 0.4, mx = cx - 128;
    x.beginPath(); x.moveTo(mx - 260, mb); x.quadraticCurveTo(mx - 80, mb - 60, mx - 22, ms); x.lineTo(mx - 6, ms + 5); x.lineTo(mx + 10, ms - 2); x.lineTo(mx + 24, ms + 3);
    x.quadraticCurveTo(mx + 90, mb - 60, mx + 300, mb); x.closePath();
    g = x.createLinearGradient(0, ms, 0, mb); g.addColorStop(0, C.mer); g.addColorStop(1, C.brume);
    x.fillStyle = g; x.fill();
    x.beginPath(); x.moveTo(mx - 22, ms); x.lineTo(mx - 6, ms + 5); x.lineTo(mx + 10, ms - 2); x.lineTo(mx + 24, ms + 3);
    x.lineTo(mx + 50, ms + 52); x.lineTo(mx + 34, ms + 42); x.lineTo(mx + 24, ms + 66); x.lineTo(mx + 8, ms + 40); x.lineTo(mx - 6, ms + 70); x.lineTo(mx - 20, ms + 44); x.lineTo(mx - 38, ms + 60); x.lineTo(mx - 46, ms + 46);
    x.closePath(); x.fillStyle = C.blanc; x.fill();
    // Collines
    const r = hasard(77);
    for (const [y, a, coul] of [[eau - 34, 26, '#a9c6c8'], [eau - 12, 18, '#7ba7b2']]) {
      x.beginPath(); x.moveTo(-MARGE, eau + 6);
      for (let i = -MARGE; i <= W + MARGE; i += 24) x.lineTo(i, y - a * Math.sin(i * 0.013 + a) - r() * 7);
      x.lineTo(W + MARGE, eau + 6); x.fillStyle = coul; x.fill();
    }
    // Eau
    g = x.createLinearGradient(0, eau, 0, H * 0.93);
    g.addColorStop(0, '#eef1ea'); g.addColorStop(0.32, '#9fc0c5'); g.addColorStop(0.62, C.mer); g.addColorStop(1, C.nuit);
    x.fillStyle = g; x.fillRect(-MARGE, eau, L, h);
    x.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const u = r(), y = eau + 8 + u * (H - eau), l = 14 + u * 60 + r() * 30, px = -MARGE + r() * L;
      x.globalAlpha = 0.28 * (1 - u * 0.75); x.strokeStyle = C.blanc; x.lineWidth = 1 + u * 1.6;
      x.beginPath(); x.moveTo(px, y); x.quadraticCurveTo(px + l / 2, y - 3 - u * 4, px + l, y); x.stroke();
    }
    x.globalAlpha = 1;
    // Torii
    const tx = W - 46, ty = eau + 26, tc = '#8f2f28';
    x.fillStyle = tc;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(tx + s * 33, ty); x.lineTo(tx + s * 27, ty - 112); x.lineTo(tx + s * 35, ty - 112); x.lineTo(tx + s * 42, ty); x.fill(); }
    x.fillRect(tx - 44, ty - 92, 88, 7);
    x.beginPath(); x.moveTo(tx - 62, ty - 128); x.quadraticCurveTo(tx, ty - 114, tx + 62, ty - 128); x.lineTo(tx + 56, ty - 110); x.quadraticCurveTo(tx, ty - 103, tx - 56, ty - 110); x.fill();
    x.fillStyle = C.encre; x.beginPath(); x.moveTo(tx - 64, ty - 133); x.quadraticCurveTo(tx, ty - 118, tx + 64, ty - 133); x.lineTo(tx + 62, ty - 126); x.quadraticCurveTo(tx, ty - 112, tx - 62, ty - 126); x.fill();
    x.globalAlpha = 0.25; x.fillStyle = tc; x.fillRect(tx - 40, ty + 2, 9, 34); x.fillRect(tx + 32, ty + 2, 9, 34); x.globalAlpha = 1;
    // Grain du bois dans le ciel
    x.globalAlpha = 0.05; x.strokeStyle = C.blanc; x.lineWidth = 1;
    for (let y = -MARGE; y < H * 0.4; y += 5 + r() * 5) { x.beginPath(); x.moveTo(-MARGE, y); x.bezierCurveTo(W * 0.3, y + r() * 9, W * 0.6, y - r() * 9, W + MARGE, y + r() * 5); x.stroke(); }
    x.globalAlpha = 1;
    this.fond = fond;

    // Pins au premier plan, en contre-jour
    const [pins, p] = toile(L, h, k);
    p.translate(MARGE, MARGE);
    p.fillStyle = C.nuit; p.strokeStyle = C.nuit; p.lineCap = 'round';
    p.lineWidth = 15; p.beginPath(); p.moveTo(-54, H * 0.5); p.quadraticCurveTo(-26, H * 0.32, -40, H * 0.13); p.stroke();
    p.lineWidth = 6; p.beginPath(); p.moveTo(-40, H * 0.27); p.quadraticCurveTo(-4, H * 0.25, 28, H * 0.215); p.moveTo(-40, H * 0.36); p.quadraticCurveTo(-16, H * 0.35, 4, H * 0.325); p.stroke();
    for (const [a, b, s] of [[26, H * 0.21, 1], [-10, H * 0.19, 1.15], [2, H * 0.322, 0.8], [-34, H * 0.13, 1.1]]) {
      p.beginPath();
      p.ellipse(a, b, 40 * s, 11 * s, -0.06, 0, TAU); p.ellipse(a - 16 * s, b - 9 * s, 24 * s, 9 * s, 0, 0, TAU); p.ellipse(a + 14 * s, b - 8 * s, 20 * s, 8 * s, 0, 0, TAU);
      p.fill();
    }
    this.pins = pins;

    // Bandes de brume, à la manière des nuages d'estampe
    this.bandes = [[330, 3], [430, 4], [380, 9]].map(([l, graine]) => {
      const q = hasard(graine * 991), n = 4, e = 19;
      const [c, b] = toile(l, n * e + 6, k);
      const dg = b.createLinearGradient(0, 0, 0, n * e);
      dg.addColorStop(0, 'rgba(255,255,255,.96)'); dg.addColorStop(1, 'rgba(223,233,228,.62)');
      b.fillStyle = dg;
      b.beginPath();
      for (let i = 0; i < n; i++) {
        const w = l * (0.5 + q() * 0.42), d = q() * (l - w);
        b.roundRect(d, i * e, w, e + 1, e / 2);
      }
      b.fill();
      return { c, l, h: n * e + 6 };
    });
    // Brume douce au pied de la robe
    const [nappe, n] = toile(L, 190, k);
    const ng = n.createLinearGradient(0, 0, 0, 190);
    ng.addColorStop(0, 'rgba(223,233,228,0)'); ng.addColorStop(0.45, 'rgba(223,233,228,.85)'); ng.addColorStop(1, 'rgba(223,233,228,0)');
    n.fillStyle = ng; n.fillRect(0, 0, L, 190);
    this.nappe = nappe;
    // Bord vermillon
    const [bord, v] = toile(W / 4, H / 4, k);
    const vg = v.createRadialGradient(W / 8, H / 8, W / 11, W / 8, H / 8, H / 6.4);
    vg.addColorStop(0, 'rgba(196,50,31,0)'); vg.addColorStop(1, 'rgba(196,50,31,.95)');
    v.fillStyle = vg; v.fillRect(0, 0, W / 4, H / 4);
    this.bord = bord;
  }

  // ---- Événements du duel ----

  mot(texte, couleur = C.blanc, y = 0.63) {
    this.mots = this.mots.filter((m) => m.y !== y);
    this.mots.push({ texte, couleur, y, v: 1 });
  }

  gerbe(x, y, n, genre, sens = [0, -1], force = 300) {
    for (let i = 0; i < n && this.particules.length < 110; i++) {
      const a = Math.atan2(sens[1], sens[0]) + (Math.random() - 0.5) * (genre === 'etincelle' ? 5 : 1.5), v = force * (0.3 + Math.random());
      this.particules.push({ genre, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 6, v: 1, d: 1.4 + Math.random() * 1.4 });
    }
  }

  brume(x, y, n, l) {
    for (let i = 0; i < n; i++) this.particules.push({ genre: 'brume', x: x + (Math.random() - 0.5) * l, y: y + (Math.random() - 0.5) * 420, vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 40, r: 34 + Math.random() * 46, v: 1, d: 1 + Math.random() * 0.7 });
  }

  // Trait du joueur ; genre décidé par la réponse du duel.
  trait(g, reponse) {
    const [x, y] = this.versMonde(g.x, g.y), l = Math.hypot(g.dx, g.dy), ux = g.dx / l, uy = g.dy / l;
    const fort = ['coupe', 'final', 'parade', 'parfaite', 'deviee', 'repetee'].includes(reponse);
    // Recentré vers elle, pour que la coupe porte même si le pouce reste bas.
    const mx = x * 0.35 + this.cx * 0.65 + ux * 20, my = y * 0.35 + (this.sol - 330) * 0.65 + uy * 20;
    const L = reponse === 'final' ? 330 : fort ? 185 : 120;
    this.traits.push({ x: mx, y: my, ux, uy, L, w: reponse === 'final' ? 20 : fort ? 13 : 6, touche: reponse === 'coupe' || reponse === 'final', fort, v: 1 });
    this.sabre.coup = 1; this.sabre.ux = ux; this.sabre.uy = uy;
    this.contact = [mx, my];
  }

  evenement(e, duel) {
    this.figure.evenement(e, duel);
    const cx = this.cx, cy = this.sol - 330, c = this.contact || [cx, cy];
    const choc = (n) => { this.cam.choc = Math.max(this.cam.choc, this.calme ? n * 0.2 : n); };
    switch (e.type) {
      case 'pas': this.cam.v += -e.cote * (this.calme ? 350 : 1150); break;
      case 'esquisse': this.brume(cx, cy, 12, 190); break;
      case 'metamorphose': this.brume(cx, cy, 24, 280); this.mot('La brume s’épaissit', C.blanc, 0.56); choc(10); break;
      case 'coupe': this.gerbe(c[0], c[1], 9, 'goutte', e.sens, 330); this.particules.push({ genre: 'brume', x: c[0], y: c[1], vx: e.sens[0] * 90, vy: e.sens[1] * 90, r: 26, v: 1, d: 2 }); choc(5); break;
      case 'repetee': this.gerbe(c[0], c[1], 6, 'etincelle'); this.mot('Change de sens'); break;
      case 'deviee': this.gerbe(c[0], c[1], 7, 'etincelle'); this.mot('Sa garde tient'); choc(3); break;
      case 'rate': this.mot({ tot: 'Trop tôt', sens: 'Mauvais sens', estoc: 'Un estoc s’esquive' }[e.cause], C.brume); break;
      case 'impact':
        if (e.reponse === 'parade') { this.gerbe(cx, cy + 20, 14, 'etincelle', undefined, 420); this.mot('Parade'); choc(8); }
        if (e.reponse === 'parfaite') { this.gerbe(cx, cy + 20, 26, 'etincelle', undefined, 620); this.mot('Parade parfaite'); choc(12); this.eclair = 0.28; }
        if (e.reponse === 'garde') { this.gerbe(cx, cy + 90, 8, 'etincelle'); choc(9); }
        if (e.reponse === 'esquive') this.mot('Esquive');
        if (e.reponse === 'esquiveFine') this.mot('Belle esquive');
        break;
      case 'rupture': this.mot('Rupture', C.blanc, 0.56); this.eclair = 0.35; break;
      case 'brisee': this.mot('Garde brisée', C.blanc, 0.68); choc(14); break;
      case 'blessure': this.voile = 1; choc(20); this.gerbe(cx, this.H * 0.8, 12, 'goutte', [0, -1], 420); break;
      case 'agonie': this.brume(cx, cy, 10, 240); break;
      case 'fin': this.mots = []; if (e.issue === 'victoire') { this.eclair = 0.8; this.gerbe(c[0], c[1], 40, 'goutte', e.sens, 640); this.brume(cx, cy, 16, 240); choc(16); } break;
    }
  }

  // ---- Image ----

  dessiner(duel, dt, { traces, reel = dt } = {}) {
    const { ctx, W, H, k, cx, sol } = this;
    this.t += dt;
    this.figure.avancer(duel, dt);
    const cam = this.cam;
    cam.v += (-cam.x * 95 - cam.v * 13) * dt; cam.x = borne(cam.x + cam.v * dt, -110, 110);
    cam.choc *= Math.exp(-dt * 9);
    const sx = Math.sin(this.t * 71) * cam.choc, sy = Math.cos(this.t * 83) * cam.choc * 0.7;
    const inc = -cam.x * 0.0005;

    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = C.nuit; ctx.fillRect(0, 0, W, H);
    const plan = (img, f) => ctx.drawImage(img, borne(cam.x * f + sx * 0.6, -MARGE, MARGE) - MARGE, sy * 0.6 - MARGE, W + MARGE * 2, H + MARGE * 2);
    plan(this.fond, 0.3);
    this.bande(0, W * 0.18 + cam.x * 0.35, H * 0.47, 0.11, 0.8);
    this.bande(1, W * 0.86 + cam.x * 0.4, H * 0.585, -0.09, 0.85);

    ctx.save();
    ctx.translate(cx + cam.x + sx, sol + sy);
    ctx.rotate(inc);
    this.figure.dessiner(ctx, duel);
    ctx.restore();

    ctx.drawImage(this.nappe, cam.x * 0.5 - MARGE, sol - 104 + sy, W + MARGE * 2, 190);
    this.bande(2, W * 0.2 + cam.x * 1.1, sol - 34, 0.13, 0.95);
    this.bande(1, W * 0.82 + cam.x * 1.2, sol - 4, -0.1, 0.9);
    if (duel.stade === 2) { this.bande(0, W * 0.78 + cam.x, sol - 122, 0.16, 0.8); this.bande(2, W * 0.12 + cam.x, sol - 176, -0.14, 0.7); }
    plan(this.pins, 0.9);

    if (traces) this.tracesEncre(duel);
    this.dessinerSabre(duel, dt);
    this.dessinerTraits(dt);
    this.dessinerParticules(dt);
    this.dessinerMots(dt);
    if (this.eclair > 0) {
      ctx.globalAlpha = this.calme ? this.eclair * 0.3 : this.eclair; ctx.fillStyle = C.blanc; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      this.eclair -= reel * 4;
    }
    if (this.voile > 0) { ctx.globalAlpha = this.voile; ctx.drawImage(this.bord, 0, 0, W, H); ctx.globalAlpha = 1; this.voile -= dt * 2.2; }
  }

  bande(i, x, y, vitesse, a) {
    const b = this.bandes[i];
    this.ctx.globalAlpha = a;
    this.ctx.drawImage(b.c, x + Math.sin(this.t * vitesse + i) * 34 - b.l / 2, y, b.l, b.h);
    this.ctx.globalAlpha = 1;
  }

  // Aide de la leçon : le trajet du coup, à l'encre pâle.
  tracesEncre(duel) {
    const c = duel.infos;
    if (!c || (duel.phase !== 'arme' && duel.phase !== 'frappe')) return;
    const { ctx, cx } = this, y = this.sol - 290;
    const a = duel.phase === 'arme' ? borne(duel.progression * 1.6 - 0.5) * 0.55 : 0.95;
    ctx.save();
    ctx.globalAlpha = a; ctx.fillStyle = C.blanc; ctx.strokeStyle = C.indigo; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    const fleche = (x, yy, ang, L) => {
      ctx.save(); ctx.translate(x, yy); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-L, -2); ctx.quadraticCurveTo(0, -11, L - 34, -9); ctx.lineTo(L - 40, -28); ctx.lineTo(L, 0); ctx.lineTo(L - 40, 28); ctx.lineTo(L - 34, 9); ctx.quadraticCurveTo(0, 11, -L, 2); ctx.closePath();
      ctx.stroke(); ctx.fill(); ctx.restore();
    };
    if (c.estoc) { fleche(cx - 125, y, Math.PI, 52); fleche(cx + 125, y, 0, 52); } else fleche(cx, y, Math.atan2(c.sens[1], c.sens[0]), 130);
    ctx.restore();
  }

  dessinerSabre(duel, dt) {
    const { ctx, W, H } = this, s = this.sabre;
    s.coup = Math.max(0, s.coup - dt * 4.2);
    s.garde = (s.garde || 0) + ((duel.enGarde && !duel.issue ? 1 : 0) - (s.garde || 0)) * (1 - Math.exp(-dt * 26));
    const bal = Math.sin(this.t * 1.7) * 4, g = s.garde;
    let x = W * 0.86 + this.cam.x * 0.25, y = H * 0.9 + bal, a = -1.98;
    x += (W * 0.97 - x) * g; y += (H * 0.735 - y) * g; a += (-3.0 - a) * g;
    if (s.coup > 0) { // accompagne le trait, puis revient
      const u = 1 - s.coup, e = Math.sin(Math.min(1, u * 2.4) * Math.PI / 2) * (1 - u) ** 0.8 * 1.5;
      x += s.ux * 70 * e - 40 * e; y += s.uy * 60 * e - 70 * e; a += s.ux * 0.75 * e;
    }
    const L = 250;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    // Lame, tranchant vers le haut
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(L * 0.6, -13, L, 9); ctx.quadraticCurveTo(L * 0.55, 7, 0, 9); ctx.closePath();
    ctx.lineWidth = 3; ctx.strokeStyle = C.encre; ctx.stroke(); ctx.fillStyle = C.blanc; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 4); ctx.quadraticCurveTo(L * 0.6, 0, L - 10, 7.5); ctx.lineWidth = 2; ctx.strokeStyle = C.mer; ctx.stroke();
    ctx.fillStyle = C.encre; ctx.beginPath(); ctx.ellipse(-4, 0, 7, 24, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = C.vermillon; ctx.beginPath(); ctx.roundRect(-118, -10, 108, 20, 6); ctx.fill();
    ctx.fillStyle = C.encre; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-108 + i * 17, -10); ctx.lineTo(-100 + i * 17, 0); ctx.lineTo(-108 + i * 17, 10); ctx.lineTo(-114 + i * 17, 0); ctx.fill(); }
    ctx.restore();
  }

  dessinerTraits(dt) {
    const { ctx } = this;
    for (const t of this.traits) {
      const age = 1 - t.v, long = Math.min(1, age * 7), w = t.w * Math.min(1, t.v * 1.6);
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(Math.atan2(t.uy, t.ux));
      const forme = (e) => { const a = -t.L, b = -t.L + 2 * t.L * long; ctx.beginPath(); ctx.moveTo(a, 0); ctx.quadraticCurveTo((a + b) / 2 + 30, -w - e, b, 0); ctx.quadraticCurveTo((a + b) / 2 + 30, w * 0.7 + e, a, 0); ctx.fill(); };
      ctx.globalAlpha = t.fort ? Math.min(1, t.v * 2.2) : t.v * 0.5;
      if (t.fort) { ctx.fillStyle = t.touche ? C.vermillon : C.indigo; forme(6); }
      ctx.fillStyle = C.blanc; forme(0);
      ctx.restore();
      t.v -= dt * (t.w > 15 ? 1.4 : 3.6);
    }
    this.traits = this.traits.filter((t) => t.v > 0);
  }

  dessinerParticules(dt) {
    const { ctx } = this;
    for (const p of this.particules) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.v -= p.d * dt;
      if (p.v <= 0) continue;
      if (p.genre === 'brume') {
        ctx.globalAlpha = Math.min(1, p.v * 1.5) * 0.85; ctx.fillStyle = p.r > 55 ? C.brume : C.blanc;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * (1.9 - p.v * 0.7), p.r * (1 - p.v * 0.35), 0, 0, TAU); ctx.fill();
      } else if (p.genre === 'goutte') {
        p.vy += 900 * dt; ctx.globalAlpha = 1; ctx.fillStyle = C.vermillon;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * p.v * 1.4, p.r * p.v * 0.8, Math.atan2(p.vy, p.vx), 0, TAU); ctx.fill();
      } else {
        ctx.globalAlpha = p.v; ctx.strokeStyle = p.r > 6 ? C.vermillon : C.blanc; ctx.lineWidth = p.r * 0.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    this.particules = this.particules.filter((p) => p.v > 0);
  }

  dessinerMots(dt) {
    const { ctx } = this;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const m of this.mots) {
      const e = 1 + Math.max(0, m.v - 0.85) * 1.6;
      ctx.save(); ctx.translate(this.cx, this.H * m.y); ctx.scale(e, e);
      ctx.globalAlpha = Math.min(1, m.v * 2.5);
      ctx.font = '800 34px "Shippori Mincho", serif';
      ctx.lineWidth = 8; ctx.strokeStyle = C.indigo; ctx.strokeText(m.texte, 0, 0);
      ctx.fillStyle = m.couleur; ctx.fillText(m.texte, 0, 0);
      ctx.restore();
      m.v -= dt * 1.15;
    }
    this.mots = this.mots.filter((m) => m.v > 0);
    ctx.globalAlpha = 1;
  }
}
