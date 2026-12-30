import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { Duel, REGLES as R } from '../js/duel.js';
import { DAME, COUPS, LECON } from '../js/dame.js';

const PAS = 1000 / 120;
function alea(g) { return () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 2 ** 32; }; }
const adv = (chaine) => ({ ...DAME, ouverture: [], phase1: [chaine, chaine, chaine, chaine] });
function jusqua(d, cond, max = 60000) {
  const t0 = d.t;
  while (!cond(d)) { d.avancer(PAS); assert.ok(d.t - t0 < max, 'délai dépassé en ' + d.phase); }
}
const avantImpact = (ms) => (d) => d.phase === 'frappe' && d.impact - d.t <= ms;
const evt = (d, type) => d.prendreEvenements().find((e) => e.type === type);

for (const [nom, c] of Object.entries(COUPS)) {
  test(`${nom} : parade dans le sens du coup`, () => {
    const d = new Duel(adv([nom]), { rng: alea(1) });
    jusqua(d, avantImpact(150));
    const r = d.glisser(...(c.sens || [1, 0]));
    if (c.estoc) return assert.equal(r, 'estoc');
    assert.equal(r, 'parade');
    jusqua(d, (x) => x.phase === 'ouverture');
    assert.equal(d.vie, R.vie);
  });
  test(`${nom} : esquive`, () => {
    const d = new Duel(adv([nom]), { rng: alea(1) });
    jusqua(d, avantImpact(250));
    d.esquiver(1);
    jusqua(d, (x) => x.phase !== 'frappe');
    assert.equal(d.vie < R.vie, !!c.large);
  });
  test(`${nom} : garde`, () => {
    const d = new Duel(adv([nom]), { rng: alea(1) });
    d.leverGarde(true);
    jusqua(d, (x) => x.stats.gardes + x.stats.touches > 0);
    assert.equal(d.vie, c.lourd ? R.vie - 1 : R.vie);
    assert.equal(d.garde, c.lourd ? 0 : c.estoc ? R.garde - 2 : R.garde - 1);
  });
}

test('sens inverse, trop tôt et parade tardive', () => {
  let d = new Duel(adv(['balaiD']), { rng: alea(2) });
  jusqua(d, avantImpact(100));
  assert.equal(d.glisser(-1, 0), 'sens');
  d = new Duel(adv(['balaiD']), { rng: alea(2) });
  jusqua(d, avantImpact(400));
  assert.equal(d.glisser(1, 0), 'tot');
  d = new Duel(adv(['balaiD']), { rng: alea(2) });
  jusqua(d, avantImpact(-40));
  assert.equal(d.glisser(1, 0), 'parfaite');
});

test('trois parades parfaites la déséquilibrent', () => {
  const d = new Duel(adv(['tailleG', 'tailleD', 'balaiG', 'balaiD']), { rng: alea(3) });
  for (let i = 0; i < 3; i++) {
    jusqua(d, avantImpact(40));
    assert.equal(d.glisser(...d.infos.sens), 'parfaite');
    jusqua(d, (x) => x.phase !== 'frappe');
  }
  assert.ok(evt(d, 'rupture'));
  assert.equal(d.phase, 'ouverture');
});

test('répéter la même coupe ne blesse pas', () => {
  const d = new Duel(adv(['tailleG']), { rng: alea(4) });
  jusqua(d, avantImpact(40)); d.glisser(-1, 1);
  jusqua(d, (x) => x.phase === 'ouverture');
  assert.equal(d.glisser(1, 0), 'coupe');
  for (let i = 0; i < 30; i++) d.avancer(PAS);
  assert.equal(d.glisser(1, 0), 'repetee');
  assert.equal(d.pv, DAME.pv - 1);
});

