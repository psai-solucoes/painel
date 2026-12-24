// O movimento do painel: pílula que desliza, cartões que chegam, números que contam e o 3D.
// Regra da casa: só transform e opacity se mexem, e nada entra de novo na atualização automática.
import { html, pinta, $, $$, n, pt, pct } from './util.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
export const parado = () => calmo.matches;
const SUAVE = 'cubic-bezier(.16,1,.3,1)', MOLA = 'cubic-bezier(.22,1.15,.36,1)';

/* ── pílula que desliza até o item escolhido ── */
const GRUPOS = '.lateral nav,.seg,.cores,.abas,.g-abas,.m-at', ATIVO = '[aria-current],[aria-pressed=true],[aria-selected=true]';
const onde = new Map(); // o menu e as abas são refeitos a cada tela: aqui fica o último lugar da pílula de cada grupo
const chave = (g) => (g.closest('dialog,aside,.suspenso')?.id || 'tela') + '|' + (g.getAttribute('aria-label') || g.className);
export function polegares(raiz = document, seco) {
  const gs = [...(raiz.matches?.(GRUPOS) ? [raiz] : []), ...$$(GRUPOS, raiz)];
  const l = gs.map((g) => { const a = $(ATIVO, g); return [g, a, a && a.offsetWidth ? { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight } : null]; }); // lê tudo antes de escrever
  for (const [g, a, r] of l) {
    let p = $(':scope>.polegar', g);
    if (!r) { p?.remove(); g.classList.remove('com-polegar'); continue; }
    if (!p) { p = document.createElement('i'); p.className = 'polegar'; p.setAttribute('aria-hidden', 'true'); g.prepend(p); g.classList.add('com-polegar'); }
    const k = chave(g), v = onde.get(k), para = `translate(${r.x}px,${r.y}px)`;
    p.style.cssText = `width:${r.w}px;height:${r.h}px;transform:${para}`; onde.set(k, r);
    if (g.scrollWidth > g.clientWidth + 2 && g.clientWidth) g.scrollLeft = r.x - (g.clientWidth - r.w) / 2; // aba escolhida fora da vista no celular
    if (seco || parado() || !v || (v.x === r.x && v.y === r.y)) continue;
    p.animate([{ transform: `translate(${v.x}px,${v.y}px) scale(${v.w / r.w},${v.h / r.h})` }, { transform: para }], { duration: 460, easing: MOLA });
  }
}
let medindo; addEventListener('resize', () => { clearTimeout(medindo); medindo = setTimeout(() => polegares(document, true), 90); });
document.fonts?.ready.then(() => polegares(document, true));

/* ── chegada de uma tela nova: só o que está à vista ── */
const PECAS = '.cab,.abas,.barra,.fichas,.divide,.secao,.dobras,.kpi,.telha,.col,.aviso,.falhas,.rot-quem,.rot-b>header,.rot-c,.corpo>.card,.corpo>*>.card:not(.telha),.colunas>*>.card,.ag-l>*,.ag-d>*,.criativos>*';
const visivel = (e, alt) => { const r = e.getBoundingClientRect(); return r.width && r.top < alt && r.bottom > 0 && r.left < innerWidth && r.right > 0; };
export function chegar(raiz) {
  if (parado()) return;
  const alt = innerHeight, longe = new Set($$('.rot-b', raiz).filter((e) => !visivel(e, alt))), l = $$(PECAS, raiz).filter((e) => !longe.has(e.closest('.rot-b')) && !e.parentElement.closest('.card,.dobras,.kpi') && visivel(e, alt));
  const tr = $$('.trilho i,.faixa i', raiz).filter((e) => visivel(e, alt)).slice(0, 40), pl = $$('.pilhas', raiz).filter((e) => visivel(e, alt)), rs = $$('.rosca svg,.med svg', raiz).filter((e) => visivel(e, alt));
  const nu = $$('.kpi-v,.hero-n strong,.telha strong,.med strong', raiz).filter((e) => visivel(e, alt)).slice(0, 12);
  l.slice(0, 24).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: Math.min(i, 10) * 45, easing: SUAVE, fill: 'backwards' }));
  tr.forEach((e, i) => { e.style.transformOrigin = '0 50%'; e.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 850, delay: 160 + Math.min(i, 12) * 35, easing: SUAVE, fill: 'backwards' }); });
  // poucas colunas crescem uma a uma; muitas, o grupo inteiro, para não pesar
  pl.forEach((g) => { const cs = $$('.pilha>div', g), junto = cs.length > 45; (junto ? [g] : cs).forEach((e, i) => { e.style.transformOrigin = '50% 100%'; e.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 700, delay: 160 + i * 14, easing: SUAVE, fill: 'backwards' }); }); });
  rs.forEach((e) => e.animate([{ opacity: 0, transform: 'rotate(-50deg) scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 850, delay: 160, easing: SUAVE, fill: 'backwards' }));
  $$('.rot-h .rosto', raiz).filter((e) => visivel(e, alt)).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(10px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 260 + i * 30, easing: MOLA, fill: 'backwards' }));
  nu.forEach(contar);
}

/** Troca de aba dentro da ficha: o miolo entra de leve. */
export const surge = (el) => { if (el && !parado()) el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: SUAVE }); };

/** Conta até o número e termina com o texto exato que já estava lá. */
function contar(el) {
  const no = [...el.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.data)), texto = no?.data, m = texto && /^(\D*?)(\d[\d.]*)(,\d+)?(\D*)$/.exec(texto); if (!m) return;
  const casas = m[3] ? m[3].length - 1 : 0, fim = Number(m[2].replace(/\./g, '') + (m[3] || '').replace(',', '.')); if (!(fim > 1)) return;
  const f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }), t0 = performance.now(), dur = 900;
  const passo = (t) => { if (!el.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / dur)); no.data = p >= 1 ? texto : m[1] + f.format(fim * (1 - (1 - p) ** 4)) + m[4]; if (p < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}

