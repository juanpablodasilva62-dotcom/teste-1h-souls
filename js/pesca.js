// O lugar calmo. Lança, espera a boia afundar, clica. Nada aqui te machuca.
import * as THREE from 'three';
import { N } from './numeros.js';
import { LUGAR } from './mundo.js';
import { entrada } from './entrada.js';
import { hud, TECLA } from './hud.js';
import { juntar, em, bola, torno } from './formas.js';

// costas, barriga e as medidas do corpo (comprido, alto, largo)
const PEIXES = [
  { nome: 'Dorminhoco', fala: 'Bocejou na sua cara e voltou pra água.', costas: 0x5f78cc, barriga: 0xe6eeff, corpo: [.32, .2, .15] },
  { nome: 'Três-Brasas', fala: 'Três pintinhas acesas de cada lado.', costas: 0xc23f2a, barriga: 0xffc46a, corpo: [.27, .13, .1] },
  { nome: 'Velho Bigode', fala: 'Mais velho que a ruína. Finge que não te viu.', costas: 0x46694f, barriga: 0xdbe2b0, corpo: [.4, .19, .17] },
  { nome: 'Lasca-de-Lua', fala: 'Some quando você pisca.', costas: 0x9f8be0, barriga: 0xfff6ff, corpo: [.28, .17, .055] },
  { nome: 'Peixe-Bule', fala: 'Redondo, morno e sem pressa nenhuma.', costas: 0xc9803a, barriga: 0xfff0c8, corpo: [.25, .22, .2] },
];
const lisa = new THREE.SphereGeometry(1, 18, 12), nadadeira = new THREE.ConeGeometry(1, 1, 5), arco = (r, g, a) => new THREE.TorusGeometry(r, g, 5, 10, a);
function fazerPeixe(q) { // cabeça no +x
  const [c, a, l] = q.corpo, escuro = 0x2a1a30, pele = { cor: q.barriga, topo: q.costas, y0: -a * .7, y1: a * .75 }, P = [{ g: lisa, m: em(0, 0, 0, c, a, l), ...pele }];
  for (const s of [1, -1]) {
    P.push({ g: nadadeira, m: em(-c * 1.22, s * a * .42, 0, a * .42, c * .62, l * .2, 0, 0, Math.PI / 2 * -1 + s * -.55 + Math.PI), cor: q.costas }); // cauda
    P.push({ g: nadadeira, m: em(c * .12, -a * .5, s * l * .98, a * .3, a * .75, l * .14, s * .9, 0, .9), cor: q.costas }); // nadadeira do lado
    const ex = c * .62, ey = a * .22, ez = s * l * .74, r = Math.min(a, .2) * .27;
    if (q.nome === 'Dorminhoco') P.push({ g: lisa, m: em(ex, ey, ez, r * 1.1, r * 1.1, r * .8), cor: q.costas }, { g: arco(r * .92, r * .17, Math.PI), m: em(ex, ey + r * .1, ez + s * r * .62, 1, 1, 1, 0, 0, Math.PI), cor: escuro });
    else P.push({ g: lisa, m: em(ex, ey, ez, r, r, r * .8), cor: 0xfffaf0 }, { g: lisa, m: em(ex + r * .2, ey, ez + s * r * .5, r * .58, r * .62, r * .5), cor: escuro }, { g: lisa, m: em(ex + r * .35, ey + r * .25, ez + s * r * .9, r * .18), cor: 0xffffff });
    if (q.nome === 'Três-Brasas') for (let i = 0; i < 3; i++) P.push({ g: lisa, m: em(c * (.22 - i * .3), a * .12, s * l * (.93 - i * .05), .026, .026, .012), cor: 0xfff3b0 });
    if (q.nome === 'Velho Bigode') P.push({ g: nadadeira, m: em(c * .92, -a * .62, s * l * .5, .014, a * 1.5, .014, s * -.35, 0, 2.75), cor: 0xf4f0dc }, { g: lisa, m: em(ex + .01, ey + r * 1.35, ez + s * .01, r * 1.25, r * .34, r * .5, 0, 0, -.3), cor: 0xf4f0dc });
  }
  if (q.nome === 'Peixe-Bule') P.push({ g: new THREE.CylinderGeometry(.022, .045, .16, 8), m: em(c * 1.12, a * .1, 0, 1, 1, 1, 0, 0, -.85), cor: q.costas }, { g: arco(a * .55, .017, Math.PI * 1.1), m: em(0, a * .86, 0), cor: 0x8a4a2a }, { g: lisa, m: em(0, a * 1.02, 0, .03), cor: 0x8a4a2a });
  else { P.push({ g: nadadeira, m: em(-c * .08, a * 1.08, 0, c * .42, a * .8, l * .16, 0, 0, .5), cor: q.costas }, { g: arco(a * .2, a * .035, Math.PI * .8), m: em(c * .93, -a * .1, 0, 1, 1, 1, Math.PI / 2, 0, Math.PI * 1.1), cor: escuro }); }
  return new THREE.Mesh(juntar(P), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: q.costas, emissiveIntensity: .16, side: THREE.DoubleSide }));
}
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
    else if (this.fase === 'mostra') { const k = Math.min(1, this.t / .7), P = this.peixe; P.position.set(-28 + 3.75 * k, Math.sin(k * Math.PI) * 1.4 + 1.32 * k, L.z + .3 * (1 - k)); P.rotation.set(Math.sin(this.t * 1.7) * .1, -Math.PI / 2 + Math.sin(this.t * 1.1) * .55 + Math.sin(this.t * 13) * .05, Math.sin(this.t * 9) * .09); this.boia.visible = this.linha.visible = false; if (k >= 1 && this.t > .9) hud.pedir('devolve', TECLA.clique, 'devolver pra água'); if (this.t > .9 && clic) { hud.tirar('devolve'); som.plop(); this.onda(1); P.visible = false; this.novo('lanca'); } }
    const pos = this.linha.geometry.attributes.position; for (let i = 0; i < 12; i++) { const k = i / 11; pos.setXYZ(i, -24 + (B.x + 24) * k, 2 + (B.y + .2 - 2) * k - Math.sin(k * Math.PI) * .35, L.z - .35 + (B.z - L.z + .35) * k); } pos.needsUpdate = true; this.desce = (this.desce || 0) + ((this.fase === 'mostra' ? 1 : 0) - (this.desce || 0)) * Math.min(1, dt * 7); this.vara.position.set(.22 + this.desce * .25, -.42 - this.desce * 1.1, -.5); this.vara.rotation.set(-.85 + (this.fase === 'fisgou' ? Math.sin(this.t * 40) * .03 - .12 : 0) - (this.fase === 'lanca' ? Math.sin(Math.min(1, this.t / .5) * Math.PI) * -.7 : 0), 0, .18);
  }
  onda(f = .8) { this.j.anel = { t: 0, f, x: this.boia.position.x, z: this.boia.position.z }; }
  pegar() {
    const q = PEIXES[this.ordem[this.total % 5]], J = this.j.jog; this.total++; const conta = J.peixes < N.jogador.peixesQueContam; if (conta) { J.peixes++; J.vida = J.vidaMax; this.j.salvar(); }
    if (this.peixe) { this.j.cena.remove(this.peixe); this.peixe.geometry.dispose(); } this.peixe = fazerPeixe(q); this.j.cena.add(this.peixe);
    this.novo('mostra'); this.j.som.peixe(); hud.aviso(q.nome, q.fala + (conta ? '<br>Sua vela cresceu um pouco.' : ''), 6);
  }
}
export { torno };
