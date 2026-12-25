// A ruína: planta baixa, paredes, colisão, visão e caminho dos inimigos.
// x cresce pro leste, z cresce pro sul. O norte (-z) é pra onde o jogo anda.
import * as THREE from 'three';

export const LUGAR = {
  inicio: { x: 0, z: 31, yaw: 0 },
  fogueira: { x: 0, z: 2 },
  grade: { x: 0, z: -8 },
  veu: { x: 0, z: -19 },
  arena: { x: 0, z: -31.5 },
  lago: { x: -28, z: 2, rx: 7.5, rz: 6.5 },
  pier: { x: -21.4, z: 2 },
};

const SALAS = [
  [-4, 4, 14, 34], [-2, 2, 12, 14],          // entrada e porta
  [-10, 10, -8, 12],                          // pátio da fogueira
  [-14, -10, 0, 4], [-39, -14, -12, 16],      // passagem e lago
  [10, 14, 0, 4], [14, 32, -6, 12],           // passagem e nave
  [21, 25, -10, -6], [14, 34, -28, -10],      // passagem e galeria
  [2.5, 14, -16, -12], [-2.5, 2.5, -19, -8],  // atalho e corredor
  [-12, 12, -44, -19],                        // salão do chefão
];
export const COLUNAS = [
  [-6.5, -4.5, .6], [6.5, -4.5, .6], [-6.5, 8.5, .6], [6.5, 8.5, .6],
  [19, -1, .6], [27, -1, .6], [19, 7, .6], [27, 7, .6],
  [19, -15, .6], [28.5, -15, .6], [19, -23, .6], [28.5, -23, .6],
  [-8, -23.5, .8], [8, -23.5, .8], [-8, -39.5, .8], [8, -39.5, .8],
  [-2.6, 28, .45], [2.6, 28, .45], [-2.6, 18, .45], [2.6, 18, .45],
];

const X0 = -42, Z0 = -48, C = 0.5, NX = 160, NZ = 170; // grade de 0,5 m
const LIVRE = 0, PAREDE = 1, COLUNA = 2, AGUA = 3;

