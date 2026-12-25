// Mouse e teclado. Se o navegador não prende o mouse (comum no Android),
// entra o modo livre: a câmera segue o cursor e continua girando na borda da tela.
export const entrada = {
  teclas: new Set(), novas: new Set(),
  dx: 0, dy: 0, clique: false, segura: false,
  travado: false, livre: false, bordaX: 0, bordaY: 0,
  aoSoltarMouse: null, sensibilidade: 1, prendeu: false,
};
let alvo = null, ux = null, uy = null, jaTravou = false, mudos = 0, travaBoa = false;
const USADAS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'KeyQ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);

function codigo(e) {
  if (e.code) return e.code;
  const k = (e.key || '').toLowerCase();
  if (k === ' ') return 'Space';
  if (/^[a-z]$/.test(k)) return 'Key' + k.toUpperCase();
  return e.key || '';
}

export function ligarEntrada(canvas) {
  alvo = canvas;
  addEventListener('keydown', (e) => {
    const c = codigo(e);
    if (USADAS.has(c) && document.body.classList.contains('jogando')) e.preventDefault();
    if (!e.repeat) entrada.novas.add(c);
    entrada.teclas.add(c);
  });
  addEventListener('keyup', (e) => entrada.teclas.delete(codigo(e)));
  addEventListener('blur', soltarTudo);
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    ux = e.clientX; uy = e.clientY;
    entrada.clique = true; entrada.segura = true;
  });
  addEventListener('pointerup', () => { entrada.segura = false; });
  addEventListener('pointermove', (e) => {
    if (entrada.travado) {
      if (!travaBoa) { const m = Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (m > 0 && m < 300) travaBoa = true; else if (++mudos > 60) { desistirDaTrava(); return; } }
      // alguns navegadores mandam um salto enorme de vez em quando: corta
      entrada.dx += Math.max(-220, Math.min(220, e.movementX || 0));
      entrada.dy += Math.max(-220, Math.min(220, e.movementY || 0));
    } else {
      if (ux !== null) { entrada.dx += e.clientX - ux; entrada.dy += e.clientY - uy; }
      ux = e.clientX; uy = e.clientY;
      const px = e.clientX / innerWidth, py = e.clientY / innerHeight;
      entrada.bordaX = px < 0.08 ? (px - 0.08) / 0.08 : px > 0.92 ? (px - 0.92) / 0.08 : 0;
      entrada.bordaY = py < 0.06 ? (py - 0.06) / 0.06 : py > 0.94 ? (py - 0.94) / 0.06 : 0;
    }
  });
  document.addEventListener('mouseleave', () => { ux = null; entrada.bordaY = 0; }); // saiu pela barra do navegador: a câmera não continua subindo
  document.addEventListener('pointerlockchange', () => {
    const agora = document.pointerLockElement === alvo;
    const soltou = entrada.travado && !agora;
    entrada.travado = agora;
    if (agora) { jaTravou = entrada.prendeu = true; entrada.livre = false; entrada.bordaX = entrada.bordaY = 0; }
    ux = null;
    if (soltou && entrada.aoSoltarMouse) entrada.aoSoltarMouse();
  });
  document.addEventListener('pointerlockerror', () => { if (!jaTravou) entrada.livre = true; });
}

export function soltarTudo() { entrada.teclas.clear(); entrada.novas.clear(); entrada.segura = false; entrada.clique = false; }

let tentativas = 0;
// mouse preso que nunca conta quanto andou deixaria a câmera parada: solta e usa o modo livre
function desistirDaTrava() { mudos = 0; tentativas = 99; soltarMouse(); jaTravou = entrada.prendeu = false; entrada.livre = true; }

export function prenderMouse() {
  if (!alvo || entrada.travado) return;
  if (!jaTravou && ++tentativas > 5) { entrada.livre = true; return; } // este navegador não prende: para de insistir
  if (!alvo.requestPointerLock) { entrada.livre = true; return; }
  try {
    const r = alvo.requestPointerLock();
    if (r && r.catch) r.catch(() => { if (!jaTravou) entrada.livre = true; });
  } catch { entrada.livre = true; }
  setTimeout(() => { if (!entrada.travado) entrada.livre = true; }, 700);
}
export function soltarMouse() {
  const f = entrada.aoSoltarMouse; entrada.aoSoltarMouse = null;
  if (document.pointerLockElement) document.exitPointerLock();
  setTimeout(() => { entrada.aoSoltarMouse = f; }, 300);
}
export function limparQuadro() { entrada.novas.clear(); entrada.clique = false; entrada.dx = 0; entrada.dy = 0; }
