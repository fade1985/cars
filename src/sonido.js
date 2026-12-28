// Motor, viento, rodadura y neumáticos sintetizados con Web Audio.
export class Sonido {
  constructor() { this.mudo = false; }
  iniciar() {
    if (this.c) { this.c.resume(); return; }
    let c; try { c = this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    this.total = c.createGain(); this.total.gain.value = 0; const lim = c.createDynamicsCompressor(); this.total.connect(lim).connect(c.destination);
    const real = new Float32Array([0, .5, 1, .35, .62, .2, .3, .1, .14, .06]), onda = c.createPeriodicWave(real, new Float32Array(10));
    this.mot = [.5, 1, 1.006].map((k, i) => { const o = c.createOscillator(); o.setPeriodicWave(onda); const g = c.createGain(); g.gain.value = [.5, .5, .32][i]; o.connect(g); o.start(); return { o, k, g }; });
    const sh = c.createWaveShaper(); sh.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6)); this.filtro = c.createBiquadFilter(); this.filtro.type = 'lowpass'; this.filtro.Q.value = 1.1; this.gMot = c.createGain(); this.gMot.gain.value = 0;
    for (const m of this.mot) m.g.connect(sh); sh.connect(this.filtro).connect(this.gMot).connect(this.total);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ruido = (tipo, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const l = c.createBiquadFilter(); l.type = tipo; l.frequency.value = f; l.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(l).connect(g).connect(this.total); s.start(0, Math.random()); return { l, g }; };
    this.viento = ruido('bandpass', 500, .4); this.suelo = ruido('lowpass', 240, .5); this.goma = ruido('bandpass', 1050, 5); this.golpe = ruido('lowpass', 420, .8);
  }
  dormir(v) { if (v) this.c?.suspend(); else this.c?.resume(); } // en segundo plano el motor no debe seguir sonando
  actualizar(f, activo) {
    if (!this.c) return; const t = this.c.currentTime, p = (a, v, k = .04) => a.setTargetAtTime(v, t, k), v = Math.abs(f.velocidad);
    p(this.total.gain, activo && !this.mudo ? .75 : 0, .08); const hz = f.rpm / 30;
    for (const m of this.mot) p(m.o.frequency, hz * m.k, .02);
    p(this.filtro.frequency, 260 + f.rpm * .16 + f.gas * 1500, .05); p(this.gMot.gain, .09 + f.gas * .11 + f.rpm / 6500 * .05);
    p(this.viento.g.gain, Math.min(.22, v * v * .00011)); p(this.viento.l.frequency, 350 + v * 14);
    p(this.suelo.g.gain, f.aire ? 0 : Math.min(.5, v * (f.firme === 'asfalto' ? .005 : .022))); p(this.suelo.l.frequency, f.firme === 'asfalto' ? 240 : 700);
    p(this.goma.g.gain, f.firme === 'asfalto' && !f.aire ? Math.max(f.derrape, v > 3 ? f.patina * .6 : 0) * .2 : 0, .05); p(this.goma.l.frequency, 900 + v * 9);
    p(this.golpe.g.gain, f.golpe > .08 ? f.golpe * .9 : 0, .015);
  }
  pita(alto) { if (!this.c || this.mudo) return; const o = this.c.createOscillator(), g = this.c.createGain(), t = this.c.currentTime; o.frequency.value = alto ? 1046 : 523; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + (alto ? .6 : .22)); o.connect(g).connect(this.total); o.start(); o.stop(t + .7); }
}
