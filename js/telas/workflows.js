// Workflows: o mapa da operação, para navegar como num quadro. Os textos e as posições do mapa moram no banco e só
// chegam depois da entrada; aqui fica apenas como desenhar. Os números mudam sozinhos quando algo muda no banco.
import { polegares } from '../movimento.js';
import { pedir, ouvir } from '../api.js';
import { html, bruto, pinta, $, $$, n, dm, dia, hora, avisar } from '../util.js';
import { ic, tic } from '../pecas.js';
import { rosto } from '../rostos.js';
import { esfera } from '../esfera.js';

export const facetas = [], base = () => [], semBarra = true;

// tipo da caixa: o que aparece na legenda, a cor no mapa, o ícone e o tom dele
const TIPOS = { bot: ['Agente faz', 'bo', 'robo', 'azul'], socio: ['Sócio faz ou decide', 'so', 'pessoa', 'alerta'], sistema: ['Lead, cliente ou sistema', 'si', 'mundo', 'ciano'], fim: ['Encerrado', 'fi', 'x', 'neutro'], ok: ['Concluído', 'ok', 'ok', 'bom'], aberto: ['Falta definir', 'fi', 'duvida', 'ruim'] };
const sinal = (c, k = c.tipo) => tic(c.forma && k === 'sistema' ? 'duvida' : TIPOS[k][2], TIPOS[k][3]);
const cara = (c) => (c.tipo === 'bot' && !/s[óo]cio|,| e /i.test(c.t) && !/^SDR/.test(c.t) ? rosto(c.t) : sinal(c));
const cor = (t) => `--c:var(--${TIPOS[t][1]});--f:${t === 'aberto' ? 'transparent' : `var(--${TIPOS[t][1]}-f)`}`;
const LADO = 404, CEL = 900;
const quando = (t) => `${dm(dia(t))}, ${hora(t)}`;
const numero = (v) => (typeof v === 'number' ? n(v) : v);
const celular = () => innerWidth <= CEL;
const parado = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });

let M = null, V = null, aoVivo = false, falhou = false, desliga = null, limpa = null, conta = 0, junta = 0;
let raiz, tela, mundo, det, dica, aberta = null;

/* ── leitura ── */
// forca: o sócio pediu no botão Atualizar; lê também o desenho do mapa, mesmo sem aviso de mudança.
async function ler(forca) {
  const v = ++conta, r = raiz; if (forca) girando(true);
  try {
    const novo = await pedir('rpc/psai_workflows');
    let mapa = M;
    if (forca || !M || M.em !== novo.mapa_em) { const [l] = await pedir('workflows_mapa?select=dados,atualizado_em&id=eq.1'); if (l) mapa = { ...l.dados, em: novo.mapa_em }; }
    if (v !== conta || r !== raiz || !raiz) return;
    if (!mapa) throw new Error('sem mapa');
    const trocou = mapa !== M; M = mapa; V = novo; falhou = false;
    if (trocou || !mundo) desenha(); else pintaVivo();
    if (forca) avisar('Workflows atualizados');
  } catch (e) {
    if (v !== conta || r !== raiz || !raiz || e.message === 'sem sessão') return;
    falhou = true; if (forca && mundo) avisar('Sem conexão. Mostrando os últimos números lidos.');
    if (mundo) pintaVivo(); else pinta($('.wf-palco', raiz), html`<div class="vazio alto">${tic('alerta', 'ruim')}<b>Não deu para abrir o mapa</b><p>Confira a internet e tente de novo.</p><button type="button" class="bt" data-wf="reler">Tentar de novo</button></div>`);
  } finally { if (forca) girando(false); }
}
const girando = (on) => { const b = raiz && $('.wf-at', raiz); if (!b) return; b.dataset.gira = on; b.disabled = on; $('span', b).textContent = on ? 'Atualizando' : 'Atualizar'; };
// Vários avisos seguidos viram uma leitura só.
const mudou = () => { if (!junta) junta = setTimeout(() => { junta = 0; if (raiz) ler(); }, 1500); };
const liga = () => { desliga ??= ouvir('painel-workflows', mudou, (v) => { aoVivo = v; pintaHora(); }); };
const solta = () => { desliga?.(); desliga = null; aoVivo = false; clearTimeout(junta); junta = 0; };

