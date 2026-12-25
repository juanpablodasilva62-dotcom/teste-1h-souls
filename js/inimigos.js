// Três velas acordadas, três regras:
//  Toco   -> pula em linha reta. Sai pro lado.
//  Redoma -> o vidro protege. Só dá pra bater quando ela levanta o vidro.
//  Lume   -> foge de perto e cospe fogo. Rebata o fogo de volta.
import * as THREE from 'three';
import { N } from './numeros.js';
import { montar } from './formas.js';
import { sombra } from './efeitos.js';

const S = Math.sin, K = Math.cos;
export const frente = (yaw) => [-S(yaw), -K(yaw)];
export const olharPara = (ax, az, bx, bz) => Math.atan2(ax - bx, az - bz);
export const difAng = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const mola = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export const CAUSAS = {
  toco: { titulo: 'O pulo do Toco te apagou.', dica: 'Ele pula em linha reta. Quando a chama dele crescer, saia pro lado.' },
  redoma: { titulo: 'A Redoma desceu o vidro em você.', dica: 'Vidro subindo é aviso: saia do círculo. Depois bata, porque ela fica sem proteção.' },
  lume: { titulo: 'O fogo do Lume te apagou.', dica: 'Golpeie a bola quando ela chegar perto: ela volta pra ele.' },
};

