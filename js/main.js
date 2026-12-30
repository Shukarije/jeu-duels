import { Duel, REGLES } from './duel.js';
import { DAME, LECON } from './dame.js';
import { Rendu } from './rendu.js';
import { Son } from './son.js';
import { ecouterGestes } from './gestes.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const jeu = $('jeu'), scene = $('scene');

// ---- Sauvegarde ----
const CLE = 'jeu-duels';
const save = { v: 1, lecon: false, victoires: 0, defaites: 0, son: true, tempo: 1, traces: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(CLE)) || {}); } catch { /* sauvegarde absente ou illisible */ }
const enregistrer = () => { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* stockage refusé */ } };

const TEMPOS = [[1.2, 'Lent'], [1, 'Normal'], [0.86, 'Vif']];
const PAS = 1000 / 120;

const son = new Son();
son.regler(save.son);
const rendu = new Rendu(scene);

let ecran = 'menu';
let duel = figurant();
let modeLecon = false;
let gel = 0; // arrêt sur image, ms
let ralenti = 0; // ms restantes au ralenti
let finA = 0; // délai avant l'écran de fin
let reste = 0;
let prochainKoto = 3000;
let majEnAttente = false;

// Au menu, elle attend sans attaquer.
function figurant() {
  const d = new Duel(DAME);
  d.aller('garde', Infinity);
  return d;
}

function montrer(nom) { ecran = nom; jeu.dataset.ecran = nom; }

// ---- Affichage tête haute, mis à jour seulement quand une valeur change ----
$('vie').innerHTML = '<b></b>'.repeat(REGLES.vie);
const vu = {};
function siChange(cle, v, f) { if (vu[cle] !== v) { vu[cle] = v; f(v); } }
function majHud() {
  siChange('pv', duel.pv, (v) => { $('pv').firstElementChild.style.transform = `scaleX(${v / DAME.pv})`; });
  siChange('vie', duel.vie, (v) => [...$('vie').children].forEach((b, i) => b.classList.toggle('vide', i >= v)));
  siChange('garde', Math.round(duel.garde * 20) / 20, (v) => [...$('garde').children].forEach((b, i) => b.style.setProperty('--n', `${Math.max(0, Math.min(1, v - i)) * 100}%`)));
  siChange('brisee', duel.garde < 1, (v) => jeu.classList.toggle('brisee', v));
  siChange('rupture', duel.rupture, (v) => [...$('rupture').children].forEach((b, i) => b.classList.toggle('plein', i < v)));
  siChange('furie', duel.stade === 2, (v) => jeu.classList.toggle('furie', v));
  if (duel.lecon && duel.lecon.etape < LECON.length) {
    const l = LECON[duel.lecon.etape];
    siChange('consigne', l.texte, (v) => { $('consigne-texte').textContent = v; });
    siChange('compte', `${duel.lecon.compte} / ${l.fois}`, (v) => { $('consigne-compte').textContent = v; });
  }
}

// ---- Déroulement ----
function commencer(lecon) {
  son.reveiller();
  modeLecon = lecon;
  duel = new Duel(DAME, { tempo: save.tempo, lecon });
  gestes.vider();
  rendu.reinitialiser();
  jeu.classList.toggle('lecon', lecon);
  gel = ralenti = finA = reste = 0;
  relacher();
  montrer('duel');
  son.jouer('tambour');
}

function retourMenu() {
  if (majEnAttente) return location.reload();
  duel = figurant();
  rendu.reinitialiser();
  majMenu();
  montrer('menu');
}

function pause() { if (ecran === 'duel' && !duel.issue) { relacher(); montrer('pause'); } }

const CONSEILS = {
  estoc: 'Un estoc t’a eu. Quand la pointe te vise, esquive à l’éclat.',
  balaiG: 'Un balayage t’a eu. Il est trop large pour l’esquive : pare ou lève la garde.',
  lourd: 'La lame rouge t’a eu. Elle brise la garde : esquive, ou pare de haut en bas.',
  defaut: 'Attends l’éclat de la lame, puis glisse dans le sens du coup.',
};
CONSEILS.balaiD = CONSEILS.balaiG;