export function montar(el) {
  raiz = el; limpa = new AbortController();
  pinta(el, html`<div class="wf"><header class="wf-topo"><div><h1>Workflows</h1><p class="sobre">Quem faz, quem decide e o que está andando agora</p></div><nav class="seg" role="group" aria-label="Ir para uma parte do mapa"></nav><button type="button" class="bt2 wf-at" data-wf="atualiza" title="Ler o mapa e os números de novo agora">${ic('gira')}<span>Atualizar</span></button></header><div class="wf-palco"><div class="lendo" role="status"><div class="esfera"></div><b>Abrindo o mapa</b></div></div></div>`);
  if (!(M && V)) esfera($('.esfera', el));
  el.addEventListener('click', clique, { signal: limpa.signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) solta(); else liga(); }, { signal: limpa.signal });
  if (M && V) desenha();
  ler(); if (!document.hidden) liga();
}
export const renovar = () => { ler(); };
export function desmontar() {
  solta(); limpa?.abort(); limpa = null; conta++; rodando = 0; cancelAnimationFrame(quadro); vigia?.disconnect();
  raiz = tela = mundo = det = dica = aberta = null; dedos.clear();
}
export const esquecer = () => { M = V = null; };

/* ── desenho ── */
const situacao = (k) => {
  const v = V.caixas[k], t = M.TRELLO.includes(k) ? V.trello?.caixas?.[k] || null : undefined;
  return { v, t, selo: v?.falhou ? 'Sem leitura' : v?.selo || (t?.cartoes?.[0] ? `${n(t.cartoes[0])} fazendo` : ''), ruim: !!(v?.falhou || v?.falha_parcial), recente: [v?.ult, t?.ult].some((u) => u && Date.now() - new Date(u) < 36e5) };
};
// A linha para na borda do cartão: nas decisões o ponto do banco fica um pouco para dentro.
const borda = (p, q, k) => {
  const [x, y, w, a] = M.P[k], [px, py] = p, s = Math.sign;
  return px === q[0] ? [px, s(q[1] - py) > 0 ? y + a : y] : [s(q[0] - px) > 0 ? x + w : x, py];
};
const pontas = (l, i) => { const p = l.p.map((x) => [...x]), u = p.length - 1, [de, para] = M.LIGACOES[i]; if (M.CAIXAS[de]?.forma) p[0] = borda(p[0], p[1], de); if (M.CAIXAS[para]?.forma) p[u] = borda(p[u], p[u - 1], para); return p; };
// Caminho reto, com as quinas de 90 graus levemente arredondadas.
const reto = (p) => p.map((c, i) => {
  if (!i || i === p.length - 1) return `${i ? 'L' : 'M'}${c.join(' ')}`;
  const a = p[i - 1], b = p[i + 1], para = (o) => { const d = Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]), r = Math.min(16, d / 2) / (d || 1); return [c[0] + (o[0] - c[0]) * r, c[1] + (o[1] - c[1]) * r].join(' '); };
  return `L${para(a)}Q${c.join(' ')} ${para(b)}`;
}).join('');
const caixa = ([k, c]) => {
  const [x, y, w, a] = M.P[k];
  return html`<div class="cx" role="button" tabindex="0" data-k="${k}" data-t="${c.tipo}" ${c.forma ? bruto('data-d') : ''} style="left:${x}px;top:${y}px;width:${w}px;height:${a}px">${cara(c)}<div><b>${c.t.replace('e-mail', 'e-\u2060mail')}</b>${c.s ? html`<span>${c.s}</span>` : ''}</div><i hidden></i>${c.aberto && c.tipo !== 'aberto' ? html`<em>Falta definir</em>` : ''}</div>`;
};
// De longe os nomes dos passos não cabem: cada parte do mapa ganha uma placa que se lê e leva até ela.
const dentro = (k, [x, y, w, a]) => { const [bx, by, bw, ba] = M.P[k], cx = bx + bw / 2, cy = by + ba / 2; return cx >= x && cx <= x + w && cy >= y && cy <= y + a; };
// A placa fica onde atrapalha menos: dentro da parte, ao lado, embaixo ou em cima dela.
const LUGARES = { dentro: (x, y) => [x + 70, y + 70], lado: (x, y) => [x - 880, y], baixo: (x, y, w, a) => [x, y + a + 60], cima: (x, y) => [x, y - 440] };
const lugar = (r) => {
  const bate = ([x, y], [bx, by, bw, ba]) => x < bx + bw && x + 800 > bx && y < by + ba && y + 380 > by, risco = (p) => M.L.reduce((q, l) => q + l.p.slice(1).filter((b, i) => { const a = l.p[i]; return bate(p, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]) + 1, Math.abs(a[1] - b[1]) + 1]); }).length, 0);
  const custo = (p) => risco(p) + 99 * Object.values(M.P).filter((b) => bate(p, b)).length + 99 * Object.values(M.A).filter((b) => b !== r && bate(p, b)).length + (p[0] < 0 || p[1] < 0 || p[1] + 380 > M.T[1] ? 50 : 0);
  return Object.entries(LUGARES).map(([k, f]) => [k, custo(f(...r))]).sort((a, b) => a[1] - b[1])[0][0];
};
const placas = () => {
  const ks = Object.keys(M.CAIXAS), as = Object.entries(M.A);
  return html`${as.map(([k, r]) => { const q = ks.filter((c) => dentro(c, r)).length, l = lugar(r), y = l === 'baixo' ? r[1] + r[3] : r[1]; return html`<button type="button" class="pl" data-v="${k}" data-l="${l}" style="left:${r[0]}px;top:${y}px"><b>${M.AREAS[k].split(' ')[0]}</b><small>${q} ${q === 1 ? 'passo' : 'passos'}</small></button>`; })}
  ${ks.filter((c) => !as.some(([, r]) => dentro(c, r))).map((c) => { const [x, y, , a] = M.P[c]; return html`<span class="pl so" style="left:${x}px;top:${y + a / 2}px">${M.CAIXAS[c].t}</span>`; })}`;
};
function desenha() {
  const onde = mundo && [z, tx, ty], [W, H] = M.T, det0 = aberta; rodando = 0;
  pinta($('.seg', raiz), [['t', 'Tudo'], ...Object.entries(M.AREAS)].map(([k, t]) => html`<button type="button" data-v="${k}" aria-pressed="false">${t.split(' ')[0]}</button>`));
  K = Math.min(200 / W, 150 / H);
  pinta($('.wf-palco', raiz), html`<div class="wf-tela" tabindex="0" role="region" aria-label="Mapa da operação. Use as setas para andar e mais ou menos para aproximar."><div class="wf-mundo">
  ${Object.entries(M.A).map(([k, [x, y, w, a]]) => html`<div class="ar" style="left:${x}px;top:${y}px;width:${w}px;height:${a}px"><b>${M.AREAS[k]}</b></div>`)}
  <svg width="${W}" height="${H}" aria-hidden="true"><defs>${[['s', 'lin'], ['o', 'bo'], ['a', 'fi']].map(([i, c]) => html`<marker id="wf-${i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M2 1.5L9 5L2 8.500" style="fill:none;stroke:var(--${c});stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"/></marker>`)}</defs>${M.L.map((l, i) => html`<path class="lg${M.LIGACOES[i][3] ? ' ab' : ''}" data-i="${i}" d="${reto(pontas(l, i))}" marker-end="url(#wf-${M.LIGACOES[i][3] ? 'a' : 's'})"/>`)}</svg>
  ${M.L.map((l, i) => html`<span class="rt${M.LIGACOES[i][3] ? ' ab' : ''}" data-i="${i}" style="left:${l.l[0]}px;top:${l.l[1]}px">${M.LIGACOES[i][2]}</span>`)}${Object.entries(M.CAIXAS).map(caixa)}${placas()}</div><div class="wf-dica" aria-hidden="true" hidden></div>
  <section class="fl wf-agora"><button type="button" class="wf-ab" data-wf="recolhe" aria-expanded="true"><span>Agora na operação</span>${ic('seta')}</button><small></small><ul></ul><button type="button" class="ex" data-wf="exemplo">${ic('fluxo')}Ver o caminho de um lead</button></section>
  <button type="button" class="fl ex wf-parar" data-wf="para" hidden>Parar o exemplo</button>
  <div class="fl wf-leg">${Object.entries(TIPOS).map(([k, [t]]) => html`<span>${sinal({}, k)}${{ bot: 'Agente', socio: 'Sócio' }[k] || t}</span>`)}</div>
  <div class="fl wf-mini" aria-hidden="true"><svg viewBox="0 0 ${W} ${H}" style="width:${W * K}px;height:${H * K}px">${Object.values(M.A).map(([x, y, w, a]) => html`<rect x="${x}" y="${y}" width="${w}" height="${a}" rx="60" style="fill:var(--sobre)"/>`)}${Object.entries(M.CAIXAS).map(([k, c]) => html`<rect x="${M.P[k][0]}" y="${M.P[k][1]}" width="${M.P[k][2]}" height="${M.P[k][3]}" rx="24" style="fill:var(--${TIPOS[c.tipo][1]})"/>`)}<rect class="jan" style="stroke-width:${2 / K}"/></svg></div>
  <div class="fl wf-zoom"><button type="button" data-z="-" aria-label="Afastar">−</button><button type="button" data-z="1" class="pc" aria-label="Voltar para 100%"></button><button type="button" data-z="+" aria-label="Aproximar">+</button><button type="button" data-z="t">Ver tudo</button></div>
  <aside class="fl wf-det" hidden aria-label="Detalhes"></aside></div>`);
  tela = $('.wf-tela', raiz); mundo = $('.wf-mundo', raiz); det = $('.wf-det', raiz); dica = $('.wf-dica', raiz); aberta = null; gestos(); pintaVivo();
  largura = tela.clientWidth; vigia?.disconnect();
  vigia = new ResizeObserver(() => { if (!tela) return; const w = tela.clientWidth; if (w !== largura && !mexeu) { largura = w; vista(parte, 0); } else { largura = w; poe(); } }); vigia.observe(tela);
  if (onde) { [z, tx, ty] = onde; poe(); if (det0 && M.CAIXAS[det0]) abre(det0); } else { mexeu = false; vista('t', 0); }
}
const pintaHora = () => {
  const s = raiz && $('.wf-agora small', raiz); if (!s || !V) return;
  s.dataset.ruim = falhou; s.dataset.vivo = !falhou && aoVivo; s.textContent = falhou ? `Sem conexão. Lido em ${quando(V.em)}` : `${aoVivo ? 'Ao vivo. Lido' : 'Lido'} em ${quando(V.em)}`;
};
// Só os números: posição, aproximação e detalhe aberto continuam onde estavam.
function pintaVivo() {
  for (const x of $$('.cx', mundo)) { const s = situacao(x.dataset.k), i = $('i', x); i.textContent = s.selo; i.hidden = !s.selo; i.className = s.ruim ? 'rm' : s.recente ? 'at' : ''; }
  pintaHora();
  pinta($('.wf-agora ul', raiz), V.eventos.length ? V.eventos.slice(0, innerHeight < 760 ? 4 : 5).map(([d, k, t]) => html`<li><button type="button" data-ir="${k}">${M.CAIXAS[k] ? cara(M.CAIXAS[k]) : tic('fluxo')}<span>${t}<small>${quando(d)}</small></span></button></li>`) : html`<li class="sem">${V.falhas.includes('eventos') ? 'Não deu para ler os últimos movimentos.' : 'Nada se moveu nas últimas horas.'}</li>`);
  if (aberta) { const a = $('.vv', det); if (a) a.outerHTML = String(medida(aberta)); }
}

