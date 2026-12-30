// Transforme les appuis en gestes. Un trait est reconnu dès que le doigt a
// parcouru SEUIL pixels, sans attendre qu'il se lève : la parade part plus tôt.
const SEUIL = 30;
const DUREE_MAX = 450; // au-delà, c'est un doigt posé, pas un trait

export function ecouterGestes(zone, surTrait) {
  const doigts = new Map();
  zone.addEventListener('pointerdown', (e) => {
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    try { zone.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  });
  zone.addEventListener('pointermove', (e) => {
    const d = doigts.get(e.pointerId);
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) < SEUIL) {
      // Doigt qui traîne sur place : on repart de sa position actuelle.
      if (e.timeStamp - d.t > DUREE_MAX) { d.x = e.clientX; d.y = e.clientY; d.t = e.timeStamp; }
      return;
    }
    doigts.delete(e.pointerId);
    surTrait({ x: d.x, y: d.y, dx, dy });
  });
  const fin = (e) => doigts.delete(e.pointerId);
  zone.addEventListener('pointerup', fin);
  zone.addEventListener('pointercancel', fin);

  // iOS : pas de défilement, de zoom ni de loupe pendant le duel.
  zone.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  return { vider: () => doigts.clear() };
}
