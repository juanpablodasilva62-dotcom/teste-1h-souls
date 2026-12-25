// O visual da ruína: paredes, piso, lago, fogueira e céu, com a luz já "assada" nos vértices.
import * as THREE from 'three';
import { GRADE as G, COLUNAS, LUGAR } from './mundo.js';
import { halo } from './efeitos.js';
import { chama, juntar, em, torno, bola } from './formas.js';

const sorte = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function textura(tipo) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const cinza = (v) => `rgb(${v | 0},${v | 0},${v | 0})`; g.fillStyle = cinza(tipo === 'grama' ? 190 : 120); g.fillRect(0, 0, 256, 256);
  if (tipo === 'muro') for (let l = 0; l < 4; l++) { let x = l % 2 ? -30 : 0; while (x < 256) { const w = 50 + sorte() * 46, v = 178 + sorte() * 60; g.fillStyle = cinza(v); g.beginPath(); g.roundRect(x + 3, l * 64 + 3, w - 5, 58, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x + 8, l * 64 + 6, w - 15, 5); x += w; } }
  if (tipo === 'piso') for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) { const v = 170 + sorte() * 60; g.fillStyle = cinza(v); g.beginPath(); g.roundRect(k * 64 + 2 + sorte() * 3, l * 64 + 2 + sorte() * 3, 58, 58, 10); g.fill(); }
  for (let i = 0; i < (tipo === 'grama' ? 1500 : 700); i++) { const v = sorte() * 255; g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},.13)`; const s = 1 + sorte() * (tipo === 'grama' ? 5 : 3); g.fillRect(sorte() * 256, sorte() * 256, tipo === 'grama' ? 1.5 : s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const LUZES = [ // x, y, z, força, alcance, cor
  [0, .9, 2, 2.6, 13, 0xff8a3c], [-3.6, 2.6, 22, 1.3, 8, 0xffa04a], [3.6, 2.6, 30, 1.2, 8, 0xffa04a],
  [14.6, 2.6, 6, 1.3, 9, 0xffa04a], [31.4, 2.6, 2, 1.3, 9, 0xffa04a], [23, 2.6, 11.4, 1.3, 9, 0xffa04a], [18, 2.6, -5.4, 1.2, 8, 0xffa04a],
  [33.4, 2.6, -19, 1.4, 10, 0xffa04a], [24, 2.6, -27.4, 1.4, 10, 0xffa04a], [14.6, 2.6, -22, 1.4, 9, 0xffa04a], [8, 2.6, -15.4, 1.2, 7, 0xffa04a],
  [-11.4, 2.8, -26, 1.6, 11, 0xff8f5a], [11.4, 2.8, -26, 1.6, 11, 0xff8f5a], [-11.4, 2.8, -37, 1.6, 11, 0xff8f5a], [11.4, 2.8, -37, 1.6, 11, 0xff8f5a], [0, 2.8, -43.4, 1.6, 11, 0xff8f5a],
  [-20.6, 1.5, .9, 1.5, 8, 0xffb469],
];

export class Cenario {
  constructor(cena, mundo) {
    this.cena = cena; this.mundo = mundo; this.chamas = [];
    this.uni = { tremor: { value: 1 }, nevoa: { value: new THREE.Color(0x6d5a8e) }, perto: { value: 14 }, longe: { value: 62 }, tinta: { value: new THREE.Color(1, 1, 1) } };
    this.muro = this.lote(); this.piso = this.lote(); this.mato = this.lote();
    this.pisos(); this.paredes(); this.colunas();
    for (const [n, l] of [['muro', this.muro], ['piso', this.piso], ['grama', this.mato]]) this.fechar(l, textura(n));
    this.ceu(); this.agua(); this.fogueira(); this.velas(); this.grade(); this.veu();
  }
  lote() { return { p: [], n: [], u: [], c: [], i: [] }; }
  face(l, o, a, b, na, nb, n, cor, uv) {
    const base = l.p.length / 3, k = new THREE.Color();
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const s = i / na, t = j / nb, x = o[0] + a[0] * s + b[0] * t, y = o[1] + a[1] * s + b[1] * t, z = o[2] + a[2] * s + b[2] * t; l.p.push(x, y, z); l.n.push(...n); const w = uv(x, y, z); l.u.push(w[0], w[1]); k.set(cor(x, y, z)); l.c.push(k.r, k.g, k.b); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = base + j * (na + 1) + i; l.i.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
  }
  caixa(l, x, y, z, w, h, d, cor) {
    const f = typeof cor === 'function' ? cor : () => cor, p = 1.1, nx = Math.max(1, Math.round(w / p)), ny = Math.max(1, Math.round(h / p)), nz = Math.max(1, Math.round(d / p)), X = x - w / 2, Z = z - d / 2, e = .42;
    this.face(l, [X, y, Z + d], [w, 0, 0], [0, h, 0], nx, ny, [0, 0, 1], f, (a, b) => [a * e, b * e]); this.face(l, [X + w, y, Z], [-w, 0, 0], [0, h, 0], nx, ny, [0, 0, -1], f, (a, b) => [a * e, b * e]);
    this.face(l, [X + w, y, Z + d], [0, 0, -d], [0, h, 0], nz, ny, [1, 0, 0], f, (a, b, c) => [c * e, b * e]); this.face(l, [X, y, Z], [0, 0, d], [0, h, 0], nz, ny, [-1, 0, 0], f, (a, b, c) => [c * e, b * e]);
    this.face(l, [X, y + h, Z + d], [w, 0, 0], [0, 0, -d], nx, nz, [0, 1, 0], f, (a, b, c) => [a * e, c * e]);
  }
  pisos() {
    const M = this.mundo; for (let j = 0; j < G.NZ; j += 2) for (let i = 0; i < G.NX; i += 2) {
      let ok = false, agua = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const v = M.cel[(j + b) * G.NX + i + a]; if (v !== G.PAREDE) ok = true; if (v === G.AGUA) agua++; } if (!ok) continue;
      const x = G.X0 + i * G.C, z = G.Z0 + j * G.C, jardim = x < -14; if (jardim && agua === 4) continue;
      const cor = jardim ? () => 0x6f9a55 : () => 0xb8a6b4; this.face(jardim ? this.mato : this.piso, [x, 0, z + 1], [1, 0, 0], [0, 0, -1], 1, 1, [0, 1, 0], cor, (a, b, c) => jardim ? [a * .3, c * .3] : [a * .25, c * .25]);
    }
  }
  paredes() {
    const M = this.mundo, P = (i, j) => i < 0 || j < 0 || i >= G.NX || j >= G.NZ || M.cel[j * G.NX + i] === G.PAREDE, pedra = [0xa58fae, 0x9c86a4, 0xb19aa8, 0x947fa6];
    const trecho = (hor, fixo, a, b, lado) => { let p = a; while (p < b - .01) { const w = Math.min(b - p, 2 + sorte() * 1.6), f = b - p - w < 1 ? b - p : w, m = p + f / 2, h = 3.3 + sorte() * 1.7, c = pedra[sorte() * 4 | 0], t = .7, k = fixo + lado * t / 2; if (hor) this.caixa(this.muro, m, 0, k, f + .02, h, t, c); else this.caixa(this.muro, k, 0, m, t, h, f + .02, c); p += f; } };
    for (let j = 0; j <= G.NZ; j++) for (const lado of [-1, 1]) { let ini = -1; for (let i = 0; i <= G.NX; i++) { const tem = i < G.NX && (lado < 0 ? P(i, j - 1) && !P(i, j) : P(i, j) && !P(i, j - 1)); if (tem && ini < 0) ini = i; if (!tem && ini >= 0) { trecho(true, G.Z0 + j * G.C, G.X0 + ini * G.C - .35, G.X0 + i * G.C + .35, lado); ini = -1; } } }
    for (let i = 0; i <= G.NX; i++) for (const lado of [-1, 1]) { let ini = -1; for (let j = 0; j <= G.NZ; j++) { const tem = j < G.NZ && (lado < 0 ? P(i - 1, j) && !P(i, j) : P(i, j) && !P(i - 1, j)); if (tem && ini < 0) ini = j; if (!tem && ini >= 0) { trecho(false, G.X0 + i * G.C, G.Z0 + ini * G.C, G.Z0 + j * G.C, lado); ini = -1; } } }
  }
  colunas() { for (const [x, z, r] of COLUNAS) { const h = 3 + sorte() * 2.4, c = 0xc4aeb8; this.caixa(this.muro, x, 0, z, r * 2.3, .4, r * 2.3, c); this.caixa(this.muro, x, .4, z, r * 1.7, h, r * 1.7, c); this.caixa(this.muro, x, h + .4, z, r * 2.2, .35, r * 2.2, c); } }
  fechar(l, mapa) {
    const n = l.p.length / 3, q = new Float32Array(n * 3), sol = [-.62, .5, .38], k = new THREE.Color(), M = this.mundo;
    const luz = LUZES.map((a) => { k.set(a[5]); return [...a.slice(0, 5), k.r, k.g, k.b]; });
    for (let i = 0; i < n; i++) {
      const x = l.p[i * 3], y = l.p[i * 3 + 1], z = l.p[i * 3 + 2], nx = l.n[i * 3], ny = l.n[i * 3 + 1], nz = l.n[i * 3 + 2], cr = l.c[i * 3], cg = l.c[i * 3 + 1], cb = l.c[i * 3 + 2];
      let s = Math.max(0, nx * sol[0] + ny * sol[1] + nz * sol[2]) * (ny > .5 && y < .5 ? .55 : 1); const up = ny * .5 + .5, base = ny > .5 ? 1 : .62 + .38 * Math.min(1, y / 1.6);
      l.c[i * 3] = cr * ((.34 + .1 * up) * base + s * .95); l.c[i * 3 + 1] = cg * ((.29 + .13 * up) * base + s * .6); l.c[i * 3 + 2] = cb * ((.46 + .2 * up) * base + s * .5);
      for (const [lx, ly, lz, f, al, r, g, b] of luz) { const dx = lx - x, dy = ly - y, dz = lz - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > al) continue; const nl = Math.max(.12, (nx * dx + ny * dy + nz * dz) / (d || 1)), at = (1 - d / al) ** 2 * f; if (d > 2.5 && !M.visao(x + nx * .3 + dx / d * .3, z + nz * .3 + dz / d * .3, lx - dx / d * .9, lz - dz / d * .9)) continue; q[i * 3] += cr * r * nl * at; q[i * 3 + 1] += cg * g * nl * at; q[i * 3 + 2] += cb * b * nl * at; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.u, 2)); g.setAttribute('cor', new THREE.Float32BufferAttribute(l.c, 3)); g.setAttribute('quente', new THREE.BufferAttribute(q, 3)); g.setIndex(l.i);
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.uni, mapa: { value: mapa } }, vertexShader: 'attribute vec3 cor; attribute vec3 quente; uniform float tremor; uniform vec3 tinta; varying vec3 vl; varying vec2 vu; varying float vf; void main(){ vu=uv; vl=cor*tinta+quente*tremor; vec4 m=modelViewMatrix*vec4(position,1.); vf=-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D mapa; uniform vec3 nevoa; uniform float perto, longe; varying vec3 vl; varying vec2 vu; varying float vf; void main(){ vec3 c=texture2D(mapa,vu).rgb*vl; gl_FragColor=vec4(mix(c,nevoa,smoothstep(perto,longe,vf)*.85),1.);\n#include <colorspace_fragment>\n}' });
    this.cena.add(new THREE.Mesh(g, m));
  }
  ceu() {
    this.uceu = { noite: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.uceu, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float noite; varying vec3 d; void main(){ vec3 n=normalize(d); float h=clamp(n.y*1.25+.05,0.,1.); vec3 a=mix(vec3(1.,.5,.32),vec3(.32,.24,.52),noite), b=mix(vec3(.62,.27,.47),vec3(.14,.14,.4),noite), c=mix(vec3(.13,.12,.34),vec3(.03,.04,.16),noite); vec3 k=mix(a,b,smoothstep(0.,.28,h)); k=mix(k,c,smoothstep(.2,.8,h)); vec3 l=normalize(vec3(-.8,.42,-.2)); float q=dot(n,l); k+=vec3(1.,.93,.75)*smoothstep(.9958,.9966,q)+vec3(.5,.35,.3)*pow(max(q,0.),60.)*.5; gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' });
    this.abobada = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 14), m); this.abobada.renderOrder = -5; this.cena.add(this.abobada);
  }
  agua() {
    const L = LUGAR.lago; this.uagua = { t: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.uagua, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec3 p; void main(){ vec3 v=normalize(cameraPosition-p); float o=sin(p.x*2.1+t)*sin(p.z*1.7-t*.8)+sin(p.x*4.3-t*1.3+p.z*3.1)*.5; float f=pow(1.-max(v.y,0.),2.2); vec3 c=mix(vec3(.05,.2,.27),vec3(.85,.42,.42),f*.8+o*.03); c+=vec3(1.,.8,.6)*smoothstep(1.18,1.35,o)*.35; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
    const a = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), m); a.scale.set(L.rx + .7, 1, L.rz + .7); a.position.set(L.x, -.08, L.z); this.cena.add(a);
    const mad = new THREE.MeshLambertMaterial({ vertexColors: true }), t = []; for (let i = 0; i < 8; i++) t.push({ g: new THREE.BoxGeometry(.42, .08, 2.1), m: em(-23.3 + i * .46, .02, L.z, 1, 1, 1, (sorte() - .5) * .06), cor: i % 2 ? 0x8a5a3c : 0x9c6a45 }); this.cena.add(new THREE.Mesh(juntar(t), mad));
  }
  fogueira() {
    const F = LUGAR.fogueira, p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; p.push({ g: bola, m: em(Math.cos(a) * .72, .1, Math.sin(a) * .72, .2, .16, .2, i), cor: 0x9a8a9c }); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; p.push({ g: new THREE.CylinderGeometry(.07, .09, 1, 6), m: em(Math.cos(a) * .22, .32, Math.sin(a) * .22, 1, 1, 1, -a, 0, .75), cor: 0x6a4030 }); }
    const m = new THREE.Mesh(juntar(p), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff6a20, emissiveIntensity: .12 })); m.position.set(F.x, 0, F.z); this.cena.add(m);
    this.fogo = []; for (const [x, z, s] of [[0, 0, 2.6], [.2, .12, 1.7], [-.2, .06, 1.8], [.02, -.2, 1.6]]) { const c = chama(s); c.position.set(F.x + x, .22, F.z + z); this.cena.add(c); this.fogo.push(c); }
    const h = halo(0xff8a3c, 6, .4); h.position.set(F.x, 1, F.z); this.cena.add(h);
  }
  velas() { for (const [x, y, z] of LUZES.slice(1)) { const g = new THREE.Group(), v = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.1, .13, .5, 8), m: em(0, -.25, 0), cor: 0xc99a62, topo: 0xffe9b8, y0: -.5, y1: 0 }, { g: torno([[0, -.6], [.2, -.55], [.22, -.48], [0, -.48]], 8), cor: 0x6b4a2a }]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff9a40, emissiveIntensity: .25 })); const c = chama(.75); g.add(v, c); g.position.set(x, y, z); this.cena.add(g); this.chamas.push(c); } }
  grade() { const p = []; for (let i = -4; i <= 4; i++) p.push({ g: new THREE.CylinderGeometry(.06, .06, 3.6, 6), m: em(i * .56, 1.8, 0), cor: 0x4a3a5a }); for (const y of [.7, 1.9, 3.1]) p.push({ g: new THREE.BoxGeometry(5, .1, .1), m: em(0, y, 0), cor: 0x5a4868 }); this.portao = new THREE.Mesh(juntar(p), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2038 })); this.portao.position.set(0, 0, LUGAR.grade.z); this.cena.add(this.portao); }
  veu() { this.uveu = { t: { value: 0 }, a: { value: 1 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.uveu, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t,a; varying vec2 v; void main(){ float o=sin(v.x*14.+sin(v.y*6.-t)*1.5+t*.6)*.5+.5; float b=sin(v.x*31.-t*.9+v.y*4.)*.5+.5; gl_FragColor=vec4(mix(vec3(1.,.72,.42),vec3(1.,.93,.78),o),(.42+.3*o*b)*a);\n#include <colorspace_fragment>\n}' }); this.cortina = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), m); this.cortina.position.set(0, 2, LUGAR.veu.z); this.cena.add(this.cortina); }
  atualizar(t, dt, cam) {
    this.uni.tremor.value = 1 + Math.sin(t * 11) * .05 + Math.sin(t * 17.3) * .04 + Math.sin(t * 5.1) * .04; this.uagua.t.value = t; this.uveu.t.value = t; this.abobada.position.copy(cam.position);
    for (const [i, c] of this.fogo.entries()) c.pulsar(t * .8 + i * 1.7, 1 + Math.sin(t * 7 + i * 2) * .12, .1); for (const [i, c] of this.chamas.entries()) c.pulsar(t + i * 3, 1, 0);
    const alvo = this.mundo.barreiras.grade ? 0 : 3.5; this.portao.position.y += (alvo - this.portao.position.y) * Math.min(1, dt * 2);
  }
}