/* ── câmera ── */
let z = 1, tx = 0, ty = 0, quadro = 0, K = 1, vigia = null, largura = 0, mexeu = false, parte = 't';
const limite = (v) => Math.min(2.5, Math.max(0.08, v));
function poe() {
  const r = tela.getBoundingClientRect(), g = 26 * z * 2 ** Math.max(0, Math.ceil(Math.log2(0.5 / z))), j = $('.jan', tela);
  mundo.style.transform = `translate(${tx}px,${ty}px) scale(${z})`; mundo.classList.toggle('longe', z < 0.72); mundo.classList.toggle('mapa', z < 0.31); mundo.style.setProperty('--ta', `${Math.max(26, Math.min(84, 14 / z))}px`); mundo.style.setProperty('--inv', 1 / z); dica.hidden = true;
  tela.style.backgroundSize = `${g}px ${g}px`; tela.style.backgroundPosition = `${tx}px ${ty}px`; $('.pc', tela).textContent = `${Math.round(z * 100)}%`;
  j.setAttribute('x', -tx / z); j.setAttribute('y', -ty / z); j.setAttribute('width', r.width / z); j.setAttribute('height', r.height / z);
  $('.wf-mini', tela).classList.toggle('sai', tx >= 0 && ty >= 0 && tx + M.T[0] * z <= r.width && ty + M.T[1] * z <= r.height);
}
function vai(nz, nx, ny, ms = 420) {
  cancelAnimationFrame(quadro); if (parado()) ms = 0;
  if (!ms) { z = nz; tx = nx; ty = ny; return poe(); }
  const a = [z, tx, ty]; let t0 = 0;
  const p = (t) => { t0 ||= t; const q = 1 - (1 - Math.min(1, (t - t0) / ms)) ** 3; z = a[0] + (nz - a[0]) * q; tx = a[1] + (nx - a[1]) * q; ty = a[2] + (ny - a[2]) * q; poe(); if (q < 1) quadro = requestAnimationFrame(p); };
  quadro = requestAnimationFrame(p);
}
function zoom(f, cx, cy, ms = 0) { const r = tela.getBoundingClientRect(); cx ??= r.width / 2; cy ??= r.height / 2; const k = limite(z * f); mexeu = true; vai(k, cx - ((cx - tx) * k) / z, cy - ((cy - ty) * k) / z, ms); }
// minimo: menor aproximação em que os nomes ainda se leem. Se a parte não cabe assim, abre pelo começo dela.
function enquadra([x, y, w, a], ms, minimo = 0) {
  const r = tela.getBoundingClientRect(), c = celular(), topo = c ? 72 : 24, painel = c ? 0 : $('.wf-agora', tela).classList.contains('fecha') ? 226 : 316; let lw = r.width - (c ? 28 : 44 + painel); const la = (c ? r.height - 72 : $('.wf-leg', tela).offsetTop - 14) - topo, k = limite(Math.max(minimo, Math.min(lw / w, la / a, 1.1))), sobra = r.width - w * k;
  if (k * a > la + 1 || k * w > lw + 1) {
    if (!c) lw -= 176; // o mapinha ocupa o canto direito
    const [px, py, pw] = Object.keys(M.CAIXAS).map((q) => M.P[q]).filter((p, i) => dentro(Object.keys(M.CAIXAS)[i], [x, y, w, a])).sort((p, q) => p[1] - q[1])[0] || [x, y, w], e = painel ? painel + 16 : 14;
    // o primeiro passo no meio do espaço livre, sem deixar vão além das beiradas da parte
    const nx = k * w <= lw ? e + (lw - w * k) / 2 - x * k : Math.max(e + lw - (x + w) * k, Math.min(e - x * k, e + lw / 2 - (px + pw / 2) * k));
    return vai(k, nx, topo + 30 - Math.min(y, py) * k, ms);
  }
  // O quadro de agora fica no canto e o mapa se afasta dele.
  vai(k, Math.max(sobra / 2, painel ? painel + 16 : 0) - x * k, topo + (la - a * k) / 2 - y * k, ms);
}
function recolhe(f) { const a = $('.wf-agora', tela); a.classList.toggle('fecha', f); $('.wf-ab', a).setAttribute('aria-expanded', !f); }
function vista(k, ms) { parte = k; mexeu = false; $$('.seg button', raiz).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === k)); polegares(raiz); recolhe(k !== 't' || celular()); enquadra(k === 't' ? [0, 0, ...M.T] : M.A[k], ms, k === 't' ? 0 : 0.52); }

