// Junta tudo: laço do jogo, regras, dicas na hora certa, menus e final.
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
const ONDE = [ // tipo, x, z, pra onde olha
  ['toco', 0, 17, Math.PI], ['toco', 21, 4, Math.PI / 2], ['toco', 26, 9, Math.PI / 2], ['redoma', 28.5, 2, Math.PI / 2],
  ['lume', 24, -20, Math.PI], ['redoma', 21, -20, Math.PI], ['lume', 30, -25, Math.PI], ['toco', 17.5, -14, -Math.PI / 2],
];
const NA_FOGUEIRA = { x: 0, z: 4.8, yaw: 0 };
const $ = hud.$, limitar = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------- cena
const canvas = $('#tela');
let rend;
try { rend = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) {
  $('#erro').hidden = false; $('#erro').textContent = 'Este navegador não conseguiu abrir o 3D (WebGL). Tente o Chrome atualizado.'; throw e;
}
rend.autoClear = false;
const cena = new THREE.Scene(), ceuLuz = new THREE.HemisphereLight(0xffd9c0, 0x6a5a9a, 2.1), sol = new THREE.DirectionalLight(0xffb27a, 1.7);
sol.position.set(-6, 4, -1.5); cena.add(ceuLuz, sol);

const j = {
  cena, som, tempo: 0, estado: 'titulo', tEstado: 0, ritmo: 1, pausaGolpe: 0, visto: {}, mortes: 0, tempoJogo: 0, tomouCha: false, inimigos: [], sono: 0, vencido: false,
  mudar(e) { this.estado = e; this.tEstado = 0; },
  tremer(f, x, z) { const d = Math.hypot(this.jog.pos.x - x, this.jog.pos.z - z); this.jog.tremor = Math.max(this.jog.tremor, f * Math.max(0, 1 - d / 16)); },
  // ----- o que acontece quando...
  angulo(i) { const J = this.jog; return difAng(olharPara(J.pos.x, J.pos.z, i.pos.x, i.pos.z), J.yaw); },
  lado(i) { return -Math.sin(this.angulo(i)) * .85; },
  aoAvisar(i) {
    const a = this.angulo(i); if (Math.abs(a) > .8) hud.dano(-a, '#ffd08a'); // golpe vindo de fora da tela: arco amarelo mostra de onde
    if (!this.visto.desvio && i.tipo !== 'lume') this.licao = { t: 0 };
  },
  aoDesviar() { if (this.licao) this.ritmo = 1; this.licao = null; this.visto.desvio = true; hud.tirar('desvio'); },
  aoEsquivar() { if ((this.tEsq || 0) < this.tempo - .4) { this.tEsq = this.tempo; som.esquiva(); } },
  aoAcertar(i, r, lance) {
    const p = i.pos, J = this.jog, dx = p.x - J.pos.x, dz = p.z - J.pos.z, d = Math.hypot(dx, dz) || 1, x = p.x - dx / d * i.d.raio, z = p.z - dz / d * i.d.raio;
    if (r === 'vidro') {
      som.vidro(); this.efeitos.soltar(7, x, 1.4, z, 0xe8f6ff, { forca: 4, tam: .04, vida: .3 }); this.pausaGolpe = .05; J.tremor = Math.max(J.tremor, .22);
      if (i.tipo === 'redoma') hud.aviso('', 'O vidro segurou. Espere ela levantar.', 2.5); return;
    }
    if (i.vivo) i.recuar?.(dx / d, dz / d, lance === 2 ? 5.5 : 3.2);
    som.acerto(lance === 2); this.pausaGolpe = lance === 2 ? .085 : .055; J.tremor = Math.max(J.tremor, lance === 2 ? .34 : .2);
    this.efeitos.soltar(lance === 2 ? 14 : 8, x, 1.3, z, i.m.cor, { forca: 4.5, sobe: 2.6 }); this.visto.golpe = true; hud.tirar('golpe');
  },
  aoApagar() { this.visto.apagou = true; },
  aoAcordarChefe() { this.mundo.porBarreira('veu', true); som.acorda(); hud.aviso(N.chefe.nome, 'Cem anos de olho aberto.', 3.5); },
  aoDerreter() { this.pausaGolpe = .2; this.jog.tremor = .6; hud.aviso('', 'O vestido derreteu. Agora ela é mais rápida.', 3.5); },
  aoVencer() { this.ritmo = .25; this.venceu = .001; this.vencido = true; this.mundo.porBarreira('veu', false); hud.tirarTodos(); this.salvar(); },
  aoMorrer(causa, quem) { this.mortes++; this.mudar('morto'); this.assassino = quem; this.causa = causa; this.ritmo = .35; this.licao = null; som.morte(); hud.tirarTodos(); this.salvar(); },
  rebater() {
    const J = this.jog; for (const b of this.efeitos.bolas) {
      if (!b.viva || b.volta) continue; const d = Math.hypot(b.x - J.pos.x, b.z - J.pos.z);
      if (d > N.golpe.rebateAlcance || (Math.abs(difAng(olharPara(J.pos.x, J.pos.z, b.x, b.z), J.yaw)) > 1.15 && d > .8)) continue;
      b.volta = true; b.t = 0; b.h.material.color.set(0x7fd8ff); som.rebate(); this.pausaGolpe = .07; J.tremor = Math.max(J.tremor, .3);
      this.efeitos.soltar(10, b.x, b.y, b.z, 0xbfeaff, { forca: 5 }); this.visto.rebate = true;
    }
  },
  salvar() {
    const dados = { grade: this.mundo.barreiras.grade, peixes: this.jog.peixes, vencido: this.vencido, mortes: this.mortes, tempo: this.tempoJogo, visto: this.visto, cha: this.tomouCha };
    try { localStorage.setItem('pavio', JSON.stringify(dados)); } catch { /* sem armazenamento: segue sem salvar */ }
  },
};
j.mundo = new Mundo(cena); j.efeitos = new Efeitos(cena); j.cenario = new Cenario(cena, j.mundo); j.jog = new Jogador(j); j.chefe = new Chefe(j);
j.inimigos = ONDE.map((o) => new Inimigo(j, ...o)); j.pesca = new Pesca(j);
window.pavio = j;

