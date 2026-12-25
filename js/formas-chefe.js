// Estearina: vestido de cera em três camadas, coroa de velas, olhos que não fecham faz cem anos.
import * as THREE from 'three';
import { juntar, em, torno, bola, cera, gotas, chama } from './formas.js';

export function montarChefe() {
  const grupo = new THREE.Group(), corpo = new THREE.Group(); grupo.add(corpo);
  const a = 0x7a3a78, b = 0xfff2da, ouroCor = 0xe6bb5c, ouro = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6b4a12, emissiveIntensity: .6 });
  const Y = { y0: 0, y1: 2.3 };
  const saia = new THREE.Mesh(juntar([
    { g: torno([[0, 0], [1.5, 0], [1.6, .14], [1.34, .46], [1.44, .54], [1.06, 1.0], [1.15, 1.09], [.78, 1.55], [.84, 1.63], [.56, 1.98], [0, 1.98]], 22), cor: a, topo: b, ...Y },
    ...gotas(1.42, .5, 13, a, b, 2.3, 1.7), ...gotas(1.13, 1.06, 11, a, b, 2.3, 1.7), ...gotas(.82, 1.6, 9, a, b, 2.3, 1.5)]), cera());
  const tronco = new THREE.Mesh(juntar([
    { g: torno([[0, 0], [.5, 0], [.4, .5], [.34, 1.1], [.4, 1.7], [.5, 1.98], [.34, 2.12], [.2, 2.2], [0, 2.2]], 16), cor: a, topo: b, y0: 0, y1: 2 },
    { g: bola, m: em(0, 2.52, 0, .46, .5, .44), cor: b }, ...gotas(.42, 2.86, 11, 0xe8c79a, b, 3, 2.3)]), cera());
  corpo.add(saia, tronco);
  // olhos arregalados, com olheira
  const branco = new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), preto = new THREE.MeshBasicMaterial({ color: 0x241a2e }), roxo = new THREE.MeshLambertMaterial({ color: 0x9a6a9c }), olhos = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * .19, 2.5, -.37); g.rotation.y = -s * .32; const e = new THREE.Mesh(bola, branco), p = new THREE.Mesh(bola, preto), o = new THREE.Mesh(bola, roxo);
    e.scale.set(.145, .16, .07); p.scale.set(.05, .06, .05); p.position.z = -.055; o.scale.set(.17, .13, .05); o.position.set(0, -.09, .015); g.add(e, p, o); corpo.add(g); olhos.push({ e, p });
  }
  const boca = new THREE.Mesh(bola, preto); boca.position.set(0, 2.2, -.36); boca.scale.set(.1, .025, .05); corpo.add(boca);
  // coroa
  const coroa = new THREE.Group(); coroa.position.y = 3.0; corpo.add(coroa); const chamas = [], cp = [{ g: new THREE.TorusGeometry(.52, .045, 6, 24).rotateX(Math.PI / 2), cor: ouroCor }], cv = [];
  for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283, x = Math.cos(an) * .52, z = Math.sin(an) * .52; cp.push({ g: torno([[0, -.03], [.11, 0], [.12, .06], [0, .06]], 8), m: em(x, 0, z), cor: ouroCor }); cv.push({ g: new THREE.CylinderGeometry(.06, .075, .28, 8), m: em(x, .18, z), cor: 0xe8c79a, topo: b, y0: 0, y1: .3 }); const c = chama(.62); c.position.set(x, .32, z); coroa.add(c); chamas.push(c); }
  coroa.add(new THREE.Mesh(juntar(cp), ouro), new THREE.Mesh(juntar(cv), cera())); const mestra = chama(1.5); mestra.position.y = 2.98; corpo.add(mestra); chamas.push(mestra);
  // braços: o direito leva o castiçal de três bocas
  const dir = new THREE.Group(), esq = new THREE.Group(), haste = new THREE.Group(); dir.position.set(.42, 1.86, 0); esq.position.set(-.42, 1.86, 0); corpo.add(dir, esq);
  const bracoG = (s) => juntar([{ g: bola, m: em(0, 0, 0, .2, .2, .2), cor: b }, { g: new THREE.CylinderGeometry(.1, .15, .8, 9), m: em(s * .3, -.2, -.16, 1, 1, 1, 0, .4, s * 1.0), cor: b }, { g: bola, m: em(s * .6, -.38, -.32, .14, .14, .14), cor: b }, ...gotas(.1, .06, 3, 0xe8c79a, b, 1, 1.2)]);
  const bd = new THREE.Mesh(bracoG(1), cera()), be = new THREE.Mesh(bracoG(-1), cera()); dir.add(bd, haste); esq.add(be); haste.position.set(.6, -.38, -.32);
  haste.add(new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.045, .055, 3.1, 8), m: em(0, .7, 0), cor: ouroCor }, { g: bola, m: em(0, -.88, 0, .1), cor: ouroCor }, { g: new THREE.TorusGeometry(.34, .04, 6, 14, Math.PI), m: em(0, 2.3, 0, 1, -1, 1), cor: ouroCor }, ...[-.34, 0, .34].map((x) => ({ g: torno([[0, 0], [.1, .03], [.12, .1], [0, .1]], 8), m: em(x, x ? 2.28 : 2.24, 0), cor: ouroCor })), ...[-.34, 0, .34].map((x) => ({ g: new THREE.CylinderGeometry(.06, .07, .3, 8), m: em(x, x ? 2.5 : 2.48, 0), cor: b }))]), ouro));
  for (const x of [-.34, 0, .34]) { const c = chama(.7); c.position.set(x, 2.64, 0); haste.add(c); chamas.push(c); }
  const animar = (c, t) => {
    const s = c.a, d = s.derrete, morta = c.estado === 'apagada', dorme = c.estado === 'dorme', q = 1 / Math.sqrt(s.achata), resp = Math.sin(t * (c.fase ? 3.2 : 1.6)) * .015;
    corpo.scale.set(q, s.achata + resp, q); corpo.rotation.set(s.deita, s.gira, dorme ? Math.sin(t * .7) * .03 : 0); corpo.position.y = -d * .22;
    saia.scale.set(1 + d * .22, 1 - d * .74, 1 + d * .22); tronco.scale.set(1 - d * .12, 1, 1 - d * .12); coroa.rotation.y = t * (.35 + c.fase * 1.6);
    dir.rotation.y = s.braco; dir.rotation.x = s.ergue * .9; dir.position.y = 1.86 + s.ergue * .25; esq.rotation.y = -s.braco * .35; esq.rotation.x = s.ergue * .9; haste.rotation.x = -1.42 * s.baixa; haste.scale.y = 1 + .55 * s.baixa;
    chamas.forEach((f, i) => f.pulsar(t + i * 2, s.chama * (1 + d * .35), Math.max(s.quente, d * .35)));
    for (const m of [saia, tronco, bd, be]) { m.material.emissive.setRGB(1, .5 + s.piscar * .3, .32 + s.piscar * .4); m.material.emissiveIntensity = morta ? 0 : .07 + s.quente * .22 + s.piscar * .3 + d * .07; }
    const ab = morta ? .06 : dorme ? .3 + Math.sin(t) * .06 : 1 + d * .15; for (const o of olhos) { o.e.scale.y = .16 * ab; o.p.scale.set(.05 * (1 - d * .35), .06 * Math.min(1, ab) * (1 - d * .35), .05); } branco.color.setRGB(1, 1 - d * .35, .72 - d * .4); boca.scale.y = morta || dorme ? .02 : .03 + s.quente * .07;
  };
  return { grupo, cor: 0xffe3b8, animar };
}
