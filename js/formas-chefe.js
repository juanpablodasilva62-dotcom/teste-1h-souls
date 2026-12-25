import * as THREE from 'three';
import { juntar, em, torno, bola, cera, gotas, chama, olhos } from './formas.js';

export function montarChefe() {
  const grupo = new THREE.Group(), corpo = new THREE.Group(); grupo.add(corpo);
  const a = 0x6a4a8c, b = 0xfff0d2;
  const saia = new THREE.Mesh(juntar([{ g: torno([[0, 0], [1.55, 0], [1.62, .2], [1.3, .6], [1.0, 1.4], [.78, 2.1], [.7, 2.3], [0, 2.3]], 18), cor: a, topo: b, y0: 0, y1: 2.8 }, ...gotas(1.2, .95, 11, a, b, 2.8, 2.2), ...gotas(.85, 1.8, 8, a, b, 2.8, 1.8)]), cera());
  const tronco = new THREE.Mesh(juntar([{ g: torno([[0, 0], [.7, 0], [.62, .3], [.5, .9], [.52, 1.7], [.6, 2.2], [.55, 2.6], [.5, 3.0], [.56, 3.2], [.42, 3.3], [0, 3.25]], 16), cor: a, topo: b, y0: 0, y1: 3 }, ...gotas(.53, 3.15, 8, a, b, 3, 1.5)]), cera());
  corpo.add(saia, tronco);
  const olho = olhos(.2, 2.72, .5, .085); corpo.add(olho);
  const coroa = new THREE.Group(); coroa.position.y = 3.25; corpo.add(coroa); const chamas = [];
  const ouro = new THREE.MeshLambertMaterial({ color: 0xe0b455, emissive: 0x6b4a12 });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.78, .05, 6, 22).rotateX(Math.PI / 2), ouro); coroa.add(aro);
  for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283, x = Math.cos(an) * .78, z = Math.sin(an) * .78, v = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.09, .11, .34, 8), m: em(0, .17, 0), cor: b }]), cera()); v.position.set(x, 0, z); const c = chama(.8); c.position.set(x, .34, z); coroa.add(v, c); chamas.push(c); }
  const mestra = chama(1.5); mestra.position.y = 3.25; corpo.add(mestra); chamas.push(mestra);
  const braco = new THREE.Group(); braco.position.set(0, 1.9, 0); corpo.add(braco);
  const bm = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.13, .17, 1.2, 8), m: em(.95, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2), cor: b }]), cera());
  const haste = new THREE.Mesh(juntar([{ g: new THREE.CylinderGeometry(.06, .07, 3.4, 8), m: em(1.6, .2, -.9, 1, 1, 1, 0, -Math.PI / 2.6, 0), cor: 0xe0b455 }, { g: torno([[0, 0], [.32, .05], [.36, .2], [.1, .25], [.1, .4], [0, .4]], 10), m: em(1.6, .85, -2.4, 1, 1, 1, 0, -Math.PI / 2.6, 0), cor: 0xe0b455 }]), ouro.clone()); haste.material.vertexColors = false;
  braco.add(bm, haste); const tocha = chama(1); tocha.position.set(1.6, 1.05, -2.6); braco.add(tocha); chamas.push(tocha);
  const animar = (c, t) => {
    const s = c.a; corpo.scale.set(1 / Math.sqrt(s.achata), s.achata, 1 / Math.sqrt(s.achata)); corpo.rotation.x = s.deita; corpo.rotation.y = s.gira; braco.rotation.y = s.braco;
    const d = s.derrete; saia.scale.set(1 + d * .25, 1 - d * .72, 1 + d * .25); tronco.scale.y = 1; coroa.rotation.y = t * (.4 + c.fase * 1.4);
    chamas.forEach((f, i) => f.pulsar(t + i * 2, s.chama * (c.fase ? 1.25 : 1), s.quente));
    for (const m of [saia, tronco, bm]) { m.material.emissive.setRGB(1, .5 + s.piscar * .4, .3 + s.piscar * .5); m.material.emissiveIntensity = c.estado === 'apagada' ? 0 : .08 + s.quente * .22 + s.piscar * .45 + d * .1; }
    olho.abrir(c.estado === 'apagada' ? .12 : c.estado === 'dorme' ? .35 : c.fase ? 1.5 : 1.1);
  };
  return { grupo, cor: 0xffe3b8, animar };
}