// ---------- progresso salvo
let salvo = null; try { salvo = JSON.parse(localStorage.getItem('pavio')); } catch { /* nada salvo */ }
if (salvo) {
  j.jog.peixes = salvo.peixes || 0; j.mortes = salvo.mortes || 0; j.tempoJogo = salvo.tempo || 0; j.tomouCha = !!salvo.cha; Object.assign(j.visto, salvo.visto);
  if (salvo.grade === false) j.mundo.porBarreira('grade', false);
  if (salvo.vencido) { j.vencido = true; j.chefe.derrotada = true; j.chefe.reviver(); for (const i of j.inimigos) { i.vivo = false; i.mudar('apagado'); } dormir(1); }
  j.jog.renascer(voltaPraFogueira() ? NA_FOGUEIRA : LUGAR.inicio);
}
function voltaPraFogueira() { return !!j.visto.senta || !j.mundo.barreiras.grade; }
function dormir(k) { j.sono = k; j.cenario.dormir(k); ceuLuz.intensity = 2.1 - k * 1.1; sol.intensity = 1.7 - k * 1.35; sol.color.set(0xffb27a).lerp(new THREE.Color(0x9fb8ff), k); }

// ---------- descanso, morte, menus
function descansar() { j.jog.encher(); j.efeitos.limpar(); if (!j.vencido) { for (const i of j.inimigos) i.reviver(); j.chefe.reviver(); } j.mundo.porBarreira('veu', false); }
function continuar() { const e = j.voltaPra || 'jogando'; jogar(); if (e !== 'jogando') { j.mudar(e); j.tEstado = 1; } j.voltaPra = null; }
function jogar() { som.iniciar(); hud.painel(null); hud.mostrar(true); prenderMouse(); j.mudar('jogando'); soltarTudo(); }
function entrar() {
  jogar(); // a trava do mouse vem antes: a tela cheia gasta o clique, e sem clique o navegador nega a trava
  if (/Android/i.test(navigator.userAgent) && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}
function renascer() {
  if (j.estado !== 'morto') return; descansar(); j.jog.renascer(voltaPraFogueira() ? NA_FOGUEIRA : LUGAR.inicio); j.ritmo = 1; jogar();
  if (!j.jog.peixes && voltaPraFogueira()) hud.aviso('', 'Tem um lago à esquerda daqui. Cada peixe novo deixa sua vela maior.', 6); // ajuda gentil pra quem tá apanhando
}
function doZero() { j.salvar = () => {}; try { localStorage.removeItem('pavio'); } catch { /* nada */ } location.reload(); }
function pausar() {
  if (!['jogando', 'sentado', 'pescando'].includes(j.estado)) return; j.voltaPra = j.estado; j.mudar('pausa'); const V = j.visto, l = [[TECLA.wasd, 'andar'], [TECLA.mouse, 'olhar']];
  if (V.golpe) l.push([TECLA.clique, 'golpear']); if (V.desvio) l.push([TECLA.espaco, 'desviar']); if (j.tomouCha) l.push([TECLA.q, 'tomar chá']); if (V.senta) l.push([TECLA.e, 'usar']);
  $('#teclas').innerHTML = l.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join(''); hud.painel('pausa'); soltarMouse(); som.suspender();
}
$('#jogar').onclick = entrar; $('#voltar').onclick = renascer; $('#continuar').onclick = continuar; $('#ficar').onclick = jogar; $('#zerar').onclick = $('#outra').onclick = doZero;
$('#zerar').hidden = !salvo; if (salvo) $('#jogar').textContent = 'Continuar';
$('#semmouse').hidden = matchMedia('(any-pointer: fine)').matches; // tablet sem mouse ligado: avisa antes de entrar
$('#som').onclick = () => { som.calar(!som.mudo); $('#som').textContent = som.mudo ? 'Ligar o som' : 'Desligar o som'; };
$('#cheia').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
const sens = $('#sens'); try { sens.value = localStorage.getItem('pavio-mouse') || 1; } catch { /* padrão */ }
sens.oninput = () => { entrada.sensibilidade = +sens.value; try { localStorage.setItem('pavio-mouse', sens.value); } catch { /* nada */ } }; entrada.sensibilidade = +sens.value;
canvas.addEventListener('pointerdown', () => { if (!entrada.travado && ['jogando', 'pescando', 'sentado'].includes(j.estado)) prenderMouse(); });
ligarEntrada(canvas); entrada.aoSoltarMouse = pausar; document.addEventListener('visibilitychange', () => { if (document.hidden) { pausar(); som.suspender(); } else if (!['titulo', 'pausa'].includes(j.estado)) som.iniciar(); });

// ---------- usar coisas (só mostra o E quando ele serve)
const brigando = (i) => i.vivo && ['nota', 'persegue', 'prepara', 'golpe', 'recupera'].includes(i.estado);
function interagir() {
  const p = j.jog.pos, F = LUGAR.fogueira, perigo = j.inimigos.some((i) => brigando(i) && i.distJ() < 12), grade = j.mundo.barreiras.grade; let algo = null;
  if (Math.hypot(p.x - F.x, p.z - F.z) < 3.1 && !perigo) algo = ['descansar', () => {
    j.mudar('sentado'); j.visto.senta = true; descansar(); som.descanso(); hud.tirarTodos();
    hud.aviso('', j.vencido ? 'Ninguém mais precisa de você acordado.' : 'Vela cheia, chá quente. As outras velas acenderam de novo.', 4); j.salvar();
  }];
  else if (p.x < -20.6 && p.x > -24 && Math.abs(p.z - 2) < 1.4) algo = ['pescar', () => j.pesca.comecar()];
  else if (grade && Math.abs(p.x) < 2.6 && p.z < -8 && p.z > -11) algo = ['levantar a grade', () => { j.mundo.porBarreira('grade', false); som.alavanca(); hud.aviso('', 'Atalho aberto: a fogueira fica logo ali.', 4); j.salvar(); }];
  else if (grade && Math.abs(p.x) < 2.6 && p.z > -8 && p.z < -5.6 && j.tempo - (j.avisoGrade ?? -9) > 6) { j.avisoGrade = j.tempo; hud.aviso('', 'A grade só abre pelo outro lado. Dê a volta pela direita.', 3.5); }
  if (!algo) return hud.tirar('usar');
  hud.pedir('usar', TECLA.e, algo[0]); if (entrada.novas.has('KeyE')) { hud.tirar('usar'); algo[1](); }
}

// ---------- cada tecla aparece na hora em que serve e some depois de aprendida
function licoes(dt) {
  const J = j.jog, V = j.visto;
  if (!V.andou) { hud.pedir('andar', TECLA.wasd, 'andar'); if (J.andou > 3) V.andou = true; } else hud.tirar('andar');
  if (!V.olhou) { hud.pedir('olhar', TECLA.mouse, 'olhar'); j.yaw0 ??= J.yaw; if (Math.abs(J.yaw - j.yaw0) > .35) V.olhou = true; } else hud.tirar('olhar');
  if (entrada.livre && !entrada.prendeu && !V.livre && V.andou) { V.livre = true; hud.aviso('', 'Este navegador não prende o mouse. Leve ele até a borda pra continuar virando; as setas também viram.', 6); }
  let perto = null, dm = 1e9; for (const i of j.inimigos) if (brigando(i)) { const d = i.distJ(); if (d < dm) { dm = d; perto = i; } }
  if (perto && !V[perto.tipo] && dm < 12) { V[perto.tipo] = true; hud.aviso(...REGRAS[perto.tipo], 5.5); }
  if (!V.golpe && perto && dm < 3.6 && !j.licao) hud.pedir('golpe', TECLA.clique, 'golpear'); else hud.tirar('golpe');
  if (!V.rebate && !j.licao && j.efeitos.bolas.some((b) => b.viva && !b.volta && Math.hypot(b.x - J.pos.x, b.z - J.pos.z) < 6)) hud.pedir('rebate', TECLA.clique, 'rebater'); else hud.tirar('rebate');
  if (j.licao) { // primeiro golpe da vida: o tempo freia pra dar pra ler
    j.licao.t += dt; if (j.licao.t > .3 && j.ritmo === 1) j.ritmo = .2; hud.pedir('desvio', TECLA.espaco, 'desviar');
    if (j.licao.t > 1.3) { j.licao = null; j.ritmo = 1; hud.tirar('desvio'); }
  }
  if (J.vida < J.vidaMax * .55 && J.cha > 0 && !j.tomouCha && J.chaT < 0) hud.pedir('cha', TECLA.q, 'tomar chá'); else hud.tirar('cha');
}

// ---------- bolas de fogo
function bolas(dt) {
  const J = j.jog; for (const b of j.efeitos.bolas) {
    if (!b.viva) continue; b.t += dt; const fim = () => { b.viva = false; b.g.visible = false; };
    if (b.volta) {
      const D = b.dono, dx = D.pos.x - b.x, dz = D.pos.z - b.z, d = Math.hypot(dx, dz) || 1, v = N.lume.fogoVolta, chefe = D.tipo === 'chefe';
      b.x += dx / d * v * dt; b.z += dz / d * v * dt; b.y += ((chefe ? 2 : 1.2) - b.y) * dt * 6;
      if (d < D.d.raio + .4 || b.t > 3) {
        fim(); if (D.vivo && D.levarGolpe(chefe ? N.chefe.danoRebatido : N.lume.danoVolta, true) !== 'vidro') { som.acerto(true); j.efeitos.soltar(16, b.x, b.y, b.z, 0xffd08a, { forca: 5, sobe: 3 }); j.pausaGolpe = .06; }
      }
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const c = j.mundo.em(b.x, b.z);
      if (Math.hypot(b.x - J.pos.x, b.z - J.pos.z) < .55) { if (J.levarDano(b.dano, b, b.causa, b.dono) !== 'desviou') { fim(); j.efeitos.soltar(12, b.x, b.y, b.z, 0xff9a4a, { forca: 4 }); } }
      else if (b.t > 5 || c === 1 || c === 2) { fim(); j.efeitos.soltar(10, b.x, b.y, b.z, 0xff9a4a, { forca: 3 }); }
    }
    b.g.position.set(b.x, b.y, b.z);
  }
}

// ---------- final: ela dorme, anoitece, a ruína apaga vela por vela
function final(dt) {
  if (!j.venceu) return; j.venceu += dt; const v = j.venceu; if (v > 1.3) j.ritmo = 1; if (v > 1.6) dormir(limitar((v - 1.6) / 5));
  for (const [k, i] of j.inimigos.entries()) if (i.vivo && v > 2 + k * .4) i.apagar();
  if (v > 8 && j.estado === 'jogando') {
    j.venceu = 0; const m = Math.floor(j.tempoJogo / 60), s = Math.floor(j.tempoJogo % 60), n = j.jog.peixes;
    const apagou = j.mortes === 0 ? 'Sua chama não apagou nenhuma vez' : j.mortes === 1 ? 'Sua chama apagou 1 vez' : `Sua chama apagou ${j.mortes} vezes`;
    $('#placar').textContent = `${m} min ${s} s. ${apagou}${n ? `, e ${n} ${n === 1 ? 'peixe te conhece' : 'peixes te conhecem'}` : ''}.`;
    j.mudar('fim'); hud.tirarTodos(); hud.painel('fim'); soltarMouse(); j.salvar();
  }
}
function ambiente(dt) {
  const p = j.jog.pos, C = j.chefe, d = Math.hypot(p.x, p.z - 2); let q = 'ruina';
  if (j.estado === 'morto' || C.estado === 'derrete' || (j.venceu && j.venceu < 1.6)) q = 'silencio'; else if (C.ativa) q = C.fase ? 'chefe2' : 'chefe1'; else if (j.vencido) q = 'fim';
  else if (j.inimigos.some((i) => brigando(i) && i.distJ() < 14)) q = 'luta'; else if (p.x < -12 || d < 6.5 || j.estado === 'sentado') q = 'lago';
  som.ambiente(dt, { fogo: limitar(1 - d / 10), jardim: limitar((-11 - p.x) / 4), t: j.tempo, quer: q });
  if (p.x < -10 && Math.random() < dt * 2.2) { // folhas caindo no jardim
    const c = j.cenario.copas[Math.random() * 3 | 0]; j.efeitos.soltar(1, c[0], 3.4, c[1], [0xff9a7a, 0xffc77a, 0xf09ab0][Math.random() * 3 | 0], { area: 2.6, forca: .7, sobe: -.5, peso: .12, vida: 6, tam: .055 });
  }
}

// ---------- um passo de jogo (fatias de no máximo 1/50 s)
let tNav = 0;
function passo(real) {
  const novas = entrada.novas; let dt = real * j.ritmo; if (j.pausaGolpe > 0) { j.pausaGolpe -= real; dt = 0; }
  if (['titulo', 'pausa', 'fim'].includes(j.estado)) { j.tempo += real; if (j.estado === 'pausa' && novas.has('KeyP')) continuar(); if (j.estado === 'fim') ambiente(real); limparQuadro(); return; }
  j.tempo += dt; j.tEstado += real; j.tempoJogo += real;
  if (['jogando', 'sentado', 'pescando'].includes(j.estado) && (novas.has('KeyP') || (novas.has('Escape') && !entrada.travado))) { limparQuadro(); return pausar(); }
  if (j.estado === 'jogando') {
    j.jog.olhar(real); if (dt > 0) j.jog.atualizar(dt); if (j.estado === 'jogando') interagir(); if (j.estado === 'jogando') licoes(real);
  } else if (j.estado === 'sentado') {
    j.jog.olhar(real); if (j.tEstado > .6) { hud.pedir('levanta', TECLA.e, 'levantar'); hud.pedir('pausa', TECLA.p, 'pausa e ajustes'); if (['KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].some((k) => novas.has(k))) { hud.tirarTodos(); j.mudar('jogando'); } }
  } else if (j.estado === 'pescando') j.pesca.atualizar(real);
  else if (j.estado === 'morto') { // a câmera vira pra quem te apagou, pra você entender
    const J = j.jog, a = j.assassino, k = Math.min(1, real * 3); if (a) { J.yaw += difAng(olharPara(J.pos.x, J.pos.z, a.pos.x, a.pos.z), J.yaw) * k; J.pitch += (.22 - J.pitch) * k;
      const dx = J.pos.x - a.pos.x, dz = J.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1, falta = Math.min(a.d.raio + 1.9 - d, real * 2.5); // colado demais só se via um borrão: recua até ele caber na tela
      if (falta > 0) { J.pos.x += dx / d * falta; J.pos.z += dz / d * falta; j.mundo.colidir(J.pos, N.jogador.raio); } }
    if (j.tEstado > 1.5 && $('#morte').hidden) { $('#porque').textContent = j.causa.titulo; $('#como').textContent = j.causa.dica; $('#voltar').textContent = voltaPraFogueira() ? 'Voltar pra fogueira' : 'Acender de novo'; hud.painel('morte'); }
    if (j.tEstado > 2.2 && (entrada.clique || novas.has('Space') || novas.has('Enter') || novas.has('KeyE'))) { limparQuadro(); return renascer(); }
  }
  if (dt > 0) {
    tNav -= dt; if (tNav <= 0) { tNav = .25; j.mundo.espalhar(j.jog.pos.x, j.jog.pos.z); }
    if (j.estado !== 'sentado' && j.estado !== 'pescando') { for (const i of j.inimigos) i.atualizar(dt); j.chefe.atualizar(dt); bolas(dt); }
  }
  final(real); ambiente(real); hud.passo(real); limparQuadro();
}

// ---------- desenho, com resolução que se ajusta sozinha ao aparelho
let escala = (navigator.deviceMemory || 8) <= 4 ? .84 : 1, teto = 1, soma = 0, quadros = 0, boas = 0, antes = 0, calma = 0;
function medir() {
  const l = innerWidth, a = innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * escala); rend.setSize(l, a, false);
  for (const c of [j.jog.cam, j.jog.camMao]) { c.aspect = l / a; c.updateProjectionMatrix(); }
}
addEventListener('resize', medir); medir();
function ajustar(dt) {
  soma += dt; if (++quadros < 45) return; const m = soma / quadros; soma = quadros = 0; if (calma > 0) { calma--; return; }
  if (antes && m > antes * .94) { escala = Math.min(1, escala / .84); antes = 0; calma = 25; return medir(); } // baixar não ajudou: devolve a nitidez e espera
  antes = 0;
  if (m > 1 / 52 && escala > .5) { teto = escala; antes = m; escala = Math.max(.5, escala * .84); boas = 0; medir(); }
  else if (m < 1 / 56 && escala < teto * .95 && ++boas > 8) { boas = 0; escala = Math.min(1, escala * 1.08); medir(); }
}
function animar(dt) {
  const J = j.jog, alt = rend.domElement.height; J.desenhar(dt, j.tempo); for (const i of j.inimigos) i.desenhar(dt); j.chefe.desenhar(dt);
  j.efeitos.uf.alt.value = alt * .69; j.efeitos.atualizar(dt); j.cenario.atualizar(j.tempo, dt, J.cam, alt);
}
function desenhar(dt) {
  const J = j.jog; animar(dt);
  if (j.estado === 'titulo') { J.cam.position.set(-.6 + Math.sin(j.tempo * .1) * .4, 1.35, 8.2); J.cam.rotation.set(.1, .36 + Math.sin(j.tempo * .13) * .05, 0); }
  hud.vida(J.vida, J.vidaMax); hud.folego(J.folego, N.jogador.folegoMax); hud.cha(J.cha, N.cha.quantidade);
  hud.vinheta(Math.max(J.dor * .9, J.vivo && J.vida < J.vidaMax * .3 ? .3 : 0)); hud.chefe(j.chefe.ativa && J.vivo ? j.chefe : null);
  hud.perigo(J.vivo && j.estado === 'jogando' ? j.efeitos.perigo(J.pos.x, J.pos.z) : 0); hud.borda(entrada.travado ? 0 : entrada.bordaX); j.cenario.cortina.visible = !j.vencido;
  rend.clear(); rend.render(cena, J.cam); if (j.estado !== 'titulo') { rend.clearDepth(); rend.render(J.cenaMao, J.camMao); }
}
let ant = 0;
function quadro(t) { // simula exatamente o tempo que passou, em fatias curtas: liso em tela de 60, 90 ou 120 Hz
  requestAnimationFrame(quadro); if (j.manual) return;
  const dt = Math.max(.001, Math.min(.1, (t - ant) / 1000 || 0)), n = Math.ceil(dt * 50); ant = t; ajustar(dt);
  for (let i = 0; i < n; i++) passo(dt / n);
  desenhar(j.estado === 'jogando' || j.estado === 'morto' ? dt * j.ritmo : dt);
}
Object.assign(j, { passo, desenhar, animar, ajustar, rend, entrada, dormir });
hud.mostrar(false); requestAnimationFrame(quadro);
