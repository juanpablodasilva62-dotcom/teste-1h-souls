// Todo som é sintetizado na hora: nenhum arquivo de áudio.
let ctx = null, saida = null, ruido = null;
export const som = {
  ligado: true,
  iniciar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); saida = ctx.createGain(); saida.gain.value = .6; const cp = ctx.createDynamicsCompressor(); saida.connect(cp); cp.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  tom(f, dur, { tipo = 'sine', vol = .2, ate = f, atraso = 0, ataque = .005 } = {}) {
    if (!ctx) return; const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + .05);
  },
  chiado(dur, { f = 1200, ate = f, q = 1, vol = .2, tipo = 'bandpass', atraso = 0, ataque = .005 } = {}) {
    if (!ctx) return; const t = ctx.currentTime + atraso, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(saida); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  golpe(n = 0) { this.chiado(.2, { f: 700 + n * 120, ate: 2400, q: 1.4, vol: .22, ataque: .04 }); },
  acerto(forte) { this.chiado(.12, { f: 900, ate: 200, vol: .5, tipo: 'lowpass' }); this.tom(forte ? 150 : 190, .16, { ate: 70, vol: .4, tipo: 'triangle' }); this.tom(1320, .35, { vol: .05 }); },
  vidro() { for (const [f, v] of [[2350, .14], [3170, .09], [4230, .06]]) this.tom(f, .5, { vol: v, tipo: 'triangle' }); },
  rebate() { this.tom(520, .25, { ate: 1500, vol: .25, tipo: 'triangle' }); this.chiado(.2, { f: 2000, ate: 5000, vol: .2 }); },
  desvio() { this.chiado(.28, { f: 400, ate: 1500, vol: .2, ataque: .06 }); },
  passo() { this.chiado(.07, { f: 260 + Math.random() * 120, vol: .1, tipo: 'lowpass' }); },
  nota(tipo) { const f = { toco: 330, redoma: 247, lume: 494 }[tipo] || 330; this.tom(f, .12, { vol: .16, tipo: 'triangle' }); this.tom(f * 1.5, .2, { vol: .16, tipo: 'triangle', atraso: .1 }); },
  aviso(dur, tipo) { const f = { toco: 220, redoma: 165, lume: 330, chefe: 98 }[tipo] || 200; this.tom(f, dur, { ate: f * 2.6, vol: .13, tipo: 'sawtooth', ataque: dur * .6 }); },
  soltar(tipo) { this.chiado(.25, { f: 1800, ate: 300, vol: tipo === 'chefe' ? .35 : .22 }); },
  cuspe() { this.tom(420, .2, { ate: 160, vol: .16, tipo: 'triangle' }); this.chiado(.2, { f: 900, ate: 2200, vol: .12 }); },
  baque() { this.tom(120, .16, { ate: 60, vol: .3 }); },
  impacto() { this.tom(82, .5, { ate: 34, vol: .6 }); this.chiado(.4, { f: 500, ate: 90, vol: .5, tipo: 'lowpass' }); },
  dano() { this.tom(170, .3, { ate: 60, vol: .4, tipo: 'square' }); this.chiado(.2, { f: 600, ate: 200, vol: .3, tipo: 'lowpass' }); },
  apagar() { this.chiado(.7, { f: 3800, ate: 700, vol: .16, ataque: .02 }); this.tom(392, .6, { vol: .08, atraso: .08 }); this.tom(262, .9, { vol: .08, atraso: .2 }); },
  apagarChefe() { this.chiado(2.4, { f: 4000, ate: 300, vol: .25 }); [392, 330, 262, 196].forEach((f, i) => this.tom(f, 1.8, { vol: .14, atraso: i * .35 })); },
  derrete() { this.tom(60, 2.4, { ate: 240, vol: .3, tipo: 'sawtooth', ataque: 1.6 }); this.chiado(2.4, { f: 300, ate: 2400, vol: .2, ataque: 1.6 }); },
  cha() { this.chiado(.35, { f: 900, ate: 1400, q: 5, vol: .12, ataque: .1 }); this.tom(523, .4, { vol: .1, atraso: .5 }); this.tom(784, .6, { vol: .1, atraso: .62 }); },
  descanso() { [262, 330, 392, 523].forEach((f, i) => this.tom(f, 1.4, { vol: .1, atraso: i * .14 })); },
  morte() { [262, 233, 196, 131].forEach((f, i) => this.tom(f, 1.4, { vol: .16, atraso: i * .22, tipo: 'triangle' })); },
  alavanca() { this.chiado(.5, { f: 300, ate: 160, vol: .4, tipo: 'lowpass' }); this.tom(110, .7, { ate: 80, vol: .25, tipo: 'square' }); },
  plop() { this.tom(620, .12, { ate: 220, vol: .25 }); this.chiado(.2, { f: 1500, ate: 600, vol: .1 }); },
  fisgou() { this.tom(300, .14, { ate: 900, vol: .25 }); this.tom(880, .2, { vol: .15, atraso: .1 }); },
  peixe() { [523, 659, 784, 1047].forEach((f, i) => this.tom(f, .5, { vol: .13, atraso: i * .09, tipo: 'triangle' })); },
  ambiente() {},
};
