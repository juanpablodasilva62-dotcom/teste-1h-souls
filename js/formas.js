// Corpos de cera. Tudo é feito de formas simples com cor por vértice: mais clara perto da chama.
import * as THREE from 'three';
import { halo } from './efeitos.js';

const M4 = () => new THREE.Matrix4();
export function juntar(partes) {
  const p = [], n = [], c = [], idx = []; const v = new THREE.Vector3(), nm = new THREE.Matrix3(), a = new THREE.Color(), b = new THREE.Color(), k = new THREE.Color();
  for (const { g, m = M4(), cor, topo = cor, y0 = 0, y1 = 1 } of partes) {
    const P = g.attributes.position, Q = g.attributes.normal, base = p.length / 3; nm.getNormalMatrix(m); a.set(cor); b.set(topo);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x, v.y, v.z);
      const t = Math.max(0, Math.min(1, (v.y - y0) / (y1 - y0))); k.copy(a).lerp(b, t * t); c.push(k.r, k.g, k.b);
      v.fromBufferAttribute(Q, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); r.setIndex(idx);
  return r;
}
const em = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const torno = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const bola = new THREE.SphereGeometry(1, 10, 8);
const cera = () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
const PRETO = new THREE.MeshBasicMaterial({ vertexColors: true });
export const geoChama = torno([[0, 0], [.08, .02], [.125, .09], [.13, .17], [.1, .29], [.05, .42], [.015, .52], [0, .56]], 10);
export const tempoChama = { value: 0 };
// borda macia + miolo claro + ponta que balança. O mesmo material serve pra uma chama ou pra cem.
export function matChama(quente = { value: 0 }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: tempoChama, quente },
    vertexShader: `uniform float t; varying float y, f; void main(){ vec3 p=position; y=p.y/.56; mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
      #endif
      float s=m[3].x*3.1+m[3].z*1.7; p.x+=(sin(t*9.+s+y*4.)*.05+sin(t*15.+s*2.)*.02)*y*y; p.z+=sin(t*11.+s*1.3+y*3.)*.04*y*y; p.y*=1.+.09*sin(t*13.+s);
      vec4 w=m*vec4(p,1.); vec3 n=normalize(mat3(m)*normal), v=normalize(cameraPosition-w.xyz); f=abs(dot(n,v)); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float quente; varying float y, f; void main(){ vec3 fora=mix(vec3(1.,.36,.05),vec3(1.,.08,.03),quente), meio=mix(vec3(1.,.66,.16),vec3(1.,.34,.12),quente), claro=mix(vec3(1.,.95,.72),vec3(1.,.86,.7),quente);
      vec3 c=mix(fora,meio,smoothstep(.12,.55,f)); c=mix(c,claro,smoothstep(.5,.95,f)*(1.-smoothstep(.35,.9,y))); gl_FragColor=vec4(c,smoothstep(.0,.38,f)*(.55+.45*smoothstep(0.,.2,y)));
      #include <colorspace_fragment>
      }`,
  });
}
export function chama(tam = 1) {
  const g = new THREE.Group(), q = { value: 0 }, fogo = new THREE.Mesh(geoChama, matChama(q)), h = halo(0xff9a45, 1.5, .7); h.position.y = .2; g.add(fogo, h); g.scale.setScalar(tam);
  const frio = new THREE.Color(0xff9038), brasa = new THREE.Color(0xff3020);
  g.pulsar = (t, forca, quente) => { g.visible = forca > .04; g.scale.setScalar(tam * forca); q.value = quente; h.material.color.copy(frio).lerp(brasa, quente * .8); h.material.opacity = .5 + quente * .45 + Math.sin(t * 21) * .05; };
  return g;
}
function gotas(r, y, n, cor, topo, y1, s = 1) {
  const l = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + i, h = Math.min((.12 + (i * 37 % 10) / 10 * .28) * s, Math.sin(a) < -.6 ? .13 * s : 9); l.push({ g: bola, m: em(Math.cos(a) * r, y - h * .6, Math.sin(a) * r, .075 * s, h, .075 * s), cor, topo, y0: 0, y1 }); } return l;
}
let olho1 = null; // pupila com um brilho
export function olhos(x, y, z, r) {
  olho1 ??= juntar([{ g: bola, cor: 0x241a2e }, { g: bola, m: em(-.3, .38, -.78, .3, .3, .3), cor: 0xffffff }]);
  const g = new THREE.Group(); for (const s of [-1, 1]) { const o = new THREE.Mesh(olho1, PRETO); o.position.set(s * x, y, -z); o.scale.set(r, r, r * .5); g.add(o); }
  g.abrir = (q) => { for (const o of g.children) o.scale.y = r * q; }; return g;
}
const vidroMat = () => new THREE.MeshLambertMaterial({ color: 0xbfe6ff, transparent: true, opacity: .34, emissive: 0x6fb4e8, emissiveIntensity: .35, side: THREE.DoubleSide, depthWrite: false });