export class Inimigo {
  constructor(j, tipo, x, z, yaw = 0) {
    this.j = j; this.tipo = tipo; this.d = N[tipo]; this.casa = { x, z, yaw };
    this.pos = new THREE.Vector3(x, 0, z); this.m = montar(tipo); this.s = sombra(this.d.raio * 1.9); j.cena.add(this.m.grupo, this.s);
    this.fase = Math.random() * 9; this.reviver();
  }
  reviver() {
    this.vida = this.d.vida; this.vivo = true; this.pos.set(this.casa.x, 0, this.casa.z); this.yaw = this.casa.yaw;
    this.chama = 1; this.quente = 0; this.susto = 0; this.piscar = 0; this.v = [0, 0, 0, 0, 0]; this.deita = 0; this.achata = 1; this.altura = 0; this.parado = 0;
    this.emp = 0; this.largarMarca(); this.mudar('dorme'); this.desenhar(0);
  }
  largarMarca() { if (this.marca) { this.marca.soltar(); this.marca = null; } }
  mudar(e) { this.estado = e; this.t = 0; this.feito = false; }
  get protegido() { return this.tipo === 'redoma' && !['prepara', 'golpe', 'recupera', 'tonto'].includes(this.estado); }
  distJ() { return Math.hypot(this.j.jog.pos.x - this.pos.x, this.j.jog.pos.z - this.pos.z); }
  percebe() {
    const p = this.j.jog.pos, d = this.distJ(); if (d > this.d.enxerga || !this.j.jog.vivo) return false;
    const naFrente = Math.abs(difAng(olharPara(this.pos.x, this.pos.z, p.x, p.z), this.yaw)) < this.d.abertura;
    return (naFrente || d < this.d.escuta) && this.j.mundo.visao(this.pos.x, this.pos.z, p.x, p.z);
  }
  virar(alvo, vel, dt) { const d = difAng(alvo, this.yaw), m = vel * dt; this.yaw += Math.max(-m, Math.min(m, d)); }
  mover(dx, dz, vel, dt) {
    const ax = this.pos.x, az = this.pos.z;
    this.pos.x += dx * vel * dt; this.pos.z += dz * vel * dt;
    for (const o of this.j.inimigos) if (o !== this && o.vivo) {
      const ex = this.pos.x - o.pos.x, ez = this.pos.z - o.pos.z, e = Math.hypot(ex, ez), r = this.d.raio + o.d.raio;
      if (e < r && e > 1e-4) { this.pos.x += ex / e * (r - e) * .5; this.pos.z += ez / e * (r - e) * .5; }
    }
    this.j.mundo.colidir(this.pos, this.d.raio);
    return Math.hypot(this.pos.x - ax, this.pos.z - az);
  }
  ir(x, z, vel, dt) { // reta se der, senão o caminho que contorna a parede
    const M = this.j.mundo; let dx = x - this.pos.x, dz = z - this.pos.z; const d = Math.hypot(dx, dz) || 1;
    let dir = { x: dx / d, z: dz / d };
    if (!M.passagem(this.pos.x, this.pos.z, x, z)) { const g = M.descida(this.pos.x, this.pos.z); if (g) dir = g; }
    if (this.parado > .2) { // empacou numa quina: contorna, trocando de lado se não resolver
      const s = Math.floor(this.parado / 1.2 + this.fase) % 2 ? .87 : -.87; dir = { x: dir.x * .5 - dir.z * s, z: dir.x * s + dir.z * .5 };
    }
    this.virar(Math.atan2(-dir.x, -dir.z), 7, dt);
    const andou = this.mover(dir.x, dir.z, vel, dt);
    this.parado = andou < vel * dt * .25 ? this.parado + dt : 0;
  }
  levarGolpe(dano, volta = false) {
    if (!this.vivo) return 'nada';
    if (this.protegido && !volta) { this.piscar = .5; if (this.estado === 'dorme') this.notar(); return 'vidro'; }
    if (this.estado === 'recupera' || this.estado === 'dorme') dano *= 1.5;
    this.vida -= dano; this.piscar = 1; this.susto = .6;
    if (this.vida <= 0) { this.apagar(); return 'apagou'; }
    if (this.estado === 'dorme' || this.estado === 'volta') this.notar();
    return 'acertou';
  }
  recuar(x, z, f) { this.ex = x; this.ez = z; this.emp = f; }
  notar() { this.mudar('nota'); this.j.som.nota(this.tipo); }
  apagar() {
    this.vivo = false; this.largarMarca(); this.mudar('apagado');
    const e = this.j.efeitos; e.soltar(14, this.pos.x, 1.1, this.pos.z, this.m.cor, { forca: 3, sobe: 3 }); e.fumaca(12, this.pos.x, this.m.H + .2, this.pos.z);
    this.j.som.apagar(); this.j.aoApagar(this);
  }
  atualizar(dt) {
    this.t += dt; const j = this.j, p = j.jog.pos, D = this.d, d = this.distJ();
    if (!this.vivo) return;
    if (this.emp > .1) { this.mover(this.ex, this.ez, this.emp, dt); this.emp = mola(this.emp, 0, 12, dt); } // recua com o golpe
    if (this.estado === 'dorme') { if (this.percebe()) this.notar(); return; }
    const alvo = olharPara(this.pos.x, this.pos.z, p.x, p.z);
    if (this.estado === 'nota') { this.virar(alvo, 9, dt); if (this.t > N.reacao) this.mudar('persegue'); return; }
    if (this.estado === 'volta') {
      if (this.percebe() && Math.hypot(this.casa.x - p.x, this.casa.z - p.z) < 20) return this.notar();
      const e = Math.hypot(this.casa.x - this.pos.x, this.casa.z - this.pos.z);
      if (e < .5 || this.t > 14) { this.pos.x = this.casa.x; this.pos.z = this.casa.z; this.yaw = this.casa.yaw; this.vida = D.vida; this.mudar('dorme'); } else {
        const dx = (this.casa.x - this.pos.x) / e, dz = (this.casa.z - this.pos.z) / e; this.virar(Math.atan2(-dx, -dz), 6, dt); this.mover(dx, dz, D.velocidade, dt);
      }
      return;
    }
    if (!j.jog.vivo || Math.hypot(this.casa.x - p.x, this.casa.z - p.z) > 24) { this.largarMarca(); if (this.estado === 'persegue') this.mudar('volta'); }
    if (this.estado === 'persegue') this.perseguir(dt, d, alvo);
    else if (this.estado === 'prepara') this.preparar(dt, alvo);
    else if (this.estado === 'golpe') this.golpear(dt);
    else if (this.estado === 'recupera' && this.t > D.recupera) this.mudar('persegue');
  }
  perseguir(dt, d, alvo) {
    const D = this.d, p = this.j.jog.pos, ve = this.j.mundo.visao(this.pos.x, this.pos.z, p.x, p.z);
    if (this.tipo === 'lume') {
      this.virar(alvo, 6, dt);
      if (d < D.perto && this.t < 1.6) { const [fx, fz] = frente(alvo); this.mover(-fx, -fz, D.velocidade, dt); return; }
      if (!ve || d > D.longe + 2) this.ir(p.x, p.z, D.velocidade * .8, dt);
      else if (this.t > .7 && Math.abs(difAng(alvo, this.yaw)) < .3) this.comecar();
      else { const [fx, fz] = frente(alvo); this.mover(-fz * S(this.fase + this.t), fx * S(this.fase + this.t), 1.4, dt); }
      return;
    }
    if (d < D.alcance && ve) { this.virar(alvo, 7, dt); if (Math.abs(difAng(alvo, this.yaw)) < .3 && this.t > .25) this.comecar(); }
    else this.ir(p.x, p.z, D.velocidade, dt);
  }
  comecar() {
    this.mudar('prepara'); this.j.som.aviso(this.d.preparo, this.tipo, this.j.lado(this));
    if (this.tipo === 'toco') this.marca = this.j.efeitos.marca('faixa');
    if (this.tipo === 'redoma') this.marca = this.j.efeitos.marca('circulo');
    this.j.aoAvisar(this);
  }
  preparar(dt, alvo) {
    const D = this.d, k = this.t / D.preparo;
    if (k < D.travaMira) this.virar(alvo, 5, dt);
    const [fx, fz] = frente(this.yaw);
    if (this.marca) {
      this.marca.u.prog.value = k;
      if (this.tipo === 'toco') { const c = (D.salto + D.raio) / 2; this.marca.por(this.pos.x + fx * c, this.pos.z + fz * c, this.yaw, .8, c); }
      else this.marca.por(this.pos.x + fx * D.frente, this.pos.z + fz * D.frente, this.yaw, D.raioGolpe, D.raioGolpe);
    }
    if (this.t >= D.preparo) { this.mudar('golpe'); this.j.som.soltar(this.tipo); }
  }
  golpear(dt) {
    const D = this.d, J = this.j.jog, p = J.pos, [fx, fz] = frente(this.yaw);
    if (this.tipo === 'toco') {
      this.mover(fx, fz, D.salto / D.golpe, dt);
      if (!this.feito && this.distJ() < D.raio + .55 && this.j.efeitos.dentro(this.marca, p.x, p.z)) { this.feito = true; if (J.levarDano(D.dano, this.pos, CAUSAS.toco, this) === 'acertou') this.t = D.golpe + .001; } // acertou: para ali, não sai empurrando
    } else if (!this.feito && this.t >= D.golpe) {
      this.feito = true;
      if (this.tipo === 'redoma') {
        const cx = this.pos.x + fx * D.frente, cz = this.pos.z + fz * D.frente;
        this.j.efeitos.soltar(12, cx, .1, cz, 0xcfe9ff, { forca: 5, sobe: 2 }); this.j.tremer(.25, cx, cz);
        if (this.j.efeitos.dentro(this.marca, p.x, p.z)) J.levarDano(D.dano, this.pos, CAUSAS.redoma, this);
      } else {
        const y = 1.35, dx = p.x - this.pos.x, dz = p.z - this.pos.z, dd = Math.hypot(dx, dz) || 1, v = D.fogo;
        this.j.efeitos.bola(this.pos.x + fx * .6, y, this.pos.z + fz * .6, dx / dd * v, 0, dz / dd * v, this, D.dano, CAUSAS.lume);
      }
    }
    if (this.t > D.golpe) { this.largarMarca(); this.mudar('recupera'); if (this.tipo === 'toco') { this.j.efeitos.soltar(8, this.pos.x, .1, this.pos.z, this.m.cor, { forca: 3, sobe: 1.5 }); this.j.som.baque(); } }
  }
  desenhar(dt) {
    const g = this.m, e = this.estado, D = this.d, tt = this.j.tempo + this.fase;
    let chama = 1, quente = 0, achata = 1, deita = 0, altura = 0;
    if (e === 'dorme') { chama = .7; achata = 1 + S(tt * 1.6) * .025; }
    if (e === 'nota') { chama = 1.7; altura = Math.max(0, S(Math.min(1, this.t / .3) * Math.PI)) * .35; }
    if (e === 'persegue') { achata = 1 + S(tt * 11) * .06; altura = this.tipo === 'toco' ? Math.abs(S(tt * 7)) * .16 : 0; }
    if (e === 'prepara') { const k = this.t / D.preparo; chama = 1 + k * 1.9; quente = k; if (this.tipo === 'toco') achata = 1 - .38 * Math.min(1, k * 1.6); if (this.tipo === 'lume') achata = 1 - .12 * k; }
    if (e === 'golpe') { chama = 2.6; quente = 1; if (this.tipo === 'toco') { achata = 1.25; altura = S(this.t / D.golpe * Math.PI) * .8; deita = -.5; } }
    if (e === 'recupera') { chama = .45; if (this.tipo === 'redoma') deita = -.12; if (this.tipo === 'toco') { deita = -1.25 * Math.min(1, (D.recupera - this.t) * 4); achata = .9; } if (this.tipo === 'lume') achata = .9; }
    if (e === 'apagado') { chama = 0; achata = Math.max(.6, 1 - this.t); }
    const k = dt === 0 ? 1e3 : 16;
    const q = dt || 1;
    this.chama = mola(this.chama, chama, k, q); this.quente = mola(this.quente, quente, k, q); this.achata = mola(this.achata, achata, k, q); this.deita = mola(this.deita, deita, k, q); this.altura = mola(this.altura, altura, k * 1.5, q);
    if (this.tipo === 'redoma') { // o vidro: [lado, altura, frente, inclina, tomba]
      const s = Math.min(1, this.t / D.preparo * 1.8), alvo = e === 'prepara' ? [0, 1.2 * s, .35 * s, .3 * s, 0] : e === 'golpe' ? [0, 0, D.frente, 0, 0] : e === 'recupera' && this.t > .22 && this.t < D.recupera - .4 ? [1.35, .62, 1.0, 0, 1.5] : e === 'recupera' && this.t <= .22 ? [0, 0, D.frente, 0, 0] : [0, 0, 0, 0, 0];
      const f = dt === 0 ? 1e3 : e === 'golpe' ? 45 : e === 'recupera' ? 9 : 12; for (let n = 0; n < 5; n++) this.v[n] = mola(this.v[n], alvo[n], f, q);
    }
    this.piscar = Math.max(0, this.piscar - dt * 5); this.susto = Math.max(0, this.susto - dt * 3);
    const flut = this.tipo === 'lume' ? (this.vivo ? .55 + S(tt * 2.2) * .12 : Math.max(0, .5 - this.t * 1.5)) : 0;
    g.grupo.position.set(this.pos.x, this.altura + flut, this.pos.z); g.grupo.rotation.y = this.yaw;
    g.grupo.visible = this.s.visible = this.distJ() < 34; this.s.position.x = this.pos.x; this.s.position.z = this.pos.z; if (g.grupo.visible) g.animar(this, tt);
  }
}
