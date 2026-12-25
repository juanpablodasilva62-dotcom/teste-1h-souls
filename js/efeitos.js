// Partículas, marcas de perigo no chão, bolas de fogo e brilho.
import * as THREE from 'three';

export function texturaBrilho() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(.6, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
let brilho = null;
export function halo(cor, tam, forca = 1) {
  brilho = brilho || texturaBrilho();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: cor, transparent: true, opacity: forca, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(tam); return s;
}

let sombraMat = null;
export function sombra(r) {
  brilho = brilho || texturaBrilho();
  sombraMat = sombraMat || new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: brilho } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D m; varying vec2 v; void main(){ gl_FragColor=vec4(.07,.03,.12,min(.62,texture2D(m,v).a*1.5)); }' });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), sombraMat); s.position.y = .03; s.renderOrder = 1; return s;
}
const MARCA_V = 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const MARCA_F = `
uniform int tipo; uniform float prog, alfa, meia; uniform vec3 cor; varying vec2 v;
void main(){
  float a=0.;
  if(tipo==0){ float d=length(v); if(d>1.) discard; a=.16+.38*step(d,prog)+.7*smoothstep(.9,.95,d); }
  else if(tipo==1){ float t=(v.y+1.)*.5; a=.16+.4*step(t,prog)+.6*max(smoothstep(.86,.93,abs(v.x)),smoothstep(.97,.985,t)); }
  else if(tipo==2){ float d=length(v); float an=abs(atan(v.x,v.y)); if(d>1.||an>meia) discard; a=.16+.38*step(d,prog)+.7*max(smoothstep(.93,.965,d),smoothstep(meia-.05,meia-.02,an)); }
  else { float d=length(v); if(d>1.) discard; a=smoothstep(.84,.93,d)*(1.-smoothstep(.97,1.,d))*1.5; }
  gl_FragColor=vec4(cor*(.7+.6*prog),clamp(a*alfa,0.,1.));
}`;