test('la leçon se termine et ne blesse pas', () => {
  const d = new Duel(DAME, { rng: alea(5), lecon: true });
  let n = 0;
  while (!d.issue && d.t < 300000) {
    d.avancer(PAS);
    const but = LECON[Math.min(d.lecon.etape, LECON.length - 1)].but;
    d.leverGarde(but === 'garde');
    if (avantImpact(80)(d) && !d.paree) {
      if (d.infos.estoc) d.esquiver(1); else if (but !== 'garde') d.glisser(...d.infos.sens);
    }
    if (d.phase === 'ouverture') d.glisser(...(n++ % 2 ? [1, 0] : [-1, 0]));
  }
  assert.equal(d.issue, 'lecon');
});

// Des joueurs simulés vérifient que lire l'adversaire paie, et que s'agiter ne paie pas.
function simuler(graine, jouer) {
  const rng = alea(graine);
  const d = new Duel(DAME, { rng });
  const m = { rng };
  while (!d.issue && d.t < 600000) { d.avancer(PAS); jouer(d, m); }
  return d;
}
const taux = (f, n = 200) => {
  let v = 0, t = 0;
  for (let i = 0; i < n; i++) { const d = simuler(i * 7919 + 1, f); if (d.issue === 'victoire') v++; t += d.t; }
  return { victoires: v / n, duree: t / n / 1000 };
};
const lecteur = (erreur, gigue) => (d, m) => {
  if (d.phase === 'agonie') return d.glisser(1, 0);
  if (d.phase === 'ouverture') {
    if (d.t >= (m.c || 0)) { m.c = d.t + 230 + m.rng() * 90; m.k = !m.k; d.glisser(m.k ? 1 : -1, 0.3); }
    return;
  }
  if (d.phase !== 'frappe') return;
  if (m.vu !== d.impact) { m.vu = d.impact; m.fait = false; m.quand = 60 + (m.rng() - 0.5) * gigue; m.faux = m.rng() < erreur; }
  if (m.fait || d.impact - d.t > m.quand) return;
  m.fait = true;
  if (m.faux) return;
  if (d.infos.estoc) d.esquiver(1); else d.glisser(...d.infos.sens);
};
test('équilibre : la lecture gagne, l’agitation perd', () => {
  const r = {
    maitre: taux(lecteur(0.02, 120)),
    attentif: taux(lecteur(0.12, 240)),
    debutant: taux(lecteur(0.35, 340)),
    agite: taux((d, m) => { if (d.t >= (m.c || 0)) { m.c = d.t + 180; const a = m.rng() * 7; d.glisser(Math.cos(a), Math.sin(a)); } }),
    esquiveur: taux((d, m) => { d.esquiver(1); if (d.phase === 'ouverture' || d.phase === 'agonie') { m.k = !m.k; d.glisser(m.k ? 1 : -1, 0); } }),
    tortue: taux((d, m) => { d.leverGarde(d.phase !== 'ouverture'); if (d.phase === 'ouverture' || d.phase === 'agonie') { if (d.t >= (m.c || 0)) { m.c = d.t + 250; m.k = !m.k; d.glisser(m.k ? 1 : -1, 0); } } }),
  };
  console.log(JSON.stringify(r));
  assert.ok(r.maitre.victoires > 0.95);
  assert.ok(r.attentif.victoires > 0.4);
  assert.ok(r.debutant.victoires < 0.3);
  assert.ok(r.agite.victoires < 0.03);
  assert.ok(r.esquiveur.victoires < 0.1);
  assert.ok(r.tortue.victoires < 0.15);
});

test('hors ligne : tous les fichiers du jeu sont dans la liste', () => {
  const racine = new URL('../', import.meta.url);
  const sw = readFileSync(new URL('sw.js', racine), 'utf8');
  const page = readFileSync(new URL('js/version.js', racine), 'utf8');
  assert.equal(sw.match(/VERSION = '([^']+)'/)[1], page.match(/VERSION = '([^']+)'/)[1]);
  const liste = [...sw.match(/FICHIERS = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const f of liste) if (f !== './') assert.ok(existsSync(new URL(f, racine)), f);
  for (const dir of ['js', 'css', 'icones']) for (const f of readdirSync(new URL(dir + '/', racine))) assert.ok(liste.includes(`${dir}/${f}`), `${dir}/${f} absent de sw.js`);
});