export class Mundo {
  constructor(cena) {
    this.cena = cena;
    this.cel = new Uint8Array(NX * NZ).fill(PAREDE);
    for (const [x0, x1, z0, z1] of SALAS) this.pintar(x0, x1, z0, z1, LIVRE);
    const L = LUGAR.lago;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C, k = j * NX + i;
      if (((x - L.x) / L.rx) ** 2 + ((z - L.z) / L.rz) ** 2 < 1) this.cel[k] = AGUA;
      if (x > -23.5 && x < -20 && Math.abs(z - L.z) < 1) this.cel[k] = LIVRE; // píer
      for (const [cx, cz, r] of COLUNAS) if (Math.hypot(x - cx, z - cz) < r + .1) this.cel[k] = COLUNA;
    }
    this.barreiras = { grade: true, veu: false };
    this.dist = new Int16Array(NX * NZ).fill(-1);
    this.fila = new Int32Array(NX * NZ);
    this.montarNav();
  }
  pintar(x0, x1, z0, z1, v) {
    const i0 = Math.round((x0 - X0) / C), i1 = Math.round((x1 - X0) / C), j0 = Math.round((z0 - Z0) / C), j1 = Math.round((z1 - Z0) / C);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) this.cel[j * NX + i] = v;
  }
  em(x, z) {
    const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C);
    if (i < 0 || j < 0 || i >= NX || j >= NZ) return PAREDE;
    return this.cel[j * NX + i];
  }
  porBarreira(nome, fechada) {
    if (this.barreiras[nome] === fechada && this.navPronta) return;
    this.barreiras[nome] = fechada; this.montarNav();
  }
  barrado(x, z) {
    if (this.barreiras.grade && Math.abs(x) < 2.6 && Math.abs(z + 8) < .25) return true;
    if (this.barreiras.veu && Math.abs(x) < 2.6 && Math.abs(z + 19) < .25) return true;
    return false;
  }
  montarNav() {
    this.nav = new Uint8Array(NX * NZ);
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
      let ok = 1;
      for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) {
        const x = X0 + (i + a + .5) * C, z = Z0 + (j + b + .5) * C;
        if (this.cel[(j + b) * NX + i + a] !== LIVRE || this.barrado(x, z)) { ok = 0; break; }
      }
      this.nav[j * NX + i] = ok;
    }
    this.navPronta = true;
  }
  // empurra um círculo pra fora das paredes, colunas e água
  colidir(p, r) {
    for (let volta = 0; volta < 2; volta++) {
      const i0 = Math.floor((p.x - r - X0) / C), i1 = Math.floor((p.x + r - X0) / C);
      const j0 = Math.floor((p.z - r - Z0) / C), j1 = Math.floor((p.z + r - Z0) / C);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const v = (i < 0 || j < 0 || i >= NX || j >= NZ) ? PAREDE : this.cel[j * NX + i];
        if (v !== PAREDE && v !== AGUA) continue;
        const cx = X0 + i * C, cz = Z0 + j * C;
        const qx = Math.max(cx, Math.min(p.x, cx + C)), qz = Math.max(cz, Math.min(p.z, cz + C));
        let dx = p.x - qx, dz = p.z - qz; const d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-5) { p.x = qx + dx / d * r; p.z = qz + dz / d * r; }
        else { // centro dentro da célula: sai pelo lado livre mais perto
          const lados = [[cx - p.x - r, 0, -1, 0], [cx + C - p.x + r, 0, 1, 0], [0, cz - p.z - r, 0, -1], [0, cz + C - p.z + r, 0, 1]]
            .filter(([, , a, b]) => { const w = this.em(cx + C / 2 + a * C, cz + C / 2 + b * C); return w === LIVRE || w === COLUNA; })
            .sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
          if (lados[0]) { p.x += lados[0][0]; p.z += lados[0][1]; }
        }
      }
    }
    for (const [cx, cz, cr] of COLUNAS) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1e-5;
      if (d < cr + r) { p.x = cx + dx / d * (cr + r); p.z = cz + dz / d * (cr + r); }
    }
    for (const [nome, bz] of [['grade', -8], ['veu', -19]]) {
      if (this.barreiras[nome] && Math.abs(p.x) < 2.6 + r && Math.abs(p.z - bz) < .2 + r) p.z = bz + (p.z >= bz ? 1 : -1) * (.2 + r);
    }
    const f = LUGAR.fogueira, dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz) || 1e-5;
    if (d < .85 + r) { p.x = f.x + dx / d * (.85 + r); p.z = f.z + dz / d * (.85 + r); }
  }
  // dá pra ver de A até B? (água não tapa a visão)
  visao(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .22);
    for (let k = 1; k < n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, v = this.em(x, z);
      if (v === PAREDE || v === COLUNA || this.barrado(x, z)) return false;
    }
    return true;
  }
  // corredor livre pra um corpo de raio r andar em linha reta
  passagem(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .3);
    for (let k = 1; k <= n; k++) {
      const i = Math.floor((ax + (bx - ax) * k / n - X0) / C), j = Math.floor((az + (bz - az) * k / n - Z0) / C);
      if (!this.nav[j * NX + i]) return false;
    }
    return true;
  }
  // distância andando até o alvo, em todas as células: cada inimigo só desce o morro
  espalhar(x, z) {
    this.dist.fill(-1);
    let i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C), k = j * NX + i, a = 0, b = 0;
    const F = this.fila, D = this.dist;
    for (let r = 0; r < 4 && b === 0; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
      const q = (j + v) * NX + i + u; if (q >= 0 && q < D.length && this.nav[q] && D[q] < 0) { D[q] = 0; F[b++] = q; }
    }
    while (a < b) {
      k = F[a++]; const d = D[k] + 1; if (d > 90) break;
      for (const o of [1, -1, NX, -NX]) { const q = k + o; if (q >= 0 && q < D.length && this.nav[q] && D[q] < 0) { D[q] = d; F[b++] = q; } }
    }
  }
  descida(x, z) {
    const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C);
    let melhor = 1e9, mx = 0, mz = 0;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
      const q = (j + v) * NX + i + u, d = this.dist[q];
      if (d === undefined || d < 0) continue;
      const custo = d + Math.hypot(u, v) * .5;
      if (custo < melhor) { melhor = custo; mx = X0 + (i + u + .5) * C - x; mz = Z0 + (j + v + .5) * C - z; }
    }
    if (melhor > 1e8) return null;
    const m = Math.hypot(mx, mz) || 1; return { x: mx / m, z: mz / m };
  }
}
export const GRADE = { X0, Z0, C, NX, NZ, LIVRE, PAREDE, COLUNA, AGUA };
