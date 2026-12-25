import * as THREE from 'three';
import { N } from './numeros.js';
import { Mundo, LUGAR } from './mundo.js';
import { Cenario } from './cenario.js';
import { Efeitos } from './efeitos.js';
import { Jogador } from './jogador.js';
import { Inimigo, olharPara, difAng } from './inimigos.js';
import { Chefe } from './chefe.js';
import { Pesca } from './pesca.js';
import { som } from './som.js';
import { hud, TECLA } from './hud.js';
import { entrada, ligarEntrada, prenderMouse, soltarMouse, limparQuadro, soltarTudo } from './entrada.js';

const REGRAS = {
  toco: ['Toco', 'Pula em linha reta. Saia pro lado e bata enquanto ele levanta.'],
  redoma: ['Redoma', 'O vidro protege. Só dá pra bater quando ela levanta o vidro.'],
  lume: ['Lume', 'Foge de perto e cospe fogo. Golpeie a bola que ela volta.'],
};
const ONDE = [['toco', 0, 20, Math.PI], ['toco', 21, 4, Math.PI / 2], ['toco', 26, 9, Math.PI / 2], ['redoma', 28.5, 2, Math.PI / 2], ['lume', 24, -20, Math.PI], ['redoma', 21, -20, Math.PI], ['lume', 30, -25, Math.PI], ['toco', 17.5, -14, -Math.PI / 2]];

const canvas = document.getElementById('tela');
const rend = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); rend.autoClear = false;
const cena = new THREE.Scene(); cena.add(new THREE.HemisphereLight(0xffd9c0, 0x6a5a9a, 2.1)); const sol = new THREE.DirectionalLight(0xffb27a, 1.7); sol.position.set(-6, 5, 4); cena.add(sol);

const j = {
  cena, som, tempo: 0, estado: 'titulo', ritmo: 1, pausaGolpe: 0, visto: {}, mortes: 0, tempoJogo: 0, grade: true, tomouCha: false, inimigos: [], tremorCam: 0,
  mudar(e) { this.estado = e; this.tEstado = 0; },
  tremer(f, x, z) { const d = Math.hypot(this.jog.pos.x - x, this.jog.pos.z - z); this.jog.tremor = Math.max(this.jog.tremor, f * Math.max(0, 1 - d / 16)); },
  aoAvisar(i) { if (!this.visto.desvio && i.tipo !== 'lume') { this.licao = { t: 0 }; } },
  aoDesviar() { if (this.licao) { this.licao = null; } this.visto.desvio = true; this.ritmo = 1; hud.tirar('desvio'); },
  aoEsquivar() { if ((this.tEsq || 0) < this.tempo - .4) { this.tEsq = this.tempo; som.tom(880, .18, { vol: .08, ate: 1320 }); } },
  aoAcertar(i, r, lance) {
    const p = i.pos, J = this.jog, dx = p.x - J.pos.x, dz = p.z - J.pos.z, d = Math.hypot(dx, dz) || 1, x = p.x - dx / d * i.d.raio, z = p.z - dz / d * i.d.raio;
    if (r === 'vidro') { som.vidro(); this.efeitos.soltar(7, x, 1.4, z, 0xe8f6ff, { forca: 4, tam: .04, vida: .3 }); this.pausaGolpe = .05; J.tremor = Math.max(J.tremor, .22); if (i.tipo === 'redoma') hud.aviso('', 'O vidro segurou. Espere ela levantar.', 2.5); return; }
    som.acerto(lance === 2); this.pausaGolpe = lance === 2 ? .085 : .055; J.tremor = Math.max(J.tremor, lance === 2 ? .34 : .2); this.efeitos.soltar(lance === 2 ? 14 : 8, x, 1.3, z, i.m.cor ?? 0xffe3b8, { forca: 4.5, sobe: 2.6 }); this.visto.golpe = true; hud.tirar('golpe');
  },
  aoApagar() { }, aoAcordarChefe() { this.mundo.porBarreira('veu', true); som.derrete(); hud.aviso(N.chefe.nome, 'Cem anos de olho aberto.', 3.5); this.salvar(); },
  aoDerreter() { this.pausaGolpe = .2; this.jog.tremor = .6; hud.aviso('', 'A cera derreteu. Ela ficou mais rápida.', 3.5); },
  aoVencer() { this.ritmo = .25; this.venceu = 0; this.mundo.porBarreira('veu', false); this.vencido = true; this.salvar(); },
  aoMorrer(causa, quem) { this.mortes++; this.mudar('morto'); this.assassino = quem; this.causa = causa; this.ritmo = .35; som.morte(); hud.tirarTodos(); this.salvar(); },
  rebater() {
    const J = this.jog; for (const b of this.efeitos.bolas) {
      if (!b.viva || b.volta) continue; const d = Math.hypot(b.x - J.pos.x, b.z - J.pos.z); if (d > N.golpe.rebateAlcance || Math.abs(difAng(olharPara(J.pos.x, J.pos.z, b.x, b.z), J.yaw)) > 1.15 && d > .8) continue;
      b.volta = true; b.t = 0; b.h.material.color.set(0x7fd8ff); som.rebate(); this.pausaGolpe = .07; J.tremor = Math.max(J.tremor, .3); this.efeitos.soltar(10, b.x, b.y, b.z, 0xbfeaff, { forca: 5 }); this.visto.rebate = true;
    }
  },
  salvar() { try { localStorage.setItem('pavio', JSON.stringify({ grade: this.mundo.barreiras.grade, peixes: this.jog.peixes, vencido: !!this.vencido, mortes: this.mortes, tempo: this.tempoJogo, visto: this.visto, comecou: true })); } catch { /* sem armazenamento */ } },
};
j.mundo = new Mundo(cena); j.efeitos = new Efeitos(cena); j.cenario = new Cenario(cena, j.mundo); j.jog = new Jogador(j); j.chefe = new Chefe(j); j.inimigos = ONDE.map((o) => new Inimigo(j, ...o)); j.pesca = new Pesca(j);
window.pavio = j;