export class Efeitos {
  constructor(cena) {
    this.cena = cena; this.n = 170; this.i = 0;
    this.malha = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .16 }), this.n);
    this.malha.frustumCulled = false; this.malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.p = []; const c = new THREE.Color(1, 1, 1);
    for (let i = 0; i < this.n; i++) { this.p.push({ v: 0, t: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, g: 9, s: .1 }); this.malha.setColorAt(i, c); }
    cena.add(this.malha); brilho = brilho || texturaBrilho();
    // fumaça: pontos macios
    this.nf = 60; this.if = 0; this.f = Array.from({ length: this.nf }, () => ({ t: 1, v: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 1 })); const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.nf * 3), 3)); gf.setAttribute('q', new THREE.BufferAttribute(new Float32Array(this.nf * 2), 2));
    this.uf = { m: { value: brilho }, alt: { value: 600 } }; this.fum = new THREE.Points(gf, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.uf, vertexShader: 'attribute vec2 q; uniform float alt; varying float a; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); a=q.y; gl_Position=projectionMatrix*m; gl_PointSize=min(q.x*alt/-m.z,420.); }', fragmentShader: 'uniform sampler2D m; varying float a; void main(){ gl_FragColor=vec4(.86,.82,.92,texture2D(m,gl_PointCoord).a*a); }' })); this.fum.frustumCulled = false; this.fum.renderOrder = 4; cena.add(this.fum);
    this.m4 = new THREE.Matrix4(); this.cor = new THREE.Color();
    this.marcas = []; this.geoMarca = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.bolas = [];
  }
  soltar(q, x, y, z, cor, o = {}) {
    const f = o.forca ?? 3;
    for (let k = 0; k < q; k++) {
      const p = this.p[this.i], a = Math.random() * 6.283, h = Math.random();
      p.x = x + (Math.random() - .5) * (o.area ?? .3); p.y = y + (Math.random() - .5) * (o.area ?? .3); p.z = z + (Math.random() - .5) * (o.area ?? .3);
      p.vx = Math.cos(a) * f * h; p.vz = Math.sin(a) * f * h; p.vy = (o.sobe ?? 2) * (.4 + Math.random());
      p.g = o.peso ?? 9; p.t = 0; p.v = (o.vida ?? .7) * (.6 + Math.random() * .7); p.s = (o.tam ?? .07) * (.6 + Math.random() * .8);
      this.malha.setColorAt(this.i, this.cor.set(cor)); this.i = (this.i + 1) % this.n;
    }
    this.malha.instanceColor.needsUpdate = true;
  }
  fumaca(q, x, y, z, { area = .2, sobe = 1, tam = .7, vida = 1.8 } = {}) { for (let k = 0; k < q; k++) { const p = this.f[this.if]; this.if = (this.if + 1) % this.nf; Object.assign(p, { t: -k * .05, v: vida * (.7 + Math.random() * .6), x: x + (Math.random() - .5) * area, y: y + (Math.random() - .5) * area, z: z + (Math.random() - .5) * area, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, vy: sobe * (.6 + Math.random() * .8), s: tam * (.7 + Math.random() * .7) }); } }
  marca(tipo, cor = 0xff7a2e) {
    let m = this.marcas.find((k) => !k.ativa);
    if (!m) {
      const mat = new THREE.ShaderMaterial({ vertexShader: MARCA_V, fragmentShader: MARCA_F, transparent: true, depthWrite: false, uniforms: { tipo: { value: 0 }, prog: { value: 0 }, alfa: { value: 1 }, meia: { value: 1 }, cor: { value: new THREE.Color() } } });
      m = { malha: new THREE.Mesh(this.geoMarca, mat), u: mat.uniforms }; m.malha.renderOrder = 2; this.cena.add(m.malha); this.marcas.push(m);
    }
    m.ativa = true; m.malha.visible = false; m.malha.scale.set(1, 1, 1); m.malha.rotation.set(0, 0, 0);
    m.u.tipo.value = { circulo: 0, faixa: 1, leque: 2, onda: 3 }[tipo]; m.u.prog.value = 0; m.u.alfa.value = 1; m.u.cor.value.set(cor);
    m.soltar = () => { m.ativa = false; m.malha.visible = false; };
    m.por = (x, z, yaw, sx, sz) => { m.malha.visible = true; m.malha.position.set(x, .05, z); m.malha.rotation.y = yaw; m.malha.scale.set(sx, 1, sz); };
    return m;
  }
  bola(x, y, z, vx, vy, vz, dono, dano, causa) {
    let b = this.bolas.find((k) => !k.viva);
    if (!b) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 1), new THREE.MeshBasicMaterial({ color: 0xfff1c4 })));
      const h = halo(0xff8a3a, 1.7, .95); g.add(h); this.cena.add(g); b = { g, h }; this.bolas.push(b);
    }
    Object.assign(b, { viva: true, x, y, z, vx, vy, vz, dono, dano, causa, volta: false, t: 0 });
    b.g.visible = true; b.h.material.color.set(0xff8a3a); b.g.position.set(x, y, z); return b;
  }
  dentro(m, x, z) { // a marca pintada é exatamente a área que machuca: o golpe e o aviso usam esta mesma conta
    if (!m || !m.ativa || !m.malha.visible) return false;
    const P = m.malha.position, s = m.malha.scale, a = m.malha.rotation.y, t = m.u.tipo.value, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    if (t === 3) return Math.abs(d - s.x * .92) < .5;
    return t === 1 ? Math.abs(lx) < s.x && Math.abs(lz) < s.z : d < s.x && (t === 0 || Math.abs(Math.atan2(-lx, -lz)) < m.u.meia.value);
  }
  perigo(x, z) { // 0 a 1: quanto falta pro chão debaixo do jogador ser atingido
    let v = 0;
    for (const m of this.marcas) if (m.ativa && m.malha.visible) {
      if (this.dentro(m, x, z)) v = Math.max(v, .4 + .6 * m.u.prog.value);
      else if (m.u.tipo.value === 3) { const f = Math.hypot(x - m.malha.position.x, z - m.malha.position.z) - m.malha.scale.x * .92; if (f > 0 && f < 3) v = Math.max(v, 1 - (f - .5) / 2.5); }
    }
    return v;
  }
  limpar() { for (const m of this.marcas) if (m.ativa) m.soltar(); for (const b of this.bolas) { b.viva = false; b.g.visible = false; } }
  atualizar(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; let s = 0;
      if (p.t < p.v) {
        p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < .04 && p.g > 0) { p.y = .04; p.vx *= .8; p.vz *= .8; p.vy = 0; }
        s = p.s * Math.min(1, (p.v - p.t) / p.v * 2);
      }
      const e = this.m4.elements; e[0] = e[5] = e[10] = Math.max(s, 0); e[12] = p.x; e[13] = s > 0 ? p.y : -50; e[14] = p.z; this.malha.setMatrixAt(i, this.m4);
    }
    this.malha.instanceMatrix.needsUpdate = true;
    const P = this.fum.geometry.attributes.position, Q = this.fum.geometry.attributes.q; let tem = false; for (let i = 0; i < this.nf; i++) { const p = this.f[i]; let a = 0; if (p.t < p.v) { p.t += dt; tem = true; const k = Math.max(0, p.t / p.v); if (p.t > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; a = Math.min(1, k * 6) * (1 - k) * .5; } P.setXYZ(i, p.x, p.y, p.z); Q.setXY(i, p.s * (.5 + k * 1.3), a); } else Q.setXY(i, 0, 0); } this.fum.visible = tem; P.needsUpdate = Q.needsUpdate = true;
  }
}