export function montar(tipo) {
  const grupo = new THREE.Group(), corpo = new THREE.Group(); grupo.add(corpo); let cor, H, malha, vidro = null, olho, fogo;
  if (tipo === 'toco') {
    cor = 0xf2b13c; H = .95; const a = 0xb86a1c, b = 0xffe08a;
    malha = juntar([{ g: torno([[0, 0], [.52, 0], [.56, .12], [.44, .3], [.42, .8], [.46, .9], [.36, .95], [.2, .88], [0, .86]]), cor: a, topo: b, y0: 0, y1: 1 }, ...gotas(.44, .86, 7, a, b, 1), { g: new THREE.CylinderGeometry(.025, .03, .16, 5), m: em(0, .93, 0), cor: 0x3a2a30 }]);
    olho = olhos(.15, .58, .41, .06); fogo = chama(1);
  } else if (tipo === 'redoma') {
    cor = 0xe8617a; H = 1.5; const a = 0x8c2748, b = 0xffb3a8;
    malha = juntar([{ g: torno([[0, 0], [.6, 0], [.62, .1], [.4, .2], [.34, .4], [.32, 1.3], [.36, 1.42], [.26, 1.48], [0, 1.4]]), cor: a, topo: b, y0: 0, y1: 1.5 }, ...gotas(.34, 1.4, 6, a, b, 1.5), { g: new THREE.CylinderGeometry(.025, .03, .16, 5), m: em(0, 1.47, 0), cor: 0x3a2a30 }]);
    olho = olhos(.12, 1.08, .32, .055); fogo = chama(.9);
    vidro = new THREE.Group(); const cupula = new THREE.Mesh(torno([[.66, 0], [.66, 1.35], [.58, 1.75], [.35, 2.02], [0, 2.12]], 16), vidroMat());
    const aro = new THREE.Mesh(new THREE.TorusGeometry(.66, .05, 6, 20).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd9b25c, emissive: 0x6b4a12 })); const pega = new THREE.Mesh(bola, aro.material); pega.scale.setScalar(.1); pega.position.y = 2.2; vidro.add(cupula, aro, pega); vidro.mat = cupula.material; grupo.add(vidro);
  } else {
    cor = 0x3fb8b0; H = .9; const a = 0x17626e, b = 0xa9f5dc;
    malha = juntar([{ g: torno([[0, -.35], [.05, -.2], [.14, .02], [.36, .2], [.4, .38], [.3, .62], [.33, .72], [.2, .76], [0, .7]]), cor: a, topo: b, y0: -.3, y1: .8 }, ...gotas(.32, .7, 6, a, b, .8), { g: new THREE.TorusGeometry(.5, .035, 6, 18), m: em(0, .3, 0, 1, 1, 1, 0, Math.PI / 2), cor: 0xd9b25c }, { g: new THREE.CylinderGeometry(.025, .03, .16, 5), m: em(0, .75, 0), cor: 0x3a2a30 }]);
    olho = olhos(.13, .42, .37, .06); fogo = chama(1);
  }
  const mesh = new THREE.Mesh(malha, cera()); corpo.add(mesh, olho, fogo); fogo.position.y = H;
  const animar = (i, t) => {
    corpo.scale.set(1 / Math.sqrt(i.achata), i.achata, 1 / Math.sqrt(i.achata)); corpo.rotation.x = i.deita; corpo.rotation.z = i.estado === 'dorme' ? Math.sin(t * .8) * .05 : Math.sin(t * 30) * i.susto * .2;
    fogo.pulsar(t, i.chama, i.quente); mesh.material.emissive.setRGB(1, .5 + i.piscar * .4, .3 + i.piscar * .5); mesh.material.emissiveIntensity = i.vivo ? .1 + i.quente * .3 + i.piscar * .4 + (i.estado === 'recupera' ? .16 + .1 * Math.sin(t * 12) : 0) : 0;
    olho.abrir(!i.vivo ? .12 : i.estado === 'dorme' ? .3 + .1 * Math.sin(t) : i.estado === 'nota' ? 1.6 : 1.05);
    if (vidro) {
      const v = i.v; vidro.position.set(v[0], v[1], -v[2]); vidro.rotation.set(v[3], 0, -v[4]);
      vidro.mat.emissiveIntensity = .3 + i.piscar * 1.4; vidro.mat.opacity = .32 + i.piscar * .4;
    }
  };
  return { grupo, corpo, cor, H, animar, fogo };
}
export { em, torno, bola, cera, gotas };