let salvo = null; try { salvo = JSON.parse(localStorage.getItem('pavio')); } catch { /* nada salvo */ }
if (salvo?.comecou) { j.jog.peixes = salvo.peixes || 0; j.mortes = salvo.mortes || 0; j.tempoJogo = salvo.tempo || 0; Object.assign(j.visto, salvo.visto); if (salvo.grade === false) j.mundo.porBarreira('grade', false); if (salvo.vencido) { j.vencido = true; j.chefe.derrotada = true; j.chefe.reviver(); } if (salvo.visto?.senta || !salvo.grade) j.jog.renascer({ x: 0, z: 4.6, yaw: 0 }); }

function descansar() { j.jog.encher(); for (const i of j.inimigos) i.reviver(); j.efeitos.limpar(); if (!j.chefe.derrotada) j.chefe.reviver(); j.mundo.porBarreira('veu', false); }
function comecar() { som.iniciar(); hud.painel(null); hud.mostrar(true); prenderMouse(); j.mudar('jogando'); soltarTudo(); }
function renascer() { descansar(); j.jog.renascer(j.visto.senta || !j.mundo.barreiras.grade ? { x: 0, z: 4.8, yaw: 0 } : LUGAR.inicio); j.ritmo = 1; hud.chefe(null); comecar(); }
hud.$('#jogar').onclick = comecar; hud.$('#voltar').onclick = renascer; hud.$('#continuar').onclick = comecar; hud.$('#ficar').onclick = comecar;
canvas.addEventListener('pointerdown', () => { if (!entrada.travado && !entrada.livre && ['jogando', 'pescando', 'sentado'].includes(j.estado)) prenderMouse(); });
ligarEntrada(canvas);
function pausar() { if (j.estado !== 'jogando') return; j.mudar('pausa'); const V = j.visto, l = [[TECLA.wasd, 'andar'], [TECLA.mouse, 'olhar']]; if (V.golpe) l.push([TECLA.clique, 'golpear']); if (V.desvio) l.push([TECLA.espaco, 'desviar']); if (j.tomouCha) l.push([TECLA.q, 'tomar chá']); if (V.senta) l.push([TECLA.e, 'usar']); hud.$('#teclas').innerHTML = l.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join(''); hud.painel('pausa'); soltarMouse(); }
entrada.aoSoltarMouse = pausar; document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

