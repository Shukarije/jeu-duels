// Tous les sons sont synthétisés : aucun fichier à télécharger.
export class Son {
  constructor() { this.ctx = null; this.actif = true; }

  // À appeler depuis un appui : iOS refuse le son avant.
  reveiller() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC({ latencyHint: 'interactive' });
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      this.sortie = this.ctx.createGain();
      this.sortie.gain.value = this.actif ? 0.8 : 0;
      this.sortie.connect(comp).connect(this.ctx.destination);
      const n = this.ctx.sampleRate * 2;
      this.bruit = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = this.bruit.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.vent();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  endormir() { this.ctx?.suspend().catch(() => {}); }
  regler(actif) { this.actif = actif; if (this.ctx) this.sortie.gain.value = actif ? 0.8 : 0; }
  get pret() { return this.ctx && this.actif && this.ctx.state === 'running'; }

  note(freq, duree, vol, { type = 'sine', vers = freq, retard = 0, attaque = 0.002 } = {}) {
    const c = this.ctx, t = c.currentTime + retard;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (vers !== freq) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.sortie);
    o.start(t); o.stop(t + duree + 0.02);
  }

  souffle(duree, vol, { type = 'bandpass', de = 1000, vers = de, q = 1, retard = 0, attaque = 0.005 } = {}) {
    const c = this.ctx, t = c.currentTime + retard;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.bruit; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(de, t);
    f.frequency.exponentialRampToValueAtTime(vers, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(this.sortie);
    s.start(t, Math.random()); s.stop(t + duree + 0.02);
  }

  vent() {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    const lfo = c.createOscillator(), a = c.createGain();
    s.buffer = this.bruit; s.loop = true;
    f.type = 'lowpass'; f.frequency.value = 320;
    g.gain.value = 0.05;
    lfo.frequency.value = 0.11; a.gain.value = 0.025;
    lfo.connect(a).connect(g.gain);
    s.connect(f).connect(g).connect(this.sortie);
    s.start(); lfo.start();
  }

  taiko(vol = 0.7, f = 105, retard = 0) {
    this.note(f, 0.5, vol, { vers: f * 0.42, retard });
    this.souffle(0.07, vol * 0.35, { type: 'lowpass', de: 900, vers: 200, retard });
  }

  metal(vol, base, duree) {
    for (const [r, v] of [[1, 1], [1.51, 0.7], [2.27, 0.6], [3.13, 0.45], [4.39, 0.3]]) {
      this.note(base * r * (0.985 + Math.random() * 0.03), duree * (1.15 - r * 0.15), vol * v * 0.3, { type: 'triangle' });
    }
    this.souffle(0.06, vol * 0.6, { type: 'highpass', de: 3500 });
  }

  jouer(nom) {
    if (!this.pret) return;
    switch (nom) {
      // L'éclat s'entend : aigu pour une taille, double pour un estoc, grave pour la lame rouge.
      case 'eclat': this.note(2350, 0.3, 0.2, { type: 'triangle' }); this.note(3530, 0.22, 0.09); break;
      case 'eclat-estoc':
        this.note(1760, 0.12, 0.2, { type: 'triangle' });
        this.note(2640, 0.25, 0.22, { type: 'triangle', retard: 0.09 }); break;
      case 'eclat-lourd':
        this.note(587, 0.55, 0.22, { type: 'sawtooth', vers: 554 });
        this.taiko(0.6, 80); break;
      case 'arme': this.souffle(0.28, 0.1, { de: 350, vers: 800, attaque: 0.12 }); break;
      case 'lame': this.souffle(0.22, 0.42, { de: 2600, vers: 500, q: 1.4, attaque: 0.05 }); break;
      case 'trait': this.souffle(0.13, 0.2, { de: 1500, vers: 3800, q: 1.2, attaque: 0.02 }); break;
      case 'parade': this.metal(0.8, 920, 0.45); this.taiko(0.3, 140); break;
      case 'parfaite': this.metal(1, 1180, 1); this.note(590, 1.4, 0.22); this.taiko(0.55, 120); break;
      case 'garde': this.metal(0.5, 520, 0.2); this.taiko(0.5, 90); break;
      case 'deviee': this.metal(0.35, 1400, 0.14); break;
      case 'brisee': this.metal(0.7, 330, 0.5); this.taiko(0.8, 70); break;
      case 'pas': this.souffle(0.24, 0.3, { type: 'lowpass', de: 1600, vers: 250, attaque: 0.03 }); break;
      case 'coupe':
        this.souffle(0.12, 0.5, { de: 3000, vers: 700, q: 0.8 });
        this.note(210, 0.16, 0.4, { vers: 80 }); break;
      case 'blessure': this.taiko(0.95, 85); this.souffle(0.25, 0.5, { type: 'lowpass', de: 1200, vers: 150 }); break;
      case 'rupture': this.taiko(0.9, 95); this.taiko(0.9, 130, 0.13); this.metal(0.6, 700, 1.2); break;
      case 'brume': this.souffle(0.9, 0.35, { de: 300, vers: 1500, q: 0.7, attaque: 0.35 }); break;
      case 'masque': this.souffle(0.05, 0.9, { type: 'highpass', de: 1800 }); this.note(900, 0.08, 0.3, { type: 'square', vers: 300 }); break;
      case 'tambour': this.taiko(0.7); break;
      case 'final': this.metal(1, 780, 2); this.taiko(1, 75, 0.05); this.taiko(0.6, 75, 0.7); break;
    }
  }

  // Quelques notes de koto, rares, en gamme in-sen.
  koto() {
    if (!this.pret) return;
    const g = [293.7, 311.1, 392, 440, 523.3, 587.3, 622.3];
    const f = g[Math.floor(Math.random() * g.length)];
    this.note(f, 1.6, 0.075, { type: 'triangle' });
    this.note(f * 2, 0.7, 0.03);
    if (Math.random() < 0.35) this.note(f * 1.5, 1.4, 0.05, { type: 'triangle', retard: 0.22 });
  }
}
