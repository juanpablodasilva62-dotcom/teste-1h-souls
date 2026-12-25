const $ = (s) => document.querySelector(s);
const XICARA = '<svg viewBox="0 0 30 26"><path d="M3 8h19v7a8 8 0 0 1-8 8h-3a8 8 0 0 1-8-8z" fill="#ffe8b8"/><path d="M22 10h2a3.5 3.5 0 0 1 0 8h-3" fill="none" stroke="#ffe8b8" stroke-width="2.6"/><path d="M5 10h15v3H5z" fill="#b8683a"/></svg>';
const RATO = '<kbd class="rato"><svg viewBox="0 0 20 28"><rect x="1.5" y="1.5" width="17" height="25" rx="8.5" fill="none" stroke="#2a1d40" stroke-width="2.4"/><path d="M10 2v9H2v-2a7.500 7.500 0 0 1 8-7z" fill="ESQ"/><path d="M10 2v9" stroke="#2a1d40" stroke-width="2"/></svg></kbd>';
export const TECLA = { clique: RATO.replace('ESQ', '#e0662c'), mouse: RATO.replace('ESQ', 'none'), espaco: '<kbd>Espaço</kbd>', e: '<kbd>E</kbd>', q: '<kbd>Q</kbd>', wasd: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', p: '<kbd>P</kbd>' };
const antes = {}; const muda = (k, v, f) => { if (antes[k] !== v) { antes[k] = v; f(v); } };
const pedidos = new Map(); let relogioAviso = 0;
export const hud = {
  mostrar(v) { $('#hud').hidden = !v; },
  painel(id) { for (const p of document.querySelectorAll('.painel')) p.hidden = p.id !== id; document.body.classList.toggle('jogando', !id); },
  vida(v, max) { muda('vmax', max, () => { $('#vela').style.height = max * 1.5 + 'px'; }); muda('v', Math.ceil(v), (x) => { $('#cera').style.height = Math.max(0, x / max * 100) + '%'; $('#vela').classList.toggle('fraca', x < max * .32); $('#fogo').style.display = x > 0 ? '' : 'none'; }); },
  folego(v, max) { muda('f', Math.round(v), (x) => { $('#folego i').style.transform = `scaleX(${x / max})`; $('#folego').style.opacity = x >= max ? .0 : 1; $('#folego').classList.toggle('seco', x < 18); }); },
  cha(n, max) { muda('c', n + '/' + max, () => { $('#cha').innerHTML = Array.from({ length: max }, (_, i) => i < n ? XICARA : XICARA.replace('<svg', '<svg class="vazia"')).join(''); }); },
  pedir(id, tecla, texto) { if (pedidos.get(id) === texto) return; pedidos.set(id, texto); let d = document.getElementById('p-' + id); if (!d) { d = document.createElement('div'); d.className = 'pedido'; d.id = 'p-' + id; $('#pedidos').append(d); } d.innerHTML = tecla + `<span>${texto}</span>`; },
  tirar(id) { if (!pedidos.has(id)) return; pedidos.delete(id); document.getElementById('p-' + id)?.remove(); },
  tirarTodos() { for (const k of [...pedidos.keys()]) this.tirar(k); },
  pedindo: (id) => pedidos.has(id),
  aviso(titulo, texto = '', dur = 4) { $('#aviso').innerHTML = (titulo ? `<em>${titulo}</em>` : '') + texto; $('#aviso').classList.add('on'); relogioAviso = dur; },
  chefe(c) { muda('ch', !!c, (v) => { $('#chefe').hidden = !v; }); if (!c) return; muda('chn', c.d.nome, (v) => { $('#chefe span').textContent = v; }); muda('chf', c.fase, (v) => $('#chefe').classList.toggle('fase2', v > 0)); muda('chv', Math.round(c.vida), () => { const s = `scaleX(${Math.max(0, c.vida / c.d.vidas[c.fase || (c.estado === 'derrete' ? 1 : 0)])})`; $('#chefe i').style.transform = s; $('#chefe u').style.transform = s; }); },
  dano(ang, cor = '') { const d = $('#dano'); d.firstElementChild.style.borderTopColor = cor; d.style.transform = `rotate(${ang}rad)`; d.style.transition = 'none'; d.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transition = 'opacity 1.1s .25s'; d.style.opacity = 0; })); },
  borda(v) { muda('bor', Math.round(v * 5) / 5, (x) => { const b = $('#borda'); b.classList.toggle('esq', x < 0); b.style.opacity = Math.abs(x); }); },
  perigo(v) { muda('per', Math.round(v * 8) / 8, (x) => { $('#perigo').style.opacity = x; }); }, // o golpe vai pegar onde você está
  vinheta(v) { muda('vin', Math.round(v * 20) / 20, (x) => { $('#vinheta').style.opacity = x; }); },
  passo(dt) { if (relogioAviso > 0) { relogioAviso -= dt; if (relogioAviso <= 0) $('#aviso').classList.remove('on'); } },
  $,
};
