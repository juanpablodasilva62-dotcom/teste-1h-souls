// O lugar calmo. Lança, espera a boia afundar, clica. Nada aqui te machuca.
import * as THREE from 'three';
import { N } from './numeros.js';
import { LUGAR } from './mundo.js';
import { entrada } from './entrada.js';
import { hud, TECLA } from './hud.js';
import { juntar, em, bola, torno } from './formas.js';

const PEIXES = [
  { nome: 'Dorminhoco', fala: 'Bocejou na sua cara e voltou pra água.', cor: 0x7a8fd6, topo: 0xd8e4ff, g: 1.1 },
  { nome: 'Três-Brasas', fala: 'Três pintinhas acesas de cada lado.', cor: 0xd8562e, topo: 0xffc46a, g: .8 },
  { nome: 'Velho Bigode', fala: 'Mais velho que a ruína. Finge que não te viu.', cor: 0x5a7a5a, topo: 0xc9d8a0, g: 1.4 },
  { nome: 'Lasca-de-Lua', fala: 'Some quando você pisca.', cor: 0xb9a6e8, topo: 0xfff6ff, g: .7 },
  { nome: 'Peixe-Bule', fala: 'Redondo, morno e sem pressa nenhuma.', cor: 0xd99a4a, topo: 0xfff0c8, g: 1.2 },
];
export class Pesca {
  constructor(j) {
    this.j = j; this.fase = ''; this.t = 0; this.boia = new THREE.Mesh(juntar([{ g: bola, m: em(0, .02, 0, .09), cor: 0xf4ead0 }, { g: bola, m: em(0, .07, 0, .085, .07, .085), cor: 0xe0503a }, { g: new THREE.CylinderGeometry(.01, .01, .16, 5), m: em(0, .17, 0), cor: 0x3a2a30 }]), new THREE.MeshLambertMaterial({ vertexColors: true })); this.boia.visible = false; j.cena.add(this.boia);
    this.linha = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)), new THREE.LineBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: .7 })); this.linha.frustumCulled = false; this.linha.visible = false; j.cena.add(this.linha); this.ordem = [0, 1, 2, 3, 4].sort(() => Math.random() - .5); this.total = 0;
    this.vara = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.008, .02, 1.7, 6), m: em(0, .7, 0), cor: 0x7a4a2c, topo: 0xc48a50, y0: 0, y1: 1.4 }]), new THREE.MeshLambertMaterial({ vertexColors: true })); this.vara.visible = false; j.jog.cenaMao.add(this.vara);
  }
  comecar() { const J = this.j.jog; this.j.mudar('pescando'); J.vx = J.vz = 0; this.de = { x: J.pos.x, z: J.pos.z }; this.novo('lanca'); hud.tirarTodos(); this.vara.visible = true; }
  novo(f) { this.fase = f; this.t = 0; }
  sair() { this.boia.visible = this.linha.visible = this.vara.visible = false; if (this.peixe) this.peixe.visible = false; hud.tirarTodos(); this.fase = ''; this.j.mudar('jogando'); }
  atualizar(dt) {
    this.t += dt; const J = this.j.jog, L = LUGAR.lago, B = this.boia.position, clic = entrada.clique, som = this.j.som;
    const yaw = Math.PI / 2; let d = (yaw - J.yaw) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; J.yaw += d * Math.min(1, dt * 3); J.pitch += (-.24 - J.pitch) * Math.min(1, dt * 3); J.pos.x += (-22.9 - J.pos.x) * Math.min(1, dt * 3); J.pos.z += (L.z - J.pos.z) * Math.min(1, dt * 3);
    if (this.fase !== 'mostra' && (entrada.novas.has('KeyE') && this.t > .3 || entrada.teclas.has('KeyS') || entrada.teclas.has('KeyW') && this.t > .5)) return this.sair();
    if (this.fase === 'lanca') { this.boia.visible = this.linha.visible = true; const k = Math.min(1, this.t / .8); B.set(-23.4 - 4.6 * k, 1.4 * (1 - k) + Math.sin(k * Math.PI) * 1.6, L.z + .3 * k); if (k >= 1) { som.plop(); this.onda(); this.novo('espera'); this.quando = N.pesca.esperaMin + Math.random() * (N.pesca.esperaMax - N.pesca.esperaMin); this.belisca = this.quando * .55; hud.pedir('sair', TECLA.e, 'levantar'); if (this.total < 1) hud.aviso('', 'Quando a boia afundar, clique.', 5); } }
    else if (this.fase === 'espera') { B.y = -.02 + Math.sin(this.j.tempo * 2) * .02; if (this.belisca && this.t > this.belisca) { this.belisca = 0; this.onda(.4); som.tom(500, .08, { ate: 300, vol: .08 }); } if (clic) { this.j.efeitos.soltar(5, B.x, 0, B.z, 0xcfe9ff, { forca: 1, sobe: 1.5 }); this.novo('lanca'); hud.aviso('', 'Cedo demais. A boia tem que afundar.', 2); } else if (this.t > this.quando) { this.novo('fisgou'); som.fisgou(); this.onda(1.2); this.j.efeitos.soltar(12, B.x, .05, B.z, 0xcfe9ff, { forca: 2, sobe: 3 }); hud.pedir('puxa', TECLA.clique, 'puxar'); } }
    else if (this.fase === 'fisgou') { B.y = -.2 + Math.sin(this.t * 24) * .05; if (clic) { hud.tirar('puxa'); hud.tirar('sair'); this.pegar(); } else if (this.t > N.pesca.janela) { hud.tirar('puxa'); hud.aviso('', 'Escapou. Ele volta.', 2); this.novo('espera'); this.quando = 1.5 + Math.random() * 3; this.belisca = 0; } }
    else if (this.fase === 'mostra') { const k = Math.min(1, this.t / .7), P = this.peixe; P.position.set(-28 + 3.75 * k, Math.sin(k * Math.PI) * 1.4 + 1.32 * k, L.z + .3 * (1 - k)); P.rotation.set(0, this.j.tempo * 1.2, Math.sin(this.j.tempo * 9) * .12); this.boia.visible = this.linha.visible = false; if (k >= 1 && this.t > .9) hud.pedir('devolve', TECLA.clique, 'devolver pra água'); if (this.t > .9 && clic) { hud.tirar('devolve'); som.plop(); this.onda(1); P.visible = false; this.novo('lanca'); } }
    const pos = this.linha.geometry.attributes.position; for (let i = 0; i < 12; i++) { const k = i / 11; pos.setXYZ(i, -24 + (B.x + 24) * k, 2 + (B.y + .2 - 2) * k - Math.sin(k * Math.PI) * .35, L.z - .35 + (B.z - L.z + .35) * k); } pos.needsUpdate = true; this.vara.position.set(.22, -.42, -.5); this.vara.rotation.set(-.85 + (this.fase === 'fisgou' ? Math.sin(this.t * 40) * .03 - .12 : 0) - (this.fase === 'lanca' ? Math.sin(Math.min(1, this.t / .5) * Math.PI) * -.7 : 0), 0, .18);
  }
  onda(f = .8) { this.j.anel = { t: 0, f, x: this.boia.position.x, z: this.boia.position.z }; }
  pegar() {
    const q = PEIXES[this.ordem[this.total % 5]], J = this.j.jog; this.total++; const conta = J.peixes < N.jogador.peixesQueContam; if (conta) { J.peixes++; J.vida = J.vidaMax; this.j.salvar(); }
    if (this.peixe) this.j.cena.remove(this.peixe); const s = .3 * q.g; this.peixe = new THREE.Group(); this.peixe.add(new THREE.Mesh(juntar([{ g: bola, m: em(0, 0, 0, s, s * .62, s * .42), cor: q.cor, topo: q.topo, y0: -s * .6, y1: s * .6 }, { g: new THREE.ConeGeometry(s * .5, s * .7, 4), m: em(-s * 1.2, 0, 0, 1, 1, .25, 0, 0, -Math.PI / 2), cor: q.cor, topo: q.topo, y0: -s, y1: s }, { g: bola, m: em(s * .6, s * .15, s * .3, s * .1), cor: 0x201828 }, { g: bola, m: em(s * .6, s * .15, -s * .3, s * .1), cor: 0x201828 }]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: q.cor, emissiveIntensity: .25 }))); this.j.cena.add(this.peixe);
    this.novo('mostra'); this.j.som.peixe(); hud.aviso(q.nome, q.fala + (conta ? '<br>Sua vela cresceu um pouco.' : ''), 6);
  }
}
export { torno };