function montrerFin() {
  const s = duel.stats, gagne = duel.issue === 'victoire';
  const lecon = duel.issue === 'lecon';
  $('fin-signe').textContent = lecon ? '決闘' : gagne ? '勝' : '敗';
  $('fin-titre').textContent = lecon ? 'Tu connais les gestes' : gagne ? 'La brume se lève' : 'La brume se referme';
  $('fin-texte').textContent = lecon
    ? 'À mi-duel, elle se met à feinter : sans éclat, le coup n’est pas vrai.'
    : gagne ? 'Elle plie le genou et s’incline.' : CONSEILS[duel.derniereTouche] || CONSEILS.defaut;
  const lignes = lecon ? [] : [['Durée', `${Math.round(duel.t / 1000)} s`], ['Parades', s.parades], ['dont parfaites', s.parfaites], ['Esquives', s.esquives], ['Coups reçus', s.touches]];
  $('fin-stats').replaceChildren(...lignes.flatMap(([a, b]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = a; dd.textContent = b;
    return [dt, dd];
  }));
  $('b-encore').textContent = lecon ? 'Combattre' : 'Recommencer';
  montrer('fin');
}

const SONS = {
  arme: 'arme', esquisse: 'brume', metamorphose: 'brume', coupe: 'coupe', repetee: 'deviee', deviee: 'deviee',
  pas: 'pas', blessure: 'blessure', brisee: 'brisee', rupture: 'rupture', agonie: 'tambour',
};

function traiter(e) {
  rendu.evenement(e, duel);
  if (SONS[e.type]) son.jouer(SONS[e.type]);
  switch (e.type) {
    case 'eclat': son.jouer(e.lourd ? 'eclat-lourd' : e.estoc ? 'eclat-estoc' : 'eclat'); break;
    case 'metamorphose': son.jouer('masque'); gel = 160; break;
    case 'impact':
      son.jouer(e.reponse.startsWith('esquive') ? 'lame' : e.reponse === 'touche' ? 'lame' : e.reponse);
      gel = Math.max(gel, { parade: 70, parfaite: 130, garde: 50 }[e.reponse] || 0);
      break;
    case 'coupe': gel = Math.max(gel, 38); break;
    case 'rupture': ralenti = 350; break;
    case 'blessure': gel = 110; break;
    case 'agonie': ralenti = 500; rendu.mot('Achève le duel', '#ffffff', 0.56); break;
    case 'fin':
      if (e.issue === 'victoire') { son.jouer('final'); gel = 220; ralenti = 1500; finA = 2400; save.victoires++; }
      else if (e.issue === 'defaite') { ralenti = 900; finA = 1300; save.defaites++; }
      else { finA = 500; save.lecon = true; }
      enregistrer();
      break;
  }
}

let avant = 0;
function image(maintenant) {
  requestAnimationFrame(image);
  let dt = Math.min(50, maintenant - avant);
  avant = maintenant;
  if (ecran === 'pause') return; // rien ne bouge : inutile de redessiner
  const reel = dt;
  let visuel = dt;
  if (ecran === 'duel') {
    if (gel > 0) { gel -= dt; dt = 0; visuel *= 0.12; }
    else if (ralenti > 0) { ralenti -= dt; dt *= 0.3; visuel = dt; }
    if (duel.issue) {
      duel.t += dt; // l'animation de chute continue
      finA -= visuel === dt && ralenti > 0 ? dt / 0.3 : visuel;
      if (finA <= 0) montrerFin();
    } else {
      reste += dt;
      while (reste >= PAS && !duel.issue) { duel.avancer(PAS); reste -= PAS; }
    }
    for (const e of duel.prendreEvenements()) traiter(e);
    majHud();
  } else duel.t += dt;
  prochainKoto -= dt;
  if (prochainKoto < 0) { son.koto(); prochainKoto = 1800 + Math.random() * 3200; }
  rendu.dessiner(duel, visuel / 1000, { traces: ecran === 'duel' && (modeLecon || save.traces), reel: reel / 1000 });
}

