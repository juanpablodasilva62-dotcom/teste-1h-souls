// Estearina, a insone. Duas fases. Junta as três regras: sair do lado, esperar a abertura, rebater o fogo.
import * as THREE from 'three';
import { N } from './numeros.js';
import { LUGAR } from './mundo.js';
import { montarChefe } from './formas-chefe.js';
import { frente, olharPara, difAng } from './inimigos.js';
import { sombra } from './efeitos.js';

const mola = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const CAUSAS_CHEFE = {
  varrida: { titulo: 'Estearina te varreu com o castiçal.', dica: 'A varrida pega o leque na frente dela. Recue, ou atravesse com o desvio e bata pelas costas.' },
  salto: { titulo: 'Estearina caiu em cima de você.', dica: 'O círculo no chão marca onde ela cai. Saia dele e volte pra bater: ela demora a levantar.' },
  tiros: { titulo: 'O fogo de Estearina te apagou.', dica: 'É o mesmo fogo do Lume: golpeie a bola quando ela chegar perto.' },
  anel: { titulo: 'A onda de cera te derrubou.', dica: 'Não dá pra correr da onda. Desvie na direção dela, bem na hora em que chega.' },
  investida: { titulo: 'Estearina te atropelou.', dica: 'A investida é reta e, na segunda fase, vem duas vezes. Saia pro lado nas duas.' },
};