function interagir() {
  const p = j.jog.pos, F = LUGAR.fogueira, usa = entrada.novas.has('KeyE'); let algo = null; const luta = j.inimigos.some((i) => i.vivo && ['persegue', 'prepara', 'golpe'].includes(i.estado) && i.distJ() < 12);
  if (Math.hypot(p.x - F.x, p.z - F.z) < 3.1 && !luta) algo = ['descansar', () => { j.mudar('sentado'); j.visto.senta = true; descansar(); som.descanso(); hud.tirarTodos(); hud.aviso('', 'Vela cheia, chá quente. As outras velas acenderam de novo.', 4); j.salvar(); }];
  else if (p.x < -20.6 && p.x > -24 && Math.abs(p.z - 2) < 1.4) algo = ['pescar', () => j.pesca.comecar()];
  else if (j.mundo.barreiras.grade && Math.abs(p.x) < 2.6 && p.z < -8 && p.z > -11) algo = ['levantar a grade', () => { j.mundo.porBarreira('grade', false); som.alavanca(); hud.aviso('', 'Atalho aberto: a fogueira fica logo ali.', 4); j.salvar(); }];
  else if (j.mundo.barreiras.grade && Math.abs(p.x) < 2.6 && p.z > -8 && p.z < -5.6) { if (!j.avisoGrade || j.tempo - j.avisoGrade > 6) { j.avisoGrade = j.tempo; hud.aviso('', 'A grade só abre pelo outro lado.', 2.5); } }
  if (algo) { hud.pedir('usar', TECLA.e, algo[0]); if (usa) { hud.tirar('usar'); algo[1](); } } else hud.tirar('usar');
}
function licoes(dt) {
  const J = j.jog, V = j.visto; if (!V.andou) { hud.pedir('andar', TECLA.wasd, 'andar'); if (J.andou > 3) { V.andou = true; hud.tirar('andar'); } } if (!V.olhou) { hud.pedir('olhar', TECLA.mouse, 'olhar'); j.yaw0 ??= J.yaw; if (Math.abs(J.yaw - j.yaw0) > .35) { V.olhou = true; hud.tirar('olhar'); } }
  let perto = null, dm = 1e9; for (const i of j.inimigos) if (i.vivo && i.estado !== 'dorme') { const d = i.distJ(); if (d < dm) { dm = d; perto = i; } }
  if (perto && !V[perto.tipo] && dm < 12) { V[perto.tipo] = true; hud.aviso(...REGRAS[perto.tipo], 5.5); }
  if (!V.golpe && perto && dm < 3.6 && !j.licao) hud.pedir('golpe', TECLA.clique, 'golpear'); else hud.tirar('golpe');
  if (j.licao) { j.licao.t += dt; const L = j.licao; if (L.t > .3 * 1 && j.ritmo === 1) j.ritmo = .22; hud.pedir('desvio', TECLA.espaco, 'desviar'); if (L.t > 1.0) { j.licao = null; j.ritmo = 1; hud.tirar('desvio'); } }
  if (J.vida < J.vidaMax * .55 && J.cha > 0 && !j.tomouCha) hud.pedir('cha', TECLA.q, 'tomar chá'); else hud.tirar('cha');
}
function bolas(dt) {
  const J = j.jog; for (const b of j.efeitos.bolas) {
    if (!b.viva) continue; b.t += dt; const fim = () => { b.viva = false; b.g.visible = false; };
    if (b.volta) { const D = b.dono, dx = D.pos.x - b.x, dz = D.pos.z - b.z, d = Math.hypot(dx, dz) || 1, v = N.lume.fogoVolta; b.x += dx / d * v * dt; b.z += dz / d * v * dt; b.y += ((D.tipo === 'chefe' ? 2 : 1.2) - b.y) * dt * 6; if (d < D.d.raio + .4 || b.t > 3) { fim(); if (D.vivo) { const r = D.levarGolpe(D.tipo === 'chefe' ? N.chefe.danoRebatido : N.lume.danoVolta, true); if (r !== 'vidro') { som.acerto(true); j.efeitos.soltar(16, b.x, b.y, b.z, 0xffd08a, { forca: 5, sobe: 3 }); j.pausaGolpe = .06; } } } }
    else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (Math.hypot(b.x - J.pos.x, b.z - J.pos.z) < .55) { const r = J.levarDano(b.dano, b, b.causa, b.dono); if (r !== 'desviou') { fim(); j.efeitos.soltar(12, b.x, b.y, b.z, 0xff9a4a, { forca: 4 }); } } else if (b.t > 5 || j.mundo.em(b.x, b.z) === 1 || j.mundo.em(b.x, b.z) === 2) { fim(); j.efeitos.soltar(10, b.x, b.y, b.z, 0xff9a4a, { forca: 3 }); } }
    b.g.position.set(b.x, b.y, b.z);
  }
}
let tNav = 0;
function passo(dtReal) {
  let dt = dtReal * j.ritmo; if (j.pausaGolpe > 0) { j.pausaGolpe -= dtReal; dt = 0; }
  if (['titulo', 'pausa'].includes(j.estado)) { j.tempo += dtReal; if (j.estado === 'pausa' && entrada.novas.has('KeyP')) comecar(); limparQuadro(); return; }
  j.tempo += dt; j.tEstado = (j.tEstado || 0) + dtReal; if (j.estado !== 'fim') j.tempoJogo += dtReal;
  if (j.estado === 'jogando') {
    if (entrada.novas.has('KeyP') || entrada.novas.has('Escape')) { limparQuadro(); return pausar(); }
    j.jog.olhar(dtReal); if (dt > 0) { j.jog.atualizar(dt); } interagir(); if (j.estado === 'jogando') licoes(dtReal);
  } else if (j.estado === 'sentado') { j.jog.olhar(dtReal); const T = entrada.teclas; if (j.tEstado > .6) hud.pedir('levanta', TECLA.e, 'levantar'); if (j.tEstado > .6 && (entrada.novas.has('KeyE') || T.has('KeyW') || T.has('KeyA') || T.has('KeyS') || T.has('KeyD'))) { hud.tirar('levanta'); j.mudar('jogando'); } }
  else if (j.estado === 'pescando') j.pesca.atualizar(dtReal);
  else if (j.estado === 'morto') { const J = j.jog, a = j.assassino; if (a) { J.yaw += difAng(olharPara(J.pos.x, J.pos.z, a.pos.x, a.pos.z), J.yaw) * Math.min(1, dtReal * 3); J.pitch += (.28 - J.pitch) * Math.min(1, dtReal * 3); } if (j.tEstado > 1.5 && hud.$('#morte').hidden) { hud.$('#porque').textContent = j.causa.titulo; hud.$('#como').textContent = j.causa.dica; hud.$('#voltar').textContent = j.visto.senta || !j.mundo.barreiras.grade ? 'Voltar pra fogueira' : 'Acender de novo'; hud.painel('morte'); soltarMouse(); } if (j.tEstado > 2 && (entrada.novas.has('Space') || entrada.novas.has('Enter') || entrada.novas.has('KeyE'))) renascer(); }
  if (dt > 0 && j.estado !== 'fim') {
    tNav -= dt; if (tNav <= 0) { tNav = .25; j.mundo.espalhar(j.jog.pos.x, j.jog.pos.z); }
    if (j.estado !== 'sentado') { for (const i of j.inimigos) i.atualizar(dt); j.chefe.atualizar(dt); bolas(dt); }
  }
  if (j.venceu !== undefined && j.venceu !== null) { j.venceu += dtReal; if (j.venceu > 1.4) j.ritmo = 1; if (j.venceu > 5) { j.venceu = null; const m = Math.floor(j.tempoJogo / 60), s = Math.floor(j.tempoJogo % 60); hud.$('#placar').textContent = `${m} min ${s} s, ${j.mortes === 0 ? 'sem apagar nenhuma vez' : j.mortes === 1 ? 'apagou 1 vez' : `apagou ${j.mortes} vezes`}, ${j.jog.peixes} ${j.jog.peixes === 1 ? 'peixe' : 'peixes'}.`; j.mudar('fim'); hud.painel('fim'); soltarMouse(); } }
  hud.passo(dtReal); limparQuadro();
}
let larg = 0, alt = 0, escala = 1;
function medir() { larg = innerWidth; alt = innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * escala); rend.setSize(larg, alt, false); j.jog.cam.aspect = j.jog.camMao.aspect = larg / alt; j.jog.cam.updateProjectionMatrix(); j.jog.camMao.updateProjectionMatrix(); }
addEventListener('resize', medir); medir();
function animar(dt) { const J = j.jog; J.desenhar(dt, j.tempo); for (const i of j.inimigos) i.desenhar(dt); j.chefe.desenhar(dt); j.efeitos.atualizar(dt); j.cenario.atualizar(j.tempo, dt, J.cam, rend.domElement.height); }
function desenhar(dt) {
  const J = j.jog; animar(dt);
  if (j.estado === 'titulo') { J.cam.position.set(Math.sin(j.tempo * .1) * .5, 1.5, 8.6); J.cam.rotation.set(.12, Math.sin(j.tempo * .13) * .06, 0); }
  hud.vida(J.vida, J.vidaMax); hud.folego(J.folego, N.jogador.folegoMax); hud.cha(J.cha, N.cha.quantidade); hud.vinheta(Math.max(J.dor * .9, J.vivo && J.vida < J.vidaMax * .3 ? .3 : 0)); hud.chefe(j.chefe.ativa && J.vivo ? j.chefe : null);
  j.cenario.cortina.visible = !j.vencido;
  rend.clear(); rend.render(cena, J.cam); if (j.estado !== 'titulo') { rend.clearDepth(); rend.render(J.cenaMao, J.camMao); }
}
let ant = 0, acum = 0; const PASSO = 1 / 60;
function quadro(t) { requestAnimationFrame(quadro); if (j.manual) return; const dt = Math.min(.1, (t - ant) / 1000 || 0); ant = t; acum += dt; let n = 0; while (acum >= PASSO && n < 6) { passo(PASSO); acum -= PASSO; n++; } if (n === 6) acum = 0; desenhar(dt * j.ritmo || dt); }
j.passo = passo; j.desenhar = desenhar; j.animar = animar; j.rend = rend; j.entrada = entrada;
hud.mostrar(false); requestAnimationFrame(quadro);
