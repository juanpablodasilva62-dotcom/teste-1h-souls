// O visual da ruína. A luz do pôr do sol, as sombras e o clarão das velas são calculados
// uma vez, na carga, e guardados nos vértices: bonito e quase de graça pro tablet.
import * as THREE from 'three';
import { GRADE as G, COLUNAS, LUGAR } from './mundo.js';
import { texturaBrilho } from './efeitos.js';
import { juntar, em, torno, bola, gotas, matChama, geoChama, tempoChama, chama } from './formas.js';

const sorte = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, z) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h2(i, k) * (1 - a) + h2(i + 1, k) * a) * (1 - b) + (h2(i, k + 1) * (1 - a) + h2(i + 1, k + 1) * a) * b;
};
const SOL = new THREE.Vector3(-.8, .44, -.2).normalize();
const lago = (x, z) => ((x - LUGAR.lago.x) / LUGAR.lago.rx) ** 2 + ((z - LUGAR.lago.z) / LUGAR.lago.rz) ** 2;

function textura(tipo) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), cinza = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  g.fillStyle = cinza(tipo === 'grama' ? 205 : 138); g.fillRect(0, 0, 256, 256);
  const pedra = (x, y, w, h, r, v) => {
    g.fillStyle = cinza(v); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(x + 2, y + 2, w - 6, h * .3, r); g.fill();
    g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.roundRect(x + 3, y + h * .72, w - 5, h * .26, r); g.fill();
  };
  if (tipo === 'muro') for (let l = 0; l < 4; l++) { let x = l % 2 ? -34 : 0; while (x < 256) { const w = Math.min(52 + sorte() * 44, 256 - x < 60 && x > 200 ? 90 : 999); for (const d of [0, -256]) pedra(x + 2 + d, l * 64 + 2, w - 4, 60, 7, 186 + sorte() * 48); x += w; } }
  if (tipo === 'piso') for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) { const j = sorte() * 5; pedra(k * 64 + 1.5 + j * .3, l * 64 + 1.5, 61 - j * .5, 61 - j * .4, 6, 182 + sorte() * 44); }
  for (let i = 0; i < (tipo === 'grama' ? 2200 : 900); i++) { const v = sorte() * 255; g.fillStyle = cinza(v, .1); g.fillRect(sorte() * 256, sorte() * 256, tipo === 'grama' ? 1.4 : 1 + sorte() * 3, tipo === 'grama' ? 3 + sorte() * 6 : 1 + sorte() * 3); }
  if (tipo !== 'grama') for (let i = 0; i < 7; i++) { g.strokeStyle = cinza(70, .35); g.lineWidth = 1; g.beginPath(); let x = sorte() * 256, y = sorte() * 256; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (sorte() - .5) * 26; y += sorte() * 14; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// x, y, z, força, alcance, tamanho da chama, tipo (parede, gigante, água, fogueira)
export const LUZES = [
  [0, .9, 2, 4.2, 14, 0, 'fogueira'],
  [-3.7, 2.4, 22, 2, 8, .75, 'parede'], [3.7, 2.4, 30, 1.8, 8, .75, 'parede'],
  [14.3, 2.4, 8, 2.2, 9, .75, 'parede'], [31.7, 2.4, 2, 2.2, 9, .75, 'parede'], [23, 2.4, 11.7, 2.2, 9, .75, 'parede'], [18, 2.4, -5.7, 2, 8, .75, 'parede'],
  [33.7, 2.4, -19, 2.3, 10, .75, 'parede'], [24, 2.4, -27.7, 2.3, 10, .75, 'parede'], [14.3, 2.4, -22, 2.3, 9, .75, 'parede'], [8, 2.4, -15.7, 2, 7, .75, 'parede'],
  [-9.7, 2.4, 8, 1.7, 7, .75, 'parede'], [9.7, 2.4, -5, 1.7, 7, .75, 'parede'],
  [-8, 4.3, -23.5, 3.2, 12, 2.2, 'gigante'], [8, 3.7, -23.5, 3.2, 12, 2.2, 'gigante'], [-8, 3.5, -39.5, 3.2, 12, 2.2, 'gigante'], [8, 4.5, -39.5, 3.2, 12, 2.2, 'gigante'], [0, 2.4, -43.7, 2.4, 10, .75, 'parede'],
  [-20.4, 1.45, .75, 2.1, 7, .8, 'poste'],
  [-30.5, .3, 5.4, 1.2, 4, .5, 'agua'], [-32, .3, -.8, 1.2, 4, .5, 'agua'], [-27, .3, -2.2, 1.2, 4, .5, 'agua'], [-25.4, .3, 5.9, 1.2, 4, .5, 'agua'],
];
const VELA = new THREE.Color(0xff9440);
const LONGE = [[-88, -40, 44, 5], [-104, 26, 60, 7], [-60, 74, 34, 5], [-20, -112, 52, 6], [58, -96, 38, 5], [96, -30, 56, 7], [84, 60, 40, 5], [14, 104, 46, 6]];

export class Cenario {
  constructor(cena, mundo) {
    this.cena = cena; this.mundo = mundo;
    this.uni = { tremor: { value: 1 }, nevoa: { value: new THREE.Color(0x8c5f92) }, perto: { value: 16 }, longe: { value: 75 }, tinta: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 } };
    this.muro = this.lote(); this.piso = this.lote(); this.mato = this.lote(); this.folha = this.lote(); this.folha.w = [];
    this.pisos(); this.paredes(); this.vaos(); this.colunas(); this.entulho(); this.margem(); this.plantas();
    this.fechar(this.muro, textura('muro')); this.fechar(this.piso, textura('piso')); this.fechar(this.mato, textura('grama')); this.fechar(this.folha, null);
    this.ceu(); this.agua(); this.fogueira(); this.velas(); this.grade(); this.veu(); this.arvores(); this.vagalumes();
  }
  lote() { return { p: [], n: [], u: [], c: [], i: [] }; }
  face(l, o, a, b, na, nb, n, cor, uv) {
    const base = l.p.length / 3, k = new THREE.Color();
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
      const s = i / na, t = j / nb, x = o[0] + a[0] * s + b[0] * t, y = o[1] + a[1] * s + b[1] * t, z = o[2] + a[2] * s + b[2] * t, w = uv(x, y, z);
      l.p.push(x, y, z); l.n.push(...n); l.u.push(w[0], w[1]); k.set(cor); this.musgo(k, x, y, z, n[1]); l.c.push(k.r, k.g, k.b);
    }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = base + j * (na + 1) + i; l.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
  }
  musgo(k, x, y, z, ny) { // verde nas bases, nos topos e onde o ruído manda
    const r = ruido(x * .55 + 9, z * .55 + y * .4), alto = ny > .5 && y > 2 ? .75 : Math.max(0, 1 - y / 1.1) * .55;
    const q = Math.max(0, Math.min(1, (r - .5) * 2.6 + alto - .15)) * .8; this.verde ??= new THREE.Color(0x5f8a4a); k.lerp(this.verde, q);
  }
  caixa(l, x, y, z, w, h, d, cor, sem = 0) {
    const p = .95, nx = Math.max(1, Math.round(w / p)), ny = Math.max(1, Math.round(h / p)), nz = Math.max(1, Math.round(d / p)), X = x - w / 2, Z = z - d / 2, e = .42;
    if (sem !== 1) this.face(l, [X, y, Z + d], [w, 0, 0], [0, h, 0], nx, ny, [0, 0, 1], cor, (a, b) => [a * e, b * e]);
    if (sem !== 2) this.face(l, [X + w, y, Z], [-w, 0, 0], [0, h, 0], nx, ny, [0, 0, -1], cor, (a, b) => [a * e, b * e]);
    if (sem !== 3) this.face(l, [X + w, y, Z + d], [0, 0, -d], [0, h, 0], nz, ny, [1, 0, 0], cor, (a, b, c) => [c * e, b * e]);
    if (sem !== 4) this.face(l, [X, y, Z], [0, 0, d], [0, h, 0], nz, ny, [-1, 0, 0], cor, (a, b, c) => [c * e, b * e]);
    this.face(l, [X, y + h, Z + d], [w, 0, 0], [0, 0, -d], nx, nz, [0, 1, 0], cor, (a, b, c) => [a * e, c * e]);
    if (y > 1) this.face(l, [X, y, Z], [w, 0, 0], [0, 0, d], nx, nz, [0, -1, 0], cor, (a, b, c) => [a * e, c * e]);
  }
  pisos() {
    const M = this.mundo, idx = [new Map(), new Map()], k = new THREE.Color(), pedra = new THREE.Color(0xc9b3b4), terra = new THREE.Color(0x7fa35a), claro = new THREE.Color(0xa9b45e), verde = new THREE.Color(0x6c8f4e);
    for (let j = 0; j < G.NZ; j++) for (let i = 0; i < G.NX; i++) {
      if (M.cel[j * G.NX + i] === G.PAREDE) continue;
      const x = G.X0 + i * G.C, z = G.Z0 + j * G.C; if (lago(x + .25, z + .25) < 1) continue;
      const jardim = x < -14 ? 1 : 0, l = jardim ? this.mato : this.piso, v = (a, b) => {
        const id = (j + b) * 1000 + i + a, m = idx[jardim]; if (m.has(id)) return m.get(id);
        const px = x + a * G.C, pz = z + b * G.C, n = l.p.length / 3, r = ruido(px * .4 + 3, pz * .4), f = ruido(px * 1.3, pz * 1.3 + 7);
        if (jardim) k.copy(terra).lerp(claro, r * .8).multiplyScalar(.85 + f * .3); else { k.copy(pedra).multiplyScalar(.82 + f * .3); k.lerp(verde, Math.max(0, Math.min(.75, (r - .58) * 3.2 + (this.beira(px, pz) ? .3 : 0)))); }
        l.p.push(px, 0, pz); l.n.push(0, 1, 0); l.u.push(px * (jardim ? .3 : .2), pz * (jardim ? .3 : .2)); l.c.push(k.r, k.g, k.b); m.set(id, n); return n;
      };
      const a = v(0, 1), b = v(1, 1), c = v(1, 0), d = v(0, 0); l.i.push(a, b, c, a, c, d);
    }
  }
  beira(x, z) { const M = this.mundo; for (const [a, b] of [[.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]]) if (M.em(x + a, z + b) === G.PAREDE) return true; return false; }
  paredes() {
    const M = this.mundo, P = (i, j) => i < 0 || j < 0 || i >= G.NX || j >= G.NZ || M.cel[j * G.NX + i] === G.PAREDE, pedra = [0xc2a5a8, 0xb79aa6, 0xcbb0a4, 0xb096aa];
    const trecho = (hor, fixo, a, b, lado) => {
      let p = a; while (p < b - .01) {
        const w = Math.min(b - p, 1.7 + sorte() * 1.7), f = b - p - w < 1 ? b - p : w, m = p + f / 2, k = fixo + lado * .35, x = hor ? m : k, z = hor ? k : m;
        let h = 3.1 + sorte() * 1.8; if (x < -38 || (x < -14.5 && Math.abs(z) > 11)) h = 1.7 + sorte() * 1.1; // no lago o muro caiu: dá pra ver o horizonte
        if (hor) this.caixa(this.muro, m, 0, k, f + .02, h, .7, pedra[sorte() * 4 | 0], lado > 0 ? 1 : 2); else this.caixa(this.muro, k, 0, m, .7, h, f + .02, pedra[sorte() * 4 | 0], lado > 0 ? 3 : 4); p += f;
      }
    };
    for (let j = 0; j <= G.NZ; j++) for (const lado of [-1, 1]) { let ini = -1; for (let i = 0; i <= G.NX; i++) { const tem = i < G.NX && (lado < 0 ? P(i, j - 1) && !P(i, j) : P(i, j) && !P(i, j - 1)); if (tem && ini < 0) ini = i; if (!tem && ini >= 0) { trecho(true, G.Z0 + j * G.C, G.X0 + ini * G.C - .35, G.X0 + i * G.C + .35, lado); ini = -1; } } }
    for (let i = 0; i <= G.NX; i++) for (const lado of [-1, 1]) { let ini = -1; for (let j = 0; j <= G.NZ; j++) { const tem = j < G.NZ && (lado < 0 ? P(i - 1, j) && !P(i, j) : P(i, j) && !P(i - 1, j)); if (tem && ini < 0) ini = j; if (!tem && ini >= 0) { trecho(false, G.X0 + i * G.C, G.Z0 + ini * G.C, G.Z0 + j * G.C, lado); ini = -1; } } }
  }
  vaos() { // vergas em cima das passagens
    const v = (x, z, larg, eixoX) => { const c = 0xd2b8a8, L = this.muro; if (eixoX) { this.caixa(L, x, 3, z, larg + 1.3, .75, .95, c); for (const s of [-1, 1]) this.caixa(L, x + s * (larg / 2 - .3), 2.45, z, .6, .56, .85, c); } else { this.caixa(L, x, 3, z, .95, .75, larg + 1.3, c); for (const s of [-1, 1]) this.caixa(L, x, 2.45, z + s * (larg / 2 - .3), .85, .56, .6, c); } };
    v(0, 13, 4, true); v(0, -8, 5, true); v(0, -19, 5, true); v(23, -8, 4, true); v(-11, 2, 4, false); v(11, 2, 4, false); v(13, -14, 4, false); v(3.2, -14, 4, false);
  }
  colunas() {
    for (const [x, z, r] of COLUNAS) {
      if (z < -19 && Math.abs(x) < 12) continue; const h = 2.6 + sorte() * 2.4, c = 0xd8c0b4;
      this.caixa(this.muro, x, 0, z, r * 2.3, .4, r * 2.3, c); this.caixa(this.muro, x, .4, z, r * 1.7, h, r * 1.7, c); if (sorte() > .3) this.caixa(this.muro, x, h + .4, z, r * 2.2, .35, r * 2.2, c);
    }
  }
  entulho() {
    const M = this.mundo; let n = 0; for (let k = 0; k < 900 && n < 60; k++) {
      const x = -14 + sorte() * 48, z = -44 + sorte() * 78; if (M.em(x, z) !== G.LIVRE || !this.beira(x, z) || !this.beira(x + .3, z + .3)) continue;
      const s = .16 + sorte() * .3; this.caixa(this.muro, x, 0, z, s * 1.5, s, s * 1.2, 0xc4aaa6); n++;
    }
  }
  margem() { // beirada do lago: anel liso que esconde o serrilhado, com pedras
    const L = LUGAR.lago, l = this.mato, N = 56, base = l.p.length / 3, k = new THREE.Color();
    for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a), o = 1 + (ruido(c * 3 + 5, s * 3 + 5) - .5) * .05; for (const [r, y, cor] of [[.93, -.3, 0x4a4a3a], [.985, .02, 0x8a7a55], [1.03, .035, 0x86a55a], [1.13, .012, 0x86a55a]]) { const x = L.x + c * L.rx * r * o, z = L.z + s * L.rz * r * o; k.set(cor); l.p.push(x, y, z); l.n.push(0, 1, 0); l.u.push(x * .3, z * .3); l.c.push(k.r, k.g, k.b); } }
    for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) { const a = base + i * 4 + q, b = a + 4; l.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  lamina(x, z, h, larg, cor, topo, inclina = .15, y = 0) {
    const l = this.folha, b = l.p.length / 3, a = sorte() * 6.28, c = Math.cos(a) * larg, s = Math.sin(a) * larg, ix = (sorte() - .5) * inclina * 2 * h, iz = (sorte() - .5) * inclina * 2 * h, k1 = new THREE.Color(cor), k2 = new THREE.Color(topo);
    l.p.push(x - c, y, z - s, x + c, y, z + s, x + ix, y + h, z + iz); l.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); l.u.push(0, 0, 0, 0, 0, 0); l.c.push(k1.r, k1.g, k1.b, k1.r, k1.g, k1.b, k2.r, k2.g, k2.b); l.w.push(0, 0, h); l.i.push(b, b + 1, b + 2);
  }
  plantas() {
    const M = this.mundo, L = LUGAR.lago;
    for (let k = 0; k < 620; k++) { const x = -38.6 + sorte() * 24, z = -11.6 + sorte() * 27; if (M.em(x, z) !== G.LIVRE || lago(x, z) < 1.1 || (x > -21 && Math.abs(z - 2) < 1.3)) continue; for (let q = 0; q < 3; q++) this.lamina(x + (sorte() - .5) * .25, z + (sorte() - .5) * .25, .16 + sorte() * .28, .035, 0x4f7a3e, 0xc3cc6a, .4); if (k % 5 === 0) { const c = [0xff8a7a, 0xffd36a, 0xfff2dc, 0xd79aff][k / 5 % 4 | 0], h = .22 + sorte() * .15; this.lamina(x, z, h, .012, 0x4f7a3e, 0x6f9a4e, .1); for (let q = 0; q < 3; q++) this.lamina(x, z, .1, .07, c, c, 1.2, h - .03); } }
    for (let k = 0; k < 70; k++) { const a = sorte() * 6.28; if (Math.cos(a) > .82) continue; const r = .97 + sorte() * .08, x = L.x + Math.cos(a) * L.rx * r, z = L.z + Math.sin(a) * L.rz * r, h = .8 + sorte() * .8; this.lamina(x, z, h, .035, 0x3f6a44, 0xa9b765, .12, -.1); this.lamina(x + .08, z, h * .8, .03, 0x3f6a44, 0xa9b765, .2, -.1); if (k % 3 === 0) { this.lamina(x, z, h * 1.05, .012, 0x5a6a3a, 0x7a5a3a, .02, -.1); this.lamina(x, z, .22, .05, 0x7a4a2c, 0x9c6a3c, .02, h * .8); } }
    let n = 0; for (let k = 0; k < 3000 && n < 260; k++) { const x = -10 + sorte() * 44, z = -44 + sorte() * 78; if (M.em(x, z) !== G.LIVRE || !this.beira(x, z)) continue; n++; for (let q = 0; q < 3; q++) this.lamina(x + (sorte() - .5) * .3, z + (sorte() - .5) * .3, .14 + sorte() * .3, .035, 0x4a6e42, 0xb5bd62, .4); }
  }
  sombra(x, y, z) { // o sol chega aqui? anda na direção dele até passar por cima dos muros
    if (y > 3.6) return 1; const h = Math.hypot(SOL.x, SOL.z), dx = SOL.x / h, dz = SOL.z / h, sobe = SOL.y / h; let s = 0;
    for (const topo of [3.1, 3.9, 4.6]) { let livre = 1; for (let t = .35; y + sobe * t < topo; t += .4) { const px = x + dx * t, pz = z + dz * t, v = this.mundo.em(px, pz), alto = px < -38 ? topo * .5 : topo; if ((v === G.PAREDE || v === G.COLUNA) && y + sobe * t < alto) { livre = 0; break; } } s += livre / 3; } return s;
  }
  sombraMacia(x, y, z, nx, ny, nz) { // média de pontos vizinhos: tira as listras duras da sombra
    let s = this.sombra(x, y, z) * 2; const pts = ny > .5 ? [[.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]] : [[nz * .5, -nx * .5], [-nz * .5, nx * .5], [nz * .95, -nx * .95], [-nz * .95, nx * .95]];
    let n = 2; for (const [a, b] of pts) { const c = this.mundo.em(x + a, z + b); if (y < 3 && c === G.PAREDE) continue; s += this.sombra(x + a, y, z + b); n++; } return s / n;
  }
  fechar(l, mapa) {
    const n = l.p.length / 3, q = new Float32Array(n * 3), M = this.mundo;
    for (let i = 0; i < n; i++) {
      const a = i * 3, x = l.p[a], y = l.p[a + 1], z = l.p[a + 2], nx = l.n[a], ny = l.n[a + 1], nz = l.n[a + 2], cr = l.c[a], cg = l.c[a + 1], cb = l.c[a + 2];
      const nl = l.w ? .55 : Math.max(0, nx * SOL.x + ny * SOL.y + nz * SOL.z), s = nl > 0 ? nl * this.sombraMacia(x + nx * .3, y, z + nz * .3, nx, ny, nz) : 0, up = ny * .5 + .5;
      const canto = ny > .5 && y < .1 && !l.w ? (this.beira(x, z) ? .66 : 1) : l.w ? .9 : .6 + .4 * Math.min(1, y / 1.7);
      l.c[a] = cr * ((.27 + .11 * up) * canto + s * 1.85); l.c[a + 1] = cg * ((.24 + .13 * up) * canto + s * 1.02); l.c[a + 2] = cb * ((.42 + .2 * up) * canto + s * .56);
      for (const [lx, ly, lz, f, al] of LUZES) {
        const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > al) continue;
        const inc = Math.max(.1, (nx * dx + ny * dy + nz * dz) / (d || 1)), at = (1 - d / al) ** 2 * f * inc;
        if (d > 2.2 && ly < 3 && !M.visao(x + nx * .3 + dx / d * .3, z + nz * .3 + dz / d * .3, lx - dx / d, lz - dz / d)) continue;
        q[a] += cr * VELA.r * at; q[a + 1] += cg * VELA.g * at * 1.15; q[a + 2] += cb * VELA.b * at;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2)); g.setAttribute('cor', new THREE.Float32BufferAttribute(l.c, 3)); g.setAttribute('quente', new THREE.BufferAttribute(q, 3)); if (l.w) g.setAttribute('peso', new THREE.Float32BufferAttribute(l.w, 1)); g.setIndex(l.i);
    const m = new THREE.ShaderMaterial({
      side: l.w ? THREE.DoubleSide : THREE.FrontSide, defines: l.w ? { VENTO: 1 } : {}, uniforms: { ...this.uni, mapa: { value: mapa } },
      vertexShader: `attribute vec3 cor; attribute vec3 quente; uniform float tremor, t; uniform vec3 tinta; varying vec3 vl; varying vec2 vu; varying float vf;
        #ifdef VENTO
        attribute float peso;
        #endif
        void main(){ vu=uv; vl=cor*tinta+quente*tremor; vec3 p=position;
        #ifdef VENTO
        p.x+=sin(t*1.4+p.x*.7+p.z*.5)*peso*.16;
        #endif
        vec4 m=modelViewMatrix*vec4(p,1.); vf=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform sampler2D mapa; uniform vec3 nevoa; uniform float perto, longe; varying vec3 vl; varying vec2 vu; varying float vf;
        void main(){ vec3 c=vl;
        #ifndef VENTO
        c*=texture2D(mapa,vu).rgb;
        #endif
        gl_FragColor=vec4(mix(c,nevoa,smoothstep(perto,longe,vf)*.8),1.);
        #include <colorspace_fragment>
        }`,
    });
    const malha = new THREE.Mesh(g, m); malha.matrixAutoUpdate = false; this.cena.add(malha);
  }
  ceu() {
    this.uceu = { noite: { value: 0 }, sol: { value: SOL } };
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.uceu, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float noite; uniform vec3 sol; varying vec3 d;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ vec3 n=normalize(d); float y=clamp(n.y*1.2+.06,0.,1.), q=dot(n,sol), lado=q*.5+.5;
        vec3 baixo=mix(mix(vec3(.62,.26,.42),vec3(1.,.5,.2),lado*lado),vec3(.12,.12,.3),noite), meio=mix(mix(vec3(.4,.2,.46),vec3(.86,.34,.36),lado),vec3(.05,.06,.2),noite), alto=mix(vec3(.13,.13,.38),vec3(.012,.02,.09),noite);
        vec3 k=mix(baixo,meio,smoothstep(0.,.3,y)); k=mix(k,alto,smoothstep(.22,.85,y));
        float nuvem=smoothstep(.55,1.,sin(n.x*6.+n.y*31.)*.5+sin(n.z*8.-n.y*22.+1.)*.5)*smoothstep(.05,.14,n.y)*(1.-smoothstep(.2,.42,n.y)); k=mix(k,mix(vec3(1.,.62,.45),vec3(.1,.12,.3),noite),nuvem*.55);
        k+=mix(vec3(1.,.86,.55),vec3(.8,.88,1.),noite)*smoothstep(.9935,.9947,q)+mix(vec3(.6,.3,.1),vec3(.1,.14,.3),noite)*pow(max(q,0.),24.)*.6;
        vec2 g=vec2(atan(n.x,n.z)*46.,n.y*52.), e=floor(g); float r=length(fract(g)-.5-(vec2(h(e+1.),h(e+2.))-.5)*.6); k+=vec3(1.,.95,.85)*step(.9,h(e))*smoothstep(.09,.02,r)*smoothstep(.3,.75,n.y+noite*.5)*(.35+.65*noite)*(.4+.6*h(e+3.));
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
        }`,
    });
    this.abobada = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 18), m); this.abobada.renderOrder = -5; this.abobada.frustumCulled = false; this.cena.add(this.abobada);
    // velas-torre no horizonte e morros
    const p = []; for (const [x, z, h, r] of LONGE) { const a = 0x7a4a86, b = 0xd98a92; p.push({ g: torno([[0, -6], [r * 1.2, -6], [r, h * .15], [r * .85, h * .9], [r * .95, h], [r * .6, h + .5], [0, h - 1]], 12), m: em(x, 0, z), cor: a, topo: b, y0: 0, y1: h }); for (const q of gotas(r * .92, h, 6, a, b, h, r * 1.6)) { q.m = em(x, 0, z).multiply(q.m); p.push(q); } }
    const morro = new THREE.BufferGeometry(), mp = [], mi = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, h = 7 + ruido(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9) * 20; mp.push(Math.cos(a) * 140, -8, Math.sin(a) * 140, Math.cos(a) * 140, h, Math.sin(a) * 140); if (i < 72) { const q = i * 2; mi.push(q, q + 1, q + 3, q, q + 3, q + 2, q, q + 3, q + 1, q, q + 2, q + 3); } } morro.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); morro.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(mp.length), 3)); morro.setIndex(mi); p.push({ g: morro, cor: 0x8a4f80, topo: 0x64408a, y0: 0, y1: 26 });
    this.fundo = new THREE.Mesh(juntar(p), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); this.cena.add(this.fundo);
    const chao = new THREE.Mesh(new THREE.CircleGeometry(170, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6a4378 })); chao.position.y = -1.2; this.cena.add(chao); this.chao = chao;
  }
  agua() {
    const L = LUGAR.lago; this.uagua = { t: this.uni.t, sol: { value: SOL }, noite: this.uceu.noite };
    const m = new THREE.ShaderMaterial({
      uniforms: this.uagua, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float t, noite; uniform vec3 sol; varying vec3 p;
        void main(){ vec3 v=normalize(p-cameraPosition); float a=sin(p.x*1.9+t*.9+sin(p.z*1.3)), b=sin(p.z*2.6-t*.7+sin(p.x*1.7+t*.3)), c=sin((p.x+p.z)*4.7+t*1.5);
        vec3 n=normalize(vec3((a+c*.4)*.05,1.,(b+c*.4)*.05)), r=reflect(v,n); float f=pow(1.-max(-v.y,0.),3.), q=dot(r,sol)*.5+.5, y=clamp(r.y*1.2,0.,1.);
        vec3 ceu=mix(mix(vec3(.62,.26,.42),vec3(1.,.5,.24),q*q),vec3(.2,.17,.45),smoothstep(0.,.7,y)), fundo=mix(vec3(.03,.2,.25),vec3(.02,.07,.16),noite); ceu=mix(ceu,vec3(.06,.09,.26),noite);
        vec3 k=mix(fundo,ceu,.22+.72*f); k+=mix(vec3(1.,.72,.38),vec3(.7,.8,1.),noite)*pow(max(dot(r,sol),0.),220.)*1.6; k+=vec3(1.,.8,.6)*smoothstep(1.7,2.1,a+b+c*.5)*.14;
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
        }`,
    });
    const a = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), m); a.scale.set(L.rx, 1, L.rz); a.position.set(L.x, -.1, L.z); this.cena.add(a);
    const t = []; for (let i = 0; i < 9; i++) t.push({ g: new THREE.BoxGeometry(.42, .07, 2.05 + sorte() * .15), m: em(-23.6 + i * .46, .05, L.z, 1, 1, 1, (sorte() - .5) * .05), cor: [0xa06a48, 0xb27a50, 0x94603f][i % 3] });
    for (const [x, z] of [[-23.5, 1], [-23.5, 3], [-21.6, 1], [-21.6, 3]]) t.push({ g: new THREE.CylinderGeometry(.08, .1, 1.1, 7), m: em(x, -.05, z), cor: 0x7a4c34 });
    t.push({ g: new THREE.CylinderGeometry(.045, .06, 1.35, 7), m: em(-20.4, .68, .75), cor: 0x7a4c34 }); t.push({ g: new THREE.BoxGeometry(.6, .07, .6), m: em(-23, .42, 3.4, 1, 1, 1, .3), cor: 0xb27a50 }, { g: new THREE.CylinderGeometry(.05, .05, .4, 6), m: em(-23, .22, 3.4), cor: 0x7a4c34 });
    for (let i = 0; i < 20; i++) { const an = sorte() * 6.28, r = Math.sqrt(.12 + sorte() * .7), x = L.x + Math.cos(an) * L.rx * r, z = L.z + Math.sin(an) * L.rz * r; if (Math.abs(z - L.z) < 1.7 && x > -30) continue; const s = .2 + sorte() * .25; t.push({ g: new THREE.CircleGeometry(s, 9, .3, 5.7).rotateX(-Math.PI / 2), m: em(x, -.07, z, 1, 1, 1, sorte() * 6), cor: 0x4f8a5a, topo: 0x4f8a5a }); if (i % 3 === 0) t.push({ g: new THREE.ConeGeometry(.09, .14, 6), m: em(x, -.01, z, 1, -1, 1), cor: 0xffb3c4 }); }
    this.cena.add(new THREE.Mesh(juntar(t), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }
  arvores() {
    const p = []; const arv = (x, z, s, cs) => { const tr = 0x6a4452; p.push({ g: new THREE.CylinderGeometry(.16 * s, .34 * s, 2.6 * s, 8), m: em(x, 1.3 * s, z, 1, 1, 1, 0, .06, .1), cor: tr }, { g: new THREE.CylinderGeometry(.08 * s, .15 * s, 1.7 * s, 6), m: em(x + .6 * s, 2.9 * s, z, 1, 1, 1, 0, .2, -.75), cor: tr }, { g: new THREE.CylinderGeometry(.08 * s, .15 * s, 1.5 * s, 6), m: em(x - .6 * s, 2.8 * s, z + .2, 1, 1, 1, 0, -.2, .8), cor: tr }); for (const [a, b, c, r] of [[0, 3.9, 0, 1.25], [1.2, 3.5, .3, .95], [-1.2, 3.4, .3, 1], [.3, 3.4, 1.1, .9], [-.2, 3.5, -1.1, 1], [.6, 4.5, -.4, .8], [-.7, 4.4, .3, .75]]) p.push({ g: new THREE.IcosahedronGeometry(r * s, 1), m: em(x + a * s, b * s, z + c * s, 1, .82, 1, a * 3, b, c), cor: cs[0], topo: cs[1], y0: 2.6 * s, y1: 5 * s }); };
    arv(-34.5, -7.6, 1.15, [0xc2485e, 0xffb08a]); arv(-18, 11.8, 1.25, [0xd0563e, 0xffc77a]); arv(-36.4, 11.4, .9, [0xa04a8a, 0xf09ab0]);
    const m = new THREE.Mesh(juntar(p), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); this.cena.add(m); this.copas = [[-34.5, -7.6], [-18, 11.8], [-36.4, 11.4]];
  }
  fogueira() {
    const F = LUGAR.fogueira, p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; p.push({ g: bola, m: em(Math.cos(a) * .78, .1, Math.sin(a) * .78, .2 + (i % 3) * .03, .15, .19, i), cor: 0x9a8a9c, topo: 0xffb27a, y0: .1, y1: .4 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; p.push({ g: new THREE.CylinderGeometry(.07, .09, 1, 7), m: em(Math.cos(a) * .24, .3, Math.sin(a) * .24, 1, 1, 1, -a, 0, .8), cor: 0x5a3428, topo: 0xff7a2a, y0: .1, y1: .9 }); }
    const ban = 0xb27a50; for (const [x, z, r] of [[-2.1, 3.2, .7], [2.2, 2.9, -.6]]) { // tronco pra sentar: casca, miolo com anéis, um galho cortado e musgo
      const m = em(x, .24, z, 1, 1, 1, r, 0, Math.PI / 2), c = Math.cos(r), s = Math.sin(r); p.push({ g: new THREE.CylinderGeometry(.24, .26, 1.5, 12), m, cor: 0x7a4a38, topo: ban, y0: 0, y1: .5 });
      for (const [q, l, cor] of [[.205, 1.512, 0xe8bb80], [.15, 1.52, 0xc48a55], [.105, 1.528, 0xe8bb80], [.05, 1.536, 0xb0713f]]) p.push({ g: new THREE.CylinderGeometry(q, q, l, 12), m, cor });
      p.push({ g: new THREE.CylinderGeometry(.06, .08, .2, 7), m: em(x + c * .3 + s * .12, .46, z - s * .3 + c * .12, 1, 1, 1, r, .5), cor: 0x7a4a38, topo: 0xd9a070, y0: .42, y1: .58 }, { g: bola, m: em(x - c * .35, .465, z + s * .35, .3, .045, .15, r), cor: 0x6f9a4c }, { g: bola, m: em(x - c * .55, .45, z + s * .55, .14, .05, .17, r), cor: 0x86ad58 });
    }
    for (const [x, z, cor] of [[1.35, 2.15, 0xf4e2c0], [-1.45, 2.3, 0x6fa3b8]]) p.push({ g: torno([[0, 0], [.055, 0], [.075, .06], [.078, .13], [.065, .13], [.06, .05], [0, .04]], 12), m: em(x, 0, z), cor }, { g: new THREE.CylinderGeometry(.064, .064, .004, 12), m: em(x, .1, z), cor: 0x9a4f28 }, { g: new THREE.TorusGeometry(.035, .011, 5, 10), m: em(x + .09, .07, z), cor });
    p.push({ g: bola, m: em(.95, .42, .75, .032), cor: 0xffd9a0 }, { g: new THREE.TorusGeometry(.13, .014, 5, 12, Math.PI), m: em(.95, .34, .75, 1, 1, 1, .6), cor: 0x4a2a38 });
    p.push({ g: torno([[0, 0], [.13, 0], [.17, .1], [.14, .22], [.06, .27], [0, .28]], 10), m: em(.95, .12, .75), cor: 0xc4475f, topo: 0xf08a7a, y0: .1, y1: .4 }, { g: new THREE.CylinderGeometry(.02, .035, .2, 6), m: em(1.12, .26, .75, 1, 1, 1, 0, 0, -.9), cor: 0xe0707a });
    const m = new THREE.Mesh(juntar(p), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff6a20, emissiveIntensity: .1 })); m.position.set(F.x, 0, F.z); this.cena.add(m);
    this.fogo = []; for (const [x, z, s] of [[0, 0, 2.5], [.22, .1, 1.6], [-.2, .12, 1.7], [.02, -.22, 1.7], [-.05, .2, 1.3]]) { const c = chama(s); c.position.set(F.x + x, .2, F.z + z); this.cena.add(c); this.fogo.push(c); }
  }
  velas() {
    const corpos = [], pts = []; for (const [x, y, z, , , s, tipo] of LUZES) {
      if (tipo === 'fogueira') continue; const cera = { cor: 0xc98a5a, topo: 0xfff0c4 };
      if (tipo === 'parede') { corpos.push({ g: new THREE.CylinderGeometry(.1, .13, .5, 9), m: em(x, y - .25, z), ...cera, y0: y - .5, y1: y }, { g: torno([[0, 0], [.2, .05], [.22, .12], [0, .12]], 9), m: em(x, y - .6, z), cor: 0x8a5f34 }); for (const q of gotas(.11, y, 4, cera.cor, cera.topo, y, .6)) { q.m = em(x, 0, z).multiply(q.m); q.y0 = y - .5; corpos.push(q); } }
      if (tipo === 'gigante') { corpos.push({ g: torno([[0, 0], [1.05, 0], [1.1, .2], [.8, .45], [.72, 1], [.68, y - .5], [.78, y - .1], [.6, y], [.3, y - .1], [0, y - .12]], 14), m: em(x, 0, z), cor: 0x9a4a6a, topo: 0xffe2b0, y0: 0, y1: y }); for (const q of gotas(.76, y - .1, 8, 0x9a4a6a, 0xffe2b0, y, 2.4)) { q.m = em(x, 0, z).multiply(q.m); corpos.push(q); } }
      if (tipo === 'agua') corpos.push({ g: new THREE.CylinderGeometry(.07, .08, .22, 8), m: em(x, y - .12, z), cor: 0xf0c48a, topo: 0xfff4d8, y0: 0, y1: y }, { g: new THREE.CircleGeometry(.3, 10).rotateX(-Math.PI / 2), m: em(x, -.06, z), cor: 0x5a9a62 });
      if (tipo === 'poste') corpos.push({ g: new THREE.CylinderGeometry(.08, .1, .3, 8), m: em(x, y - .12, z), ...cera, y0: y - .3, y1: y });
      pts.push([x, y, z, s]);
    }
    for (const [x, z, h, r] of LONGE) pts.push([x, h - .5, z, r * 4.6]);
    this.corpos = new THREE.Mesh(juntar(corpos), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff9a50, emissiveIntensity: .16 })); this.cena.add(this.corpos);
    this.acesas = new THREE.InstancedMesh(geoChama, matChama(), pts.length); this.acesas.frustumCulled = false; pts.forEach(([x, y, z, s], i) => this.acesas.setMatrixAt(i, em(x, y, z, s))); this.cena.add(this.acesas);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y, z, s]) => [x, y + s * .2, z]), 3)); g.setAttribute('tam', new THREE.Float32BufferAttribute(pts.map((q) => q[3] * 2.3), 1));
    this.uhalo = { mapa: { value: texturaBrilho() }, alt: { value: 600 }, t: this.uni.t, forca: { value: 1 } };
    this.halos = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.uhalo, vertexShader: 'attribute float tam; uniform float alt, t; varying float f; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; f=.85+.15*sin(t*9.+position.x*3.); gl_PointSize=min(tam*alt/-m.z,400.); }', fragmentShader: 'uniform sampler2D mapa; uniform float forca; varying float f; void main(){ gl_FragColor=vec4(vec3(1.,.52,.2)*texture2D(mapa,gl_PointCoord).a*.8*f*forca,1.); }' })); this.halos.frustumCulled = false; this.cena.add(this.halos);
  }
  vagalumes() {
    const n = 34, p = [], q = []; for (let i = 0; i < n; i++) { p.push(-37 + sorte() * 21, .5 + sorte() * 1.7, -10 + sorte() * 24); q.push(sorte() * 6.28); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('fase', new THREE.Float32BufferAttribute(q, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.uhalo, vertexShader: 'attribute float fase; uniform float alt, t; varying float f; void main(){ vec3 p=position+vec3(sin(t*.5+fase*3.),sin(t*.9+fase)*.35,cos(t*.4+fase*2.))*1.1; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; f=pow(max(sin(t*1.3+fase*5.),0.),2.); gl_PointSize=min(.3*alt/-m.z,60.); }', fragmentShader: 'uniform sampler2D mapa; varying float f; void main(){ gl_FragColor=vec4(vec3(.85,1.,.45)*texture2D(mapa,gl_PointCoord).a*f*1.6,1.); }' })); m.frustumCulled = false; this.cena.add(m);
  }
  grade() {
    const p = []; for (let i = -4; i <= 4; i++) p.push({ g: new THREE.CylinderGeometry(.055, .055, 3.1, 6), m: em(i * .56, 1.55, 0), cor: 0x4a3a56, topo: 0x8a6a7a, y0: 0, y1: 3 }, { g: new THREE.ConeGeometry(.08, .2, 6), m: em(i * .56, .1, 0, 1, -1, 1), cor: 0x4a3a56 }); for (const y of [.7, 1.7, 2.7]) p.push({ g: new THREE.BoxGeometry(5, .1, .1), m: em(0, y, 0), cor: 0x6a5468 });
    this.portao = new THREE.Mesh(juntar(p), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2038 })); this.portao.position.set(0, this.mundo.barreiras.grade ? 0 : 2.85, LUGAR.grade.z); this.cena.add(this.portao);
  }
  veu() {
    this.uveu = { t: this.uni.t, a: { value: 1 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.uveu, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t,a; varying vec2 v;
      void main(){ float x=v.x*5., y=v.y*3.; float n=sin(x*3.+sin(y*2.4-t*.8)*1.2+t*.5)*.5+.5, m=sin(x*7.-t*.7+sin(y*5.+t)*.8)*.5+.5, g=sin(y*3.-t*1.6+x)*.5+.5; vec3 c=mix(vec3(1.,.3,.1),vec3(1.,.78,.42),n*.6+m*.4); float b=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x)*smoothstep(0.,.16,v.y); gl_FragColor=vec4(c,(.3+.4*n*m+.18*g)*a*b);
      #include <colorspace_fragment>
      }` });
    this.cortina = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), m); this.cortina.position.set(0, 1.5, LUGAR.veu.z); this.cena.add(this.cortina);
  }
  dormir(k) { // depois do chefão: anoitece e as velas apagam. A fogueira fica.
    this.uceu.noite.value = k; this.uni.tinta.value.setRGB(1 - k * .72, 1 - k * .6, 1 - k * .3); this.uni.nevoa.value.setRGB(.26 - k * .23, .11 - k * .06, .29 - k * .12); this.apagadas = k;
    this.fundo.material.color.setRGB(1 - k * .8, 1 - k * .72, 1 - k * .5); this.chao.material.color.setHex(0x6a4378).multiplyScalar(1 - k * .75); this.uhalo.forca.value = 1 - k * .9; this.acesas.visible = k < .8; this.corpos.material.emissiveIntensity = .16 * (1 - k);
  }
  atualizar(t, dt, cam, alt) {
    tempoChama.value = t; this.uni.t.value = t; this.uhalo.alt.value = alt * .69;
    this.uni.tremor.value = (1 + Math.sin(t * 11) * .04 + Math.sin(t * 17.3) * .035 + Math.sin(t * 5.1) * .05) * (1 - (this.apagadas || 0) * .45); this.abobada.position.copy(cam.position);
    for (const [i, c] of this.fogo.entries()) c.pulsar(t * .8 + i * 1.7, 1 + Math.sin(t * 7 + i * 2) * .12, .1);
    this.portao.position.y += ((this.mundo.barreiras.grade ? 0 : 2.85) - this.portao.position.y) * Math.min(1, dt * 1.6);
  }
}