export class Chefe {
  constructor(j) {
    this.j = j; this.tipo = 'chefe'; this.d = N.chefe; this.pos = new THREE.Vector3(); this.m = montarChefe(); this.s = sombra(2.5); j.cena.add(this.m.grupo, this.s); this.derrotada = false; this.reviver();
  }
  reviver() {
    this.largar(); this.fase = 0; this.vida = this.d.vidas[0]; this.vivo = !this.derrotada; this.pos.set(LUGAR.arena.x, 0, LUGAR.arena.z - 6); this.yaw = Math.PI; this.altura = 0; this.ultimo = ''; this.rep = 0; this.onda = null;
    this.a = { chama: .6, quente: 0, achata: 1, deita: 0, braco: 0, gira: 0, baixa: 0, ergue: 0, piscar: 0, derrete: 0 }; this.mudar(this.derrotada ? 'apagada' : 'dorme'); this.desenhar(0);
  }
  get ativa() { return this.vivo && this.estado !== 'dorme'; }
  get protegido() { return ['acorda', 'derrete', 'dorme'].includes(this.estado); }
  largar() { if (this.marca) { this.marca.soltar(); this.marca = null; } if (this.onda) { this.onda.m.soltar(); this.onda = null; } }
  mudar(e) { this.estado = e; this.t = 0; this.feito = false; }
  distJ() { return Math.hypot(this.j.jog.pos.x - this.pos.x, this.j.jog.pos.z - this.pos.z); }
  virar(alvo, v, dt) { const d = difAng(alvo, this.yaw), m = v * dt; this.yaw += Math.max(-m, Math.min(m, d)); }
  mover(dx, dz, v, dt) { this.pos.x += dx * v * dt; this.pos.z += dz * v * dt; this.j.mundo.colidir(this.pos, this.d.raio); this.pos.z = Math.min(this.pos.z, -20.6); }
  levarGolpe(dano) {
    if (!this.vivo || this.protegido) return 'vidro';
    if (this.estado === 'recupera') dano *= 1.25;
    this.vida -= dano; this.a.piscar = 1;
    if (this.vida <= 0) {
      this.largar();
      if (this.fase === 0) { this.vida = 0; this.mudar('derrete'); this.j.efeitos.limpar(); this.j.som.derrete(); this.j.aoDerreter(); for (let n = 0; n < 3; n++) this.j.efeitos.soltar(16, this.pos.x, .6 + n * .5, this.pos.z, 0xffe3b8, { forca: 7, sobe: 5, tam: .13, area: 1.4, vida: 1.1 }); return 'acertou'; }
      this.vivo = false; this.derrotada = true; this.mudar('apagada'); this.j.efeitos.limpar(); this.j.som.apagarChefe(); for (let n = 0; n < 4; n++) this.j.efeitos.fumaca(8, this.pos.x, 2 + n * .5, this.pos.z, { area: 1.2, tam: 1.6, vida: 3 }); this.j.aoVencer(); return 'apagou';
    }
    return 'acertou';
  }
  escolher(d) {
    const f = this.fase, op = [];
    if (d < 5.2) op.push(['varrida', 5], ['salto', 2], ['anel', f ? 3 : 0]); else op.push(['salto', 3], ['tiros', 4], ['investida', f ? 4 : 2], ['anel', f ? 1 : 0]);
    const lista = op.filter(([n, p]) => p > 0 && !(n === this.ultimo && this.rep > 0)); let s = Math.random() * lista.reduce((a, o) => a + o[1], 0);
    for (const [n, p] of lista) { s -= p; if (s <= 0) { this.rep = n === this.ultimo ? this.rep + 1 : 0; this.ultimo = n; return n; } } return lista[0][0];
  }
  comecar(nome, curto = false) {
    this.golpe = nome; this.g = this.d[nome]; this.prep = curto ? this.g.segundo : this.g.preparo * (this.fase ? .88 : 1); this.mudar('prepara'); this.n = 0; this.j.som.aviso(this.prep, 'chefe', this.j.lado(this));
    const E = this.j.efeitos, cor = 0xff5a3c;
    if (nome === 'varrida') { this.marca = E.marca('leque', cor); this.marca.u.meia.value = this.g.meia; }
    if (nome === 'salto') { this.marca = E.marca('circulo', cor); this.alvo = { x: this.j.jog.pos.x, z: this.j.jog.pos.z }; }
    if (nome === 'investida') this.marca = E.marca('faixa', cor);
    if (nome === 'anel') this.marca = E.marca('circulo', cor);
    this.j.aoAvisar(this);
  }
  atualizar(dt) {
    this.t += dt; const J = this.j.jog, p = J.pos, d = this.distJ(), alvo = olharPara(this.pos.x, this.pos.z, p.x, p.z), D = this.d, f = this.fase;
    this.passoOnda(dt);
    if (!this.vivo) return;
    const [fx, fz] = frente(this.yaw);
    if (this.estado === 'dorme') { if (J.vivo && p.z < -20.6 && Math.abs(p.x) < 12) { this.mudar('acorda'); this.j.aoAcordarChefe(); } return; }
    if (this.estado === 'acorda') { this.virar(alvo, 2, dt); if (this.t > 2.4) { this.mudar('anda'); this.espera = .6; } return; }
    if (this.estado === 'derrete') { this.virar(alvo, 2, dt); this.vida = D.vidas[1] * Math.min(1, this.t / 2.6); if (this.t > 2.9) { this.fase = 1; this.vida = D.vidas[1]; this.mudar('anda'); this.espera = .3; this.forcado = 'anel'; } return; }
    if (!J.vivo) { this.largar(); if (this.estado !== 'anda') this.mudar('anda'); return; }
    if (this.estado === 'anda') {
      this.virar(alvo, 3.2, dt); if (d > 3.1) { const [ax, az] = frente(alvo); this.mover(ax, az, D.velocidade[f], dt); }
      if (this.t > this.espera && Math.abs(difAng(alvo, this.yaw)) < .5) { const g = this.forcado || this.escolher(d); this.forcado = null; this.comecar(g); }
      return;
    }
    const G = this.g;
    if (this.estado === 'prepara') {
      const k = this.t / this.prep;
      if (k < .65) this.virar(alvo, 3.4, dt);
      if (this.golpe === 'salto' && k < .6) { this.alvo.x = mola(this.alvo.x, p.x, 8, dt); this.alvo.z = Math.min(-21, mola(this.alvo.z, p.z, 8, dt)); }
      if (this.marca) {
        this.marca.u.prog.value = k;
        if (this.golpe === 'varrida') this.marca.por(this.pos.x, this.pos.z, this.yaw, G.raio, G.raio);
        if (this.golpe === 'salto') this.marca.por(this.alvo.x, this.alvo.z, 0, G.raio, G.raio);
        if (this.golpe === 'investida') { const c = (G.distancia + D.raio) / 2; this.marca.por(this.pos.x + fx * c, this.pos.z + fz * c, this.yaw, G.largura, c); }
        if (this.golpe === 'anel') this.marca.por(this.pos.x, this.pos.z, 0, 2.2, 2.2);
      }
      if (this.t >= this.prep) { this.mudar('golpe'); this.de = { x: this.pos.x, z: this.pos.z }; this.j.som.soltar('chefe'); }
      return;
    }
    if (this.estado === 'golpe') {
      if (this.golpe === 'varrida') {
        if (!this.feito && this.t > .08) { this.feito = true; if (this.j.efeitos.dentro(this.marca, p.x, p.z)) J.levarDano(G.dano, this.pos, CAUSAS_CHEFE.varrida, this); this.j.tremer(.2, this.pos.x, this.pos.z); }
        if (this.t > .35) this.fim();
      } else if (this.golpe === 'salto') {
        const k = Math.min(1, this.t / .34); this.pos.x = this.de.x + (this.alvo.x - this.de.x) * k; this.pos.z = this.de.z + (this.alvo.z - this.de.z) * k; this.altura = Math.sin(k * Math.PI) * 2.6;
        if (k >= 1) { this.altura = 0; this.mover(0, 0, 0, dt); this.j.som.impacto(); this.j.tremer(.55, this.pos.x, this.pos.z); this.j.efeitos.soltar(24, this.pos.x, .15, this.pos.z, 0xffe3b8, { forca: 8, sobe: 4, tam: .12, area: 1.5 }); if (this.j.efeitos.dentro(this.marca, p.x, p.z)) J.levarDano(G.dano, this.pos, CAUSAS_CHEFE.salto, this); this.fim(); }
      } else if (this.golpe === 'tiros') {
        this.virar(alvo, 5, dt);
        if (this.t > this.n * G.intervalo) { this.n++; const x = this.pos.x + fx * 1.2, z = this.pos.z + fz * 1.2, dx = p.x - x, dz = p.z - z, q = Math.hypot(dx, dz) || 1; this.j.efeitos.bola(x, 2.3, z, dx / q * G.fogo, -.9 * G.fogo / q, dz / q * G.fogo, this, G.dano, CAUSAS_CHEFE.tiros); this.j.som.cuspe(); this.a.quente = 1; }
        if (this.n >= G.vezes[f]) this.fim();
      } else if (this.golpe === 'anel') {
        this.onda = { m: this.j.efeitos.marca('onda', 0xff6a3c), r: 1.2, x: this.pos.x, z: this.pos.z, pegou: false }; this.j.som.impacto(); this.j.tremer(.4, this.pos.x, this.pos.z); this.fim();
      } else if (this.golpe === 'investida') {
        const v = G.distancia / G.golpe; this.mover(fx, fz, v, dt);
        if (!this.feito && d < D.raio + .65 && this.j.efeitos.dentro(this.marca, p.x, p.z)) { this.feito = true; if (J.levarDano(G.dano, this.pos, CAUSAS_CHEFE.investida, this) === 'acertou') this.t = G.golpe + .001; } // acertou: freia, não arrasta
        if (this.t > G.golpe) { if (f && !this.segunda) { this.segunda = true; this.largarMarca(); this.comecar('investida', true); } else { this.segunda = false; this.fim(); } }
      }
      return;
    }
    if (this.estado === 'recupera' && this.t > G.recupera * (f ? .85 : 1)) { this.mudar('anda'); const [a, b] = D.pausa[f]; this.espera = a + Math.random() * (b - a); }
  }
  largarMarca() { if (this.marca) { this.marca.soltar(); this.marca = null; } }
  fim() { this.largarMarca(); this.mudar('recupera'); }
  passoOnda(dt) {
    const o = this.onda; if (!o) return; o.r += this.d.anel.velocidade * dt; o.m.por(o.x, o.z, 0, o.r, o.r); o.m.u.alfa.value = Math.max(0, 1.1 - o.r / this.d.anel.ate); o.m.u.prog.value = 1;
    const p = this.j.jog.pos, d = Math.hypot(p.x - o.x, p.z - o.z);
    if (!o.pegou && Math.abs(d - o.r * .92) < .5) { if (this.j.jog.levarDano(this.d.anel.dano, o, CAUSAS_CHEFE.anel, this) !== 'desviou') o.pegou = true; else o.pegou = true; }
    if (o.r > this.d.anel.ate) { o.m.soltar(); this.onda = null; }
  }
  desenhar(dt) {
    const a = this.a, e = this.estado, q = dt || 1, g = this.golpe, k = this.prep ? Math.min(1, this.t / this.prep) : 0;
    let chama = 1, quente = 0, achata = 1, deita = -.06, braco = 0, gira = 0, baixa = 0, ergue = 0;
    if (e === 'dorme') { chama = .5; achata = .96; deita = -.2; }
    if (e === 'acorda') { const s = this.t > .8; chama = s ? 1.9 : .5; achata = s ? 1.1 : .96; ergue = s ? .8 : 0; deita = s ? .12 : -.2; }
    if (e === 'derrete') { chama = 1 + this.t * .7; quente = Math.min(1, this.t / 2); achata = 1 - .22 * Math.sin(Math.min(1, this.t / 2.6) * Math.PI); ergue = Math.sin(Math.min(1, this.t / 2.6) * Math.PI); deita = .2 * ergue; a.derrete = mola(a.derrete, 1, 1.6, q); }
    if (e === 'anda') { deita = -.1 + Math.sin(this.j.tempo * 6) * .02; achata = 1 + Math.sin(this.j.tempo * 6) * .025; }
    if (e === 'prepara') {
      const s = Math.min(1, k * 1.7); chama = 1 + k * 1.3; quente = k;
      if (g === 'varrida') { braco = -1.35 * s; gira = -.55 * s; baixa = s; } if (g === 'salto') { achata = 1 - .32 * s; ergue = .3 * s; } if (g === 'anel') { achata = 1 + .16 * s; ergue = 1.4 * s; deita = .12 * s; }
      if (g === 'investida') { deita = .16 * s; baixa = s; gira = .1; } if (g === 'tiros') { baixa = .75 * s; deita = .1 * s; }
    }
    if (e === 'golpe') { chama = 2; quente = 1; if (g === 'varrida') { braco = 1.3; gira = .85; baixa = 1; } if (g === 'salto') { achata = 1.22; ergue = 1; } if (g === 'investida') { deita = -.5; baixa = 1; } if (g === 'tiros') baixa = .85; if (g === 'anel') { achata = .74; ergue = -.4; } }
    if (e === 'recupera') { chama = .55; achata = g === 'salto' || g === 'anel' ? .82 : .94; deita = g === 'salto' ? -.3 : -.16; ergue = -.25; if (g === 'varrida') { braco = 1.1; gira = .5; baixa = .9; } }
    if (e === 'apagada') { chama = 0; achata = .74; deita = -.2; ergue = -.5; }
    const v = dt ? (e === 'golpe' ? 26 : 9) : 1e3; for (const [n, x] of Object.entries({ chama, quente, achata, deita, braco, gira, baixa, ergue })) a[n] = mola(a[n], x, v, q);
    if (this.fase === 0 && e !== 'derrete') a.derrete = 0; a.piscar = Math.max(0, a.piscar - dt * 5);
    this.m.grupo.position.set(this.pos.x, this.altura, this.pos.z); this.m.grupo.rotation.y = this.yaw; this.m.animar(this, this.j.tempo); this.s.position.x = this.pos.x; this.s.position.z = this.pos.z; this.m.grupo.visible = this.s.visible = this.distJ() < 46;
  }
}