/* ── toque, arrasto, roda e teclado ── */
const dedos = new Map(); let ini = null, moveu = false;
function gestos() {
  const s = { signal: limpa.signal };
  tela.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.fl,button.pl') || (e.pointerType === 'mouse' && e.button > 1)) return;
    cancelAnimationFrame(quadro); dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 1) { ini = [e.clientX, e.clientY, e.target.closest('.cx')?.dataset.k]; moveu = false; } else moveu = true;
  }, s);
  if (!limpa.gestos) {
    limpa.gestos = true;
    addEventListener('pointermove', (e) => {
      const a = dedos.get(e.pointerId); if (!a || !tela) return; const b = [e.clientX, e.clientY];
      if (dedos.size === 1) { if (!moveu && Math.hypot(b[0] - ini[0], b[1] - ini[1]) < 5) return; moveu = mexeu = true; tela.classList.add('arrasta'); tx += b[0] - a[0]; ty += b[1] - a[1]; dedos.set(e.pointerId, b); poe(); } else if (dedos.size === 2) {
        const o = [...dedos].find(([i]) => i !== e.pointerId)[1], r = tela.getBoundingClientRect(), d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]);
        tx += (b[0] - a[0]) / 2; ty += (b[1] - a[1]) / 2; dedos.set(e.pointerId, b); zoom(d1 / (d0 || 1), (b[0] + o[0]) / 2 - r.left, (b[1] + o[1]) / 2 - r.top);
      }
    }, s);
    const fimDedo = (e) => { if (!dedos.delete(e.pointerId) || dedos.size || !tela) return; tela.classList.remove('arrasta'); if (e.type === 'pointerup' && !moveu && e.button === 0) { if (ini[2]) abre(ini[2]); else fecha(); } };
    addEventListener('pointerup', fimDedo, s); addEventListener('pointercancel', fimDedo, s);
  }
  tela.addEventListener('wheel', (e) => {
    if (e.target.closest('.wf-det,.wf-agora')) return; e.preventDefault(); mexeu = true; const r = tela.getBoundingClientRect(), y = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    if (e.ctrlKey || (!e.deltaX && Math.abs(y) >= 50)) zoom(Math.exp(-y * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX - r.left, e.clientY - r.top); else { cancelAnimationFrame(quadro); tx -= e.deltaX; ty -= y; poe(); }
  }, { passive: false, signal: limpa.signal });
  tela.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.target.closest('.cx')?.dataset.k; if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abre(k, true); return $('.fe', det).focus(); }
    if (e.key === 'Escape' && aberta) { const v = $(`.cx[data-k="${aberta}"]`, mundo); fecha(); return v.focus({ preventScroll: true }); }
    if (e.target.closest('.fl')) return;
    const p = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (p) { e.preventDefault(); mexeu = true; cancelAnimationFrame(quadro); tx += p[0]; ty += p[1]; poe(); }
    if (e.key === '+' || e.key === '=') zoom(1.25); if (e.key === '-') zoom(0.8);
  }, s);
  // De longe, o nome do passo aparece ao passar o mouse.
  mundo.addEventListener('pointerover', (e) => {
    const c = e.pointerType === 'mouse' && z < 0.31 && !dedos.size && e.target.closest('.cx'); if (!c) { dica.hidden = true; return; }
    const [x, y, w] = M.P[c.dataset.k]; dica.textContent = nome(c.dataset.k); dica.hidden = false; dica.style.transform = `translate(${(x + w / 2) * z + tx}px,${y * z + ty - 8}px) translate(-50%,-100%)`;
  }, s);
  mundo.addEventListener('pointerleave', () => { dica.hidden = true; }, s);
  // Com o Tab, a caixa em foco sempre aparece; o navegador não pode rolar a moldura por conta própria.
  mundo.addEventListener('focusin', (e) => { const c = e.target.closest('.cx'); if (c?.matches(':focus-visible') && !dedos.size) mostra(c.dataset.k); }, s);
  tela.addEventListener('scroll', () => { tela.scrollTop = tela.scrollLeft = 0; }, s);
  const mini = $('.wf-mini', tela); let on = false;
  const pula = (e) => { const q = $('svg', mini).getBoundingClientRect(), r = tela.getBoundingClientRect(); cancelAnimationFrame(quadro); mexeu = true; tx = r.width / 2 - ((e.clientX - q.left) / K) * z; ty = r.height / 2 - ((e.clientY - q.top) / K) * z; poe(); };
  mini.onpointerdown = (e) => { on = true; mini.setPointerCapture(e.pointerId); pula(e); }; mini.onpointermove = (e) => { if (on) pula(e); }; mini.onpointerup = mini.onpointercancel = () => { on = false; };
}
function clique(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.wf === 'reler' || b.dataset.wf === 'atualiza') return ler(true);
  if (!tela) return;
  if (b.dataset.ir) return abre(b.dataset.ir, true);
  if (b.dataset.v) { fecha(); return vista(b.dataset.v); }
  ({ '+': () => zoom(1.3, null, null, 200), '-': () => zoom(1 / 1.3, null, null, 200), 1: () => zoom(1 / z, null, null, 250), t: () => { fecha(); vista('t'); } })[b.dataset.z]?.();
  ({ fecha: () => { fecha(); tela.focus({ preventScroll: true }); }, recolhe: () => recolhe(!$('.wf-agora', tela).classList.contains('fecha')), exemplo: percorre, para: () => { rodando = 0; } })[b.dataset.wf]?.();
}

