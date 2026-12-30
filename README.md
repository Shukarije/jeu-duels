# Duels

Un duel au sabre pour iPhone, dans un Japon mythologique. Application web (PWA) en HTML, CSS et JavaScript, sans étape de compilation.

État : étape 1, un seul duel contre la Dame des brumes.

## Jouer

- **Glisser** pour parer dans le sens du coup, et pour tailler quand elle vacille.
- **Esquive** gauche ou droite : seule réponse à l'estoc, inutile contre un balayage.
- **Garde** maintenue : arrête tout, sauf la lame rouge.
- Un coup n'est réel que si la lame brille.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/dame.js` | Coups, enchaînements et leçon de la Dame des brumes |
| `js/duel.js` | Règles et durées du duel, sans affichage |
| `js/figure.js` | Silhouette, poses et tissus |
| `js/rendu.js` | Décor, caméra et effets |
| `js/son.js` | Sons synthétisés |
| `js/gestes.js` | Reconnaissance des gestes |
| `js/main.js` | Écrans, boucle de jeu et sauvegarde |
| `sw.js` | Jeu hors ligne |

## Essayer et tester

```
python3 -m http.server 8000
node --test tests/duel.test.mjs
```

## Publier

Changer `VERSION` dans `sw.js` et dans `js/version.js`, sinon l'iPhone garde l'ancienne version.

Police Shippori Mincho, licence SIL OFL (`polices/OFL.txt`).
