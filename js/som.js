// Todo som é sintetizado na hora: nenhum arquivo de áudio.
// A música inteira é uma cantiga de ninar só: maior e lenta no lago, menor e nervosa na chefona,
// e de volta calma quando ela dorme.
let ctx = null, saida = null, efeito = null, musica = null, eco = null, ruido = null;
const _ = null;
const CANTIGA = [4, _, 2, 0, _, _, 1, 2, 3, 4, _, _, 5, _, 3, 1, _, _, 2, 1, 0, -1, _, _, 4, _, 2, 0, _, 2, 3, 4, 5, 4, _, _, 3, _, 1, -1, _, 1, 0, _, _, 0, _, _];
const BAIXO = [0, 0, 3, 0, 3, 4, 0, 4, 0, 5, 3, 0, 3, 4, 0, 0];
const MENOR = [0, 2, 3, 5, 7, 8, 11], MAIOR = [0, 2, 4, 5, 7, 9, 11];
const hz = (grau, escala, oitava = 0) => 440 * 2 ** ((62 + escala[((grau % 7) + 7) % 7] + 12 * (Math.floor(grau / 7) + oitava) - 69) / 12);
const MODOS = {
  silencio: { bpm: 80, vol: 0 }, ruina: { bpm: 66, vol: 1.6, escala: MENOR }, lago: { bpm: 88, vol: 1.45, escala: MAIOR }, luta: { bpm: 112, vol: 1.4, escala: MENOR },
  chefe1: { bpm: 144, vol: 1.05, escala: MENOR }, chefe2: { bpm: 176, vol: 1.1, escala: MENOR }, fim: { bpm: 70, vol: 1.5, escala: MAIOR },
};
let modo = 'silencio', querer = 'silencio', desde = 0, prox = 0, batida = 0, camadas = null;