/* ── inclinação leve sob o mouse ── */
if (matchMedia('(hover: hover)').matches) {
  let alvo = null, caixa, id = 0, ult;
  const solta = () => { if (!alvo) return; const a = alvo; alvo = null; cancelAnimationFrame(id); id = 0; a.classList.remove('inclina'); a.style.transform = ''; };
  document.addEventListener('pointerover', (e) => {
    const c = e.target.closest?.('.kpi,.telha,.cria'); if (c === alvo) return; solta();
    if (c && !parado() && e.pointerType === 'mouse') { alvo = c; caixa = c.getBoundingClientRect(); c.classList.add('inclina'); }
  }, { passive: true });
  document.addEventListener('pointermove', (e) => {
    if (!alvo) return; ult = e;
    id ||= requestAnimationFrame(() => { id = 0; if (!alvo) return; const x = (ult.clientX - caixa.left) / caixa.width - 0.5, y = (ult.clientY - caixa.top) / caixa.height - 0.5, k = Math.min(1, 320 / caixa.width); alvo.style.transform = `perspective(900px) rotateX(${(-y * 5 * k).toFixed(2)}deg) rotateY(${(x * 7 * k).toFixed(2)}deg) translateY(-2px)`; });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', solta); addEventListener('scroll', solta, { passive: true });
}

/* ── 3D: o arquivo só vem quando uma tela pede ── */
let vindo;
const carrega3d = () => vindo ||= new Promise((ok) => {
  if (window.Cena3D) return ok(window.Cena3D);
  const s = document.createElement('script'); s.src = 'js/cena3d.js'; s.onload = () => ok(window.Cena3D); s.onerror = () => { vindo = null; s.remove(); ok(null); }; document.head.append(s);
}).then((C) => { try { if (!C?.temWebgl()) return null; C.noite(escuro()); return C; } catch { return null; } });
const escuro = () => document.documentElement.dataset.tema === 'escuro';
export const noite = () => window.Cena3D?.noite(escuro());
const folga = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 700 }) : setTimeout(f, 200));

/** Os degraus da entrada. Sem 3D, fica o desenho plano que já está lá. */
export function degraus(el) {
  let c = null, passo = 0, fim = false;
  carrega3d().then((C) => { if (fim || !C || !el.isConnected) return; c = C.degraus(el, { parado: parado() }); if (!c) return; el.classList.add('tem-3d'); c.vaiPara(passo); });
  return { vai(k) { if (k !== passo) { passo = k; c?.vaiPara(k); } }, pula() { c?.pula(); }, fecha() { fim = true; c?.destruir(); c = null; } };
}

/** Os blocos do "Do primeiro contato à venda". A lista plana continua na página para quem lê com leitor de tela ou não tem 3D. */
let blocos = null;
export function fecharBlocos() { if (!blocos) return; blocos.vivo = false; blocos.cena?.destruir(); blocos = null; }
export function abrirBlocos(raiz) {
  const casa = $('[data-blocos]', raiz); if (!casa) return fecharBlocos();
  const passos = JSON.parse(casa.dataset.blocos), cru = casa.dataset.blocos;
  if (blocos) { // atualização automática: a mesma cena volta para o lugar, só os números mudam
    casa.replaceWith(blocos.casa); blocos.plano.replaceChildren(...casa.children); if (blocos.cru !== cru) { blocos.cru = cru; blocos.passos = passos; blocos.cena?.dados(itens(passos)); blocos.escolhe?.(Math.min(blocos.sel, passos.length - 1)); } return;
  }
  const plano = document.createElement('div'); plano.append(...casa.children); casa.append(plano);
  const b = blocos = { casa, plano, passos, cru, sel: 0, vivo: true, cena: null };
  const olho = new IntersectionObserver((v) => { if (!v.some((x) => x.isIntersecting)) return; olho.disconnect(); folga(async () => {
    const C = await carrega3d(); if (!C || !b.vivo) return;
    const cx = document.createElement('div'); cx.dataset.enfeite = ''; cx.className = 'blocos'; pinta(cx, html`<div class="cena"></div><p class="blocos-f"></p>`); casa.append(cx);
    const fala = $('.blocos-f', cx), diz = (i) => { b.sel = i; const p = b.passos[i], a = b.passos[i - 1]; pinta(fala, a ? html`<b>${n(p.v)}</b> de ${n(a.v)}${a.v ? html`, <b>${pt(pct(p.v, a.v))}</b> do passo anterior` : ''}` : html`<b>${n(p.v)}</b> no começo do caminho`); };
    try { b.cena = C.barras($('.cena', cx), { parado: parado(), aoEscolher: diz }); } catch { b.cena = null; }
    if (!b.cena) return cx.remove();
    b.escolhe = (i) => { b.cena.escolher(i, false); diz(i); };
    casa.classList.add('tem-3d'); b.cena.dados(itens(b.passos)); setTimeout(() => { if (b.vivo) b.escolhe(b.sel); }, parado() ? 0 : 1100);
  }); }, { rootMargin: '160px' });
  olho.observe(casa);
}
// vidro = quem estava no passo anterior; bloco cheio = quem chegou neste
const itens = (l) => l.map((p, i) => ({ nome: p.t, valor: n(p.v), real: p.v, alvo: i ? l[i - 1].v : p.v }));
