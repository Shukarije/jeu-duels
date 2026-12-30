// La Dame des brumes : ses coups et ses enchaînements.
// Durées en millisecondes.
//   arme   : temps de préparation, la pose annonce le coup
//   frappe : temps entre l'éclat de la lame et l'impact, toujours le même pour un coup donné
//   sens   : trajet de la lame à l'écran (x vers la droite, y vers le bas)

const D = Math.SQRT1_2;

export const COUPS = {
  tailleG: { sens: [-D, D], arme: 760, frappe: 480 },
  tailleD: { sens: [D, D], arme: 760, frappe: 480 },
  monteeG: { sens: [-D, -D], arme: 800, frappe: 480 },
  monteeD: { sens: [D, -D], arme: 800, frappe: 480 },
  // Trop larges pour une esquive.
  balaiG: { sens: [-1, 0], large: true, arme: 860, frappe: 520 },
  balaiD: { sens: [1, 0], large: true, arme: 860, frappe: 520 },
  // Vient droit : rien à parer, il faut quitter la ligne.
  estoc: { sens: null, estoc: true, arme: 820, frappe: 540 },
  // Lame rouge : brise la garde.
  lourd: { sens: [0, 1], lourd: true, arme: 1120, frappe: 600 },
};

// Un élément est un nom de coup, ou un objet :
//   attente : multiplie la préparation (coup retenu)
//   feinte  : coup annoncé d'abord, sans éclat, avant de changer de côté
export const DAME = {
  nom: 'La Dame des brumes',
  pv: 60,
  seuil: 32,
  ouverture: [['tailleG'], ['balaiD'], ['estoc'], ['tailleD', 'tailleG'], ['lourd']],
  phase1: [
    ['tailleG', 'balaiD'],
    ['tailleD', 'balaiG'],
    ['tailleG', 'tailleD'],
    ['balaiG', 'estoc'],
    ['tailleD', 'monteeG'],
    ['tailleG', 'monteeD', 'lourd'],
    ['estoc', 'tailleG'],
    ['balaiD', 'balaiG'],
    [{ coup: 'lourd', attente: 1.25 }],
    [{ coup: 'tailleD', attente: 1.45 }],
  ],
  phase2: [
    [{ coup: 'tailleD', feinte: 'tailleG' }, 'balaiG'],
    [{ coup: 'balaiG', feinte: 'tailleD' }, 'estoc'],
    [{ coup: 'estoc', feinte: 'lourd' }],
    [{ coup: 'monteeG', feinte: 'balaiD' }, 'tailleD', 'lourd'],
    ['tailleG', 'tailleD', 'balaiG'],
    ['balaiD', 'monteeG', 'estoc'],
    ['tailleD', { coup: 'tailleG', attente: 1.5 }, 'monteeD'],
    ['estoc', { coup: 'lourd', attente: 1.15 }],
    ['balaiG', 'balaiD', { coup: 'estoc', attente: 1.3 }],
    ['monteeD', { coup: 'tailleG', feinte: 'tailleD' }],
  ],
};

export const LECON = [
  { chaine: ['tailleG'], but: 'parade', fois: 2,
    texte: 'Regarde sa lame. Quand elle brille, glisse le doigt dans le même sens que le coup.' },
  { chaine: ['tailleD'], but: 'coupe', fois: 6,
    texte: 'Pare, puis taille pendant qu’elle vacille. Change de sens à chaque coupe.' },
  { chaine: ['estoc'], but: 'esquive', fois: 2,
    texte: 'La pointe vient droit sur toi : un estoc ne se pare pas. Esquive d’un côté, à l’éclat.' },
  { chaine: ['balaiD'], but: 'garde', fois: 2,
    texte: 'Un balayage est trop large pour être esquivé. Pare-le, ou maintiens la garde. Ici, essaie la garde.' },
  { chaine: ['lourd'], but: 'lourd', fois: 2,
    texte: 'Lame rouge : elle brise la garde. Esquive, ou pare de haut en bas.' },
];