export const som = {
  mudo: false,
  iniciar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -16; saida = ctx.createGain(); saida.gain.value = this.mudo ? 0 : .95; saida.connect(cp); cp.connect(ctx.destination);
    efeito = ctx.createGain(); efeito.gain.value = .9; efeito.connect(saida); musica = ctx.createGain(); musica.gain.value = 0; musica.connect(saida);
    eco = ctx.createDelay(1); eco.delayTime.value = .34; const volta = ctx.createGain(), corta = ctx.createBiquadFilter(); volta.gain.value = .38; corta.type = 'lowpass'; corta.frequency.value = 2200; eco.connect(corta); corta.connect(volta); volta.connect(eco); corta.connect(saida);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // camadas de ambiente: vento, fogo, água
    const camada = (tipo, f, q) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(saida); s.start(0, Math.random()); return { g: g.gain, f: fl.frequency }; };
    camadas = { vento: camada('lowpass', 320, .6), fogo: camada('bandpass', 520, .7), agua: camada('lowpass', 620, 1.2) };
  },
  suspender() { if (ctx) ctx.suspend(); }, // na pausa e quando o navegador vai pro fundo
  calar(v) { this.mudo = v; if (saida) saida.gain.setTargetAtTime(v ? 0 : .95, ctx.currentTime, .05); },
  tom(f, dur, { tipo = 'sine', vol = .2, ate = f, atraso = 0, ataque = .005, em = efeito, comEco = 0 } = {}) {
    if (!ctx) return; const t = ctx.currentTime + Math.max(0, atraso), o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(em); if (comEco) { const e = ctx.createGain(); e.gain.value = comEco; g.connect(e); e.connect(eco); } o.start(t); o.stop(t + dur + .05);
  },
  chiado(dur, { f = 1200, ate = f, q = 1, vol = .2, tipo = 'bandpass', atraso = 0, ataque = .005, em = efeito } = {}) {
    if (!ctx) return; const t = ctx.currentTime + Math.max(0, atraso), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(em); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  // instrumentos
  caixinha(f, vol, atraso) { this.tom(f, 1.5, { vol, atraso, em: musica, comEco: .5 }); this.tom(f * 4.01, .28, { vol: vol * .3, atraso, em: musica }); },
  corda(f, dur, vol, atraso) { // arco: serra filtrada, ataque lento e vibrato
    const t = ctx.currentTime + Math.max(0, atraso), g = ctx.createGain(), fl = ctx.createBiquadFilter(), v = ctx.createOscillator(), vg = ctx.createGain(); fl.type = 'lowpass'; fl.frequency.value = Math.min(4200, f * 4.5); v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .007, t + dur * .6); v.connect(vg);
    for (const d of [.9985, 1.0015]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * d; vg.connect(o.frequency); o.connect(fl); o.start(t); o.stop(t + dur + .3); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.14, dur * .4)); g.gain.setValueAtTime(vol * .9, t + dur * .75); g.gain.linearRampToValueAtTime(.0001, t + dur + .2); fl.connect(g); g.connect(musica); const e = ctx.createGain(); e.gain.value = .35; g.connect(e); e.connect(eco); v.start(t); v.stop(t + dur + .3);
  },
  // efeitos
  golpe(n = 0) { this.chiado(.2, { f: 600 + n * 120, ate: 2600, q: 1.3, vol: .5, ataque: .05 }); },
  acerto(forte) { this.chiado(.12, { f: 1100, ate: 200, vol: .55, tipo: 'lowpass' }); this.tom(forte ? 150 : 190, .18, { ate: 66, vol: .45, tipo: 'triangle' }); this.tom(1319, .5, { vol: .06, comEco: .4 }); if (forte) this.tom(1976, .6, { vol: .05, comEco: .4 }); },
  vidro() { for (const [f, v] of [[2350, .15], [3170, .1], [4230, .06]]) this.tom(f, .55, { vol: v, tipo: 'triangle', comEco: .3 }); },
  rebate() { this.tom(520, .25, { ate: 1560, vol: .28, tipo: 'triangle', comEco: .4 }); this.chiado(.22, { f: 1800, ate: 5200, vol: .22 }); },
  desvio() { this.chiado(.3, { f: 350, ate: 1500, vol: .5, ataque: .07 }); },
  passo(chao) { if (chao === 'grama') this.chiado(.1, { f: 1800 + Math.random() * 500, ate: 900, vol: .1, q: .8 }); else if (chao === 'madeira') { this.tom(150 + Math.random() * 30, .09, { ate: 90, vol: .16, tipo: 'triangle' }); this.chiado(.04, { f: 700, vol: .08 }); } else this.chiado(.075, { f: 300 + Math.random() * 160, ate: 160, vol: .34, tipo: 'lowpass' }); },
  nota(tipo) { const f = { toco: 330, redoma: 247, lume: 494 }[tipo] || 330; this.tom(f, .13, { vol: .2, tipo: 'triangle' }); this.tom(f * 1.5, .26, { vol: .2, tipo: 'triangle', atraso: .1, comEco: .3 }); },
  aviso(dur, tipo, lado = 0) { // vem do lado certo: dá pra saber de onde sem ver
    if (!ctx) return; let em = efeito; if (ctx.createStereoPanner) { em = ctx.createStereoPanner(); em.pan.value = lado; em.connect(efeito); }
    const f = { toco: 220, redoma: 165, lume: 330, chefe: 98 }[tipo] || 200; this.tom(f, dur, { ate: f * 2.7, vol: .2, tipo: 'sawtooth', ataque: dur * .7, em }); this.chiado(dur, { f: 500, ate: 3600, vol: .2, em, ataque: dur * .8, q: 2 }); },
  soltar(tipo) { this.chiado(.28, { f: 2200, ate: 260, vol: tipo === 'chefe' ? .42 : .26 }); },
  cuspe() { this.tom(420, .2, { ate: 160, vol: .18, tipo: 'triangle' }); this.chiado(.24, { f: 900, ate: 2400, vol: .14 }); },
  baque() { this.tom(120, .18, { ate: 55, vol: .34 }); this.chiado(.1, { f: 400, ate: 120, vol: .2, tipo: 'lowpass' }); },
  impacto() { this.tom(82, .55, { ate: 32, vol: .7 }); this.chiado(.45, { f: 700, ate: 80, vol: .55, tipo: 'lowpass' }); },
  dano() { this.tom(170, .3, { ate: 55, vol: .3, tipo: 'square' }); this.chiado(.22, { f: 700, ate: 160, vol: .4, tipo: 'lowpass' }); },
  apagar() { this.chiado(.8, { f: 4200, ate: 700, vol: .36, ataque: .02 }); this.tom(587, .5, { vol: .14, atraso: .08, comEco: .5 }); this.tom(440, .6, { vol: .14, atraso: .2, comEco: .5 }); this.tom(294, 1.1, { vol: .16, atraso: .34, comEco: .5 }); },
  apagarChefe() { this.chiado(3, { f: 4400, ate: 260, vol: .32, ataque: .05 }); this.tom(73, 2.6, { ate: 36, vol: .5 }); },
  derrete() { this.tom(60, 2.5, { ate: 260, vol: .26, tipo: 'sawtooth', ataque: 1.8 }); this.chiado(2.6, { f: 260, ate: 2600, vol: .26, ataque: 1.8 }); },
  acorda() { this.tom(65, 1.8, { ate: 98, vol: .4, tipo: 'sawtooth', ataque: .5 }); this.tom(1175, 1.4, { vol: .08, atraso: .8, comEco: .8 }); this.tom(1109, 1.6, { vol: .08, atraso: .95, comEco: .8 }); },
  cha() { this.chiado(.4, { f: 800, ate: 1500, q: 6, vol: .16, ataque: .12 }); this.tom(587, .4, { vol: .11, atraso: .62, comEco: .4 }); this.tom(880, .7, { vol: .11, atraso: .74, comEco: .4 }); },
  descanso() { [294, 370, 440, 587].forEach((f, i) => this.tom(f, 1.6, { vol: .12, atraso: i * .15, comEco: .5 })); this.chiado(.9, { f: 700, ate: 1800, vol: .14, ataque: .3 }); },
  morte() { [440, 349, 294, 147].forEach((f, i) => this.tom(f, 1.6, { vol: .17, atraso: i * .26, tipo: 'triangle', comEco: .5 })); this.chiado(1.4, { f: 3000, ate: 300, vol: .16 }); },
  alavanca() { for (let i = 0; i < 5; i++) { this.chiado(.1, { f: 900, ate: 300, vol: .26, atraso: i * .16 }); this.tom(130 + i * 9, .1, { vol: .14, tipo: 'square', atraso: i * .16 }); } this.tom(90, .5, { ate: 55, vol: .4, atraso: .85 }); },
  plop() { this.tom(640, .13, { ate: 210, vol: .26 }); this.chiado(.25, { f: 1500, ate: 500, vol: .12 }); },
  fisgou() { this.tom(290, .15, { ate: 930, vol: .28 }); this.tom(1175, .3, { vol: .16, atraso: .1, comEco: .4 }); this.chiado(.3, { f: 1200, ate: 700, vol: .2 }); },
  peixe() { [587, 740, 880, 1175].forEach((f, i) => this.tom(f, .6, { vol: .14, atraso: i * .09, tipo: 'triangle', comEco: .5 })); },
  esquiva() { this.tom(880, .2, { vol: .08, ate: 1320 }); },

  // chamado a cada quadro: ambiente por distância e a cantiga, nota por nota
  ambiente(dt, { fogo = 0, jardim = 0, t = 0, quer = 'ruina' }) {
    if (!ctx || ctx.state !== 'running') return; const agora = ctx.currentTime;
    camadas.vento.g.setTargetAtTime(.05 + .025 * Math.sin(t * .31) + .015 * Math.sin(t * .83), agora, .4); camadas.vento.f.setTargetAtTime(300 + 140 * Math.sin(t * .23), agora, .5); camadas.fogo.g.setTargetAtTime(fogo * .09, agora, .2); camadas.agua.g.setTargetAtTime(jardim * (.035 + .02 * Math.sin(t * .9)), agora, .3);
    if (fogo > .05 && Math.random() < dt * 9 * fogo) this.chiado(.03 + Math.random() * .04, { f: 1500 + Math.random() * 3000, vol: .16 * fogo * Math.random(), q: 3 });
    if (jardim > .2 && Math.random() < dt * .8) { const f = 3900 + Math.random() * 500; for (let i = 0; i < 4; i++) this.tom(f, .035, { vol: .014 * jardim, atraso: i * .055, ataque: .01 }); }
    if (quer !== querer) { querer = quer; desde = agora; }
    if (querer !== modo && agora - desde > (querer.startsWith('chefe') || querer === 'silencio' ? .05 : modo === 'luta' ? 2.4 : .7)) { modo = querer; batida = 0; prox = agora + .7; musica.gain.cancelScheduledValues(agora); musica.gain.setTargetAtTime(0, agora, .15); musica.gain.setTargetAtTime(MODOS[modo].vol, agora + .6, .35); }
    const M = MODOS[modo]; if (!M.escala) return; if (prox < agora - .5) prox = agora + .05; while (prox < agora + .14) { this.batida(batida++, prox - agora, 60 / M.bpm, M); prox += 60 / M.bpm; }
  },
  batida(b, at, q, M) {
    const i = b % 48, m = CANTIGA[i], c = i % 3, comp = Math.floor(i / 3), r = BAIXO[comp], E = M.escala, volta = Math.floor(b / 48);
    if (modo === 'lago' || modo === 'fim') { if (m !== _) this.caixinha(hz(m, E, 1), .13, at); if (c === 0) { this.tom(hz(r, E, -1), q * 3, { vol: .13, tipo: 'triangle', atraso: at, em: musica, ataque: .04 }); if (volta % 2 || modo === 'fim') this.corda(hz(comp % 2 ? r + 2 : r + 4, E, 0), q * 2.9, .016, at); } else this.tom(hz(r + (c === 1 ? 2 : 4), E, 0), q * 1.3, { vol: .04, atraso: at, em: musica, ataque: .02 }); }
    else if (modo === 'ruina') { if (c === 0 && comp % 4 === 0) { this.tom(hz(0, E, -2), q * 13, { vol: .1, tipo: 'triangle', atraso: at, em: musica, ataque: 1.5 }); this.tom(hz(4, E, -1), q * 13, { vol: .035, atraso: at, em: musica, ataque: 2.5 }); } if (m !== _ && comp % 8 < 3) this.caixinha(hz(m, E, 1), .055, at); }
    else if (modo === 'luta') { if (c === 0) this.tom(hz(r, E, -2), .3, { vol: .22, tipo: 'triangle', atraso: at, em: musica }); this.chiado(.05, { f: 5200, vol: c ? .035 : .06, atraso: at, em: musica }); if (c === 2) this.tom(hz(r + 4, E, -1), .16, { vol: .08, tipo: 'triangle', atraso: at, em: musica }); if (b % 6 === 0) this.tom(70, .25, { ate: 42, vol: .3, atraso: at, em: musica }); if (m !== _ && comp % 4 > 1) this.tom(hz(m, E, 0), .18, { vol: .05, tipo: 'triangle', atraso: at, em: musica }); }
    else { // valsa da insone
      const f2 = modo === 'chefe2'; if (c === 0) { this.tom(hz(r, E, -2), q * 1.5, { vol: .3, tipo: 'triangle', atraso: at, em: musica }); this.tom(74, .28, { ate: 38, vol: .42, atraso: at, em: musica }); } else { for (const g of [2, 4]) this.tom(hz(r + g, E, 0), .13, { vol: .06, tipo: 'sawtooth', atraso: at, em: musica }); this.chiado(.06, { f: 4600, vol: .06, atraso: at, em: musica }); }
      if (m !== _) { let d = 1; while (i + d < 48 && CANTIGA[i + d] === _ && d < 3) d++; this.corda(hz(m, E, 0), q * d * .95, .06, at); if (f2) this.corda(hz(m, E, 1), q * d * .9, .03, at); } if (f2) { this.tom(hz(r + [0, 4, 2][c], E, 1), .09, { vol: .05, tipo: 'square', atraso: at + q / 2, em: musica }); if (c === 2) this.chiado(.12, { f: 1800, ate: 900, vol: .14, atraso: at + q / 2, em: musica }); }
    }
  },
};
