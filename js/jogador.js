import * as THREE from 'three';
import { N } from './numeros.js';
import { LUGAR } from './mundo.js';
import { entrada } from './entrada.js';
import { hud } from './hud.js';
import { difAng, olharPara } from './inimigos.js';
import { juntar, em, torno, bola } from './formas.js';

const mola = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export class Jogador {
  constructor(j) {
    this.j = j; this.pos = new THREE.Vector3(LUGAR.inicio.x, 0, LUGAR.inicio.z); this.vx = 0; this.vz = 0; this.yaw = 0; this.pitch = 0; this.peixes = 0;
    this.cam = new THREE.PerspectiveCamera(72, 1, .08, 320); this.cam.rotation.order = 'YXZ'; this.mao(); this.renascer(LUGAR.inicio);
  }
  get vidaMax() { return N.jogador.vidaMax + Math.min(this.peixes, N.jogador.peixesQueContam) * N.jogador.vidaPorPeixe; }
  renascer(l) { this.pos.set(l.x, 0, l.z); this.yaw = l.yaw ?? 0; this.pitch = 0; this.vx = this.vz = 0; this.vivo = true; this.encher(); this.golpeT = -1; this.combo = 0; this.fila = false; this.desvioT = -1; this.chaT = -1; this.folga = 0; this.dor = 0; this.tremor = 0; this.passada = 0; this.cai = 0; this.fov = 0; this.senta = 0; this.empX = this.empZ = 0; }
  encher() { this.vida = this.vidaMax; this.folego = N.jogador.folegoMax; this.espera = 0; this.cha = N.cha.quantidade; }
  olhar(dt) {
    const s = N.jogador.sensibilidadeMouse; let gx = 0, gy = 0; const T = entrada.teclas;
    if (T.has('ArrowLeft')) gx--; if (T.has('ArrowRight')) gx++; if (T.has('ArrowUp')) gy--; if (T.has('ArrowDown')) gy++;
    this.yaw -= entrada.dx * s + (gx * N.jogador.giroNasSetas + entrada.bordaX * N.jogador.giroNaBorda) * dt; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - entrada.dy * s - (gy * 1.5 + entrada.bordaY * 1.4) * dt)); entrada.dx = entrada.dy = 0;
  }
  atualizar(dt) {
    const T = entrada.teclas, V = entrada.novas, NJ = N.jogador, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    let mx = 0, mz = 0; if (T.has('KeyW')) { mx += fx; mz += fz; } if (T.has('KeyS')) { mx -= fx; mz -= fz; } if (T.has('KeyA')) { mx += fz; mz -= fx; } if (T.has('KeyD')) { mx -= fz; mz += fx; }
    const m = Math.hypot(mx, mz); if (m > 0) { mx /= m; mz /= m; }
    this.folga = Math.max(0, this.folga - dt); this.espera -= dt; if (this.espera <= 0) this.folego = Math.min(NJ.folegoMax, this.folego + NJ.folegoVolta * dt);
    // desvio
    if (V.has('Space') && this.desvioT < 0 && this.folego > 4 && this.chaT < 0) { this.desvioT = 0; this.golpeT = -1; this.fila = false; this.gastar(N.desvio.custo); [this.dx, this.dz] = m > 0 ? [mx, mz] : [-fx, -fz]; this.j.som.desvio(); this.j.aoDesviar(); }
    let vel = NJ.velocidade * (this.golpeT >= 0 ? .62 : 1) * (this.chaT >= 0 ? .4 : 1);
    if (this.desvioT >= 0) { this.desvioT += dt; const k = this.desvioT / N.desvio.duracao, v = N.desvio.velocidade * (1 - k * .55); this.vx = this.dx * v; this.vz = this.dz * v; if (k >= 1) this.desvioT = -1; }
    else { this.vx = mola(this.vx, mx * vel, NJ.aceleracao, dt); this.vz = mola(this.vz, mz * vel, NJ.aceleracao, dt); }
    const ax = this.pos.x, az = this.pos.z; this.pos.x += (this.vx + this.empX) * dt; this.pos.z += (this.vz + this.empZ) * dt; this.empX = mola(this.empX, 0, 7, dt); this.empZ = mola(this.empZ, 0, 7, dt);
    for (const i of [...this.j.inimigos, this.j.chefe]) if (i.vivo && !(this.desvioT >= 0)) { const ex = this.pos.x - i.pos.x, ez = this.pos.z - i.pos.z, e = Math.hypot(ex, ez), r = i.d.raio + NJ.raio; if (e < r && e > 1e-4 && (i.altura || 0) < 1) { this.pos.x += ex / e * (r - e); this.pos.z += ez / e * (r - e); } }
    this.j.mundo.colidir(this.pos, NJ.raio);
    const andou = Math.hypot(this.pos.x - ax, this.pos.z - az); this.andou = (this.andou || 0) + andou; if (this.desvioT < 0) { const antes = Math.floor(this.passada / 2.1); this.passada += andou; if (Math.floor(this.passada / 2.1) !== antes) this.j.som.passo(); }
    // golpe
    if (entrada.clique && this.chaT < 0) { if (this.golpeT < 0 && this.desvioT < 0) this.golpear(); else this.fila = true; }
    if (this.golpeT >= 0) {
      this.golpeT += dt; const G = N.golpe;
      if (!this.feito && this.golpeT >= G.momento) { this.feito = true; this.acertar(); }
      if (this.golpeT > G.rebateDe && this.golpeT < G.rebateAte) this.j.rebater();
      if (this.golpeT >= G.duracao) { this.golpeT = -1; this.descanso = .5; if (this.fila) { this.fila = false; this.golpear(); } }
    } else { this.descanso = (this.descanso ?? 0) - dt; if (this.descanso <= 0) this.combo = 0; }
    // chá
    if (V.has('KeyQ') && this.chaT < 0 && this.cha > 0 && this.vida < this.vidaMax && this.desvioT < 0) { this.chaT = 0; this.chaOk = false; this.golpeT = -1; this.j.som.cha(); }
    if (this.chaT >= 0) { this.chaT += dt; if (!this.chaOk && this.chaT > N.cha.momento) { this.chaOk = true; this.cha--; this.vida = Math.min(this.vidaMax, this.vida + N.cha.cura); this.j.tomouCha = true; } if (this.chaT > N.cha.duracao) this.chaT = -1; }
  }
  gastar(q) { this.folego = Math.max(0, this.folego - q); this.espera = N.jogador.folegoEspera; }
  golpear() { if (this.folego < 5) return; this.golpeT = 0; this.feito = false; this.lance = this.combo % 3; this.combo++; this.gastar(N.golpe.custo); this.j.som.golpe(this.lance); }
  acertar() {
    const G = N.golpe, dano = G.dano[this.lance]; let melhor = null;
    for (const i of [...this.j.inimigos, this.j.chefe]) { if (!i.vivo) continue; const d = Math.hypot(i.pos.x - this.pos.x, i.pos.z - this.pos.z) - i.d.raio; if (d > G.alcance - .3) continue; const a = Math.abs(difAng(olharPara(this.pos.x, this.pos.z, i.pos.x, i.pos.z), this.yaw)); if (a > G.abertura && d > .3) continue; if (!this.j.mundo.visao(this.pos.x, this.pos.z, i.pos.x, i.pos.z)) continue; const r = i.levarGolpe(dano); if (!melhor || r !== 'vidro') melhor = [i, r]; }
    if (melhor) this.j.aoAcertar(melhor[0], melhor[1], this.lance);
  }
  levarDano(q, de, causa, quem) {
    if (!this.vivo || this.j.estado !== 'jogando') return 'nada';
    if (this.desvioT >= 0 && this.desvioT < N.desvio.invencivel) { this.j.aoEsquivar(); return 'desviou'; }
    if (this.folga > 0) return 'folga';
    this.vida -= q; this.folga = N.jogador.folgaDepoisDoDano; this.dor = 1; this.tremor = .5; this.chaT = -1; const a = olharPara(this.pos.x, this.pos.z, de.x, de.z), dx = this.pos.x - de.x, dz = this.pos.z - de.z, d = Math.hypot(dx, dz) || 1; this.empX = dx / d * 7; this.empZ = dz / d * 7;
    hud.dano(-difAng(a, this.yaw)); this.j.som.dano(); if (this.vida <= 0) { this.vida = 0; this.vivo = false; this.j.aoMorrer(causa, quem); } return 'acertou';
  }
  mao() {
    this.cenaMao = new THREE.Scene(); this.camMao = new THREE.PerspectiveCamera(58, 1, .01, 10); this.cenaMao.add(new THREE.HemisphereLight(0xffe2c4, 0x5a4a86, 2.2)); const l = new THREE.DirectionalLight(0xffb070, 2.2); l.position.set(-1, 1.4, .8); this.cenaMao.add(l);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.arma = new THREE.Group();
    this.arma.add(new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.013, .016, 1.05, 8), m: em(0, .32, 0), cor: 0x9c6a2c, topo: 0xf0c468, y0: -.2, y1: .8 }, { g: new THREE.TorusGeometry(.03, .012, 6, 12), m: em(0, -.2, 0), cor: 0xd9a848 }, { g: torno([[.115, -.13], [.1, -.1], [.075, .02], [.03, .1], [.012, .12]], 14), m: em(0, .86, -.1, 1, 1, 1, 0, 1.9, 0), cor: 0xd9a848, topo: 0xffe19a, y0: .7, y1: 1 }]), mat));
    const luva = juntar([{ g: bola, m: em(0, 0, .01, .062, .07, .06), cor: 0xc4475f }, { g: bola, m: em(-.045, .02, -.03, .024, .045, .026, 0, .4, .5), cor: 0xd4576f }, { g: new THREE.CylinderGeometry(.052, .06, .09, 10), m: em(.012, -.05, .07, 1, 1, 1, 0, -1, 0), cor: 0xf3e2c4 }, { g: new THREE.CylinderGeometry(.06, .085, .5, 10), m: em(.05, -.2, .3, 1, 1, 1, 0, -1.05, .15), cor: 0x3f6f86 }]); this.arma.add(new THREE.Mesh(luva, mat));
    this.xic = new THREE.Group(); this.xic.add(new THREE.Mesh(juntar([{ g: torno([[0, -.06], [.05, -.06], [.075, .02], [.08, .07], [.07, .07], [.06, 0], [0, .04]], 14), cor: 0xfff0d0 }, { g: new THREE.CylinderGeometry(.068, .068, .004, 14), m: em(0, .05, 0), cor: 0xa8582c }, { g: bola, m: em(-.07, -.02, .02, .05, .065, .055), cor: 0xc4475f }, { g: new THREE.CylinderGeometry(.055, .08, .5, 10), m: em(-.16, -.24, .2, 1, 1, 1, 0, -.7, -.5), cor: 0x3f6f86 }]), mat)); this.cenaMao.add(this.arma, this.xic);
  }
  desenhar(dt, tempo) {
    const c = this.cam; this.dor = Math.max(0, this.dor - dt * 1.4); this.tremor = Math.max(0, this.tremor - dt * 1.8); const and = Math.hypot(this.vx, this.vz) / N.jogador.velocidade, b = Math.min(1, and) * (this.desvioT < 0 ? 1 : 0); this.fov = mola(this.fov, this.desvioT >= 0 ? 9 : 0, 14, dt); this.cai = mola(this.cai, this.vivo ? 0 : 1, 3, dt); this.senta = mola(this.senta, this.j.estado === 'sentado' ? 1 : 0, 3.5, dt);
    const tr = this.tremor ** 2, T = tempo * 47; c.position.set(this.pos.x + Math.sin(T) * tr * .16, N.jogador.alturaOlhos + Math.sin(this.passada * 3) * .035 * b - (this.desvioT >= 0 ? Math.sin(this.desvioT / N.desvio.duracao * Math.PI) * .35 : 0) - this.cai * 1.15 - this.senta * .75 + Math.cos(T * 1.3) * tr * .14, this.pos.z);
    c.rotation.set(this.pitch + Math.sin(T * .9) * tr * .05, this.yaw, this.cai * .5 + Math.sin(T * 1.1) * tr * .05 + (this.desvioT >= 0 ? this.lado() * -.09 * Math.sin(this.desvioT / N.desvio.duracao * Math.PI) : 0)); const f = 72 + this.fov; if (Math.abs(c.fov - f) > .05) { c.fov = f; c.updateProjectionMatrix(); }
    const A = this.arma, g = this.golpeT, G = N.golpe; let x = .3, y = -.3, z = -.55, rx = -.35, ry = .1, rz = -.12; x += Math.sin(this.passada * 1.5) * .014 * b; y += Math.abs(Math.cos(this.passada * 1.5)) * .014 * b + Math.sin(tempo * 1.7) * .004;
    if (g >= 0) { const k = g / G.duracao, w = k < .16 ? k / .16 : 1, s = k < .16 ? 0 : Math.min(1, (k - .16) / .26), r = Math.max(0, (k - .55) / .45), e = s * s * (3 - 2 * s), vol = 1 - r * r * (3 - 2 * r); if (this.lance === 0) { rz += (.5 * w - 1.9 * e) * -1 * vol; ry += (.5 * w * -1 + 1.5 * e) * vol; rx += (-1.0 * e) * vol; x += (.12 * w - .5 * e) * vol; } else if (this.lance === 1) { rz += (1.1 * w - 1.9 * e) * vol; ry += (.7 * w - 1.6 * e) * vol; rx -= .95 * e * vol; x += (-.38 * w + .5 * e) * vol; } else { rx += (.75 * w - 2.0 * e) * vol; y += (.16 * w - .1 * e) * vol; z -= .16 * e * vol; x -= .22 * w * vol; } }
    if (this.desvioT >= 0) { y -= .08; rx -= .2; } if (this.chaT >= 0 || !this.vivo || this.j.estado !== 'jogando') y -= .5; A.userData.y = mola(A.userData.y ?? -1, y, g >= 0 ? 60 : 14, dt); A.position.set(x, A.userData.y, z); A.rotation.set(rx, ry, rz);
    const q = this.chaT, up = q >= 0 ? Math.min(1, q / .25) * Math.min(1, Math.max(0, (N.cha.duracao - q) / .25)) : 0; this.xic.visible = up > 0; this.xic.position.set(-.13 + .08 * up, -.62 + .4 * up, -.42 + .08 * up); this.xic.rotation.x = q > .4 && q < .9 ? .7 : .1;
  }
  lado() { return this.dx * Math.cos(this.yaw) - this.dz * Math.sin(this.yaw); }
}
