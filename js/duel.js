// Règles du duel. Aucun affichage ici : le module reçoit des gestes, avance dans
// le temps et émet des événements. Il peut donc être testé sans navigateur.
import { COUPS, LECON } from './dame.js';

export const REGLES = {
  vie: 6,
  garde: 4,
  regenGarde: 2200, // ms pour retrouver un cran, garde baissée
  paradeAvant: 230, // la parade compte à partir de ce délai avant l'impact
  paradeApres: 70, // et reste acceptée juste après
  parfaite: 95,
  tolerance: Math.cos((52 * Math.PI) / 180),
  contact: 80, // une parade anticipée fait se toucher les lames à ce moment
  verrou: 230, // après un geste raté
  esquiveInvul: 360,
  esquiveTotal: 640,
  esquiveFine: 170,
  coupeDelai: 180,
  memeSens: Math.cos((40 * Math.PI) / 180),
  // Durée de l'ouverture selon la réponse au dernier coup de l'enchaînement.
  ouvertures: { parfaite: 1650, parade: 1350, esquiveFine: 1450, esquive: 1150, garde: 600, touche: 0 },
  rupture: 3, // nombre de parades parfaites qui la déséquilibrent
  ouvertureRupture: 2200,
};

const R = REGLES;
const unit = ([x, y]) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

export class Duel {
  constructor(adversaire, { rng = Math.random, tempo = 1, lecon = false } = {}) {
    this.adv = adversaire;
    this.rng = rng;
    this.tempo = lecon ? 1.3 : tempo;
    this.lecon = lecon ? { etape: 0, compte: 0 } : null;
    this.t = 0;
    this.pv = adversaire.pv;
    this.vie = R.vie;
    this.garde = R.garde;
    this.gardeLevee = false;
    this.gardeBloquee = 0; // impossible de lever la garde avant cet instant
    this.esquive = null;
    this.verrou = 0;
    this.stade = 1;
    this.rupture = 0;
    this.coup = null; // clé dans COUPS
    this.feinteDe = null;
    this.chaine = [];
    this.rang = 0;
    this.numero = 0; // enchaînements joués
    this.recents = [];
    this.impact = 0;
    this.paree = null;
    this.derniereCoupe = null;
    this.coupeA = -1e9;
    this.provocations = 0;
    this.issue = null;
    this.derniereTouche = null;
    this.stats = { parades: 0, parfaites: 0, esquives: 0, gardes: 0, touches: 0, coupes: 0 };
    this.evenements = [];
    this.aller('entree', 1500);
  }

  emettre(type, d = {}) { this.evenements.push({ type, ...d }); }
  prendreEvenements() { const e = this.evenements; this.evenements = []; return e; }

  aller(phase, duree) {
    this.phase = phase;
    this.debut = this.t;
    this.fin = this.t + duree;
  }

  get progression() {
    const d = this.fin - this.debut;
    return d > 0 && Number.isFinite(d) ? Math.min(1, (this.t - this.debut) / d) : 1;
  }

  get infos() { return this.coup ? COUPS[this.coup] : null; }
  get enGarde() { return this.gardeLevee && this.garde >= 1 && this.t >= this.gardeBloquee; }

  // ---- Gestes ----

  leverGarde(oui) {
    if (this.gardeLevee === oui) return;
    this.gardeLevee = oui;
    this.emettre('levee', { oui });
  }

  esquiver(cote) {
    if (this.issue || this.phase === 'agonie') return false;
    if (this.esquive && this.t < this.esquive.t + R.esquiveTotal) return false;
    this.esquive = { cote, t: this.t };
    this.emettre('pas', { cote });
    return true;
  }

  glisser(dx, dy) {
    const sens = unit([dx, dy]);
    if (this.issue || this.t < this.verrou) return 'ignore';
    if (this.phase === 'agonie') { this.terminer('victoire', sens); return 'final'; }
    // Frapper oblige à baisser la garde un instant : pas de parade sans risque.
    this.gardeBloquee = Math.max(this.gardeBloquee, this.t + 300);

    if (this.phase === 'ouverture') return this.couper(sens);
    if (this.phase === 'frappe') return this.parer(sens);
    if (this.phase === 'garde') {
      this.verrou = this.t + R.verrou;
      this.emettre('deviee', { sens });
      if (++this.provocations >= 2) {
        this.provocations = 0;
        this.lancer([this.rng() < 0.5 ? 'tailleG' : 'tailleD'], 0.6);
      }
      return 'deviee';
    }
    if (this.phase === 'arme' || this.phase === 'feinte') {
      this.verrou = this.t + R.verrou;
      this.emettre('rate', { cause: 'tot', sens });
      return 'tot';
    }
    return 'ignore';
  }