// ---- Commandes ----
const gestes = ecouterGestes(scene, (g) => {
  if (ecran !== 'duel' || duel.issue) return;
  const r = duel.glisser(g.dx, g.dy);
  rendu.trait(g, r);
  son.jouer('trait');
});

function touche(id, bas, haut) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (ecran !== 'duel') return;
    try { b.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
    b.classList.add('appui');
    bas();
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('appui'); haut?.(); });
}
touche('b-gauche', () => duel.esquiver(-1));
touche('b-droite', () => duel.esquiver(1));
touche('b-garde', () => duel.leverGarde(true), () => duel.leverGarde(false));
function relacher() { duel.leverGarde(false); document.querySelectorAll('.appui').forEach((b) => b.classList.remove('appui')); }

function majMenu() {
  const texte = (id, nom, v) => { const b = document.createElement('b'); b.textContent = v; $(id).replaceChildren(nom, b); };
  texte('r-son', 'Son', save.son ? 'Oui' : 'Non');
  texte('r-tempo', 'Rythme', (TEMPOS.find(([t]) => t === save.tempo) || TEMPOS[1])[1]);
  texte('r-traces', 'Aide visuelle', save.traces ? 'Oui' : 'Non');
  // Tant que la leçon n'est pas faite, c'est elle que l'on met en avant.
  $('b-lecon').classList.toggle('principal', !save.lecon);
  $('b-duel').classList.toggle('principal', save.lecon);
  const n = save.victoires + save.defaites;
  $('version').textContent = (n ? `${save.victoires} victoire${save.victoires > 1 ? 's' : ''} en ${n} duel${n > 1 ? 's' : ''} · ` : '') + `version ${VERSION}`;
}
const installe = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
$('installer').hidden = installe || !/iPhone|iPad/.test(navigator.userAgent);

const clic = (id, f) => $(id).addEventListener('click', f);
clic('b-duel', () => commencer(false));
clic('b-lecon', () => commencer(true));
clic('b-pause', pause);
clic('b-reprendre', () => { son.reveiller(); montrer('duel'); });
clic('b-abandon', retourMenu);
clic('b-encore', () => commencer(false));
clic('b-menu', retourMenu);
clic('r-son', () => { save.son = !save.son; son.regler(save.son); son.reveiller(); enregistrer(); majMenu(); });
clic('r-tempo', () => { save.tempo = TEMPOS[(TEMPOS.findIndex(([t]) => t === save.tempo) + 1) % TEMPOS.length][0]; enregistrer(); majMenu(); });
clic('r-traces', () => { save.traces = !save.traces; enregistrer(); majMenu(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); son.endormir(); } else { if (son.ctx) son.reveiller(); }
});
// iOS peut couper le son après un appel ou une notification : le prochain appui le relance.
document.addEventListener('pointerup', () => { if (son.ctx && son.ctx.state !== 'running') son.reveiller(); });

// ---- Démarrage ----
let taille = '';
function mesurer() {
  const { width, height } = jeu.getBoundingClientRect(), t = `${width}x${height}`;
  if (t === taille || !width || !height) return;
  taille = t;
  rendu.taille(width, height);
  if (ecran === 'pause') rendu.dessiner(duel, 0);
}
new ResizeObserver(mesurer).observe(jeu);
mesurer();
majMenu();
requestAnimationFrame((t) => { avant = t; image(t); });

if ('serviceWorker' in navigator) {
  const dejaControle = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!dejaControle) return;
    if (ecran === 'menu') location.reload(); else majEnAttente = true;
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => { /* le jeu marche aussi sans, mais pas hors ligne */ });
}

window.__jeu = { get duel() { return duel; }, rendu };