/* ── detalhes ── */
function acende(k) {
  const on = new Set(); mundo.classList.toggle('foco', !!k);
  for (const x of $$('.lg,.rt', mundo)) { const l = M.LIGACOES[x.dataset.i], s = !!k && (l[0] === k || l[1] === k); x.classList.toggle('on', s); if (s) { on.add(l[0]); on.add(l[1]); } if (x.tagName === 'path') x.setAttribute('marker-end', `url(#wf-${s ? 'o' : l[3] ? 'a' : 's'})`); }
  for (const x of $$('.cx', mundo)) { x.classList.toggle('sel', x.dataset.k === k); x.classList.toggle('on', on.has(x.dataset.k)); }
}
function medida(k) {
  const { v, t } = situacao(k);
  if (!v && t === undefined) return html`<div class="vv"><h3>Agora</h3><p>Este passo ainda não é medido.</p></div>`;
  return html`<div class="vv"><h3>Agora${v?.ult ? html`<small>Último movimento em ${quando(v.ult)}</small>` : ''}</h3>${v?.falhou ? html`<p class="rm">Não deu para ler estes números. Atualize daqui a pouco.</p>` : v?.itens?.length ? html`<dl>${v.itens.map(([a, b]) => html`<div><dt>${a}</dt><dd>${numero(b)}</dd></div>`)}</dl>` : ''}
  ${t === undefined ? '' : !t?.cartoes ? html`<div class="tl">${tic('quadro', 'neutro')}<div><b>Cartões no Trello</b>Sem contagem por enquanto</div></div>` : html`<h4>Cartões no Trello${t.ult ? html`<small>Último movimento em ${quando(t.ult)}</small>` : ''}</h4><div class="tr">${['Fazendo', 'Esperando sócio', t.cartoes[2] === 1 ? 'Bloqueado' : 'Bloqueados'].map((r, i) => html`<div><b>${n(t.cartoes[i])}</b>${r}</div>`)}</div>`}</div>`;
}
const nome = (k) => M.CAIXAS[k].t + (M.CAIXAS[k].s ? `, ${M.CAIXAS[k].s}` : '');
function mostra(k, leva) {
  const [x, y, w, a] = M.P[k], r = tela.getBoundingClientRect(), c = celular(), ha = !det.hidden, vw = r.width - (ha && !c ? LADO : 0), vh = ha && c ? r.height * 0.38 : r.height, sx = x * z + tx, sy = y * z + ty;
  if (leva || z < 0.45 || sx < 10 || sx + w * z > vw - 10 || sy < 10 || sy + a * z > vh - 10) { const q = leva || z < 0.45 ? Math.max(z, 0.75) : z; mexeu = true; vai(q, vw / 2 - (x + w / 2) * q, vh / 2 - (y + a / 2) * q); }
}
function abre(k, leva) {
  const c = M.CAIXAS[k]; if (!c) return; rodando = 0; if (innerWidth <= 1500) recolhe(true);
  const liga2 = (i, o) => { const l = M.LIGACOES.filter((x) => x[i] === k); return l.length ? html`<h3>${i ? 'Recebe de' : 'Passa para'}</h3>${l.map((x) => html`<button type="button" class="ir" data-ir="${x[o]}">${cara(M.CAIXAS[x[o]])}<span><b>${nome(x[o])}</b><small>${x[2]}</small></span>${ic('seta')}</button>`)}` : ''; };
  aberta = k; det.style.cssText = cor(c.tipo); det.dataset.t = c.tipo;
  pinta(det, html`<button type="button" class="ico-bt fe" data-wf="fecha" aria-label="Fechar detalhes">${ic('x')}</button><header>${cara(c)}<div><span class="q">${TIPOS[c.tipo][0]}</span><h2>${c.t}</h2>${c.s ? html`<p class="sb">${c.s}</p>` : ''}</div></header><p class="fz">${c.faz}</p>${c.aberto ? html`<div class="ad">${tic('duvida', 'ruim')}<div><b>Falta os sócios definirem</b>${c.aberto}</div></div>` : ''}${medida(k)}
  ${c.regras ? html`<h3>Como funciona</h3><ul class="ls">${c.regras.map((r) => html`<li>${r}</li>`)}</ul>` : ''}${c.ocorr ? html`<h3>O que pode acontecer</h3><ul class="oc">${c.ocorr.map(([a, d]) => html`<li><b>${a}</b><span>${d}</span></li>`)}</ul>` : ''}${liga2(1, 0)}${liga2(0, 1)}`);
  det.hidden = false; det.scrollTop = 0; acende(k); mostra(k, leva);
}
function fecha() { aberta = null; det.hidden = true; acende(null); }