  parer(sens) {
    if (this.paree) return 'ignore';
    const c = this.infos;
    const avance = this.impact - this.t;
    let cause = null;
    if (c.estoc) cause = 'estoc';
    else if (avance > R.paradeAvant) cause = 'tot';
    else if (dot(sens, c.sens) < R.tolerance) cause = 'sens';
    if (cause) {
      this.verrou = this.t + R.verrou;
      this.emettre('rate', { cause, sens });
      return cause;
    }
    this.paree = { parfaite: Math.abs(avance) <= R.parfaite, a: Math.max(this.t, this.impact - R.contact) };
    return this.paree.parfaite ? 'parfaite' : 'parade';
  }

  couper(sens) {
    if (this.t < this.coupeA + R.coupeDelai) return 'ignore';
    this.coupeA = this.t;
    if (this.derniereCoupe && dot(sens, this.derniereCoupe) > R.memeSens) {
      this.fin -= 260;
      this.emettre('repetee', { sens });
      return 'repetee';
    }
    this.derniereCoupe = sens;
    this.stats.coupes++;
    const plancher = this.lecon ? 1 : this.stade === 1 ? this.adv.seuil : 0;
    this.pv = Math.max(plancher, this.pv - 1);
    this.emettre('coupe', { sens });
    this.progresser('coupe');
    if (!this.lecon && this.stade === 1 && this.pv === this.adv.seuil) {
      this.stade = 2;
      this.rupture = 0;
      this.coup = null;
      this.aller('metamorphose', 2100);
      this.emettre('metamorphose');
    } else if (this.pv === 0) {
      this.coup = null;
      this.aller('agonie', Infinity);
      this.emettre('agonie');
    }
    return 'coupe';
  }

  // ---- Leçon ----

  progresser(but) {
    const l = this.lecon;
    if (!l || l.etape >= LECON.length || LECON[l.etape].but !== but) return;
    l.compte = Math.min(l.compte + 1, LECON[l.etape].fois);
    this.emettre('lecon');
  }

  // ---- Déroulement ----

  avancer(dt) {
    if (this.issue) return;
    this.t += dt;
    if (!this.gardeLevee && this.garde < R.garde) this.garde = Math.min(R.garde, this.garde + dt / R.regenGarde);

    if (this.phase === 'frappe') return this.suivreFrappe();
    if (this.t < this.fin) return;
    switch (this.phase) {
      case 'entree': case 'metamorphose': this.respirer(); break;
      case 'garde': this.lancer(this.choisir()); break;
      case 'feinte':
        this.coup = this.feinteDe;
        this.feinteDe = null;
        this.aller('arme', COUPS[this.coup].arme * 0.6 * this.tempo);
        this.emettre('esquisse');
        break;
      case 'arme': {
        const c = this.infos;
        this.aller('frappe', c.frappe * this.tempo * (this.stade === 2 ? 0.9 : 1));
        this.impact = this.fin;
        this.paree = null;
        this.emettre('eclat', { lourd: !!c.lourd, estoc: !!c.estoc });
        break;
      }
      case 'suite': this.armer(); break;
      case 'ouverture': this.emettre('referme'); this.respirer(); break;
    }
  }

  respirer() {
    this.coup = null;
    this.provocations = 0;
    const base = this.stade === 2 ? 450 : 650;
    this.aller('garde', (base + this.rng() * 600) * this.tempo);
  }

