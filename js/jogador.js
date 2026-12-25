import * as THREE from 'three';
import { N } from './numeros.js';
import { LUGAR } from './mundo.js';
import { entrada } from './entrada.js';
import { hud } from './hud.js';
import { difAng, olharPara } from './inimigos.js';
import { juntar, em, torno, bola } from './formas.js';

const CIMA = new THREE.Vector3(0, 1, 0);
const mola = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export class Jogador {
  constructor(j) {
    this.j = j; this.pos = new THREE.Vector3(LUGAR.inicio.x, 0, LUGAR.inicio.z); this.vx = 0; this.vz = 0; this.yaw = 0; this.pitch = 0; this.peixes = 0; this.tmp = new THREE.Vector3();
    this.cam = new THREE.PerspectiveCamera(72, 1, .08, 320); this.cam.rotation.order = 'YXZ'; this.mao(); this.renascer(LUGAR.inicio);
  }
  get vidaMax() { return N.jogador.vidaMax + Math.min(this.peixes, N.jogador.peixesQueContam) * N.jogador.vidaPorPeixe; }
  renascer(l) { this.pos.set(l.x, 0, l.z); this.yaw = l.yaw ?? 0; this.pitch = 0; this.vx = this.vz = 0; this.vivo = true; this.encher(); this.golpeT = -1; this.combo = 0; this.fila = false; this.desvioT = -1; this.chaT = -1; this.folga = 0; this.dor = 0; this.tremor = 0; this.passada = 0; this.cai = 0; this.fov = 0; this.senta = 0; this.empX = this.empZ = 0; }
  encher() { this.vida = this.vidaMax; this.folego = N.jogador.folegoMax; this.espera = 0; this.cha = N.cha.quantidade; }
  olhar(dt) {
    const s = N.jogador.sensibilidadeMouse * entrada.sensibilidade; let gx = 0, gy = 0; const T = entrada.teclas;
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
    const andou = Math.hypot(this.pos.x - ax, this.pos.z - az); this.andou = (this.andou || 0) + andou; if (this.desvioT < 0) { const antes = Math.floor(this.passada / 2.1); this.passada += andou; if (Math.floor(this.passada / 2.1) !== antes) this.j.som.passo(this.pos.x < -20.3 && Math.abs(this.pos.z - 2) < 1.2 ? 'madeira' : this.pos.x < -14 ? 'grama' : 'pedra'); }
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
  mao() { // cena separada: a mão nunca atravessa a parede
    this.cenaMao = new THREE.Scene(); this.camMao = new THREE.PerspectiveCamera(58, 1, .01, 10);
    this.cenaMao.add(new THREE.HemisphereLight(0xffdcc4, 0x6a5296, 2.3)); const l = new THREE.DirectionalLight(0xffb878, 2); l.position.set(-1.2, 1.2, .9); this.cenaMao.add(l);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), o1 = 0xb07a34, o2 = 0xffdf94, la = 0xc93f55, lb = 0xe9707a;
    // apagador de velas: haste comprida com um sino na ponta, de boca pra baixo
    this.arma = new THREE.Group(); this.arma.rotation.order = 'YXZ';
    const latao = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 38, specular: 0xffcf8a });
    this.arma.add(new THREE.Mesh(juntar([
      { g: new THREE.CylinderGeometry(.0105, .0135, .98, 9), m: em(0, .33, 0), cor: o1, topo: o2, y0: -.2, y1: .85 }, { g: bola, m: em(0, -.17, 0, .024), cor: o2 }, { g: new THREE.TorusGeometry(.017, .008, 6, 12).rotateX(Math.PI / 2), m: em(0, .13, 0), cor: o2 }, { g: new THREE.TorusGeometry(.017, .008, 6, 12).rotateX(Math.PI / 2), m: em(0, .7, 0), cor: o2 },
      { g: torno([[.112, -.125], [.104, -.118], [.092, -.05], [.074, .02], [.04, .075], [.016, .095], [.016, .13], [0, .135]], 18), m: em(0, .815, -.015, 1, 1, 1, 0, Math.PI / 2), cor: 0xb98534, topo: 0xffe2a0, y0: .72, y1: .95 },
      { g: new THREE.TorusGeometry(.109, .009, 6, 22), m: em(0, .815, -.138), cor: o2 }, { g: new THREE.CircleGeometry(.095, 16), m: em(0, .815, -.085), cor: 0x3a2420 }]), latao), new THREE.Mesh(juntar([
      { g: bola, m: em(.004, .005, .012, .05, .062, .05), cor: la, topo: lb, y0: -.05, y1: .06 }, { g: bola, m: em(-.036, .03, -.018, .02, .042, .021, 0, .3, -.5), cor: la, topo: lb, y0: -.05, y1: .06 }, { g: bola, m: em(.0, -.012, -.03, .042, .05, .028), cor: la, topo: lb, y0: -.05, y1: .06 }]), mat));
    this.manga = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.05, .085, .9, 12), m: em(0, -.05, 0), cor: 0x28566e, topo: 0x4b8ca0, y0: -.5, y1: .5 }, { g: new THREE.CylinderGeometry(.057, .057, .16, 12), m: em(0, .42, 0), cor: 0xf6e6c8 }]), mat);
    this.xic = new THREE.Group(); this.xic.add(new THREE.Mesh(juntar([{ g: torno([[0, -.06], [.05, -.06], [.075, .02], [.08, .07], [.07, .07], [.06, 0], [0, .04]], 16), cor: 0xfff0d0 }, { g: new THREE.CylinderGeometry(.068, .068, .004, 16), m: em(0, .05, 0), cor: 0xa8582c }, { g: bola, m: em(-.07, -.02, .02, .05, .065, .055), cor: la, topo: lb, y0: -.1, y1: .05 }, { g: new THREE.CylinderGeometry(.052, .08, .5, 11), m: em(-.17, -.25, .19, 1, 1, 1, 0, -.7, -.5), cor: 0x3a7088 }]), mat));
    // rastro do golpe
    this.uras = { h: { value: 0 }, a: { value: 0 }, de: { value: 0 }, dir: { value: 1 }, tot: { value: 2.8 } };
    this.rastro = new THREE.Mesh(new THREE.RingGeometry(.5, 1, 40, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.uras, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float h,a,de,dir,tot; varying vec2 p; void main(){ float r=(atan(p.y,p.x)-de)*dir/tot; if(r<0.||r>h) discard; float d=(length(p)-.5)*2.; float k=smoothstep(h-.75,h,r)*smoothstep(0.,.75,d)*(1.-smoothstep(.86,1.,d)); gl_FragColor=vec4(vec3(1.,.82,.52)*k*a,1.); }' })); this.rastro.visible = false;
    this.cenaMao.add(this.arma, this.manga, this.xic, this.rastro);
  }
  desenhar(dt, tempo) {
    const c = this.cam; this.dor = Math.max(0, this.dor - dt * 1.4); this.tremor = Math.max(0, this.tremor - dt * 1.8); const and = Math.hypot(this.vx, this.vz) / N.jogador.velocidade, b = Math.min(1, and) * (this.desvioT < 0 ? 1 : 0); this.fov = mola(this.fov, this.desvioT >= 0 ? 9 : 0, 14, dt); this.cai = mola(this.cai, this.vivo ? 0 : 1, 3, dt); this.senta = mola(this.senta, this.j.estado === 'sentado' ? 1 : 0, 3.5, dt);
    const tr = this.tremor ** 2, T = tempo * 47; c.position.set(this.pos.x + Math.sin(T) * tr * .16, N.jogador.alturaOlhos + Math.sin(this.passada * 3) * .035 * b - (this.desvioT >= 0 ? Math.sin(this.desvioT / N.desvio.duracao * Math.PI) * .35 : 0) - this.cai * 1.15 - this.senta * .75 + Math.cos(T * 1.3) * tr * .14, this.pos.z);
    c.rotation.set(this.pitch + Math.sin(T * .9) * tr * .05, this.yaw, this.cai * .5 + Math.sin(T * 1.1) * tr * .05 + (this.desvioT >= 0 ? this.lado() * -.09 * Math.sin(this.desvioT / N.desvio.duracao * Math.PI) : 0)); const f = 72 + this.fov; if (Math.abs(c.fov - f) > .05) { c.fov = f; c.updateProjectionMatrix(); }
    const A = this.arma, g = this.golpeT, G = N.golpe, U = this.uras; let x = .33, y = -.4, z = -.5, rx = -.94, ry = .13, rz = -.06;
    x += Math.sin(this.passada * 1.5) * .012 * b; y += Math.abs(Math.cos(this.passada * 1.5)) * .014 * b + Math.sin(tempo * 1.7) * .004; rx += Math.sin(this.passada * 1.5) * .02 * b;
    let rapido = false; this.rastro.visible = false;
    if (g >= 0) { // recolhe, solta rápido, volta devagar
      const k = g / G.duracao, w = Math.min(1, k / .2), s0 = Math.max(0, Math.min(1, (k - .16) / .24)), s = 1 - (1 - s0) ** 3, r0 = Math.max(0, (k - .58) / .42), vol = 1 - r0 * r0 * (3 - 2 * r0); rapido = true;
      const p = (a, bb) => (a * w * (1 - s) + bb * s) * vol;
      if (this.lance === 0) { ry += p(-.85, 1.15); rx += p(-.1, -.5); rz += p(.3, -.5); x += p(.06, -.2); y += p(.05, .04); }
      else if (this.lance === 1) { ry += p(1.05, -.95); rx += p(-.15, -.5); rz += p(-.4, .5); x += p(-.26, .06); y += p(.05, .05); }
      else { rx += p(.75, -.95); y += p(.14, .06); z += p(.06, -.22); x += p(-.1, -.2); ry += p(0, .1); }
      if (k > .16 && k < .75) { const R = this.rastro; R.visible = true; U.h.value = Math.min(1, s * 1.05); U.a.value = .85 * (1 - Math.max(0, (k - .34) / .41)); if (this.lance < 2) { R.position.set(0, -.2, -.3); R.rotation.set(-1.32, 0, this.lance ? -.12 : .12); U.tot.value = 2.7; U.de.value = this.lance ? 2.9 : .22; U.dir.value = this.lance ? -1 : 1; } else { R.position.set(.3, -.12, -.42); R.rotation.set(0, Math.PI / 2 + .42, 0); U.tot.value = 2.1; U.de.value = 1.9; U.dir.value = -1; } }
    }
    if (this.desvioT >= 0) { y -= .07; rx += .25; } if (this.chaT >= 0 || !this.vivo || this.j.estado !== 'jogando') y -= .55;
    const M = A.userData, kk = rapido ? 90 : 13; M.y = mola(M.y ?? -1, y, kk, dt); M.rx = mola(M.rx ?? rx, rx, kk, dt); M.ry = mola(M.ry ?? ry, ry, kk, dt); M.rz = mola(M.rz ?? rz, rz, kk, dt); M.x = mola(M.x ?? x, x, kk, dt); A.position.set(M.x, M.y, z); A.rotation.set(M.rx, M.ry, M.rz); A.visible = M.y > -.85;
    const ex = .5, ey = -.95, ez = -.08, vx = M.x - ex, vy = M.y - .03 - ey, vz = z + .03 - ez, L = Math.hypot(vx, vy, vz) || 1; this.manga.position.set(ex + vx / 2, ey + vy / 2, ez + vz / 2); this.manga.scale.set(1, L, 1); this.manga.quaternion.setFromUnitVectors(CIMA, this.tmp.set(vx / L, vy / L, vz / L)); this.manga.visible = A.visible;
    const q = this.chaT, up = q >= 0 ? Math.min(1, q / .25) * Math.min(1, Math.max(0, (N.cha.duracao - q) / .25)) : 0; this.xic.visible = up > 0; this.xic.position.set(-.13 + .08 * up, -.62 + .4 * up, -.42 + .08 * up); this.xic.rotation.x = q > .4 && q < .9 ? .7 : .1;
  }
  lado() { return this.dx * Math.cos(this.yaw) - this.dz * Math.sin(this.yaw); }
}