/* ── um lead de exemplo andando pelo mapa ── */
let rodando = 0;
async function percorre() {
  if (rodando) { rodando = 0; return; }
  fecha(); recolhe(true); mexeu = true; const eu = rodando = Date.now(), m = mundo, para = $('.wf-parar', tela), o = document.createElement('div'), vale = () => rodando === eu && m === mundo;
  para.hidden = false; o.className = 'wf-lead'; o.textContent = 'Lead de exemplo'; m.append(o); z = Math.max(0.7, Math.min(z, 1));
  const leva = (x, y, q = 0.12) => { o.style.left = `${x}px`; o.style.top = `${y}px`; const r = tela.getBoundingClientRect(); cancelAnimationFrame(quadro); tx += (r.width / 2 - x * z - tx) * q; ty += (r.height / 2 - y * z - ty) * q; poe(); };
  for (let i = 0; i < M.EXEMPLO.length && vale(); i++) {
    const k = M.EXEMPLO[i], prox = M.EXEMPLO[i + 1], [x, y, w, a] = M.P[k]; acende(k);
    if (parado()) { leva(x + w / 2, y + a + 4, 1); for (let q = 0; q < 20 && vale(); q++) await pausa(80); continue; }
    for (let q = 0; q < 55 && vale(); q++) { leva(x + w / 2, y + a + 4); await pausa(16); }
    const pts = prox && M.L[M.LIGACOES.findIndex((l) => l[0] === k && l[1] === prox)]?.p; if (!pts) continue;
    for (let j = 1; j < pts.length; j++) { const [b, c] = [pts[j - 1], pts[j]], s = Math.max(1, Math.round((Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1])) / 9)); for (let q = 1; q <= s && vale(); q++) { leva(b[0] + ((c[0] - b[0]) * q) / s, b[1] + ((c[1] - b[1]) * q) / s); await pausa(16); } }
  }
  if (vale()) await pausa(1800);
  o.remove(); if (m === mundo) { if (!aberta) acende(null); para.hidden = true; } if (rodando === eu) rodando = 0;
}