  choisir() {
    if (this.lecon) {
      const l = this.lecon;
      if (l.compte >= LECON[l.etape].fois) {
        l.etape++;
        l.compte = 0;
        if (l.etape >= LECON.length) { this.terminer('lecon'); return null; }
        this.emettre('lecon');
      }
      return LECON[l.etape].chaine;
    }
    const n = this.numero++;
    if (n < this.adv.ouverture.length && this.stade === 1) return this.adv.ouverture[n];
    const liste = this.stade === 2 ? this.adv.phase2 : this.adv.phase1;
    const libres = liste.filter((c) => !this.recents.includes(c));
    const c = libres[Math.floor(this.rng() * libres.length)];
    this.recents = [c, ...this.recents].slice(0, 3);
    return c;
  }

  lancer(chaine, hate = 1) {
    if (!chaine) return;
    this.chaine = chaine.map((c) => (typeof c === 'string' ? { coup: c } : c));
    this.rang = 0;
    this.armer(hate);
  }

  armer(hate = 1) {
    const m = this.chaine[this.rang];
    const facteur = this.tempo * (m.attente || 1) * (this.rang ? 0.68 : 1) * hate;
    if (m.feinte) {
      this.coup = m.feinte;
      this.feinteDe = m.coup;
      this.aller('feinte', COUPS[m.feinte].arme * 0.85 * this.tempo);
    } else {
      this.coup = m.coup;
      this.aller('arme', COUPS[m.coup].arme * facteur);
    }
    this.emettre('arme', { coup: this.coup });
  }

  suivreFrappe() {
    if (this.paree) {
      if (this.t >= this.paree.a) this.resoudre(this.paree.parfaite ? 'parfaite' : 'parade');
      return;
    }
    if (this.t < this.impact) return;
    const c = this.infos;
    if (this.esquive && !c.large) {
      const age = this.impact - this.esquive.t;
      if (age >= 0 && age <= R.esquiveInvul) return this.resoudre(age <= R.esquiveFine ? 'esquiveFine' : 'esquive');
    }
    if (this.enGarde) return this.resoudre('garde');
    if (this.t >= this.impact + R.paradeApres) this.resoudre('touche');
  }

  resoudre(reponse) {
    const c = this.infos;
    const s = this.stats;
    this.paree = null;
    this.emettre('impact', { reponse, coup: this.coup });

    if (reponse === 'parade' || reponse === 'parfaite') {
      s.parades++;
      this.progresser('parade');
      if (c.lourd) this.progresser('lourd');
      if (reponse === 'parfaite') {
        s.parfaites++;
        if (++this.rupture >= R.rupture) {
          this.rupture = 0;
          this.emettre('rupture');
          return this.ouvrir(R.ouvertureRupture);
        }
      }
    } else if (reponse === 'esquive' || reponse === 'esquiveFine') {
      s.esquives++;
      this.progresser('esquive');
      if (c.lourd) this.progresser('lourd');
    } else if (reponse === 'garde') {
      if (c.lourd) {
        this.briserGarde();
        this.blesser(1);
      } else {
        s.gardes++;
        this.garde -= c.estoc ? 2 : 1;
        this.progresser('garde');
        if (this.garde < 1) this.briserGarde();
      }
    } else {
      this.blesser(c.lourd ? 2 : 1);
    }
    if (this.issue) return;

    if (++this.rang < this.chaine.length) return this.aller('suite', 170 * this.tempo);
    const duree = c.lourd && reponse === 'garde' ? 0 : R.ouvertures[reponse];
    if (duree) this.ouvrir(duree);
    else this.respirer();
  }

  ouvrir(duree) {
    this.coup = null;
    this.derniereCoupe = null;
    this.verrou = 0;
    this.aller('ouverture', duree * (this.lecon ? 1.4 : 1));
    this.emettre('ouverture', { duree });
  }

  briserGarde() {
    this.garde = 0;
    this.gardeBloquee = this.t + 1000;
    this.emettre('brisee');
  }

  blesser(n) {
    this.stats.touches++;
    this.derniereTouche = this.coup;
    if (!this.lecon) this.vie = Math.max(0, this.vie - n);
    this.emettre('blessure', { n, coup: this.coup });
    if (this.vie === 0) this.terminer('defaite');
  }

  terminer(issue, sens) {
    this.issue = issue;
    this.phase = 'fini';
    this.debut = this.t;
    this.fin = this.t;
    this.emettre('fin', { issue, sens });
  }
}
