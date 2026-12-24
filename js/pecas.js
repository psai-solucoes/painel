// Peças visuais usadas em todas as telas: ícones, números, barras, colunas, tabelas e filtros.
import { est } from './filtros.js';
import { html, bruto as _b, n, pt, pct, dm, semana, dia, hora, quando, difDias, hoje, maiuscula, TRACO, semAcento, conta, link } from './util.js';
import { marca } from './marcas.js';
import { rosto } from './rostos.js';

const I = {
  casa: '<path d="M4.5 11 12 4.500 19.500 11v7a1.800 1.800 0 0 1-1.800 1.800H6.300A1.800 1.800 0 0 1 4.500 18v-7Z"/><path d="M10 19.500v-5h4v5"/>',
  relogio: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', banco: '<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v11c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-11M5 12c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800"/>', fone: '<path d="M6.500 4.500h2.700l1.400 3.700-1.800 1.300a10 10 0 0 0 5.700 5.700l1.300-1.800 3.700 1.400v2.700a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4.500 6.700a2 2 0 0 1 2-2.200Z"/>', carta: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4.500 7.500 7.500 5.500 7.500-5.500"/>',
  form: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3"/>', crm: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5M15.5 5.200a3 3 0 0 1 0 5.600M17 14.200c2 .6 3.2 2.2 3.5 4.8"/>',
  camp: '<path d="M4 10v4h3l7 4V6l-7 4H4ZM17.5 9.500a3.5 3.5 0 0 1 0 5"/>', quadro: '<rect x="4" y="4.5" width="4.5" height="15" rx="1.5"/><rect x="10" y="4.5" width="4.5" height="10" rx="1.5"/><rect x="16" y="4.5" width="4.5" height="12.5" rx="1.5"/>',
  lista: '<path d="M4 7h16M4 12h16M4 17h16"/>', graf: '<path d="M5 19V11M10 19V5M15 19v-6M20 19V9"/>', busca: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.500v4M15.5 3.500v4"/>', seta: '<path d="m7 10 5 5 5-5"/>', x: '<path d="m6.5 6.5 11 11M17.5 6.500l-11 11"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.400M18.4 5.6 17 7M7 17l-1.4 1.4"/>', lua: '<path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10Z"/>',
  sair: '<path d="M14 4.500H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.500h7M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>', gira: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.300L19.5 9M19.5 4.500V9H15"/>',
  recolhe: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M9.5 5v14"/>', baixa: '<path d="M12 4.500v10M8 11l4 4 4-4M5 19.500h14"/>', filtro: '<path d="M4.5 6.500h15M7.5 12h9M10.5 17.500h3"/>', ok: '<path d="m5.5 12.5 4 4 9-9"/>', olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  raio: '<path d="M13 3.5 5.5 13.500H11l-1 7 7.500-10H12l1-7Z"/>', elo: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', painel: '<path d="M4.500 16.500a7.500 7.500 0 1 1 15 0M12 16.500l3.500-5"/><path d="M4.500 19.500h15"/>', imagem: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="m5 17 4.500-4 3 2.500L16 12l4 4"/>', bussola: '<circle cx="12" cy="12" r="8"/><path d="m15.500 8.500-2 5-5 2 2-5 5-2Z"/>', sinal: '<circle cx="12" cy="12" r="2"/><path d="M8 16a5.600 5.600 0 0 1 0-8M16 8a5.600 5.600 0 0 1 0 8M5.200 18.800a9.600 9.600 0 0 1 0-13.600M18.800 5.200a9.600 9.600 0 0 1 0 13.600"/>',
  fluxo: '<rect x="8.500" y="3.500" width="7" height="5" rx="1.200"/><rect x="3.500" y="15.500" width="7" height="5" rx="1.200"/><rect x="13.500" y="15.500" width="7" height="5" rx="1.200"/><path d="M12 8.500V12M7 15.500V12h10v3.500"/>',
  canal: '<circle cx="5.5" cy="12" r="2.3"/><circle cx="18.5" cy="5.5" r="2.3"/><circle cx="18.5" cy="12" r="2.3"/><circle cx="18.5" cy="18.5" r="2.3"/><path d="M7.8 12h8.4M7.500 11 16.500 6.600M7.500 13l9 4.400"/>',
  alvo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
  copia: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.500V7A2.5 2.5 0 0 0 13 4.500H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.500h1.5"/>', fora: '<path d="M10 5.500H7A2.5 2.5 0 0 0 4.5 8v9A2.5 2.5 0 0 0 7 19.500h9a2.5 2.5 0 0 0 2.5-2.500v-3M13.5 4.500h6v6M19 5l-8 8"/>',
  cifra: '<circle cx="12" cy="12" r="8"/><path d="M14.800 9.500c-.5-.9-1.500-1.400-2.800-1.400-1.600 0-2.800.7-2.800 1.900 0 2.700 5.700 1.300 5.700 4 0 1.200-1.300 1.900-2.900 1.900-1.400 0-2.500-.5-3-1.500M12 6.600v1.500M12 15.900v1.500"/>', chat: '<path d="M4.500 7A2.500 2.500 0 0 1 7 4.500h10A2.500 2.500 0 0 1 19.500 7v6.500A2.500 2.500 0 0 1 17 16h-5.500l-4 3.500V16H7a2.500 2.500 0 0 1-2.500-2.500V7Z"/><path d="M8.500 9h7M8.500 12h4.500"/>', video: '<rect x="3.500" y="6.500" width="11.500" height="11" rx="2.500"/><path d="m15 11 5.500-3.200v8.400L15 13"/>',
  mundo: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.300 2.300 3.300 5 3.300 8s-1 5.700-3.300 8c-2.300-2.300-3.300-5-3.300-8s1-5.700 3.300-8Z"/>', pessoa: '<circle cx="12" cy="8.300" r="3.600"/><path d="M5 19.500c.5-3.600 3.300-5.500 7-5.500s6.500 1.900 7 5.500"/>', predio: '<path d="M5.500 19.500v-13A2 2 0 0 1 7.500 4.500h5a2 2 0 0 1 2 2v13M14.500 10h2a2 2 0 0 1 2 2v7.500M4 19.500h16M8.500 8.500h3M8.500 12h3M8.500 15.500h3"/>', alerta: '<path d="M12 5 4 18.800h16L12 5ZM12 10.500v3.600M12 16.500v.1"/>', trofeu: '<path d="M8 4.500h8v5a4 4 0 0 1-8 0v-5ZM8 6H5c0 2.800 1 4 3.200 4.300M16 6h3c0 2.800-1 4-3.200 4.300M12 13.500v3.500M8.500 19.500h7M10 17h4v2.500h-4z"/>', estrela: '<path d="m12 4.500 2.300 4.700 5.200.7-3.800 3.600.9 5.100-4.600-2.500-4.600 2.500.9-5.100-3.800-3.600 5.200-.7L12 4.500Z"/>',
  robo: '<rect x="5" y="8" width="14" height="11" rx="3.5"/><path d="M12 4.500V8M9.500 12.800v1.400M14.500 12.800v1.400M3 12.500v3M21 12.500v3"/>', duvida: '<circle cx="12" cy="12" r="8"/><path d="M9.700 9.800a2.400 2.400 0 1 1 3.400 2.200c-.8.400-1.100.9-1.100 1.700M12 16.300v.1"/>',
  celular: '<rect x="7" y="3.500" width="10" height="17" rx="2.500"/><path d="M11 17.500h2"/>', sino: '<path d="M6.500 16V11a5.500 5.500 0 0 1 11 0v5l1.500 1.500H5L6.500 16ZM10 19.800h4"/>', mira: '<path d="M4.500 9V6.500a2 2 0 0 1 2-2H9M15 4.500h2.500a2 2 0 0 1 2 2V9M19.500 15v2.500a2 2 0 0 1-2 2H15M9 19.500H6.500a2 2 0 0 1-2-2V15"/><circle cx="12" cy="12" r="2.800"/>', toque: '<path d="m9 9 10 3.800-4.300 1.900L12.800 19 9 9ZM5.500 9.500H4M9.500 5.500V4M6.300 6.300 5.200 5.200"/>', barras: '<path d="M4 7h11M4 12h16M4 17h7"/>', sobe: '<path d="m4 16.500 5-5 3.500 3.500 7-7.500M15 7h4.500v4.500"/>', mapa: '<path d="M12 20s6-5.400 6-10a6 6 0 0 0-12 0c0 4.600 6 10 6 10Z"/><circle cx="12" cy="10" r="2.200"/>', texto: '<path d="M5 7V5.500h14V7M12 5.500v13M9.500 18.500h5"/>', corre: '<path d="m8 7-4.500 5L8 17M16 7l4.500 5-4.500 5"/>',
};
export const ic = (k) => _b(`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`);
export const LOGO = _b('<svg class="logo" viewBox="0 0 214 62" preserveAspectRatio="xMinYMid slice" role="img" aria-label="PSAI"><defs><linearGradient id="marca" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#1fa8e8"/><stop offset=".5" stop-color="#2f5bff"/><stop offset="1" stop-color="#7a45f0"/></linearGradient></defs><rect class="l1" y="41" width="16.5" height="20" rx="3.8"/><rect class="l2" x="20" y="28" width="16.5" height="33" rx="3.8"/><rect class="l3" x="40" y="14.5" width="16.5" height="46.5" rx="3.8"/><circle class="l3 lb" cx="48.3" cy="5.8" r="5.7"/><text x="70" y="58.5">PSAI</text></svg>');

// Título e, embaixo, a pergunta que a tela responde.
// Toda tela tem, à direita do título, o botão que lê os dados de novo na hora.
export const atualiza = (rot = 'Atualizar') => html`<button type="button" class="bt2 bt-at" data-acao="atualizar" title="Ler os dados de novo agora">${ic('gira')}<span>${rot}</span></button>`;
export const cabeca = (titulo, explica, dir) => html`<header class="cab"><div><h1>${titulo}</h1><p class="sobre">${explica}</p></div><div class="cab-d">${dir || ''}${atualiza()}</div></header>`;
export const abas = (lista, ativa, rotulo) => html`<nav class="abas" aria-label="${rotulo}">${lista.map(([k, t, u]) => html`<a href="${u}" ${k === ativa ? _b('aria-current="page"') : ''}>${t}</a>`)}</nav>`;
export const segmento = (lista, ativa, rotulo) => html`<nav class="seg" aria-label="${rotulo}">${lista.map(([k, t, u, i]) => html`<a href="${u}" ${k === ativa ? _b('aria-current="page"') : ''}>${ic(i)}${t}</a>`)}</nav>`;

// Variação contra o período anterior de mesmo tamanho; só aparece quando havia dado antes.
export function delta(a, b, { inverso, pontos } = {}) {
  if (a == null || b == null || (!pontos && !b)) return null;
  const v = pontos ? a - b : ((a - b) / b) * 100; if (Math.abs(v) < 0.5) return html`<span class="delta" data-tom="neutro">Igual ao período anterior</span>`;
  return html`<span class="delta" data-tom="${(v > 0) !== !!inverso ? 'bom' : 'ruim'}">${v > 0 ? '↑' : '↓'} ${n(Math.abs(v))}${pontos ? (Math.round(Math.abs(v)) === 1 ? ' ponto' : ' pontos') : '%'} a ${v > 0 ? 'mais' : 'menos'} que antes</span>`;
}
// Ícone em quadradinho com fundo da mesma cor. O tom segue os mesmos nomes dos selos.
export const tic = (k, tom = 'azul') => html`<span class="tic" data-tom="${tom}">${ic(k)}</span>`;
// Cada número ganha o ícone do assunto pelo próprio nome, para o mesmo assunto ter a mesma cara em todas as telas.
const ASSUNTO = [[/falha|recusad|perdid|cancelad|fora do perfil|parou/i, 'x', 'ruim'], [/custo|gasto|fatur|investi/i, 'cifra', 'violeta'], [/venda/i, 'trofeu', 'bom'], [/whatsapp|respond|convers/i, 'chat', 'ciano'], [/tempo|último|leva|anteced|programad/i, 'relogio', 'alerta'], [/diagn|reuni|próxim|agend/i, 'cal', 'violeta'], [/confirm|compare|conclu|realizad|entreg|ligada/i, 'ok', 'bom'], [/quente/i, 'raio', 'alerta'], [/esperando|sem contato/i, 'sino', 'alerta'], [/campanha|anúncio/i, 'camp', 'azul'], [/abriram|visita/i, 'olho', 'azul'], [/começ/i, 'form', 'ciano'], [/lead|contatad|alcan/i, 'crm', 'azul'], [/execu/i, 'gira', 'ciano'], [/meta/i, 'alvo', 'azul']];
export const assunto = (r) => { const a = ASSUNTO.find(([e]) => e.test(r)); return a ? [a[1], a[2]] : ['graf', 'azul']; };
export const kpis = (l) => html`<section class="kpis" aria-label="Números do período">${l.filter(Boolean).map((k) => { const [i, tom] = k.i ? [k.i, k.tom || 'azul'] : assunto(k.r), c = html`<span class="kpi-r">${tic(i, tom)}${k.r}</span><strong class="kpi-v">${k.v}</strong>${k.d || ''}<span class="kpi-s">${typeof k.s === 'string' ? maiuscula(k.s) : k.s}</span>${k.linha ? faisca(k.linha) : ''}`; return k.u ? html`<a class="kpi" href="${k.u}">${c}</a>` : html`<div class="kpi">${c}</div>`; })}</section>`;
function faisca(v) {
  const m = Math.max(...v, 1); if (v.length < 3 || !v.some(Boolean)) return '';
  const p = v.map((y, i) => `${((i / (v.length - 1)) * 100).toFixed(1)} ${(28 - (y / m) * 25).toFixed(1)}`);
  return html`<svg class="faisca" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 L${_b(p.join(' L'))} L100 30Z"/><path d="M${_b(p.join(' L'))}"/></svg>`;
}
// Números menores dentro de um cartão: ícone, rótulo, número e uma linha curta. [{r, v, s, i, tom}]
export const numeros = (l) => html`<div class="nums">${l.filter(Boolean).map((k) => { const a = assunto(k.r); return html`<div class="num-b">${tic(k.i || a[0], k.tom || a[1])}<div><span>${k.r}</span><strong>${k.v}</strong>${k.s ? html`<small>${k.s}</small>` : ''}</div></div>`; })}</div>`;
export const cartao = (titulo, corpo, { sub, classe = '', nota } = {}) => html`<section class="card ${classe}"><div class="card-h"><h2>${titulo}</h2>${sub ? html`<span class="sub">${typeof sub === 'string' ? maiuscula(sub) : sub}</span>` : ''}</div>${corpo}${nota ? html`<p class="nota">${nota}</p>` : ''}</section>`;
// Lista de endereços com copiar e abrir. O WhatsApp não mostra o endereço, só os botões.
// Fatos de um lead ou de uma peça: ícone, nome do dado e o valor. [[rótulo, valor, ícone, cor]]. O que está vazio não aparece.
export const fatos = (l, classe = '') => { const v = l.filter((x) => x && x[1] != null && x[1] !== ''); return v.length ? html`<dl class="fatos ${classe}">${v.map(([k, x, i, tom]) => html`<div>${tic(i || assunto(k)[0], tom || (i ? 'neutro' : assunto(k)[1]))}<dt>${k}</dt><dd>${x}</dd></div>`)}</dl>` : ''; };
export const elos = (l) => html`<ul class="elos">${l.map((x) => { const u = link(x.url); return u ? html`<li>${marca(x.nome, u)}<div><b>${x.nome}</b>${x.nota ? html`<small title="${x.nota}">${x.nota}</small>` : ''}${x.oculta_url ? '' : html`<code>${x.url.replace(/^https?:\/\/(www\.)?/, '')}</code>`}</div><span><button type="button" class="bt2" data-acao="copiar" data-v="${x.url}" aria-label="Copiar o link ${x.nome}">${ic('copia')}Copiar</button><a class="ico-bt" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${x.nome}" title="Abrir">${ic('fora')}</a></span></li>` : ''; })}</ul>`;
// Detalhes fechados: cada linha mostra o título e um resumo; o conteúdo abre no lugar. itens: [id, título, resumo, corpo, ícone]
const DOBRA = { origem: 'canal', origens: 'canal', chegada: 'canal', hora: 'relogio', horas: 'relogio', dias: 'graf', evolucao: 'graf', dia: 'graf', msgs: 'chat', tipo: 'crm', tipos: 'crm', ja: 'ok', textos: 'texto', ocorr: 'gira', feito: 'graf', feitas: 'ok', pausadas: 'relogio', links: 'elo', fontes: 'canal', sdrs: 'pessoa', respostas: 'form', meses: 'cal', parou: 'sair', mais: 'graf', perdas: 'x', perfil: 'canal' };
export const dobras = (itens, { titulo = 'Ver mais detalhes', aberta } = {}) => { const l = itens.filter(Boolean); return l.length ? html`<section class="dobras"><h2>${titulo}</h2>${l.map(([id, t, r, c, i]) => { const k = `${est.tela}-${est.aba}-${id}`; return html`<details data-dobra="${k}" ${est.abertos?.[k] ?? aberta === id ? _b('open') : ''}><summary>${tic(i || DOBRA[id] || 'lista', 'neutro')}<b>${t}</b><span>${typeof r === 'string' ? maiuscula(r) : r || ''}</span>${ic('seta')}</summary><div class="dobra-c">${c}</div></details>`; })}</section>` : ''; };
// Explicação ou tabela que só aparece ao clicar, dentro do próprio cartão.
export const mais = (id, titulo, corpo, i = 'olho') => { const k = `${est.tela}-${est.aba}-${id}`; return html`<details class="mais" data-dobra="${k}" ${est.abertos?.[k] ? _b('open') : ''}><summary>${ic(i)}<span>${titulo}</span>${ic('seta')}</summary><div class="mais-c">${corpo}</div></details>`; };
export const pontos = (l) => html`<ul class="pontos">${l.filter(Boolean).map((t) => html`<li>${t}</li>`)}</ul>`;
// Barra repartida: um pedaço por cor, na proporção do total.
export const fatias = (l, max) => html`<span class="fatias" data-dica="${l.map((x) => `${x.t}: ${n(x.v)}`).join(' · ')}">${l.map((x) => (x.v ? html`<i style="width:${(x.v / Math.max(max, 1)) * 100}%;background:var(--${x.cor})"></i>` : ''))}</span>`;
export const legenda = (l) => html`<div class="leg">${l.map((s) => html`<span><i style="background:var(--${s.cor})"></i>${s.t}</span>`)}</div>`;
export const vazio = (t, s, i = 'mira') => html`<div class="vazio">${tic(i, 'neutro')}<b>${typeof t === 'string' ? t.replace(/\.$/, '') : t}</b>${s ? html`<p>${s}</p>` : ''}</div>`;

export function funil(passos) {
  const m = Math.max(passos[0]?.v || 0, 1);
  return html`<ol class="funil">${passos.map((p, i) => html`<li><div class="funil-t"><span>${p.t}</span><b>${n(p.v)}</b>${i && passos[i - 1].v ? html`<em>${pt(pct(p.v, passos[i - 1].v))} ${p.s || 'do passo anterior'}</em>` : ''}</div><div class="trilho"><i style="width:${(p.v / m) * 100}%;opacity:${0.42 + 0.58 * ((i + 1) / passos.length)}"></i></div></li>`)}</ol>`;
}
// pre: o que vai antes do nome (logo, rosto ou ícone), a partir do próprio nome.
export function barras(l, { total, cor, acao, pre, vazioT = 'Sem dados no período.' } = {}) {
  if (!l.length) return vazio(vazioT);
  const m = Math.max(...l.map((x) => x[1]), 1), t = total ?? l.reduce((a, x) => a + x[1], 0);
  return html`<ul class="barras">${l.map(([k, v]) => { const rot = k === 'Sem SDR' ? 'Sem responsável' : k, c = html`<span class="b-t">${pre ? pre(k) : acao === 'sdr' ? (rot === k ? rosto(k) : bola(null)) : ''}${rot}</span><span class="trilho"><i style="width:${(v / m) * 100}%${cor ? `;background:var(--${cor})` : ''}"></i></span><b>${n(v)}</b><em>${pt(pct(v, t))}</em>`; return acao ? html`<li><button type="button" data-acao="filtrar" data-f="${acao}" data-v="${k}" title="Filtrar por ${rot}">${c}</button></li>` : html`<li>${c}</li>`; })}</ul>`;
}
export function colunas(dias, series) {
  const tot = dias.map((_, i) => series.reduce((a, s) => a + s.v[i], 0)), max = Math.max(...tot, 0);
  if (!max) return vazio('Nenhum registro nesses dias.');
  const passo = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((p) => max / p <= 4) || Math.ceil(max / 4), topo = Math.ceil(max / passo) * passo;
  const salto = Math.ceil(dias.length / 12), marcas = []; for (let y = 0; y <= topo; y += passo) marcas.push(y);
  return html`<div class="leg">${series.map((s) => html`<span><i style="background:var(--${s.cor})"></i>${s.t}</span>`)}</div>
  <div class="cols" role="img" aria-label="${series.map((s) => `${s.t}: ${n(s.v.reduce((a, b) => a + b, 0))}`).join('; ')}"><div class="grade">${marcas.map((y) => html`<span style="bottom:${(y / topo) * 100}%"><em>${n(y)}</em></span>`)}</div>
  <div class="pilhas">${dias.map((d, i) => html`<div class="pilha" data-dica="${dm(d)} · ${series.map((s) => `${s.t}: ${n(s.v[i])}`).join(' · ')}"><div>${series.map((s) => (s.v[i] ? html`<i style="height:${(s.v[i] / topo) * 100}%;background:var(--${s.cor})"></i>` : ''))}</div><span${i % (salto * 2) ? _b(' class="par"') : ''}>${i % salto === 0 ? dm(d) : ''}</span></div>`)}</div></div>`;
}
const DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export function calor(pontos) {
  const g = new Map(); let m = 0;
  for (const [d, h] of pontos) { const k = `${semana(d)}-${Math.floor(h / 3)}`; const v = (g.get(k) || 0) + 1; g.set(k, v); m = Math.max(m, v); }
  if (!m) return vazio('Nenhum registro nesses dias.');
  return html`<div class="calor"><span></span>${[0, 1, 2, 3, 4, 5, 6, 7].map((h) => html`<small>${String(h * 3).padStart(2, '0')}h</small>`)}${[1, 2, 3, 4, 5, 6, 0].map((d) => html`<small>${DS[d]}</small>${[0, 1, 2, 3, 4, 5, 6, 7].map((h) => { const v = g.get(`${d}-${h}`) || 0; return html`<i style="--f:${v / m}" data-dica="${DS[d]}, ${h * 3}h às ${h * 3 + 3}h: ${n(v)}" ${v ? '' : _b('data-zero')}>${v || ''}</i>`; })}`)}</div>`;
}
const CORES = ['s1', 's2', 's3', 's4', 's5', 's6'];
export function rosca(l) {
  const t = l.reduce((a, x) => a + x[1], 0); if (!t) return vazio('Sem dados no período.');
  let ac = 0; const r = 15.9155;
  return html`<div class="rosca"><svg viewBox="0 0 42 42" role="img" aria-label="${l.map(([k, v]) => `${k}: ${v}`).join('; ')}">${l.map(([, v], i) => { const p = (v / t) * 100; const s = _b(`<circle cx="21" cy="21" r="${r}" style="stroke:var(--${CORES[i % 6]})" stroke-dasharray="${Math.max(p - (l.length > 1 ? 0.8 : 0), 0.2)} 100" stroke-dashoffset="${-ac}"/>`); ac += p; return s; })}<text x="21" y="22.8">${n(t)}</text></svg><ul>${l.map(([k, v], i) => html`<li><i style="background:var(--${CORES[i % 6]})"></i><span>${k}</span><b>${n(v)}</b><em>${pt(pct(v, t))}</em></li>`)}</ul></div>`;
}

const TOM = { concluiu: 'bom', Concluiu: 'bom', parcial: 'alerta', fora: 'neutro', abandonou: 'ruim', abriu: 'neutro', agora: 'azul', quente: 'ruim', morno: 'alerta', frio: 'azul', marcada: 'bom', realizada: 'azul', ligada: 'bom', agendada: 'azul', falhou: 'ruim', concluida: 'neutro', pausada: 'alerta', cancelada: 'neutro', faltou: 'ruim', 'Sem contato': 'neutro', 'Contato feito': 'azul', 'Em conversa': 'ciano', 'Diagnóstico agendado': 'violeta', 'Diagnóstico feito': 'violeta', Proposta: 'alerta', Venda: 'bom', Perdido: 'ruim' };
export const selo = (t, k = t) => (t ? html`<span class="selo" data-tom="${TOM[k] || 'neutro'}">${t}</span>` : TRACO);
// Endereços da empresa: abrem em outra aba; o Instagram aceita só o nome ou o link inteiro.
export const site = (u, t) => { const h = link(u); return h ? html`<a href="${h}" target="_blank" rel="noopener noreferrer">${t || h.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 48)}${ic('fora')}</a>` : u || null; };
export const insta = (u) => { if (!u) return null; const m = /^@?([\w.]{2,30})$/.exec(u.trim()); return m ? site(`https://instagram.com/${m[1]}`, '@' + m[1]) : site(u); };
export const enderecos = (l) => (l?.site || l?.instagram ? html`<span class="ag-e">${site(l.site) || ''}${insta(l.instagram) || ''}</span>` : '');
export const enderecosTxt = (l) => [l?.site?.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''), l?.instagram && (/^[\w.]{2,30}$/.test(l.instagram) ? '@' + l.instagram : l.instagram)].filter(Boolean).join(' · ');
// Lembretes de uma reunião marcada, em passos: bolinha cheia já saiu, vazada ainda vai sair, riscada não sai.
const SIT = { enviado: 'foi', programado: 'vai' };
export const passos = (r) => { const l = r.lembretes || [], sem = !l.some((a) => a.lembra); return !l.length ? html`<p class="passos-0">${ic('relogio')}Sem lembrete automático</p>` : html`<ol class="passos">${l.map((a) => html`<li data-s="${SIT[a.sit] || 'nao'}"><b>${a.t.replace('Aviso de reunião marcada', 'Aviso de marcação').replace(/^(\d+) h antes$/, 'Lembrete $1 h antes')}</b><span>${maiuscula(a.sit)}${a.motivo ? `, ${a.motivo}` : a.em ? html` <em>${quando(a.em)}</em>` : ''}</span></li>`)}${sem ? html`<li data-s="sem"><b>Lembretes</b><span>Sem lembrete automático</span></li>` : ''}</ol>`; };
// Folhinha com o dia. Hoje e amanhã aparecem pelo nome.
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const folhinha = (d) => { const f = difDias(hoje(), d); return html`<span class="folha" ${f === 0 ? _b('data-hoje') : ''}><small>${f === 0 ? 'hoje' : f === 1 ? 'amanhã' : DS[semana(d)].toLowerCase()}</small><b>${d.slice(8, 10)}</b><small>${MES[Number(d.slice(5, 7)) - 1]}</small></span>`; };
// Iniciais com cor fixa por nome: ajuda a achar a mesma empresa de uma tela para outra.
export const iniciais = (nome) => { const p = String(nome || '').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter((x) => x.length > 2 || /^\d+$/.test(x)); return ((p[0]?.[0] || String(nome || '?')[0] || '?') + (p[1]?.[0] || '')).toUpperCase(); };
export const bola = (nome) => { let h = 0; for (const c of String(nome || '')) h = (h * 31 + c.charCodeAt(0)) % 9973; return nome ? html`<span class="bola" data-c="${h % 6}" aria-hidden="true">${iniciais(nome)}</span>` : html`<span class="bola" data-c="n" aria-hidden="true">${ic('pessoa')}</span>`; };
export const nomeado = (nome, sub, vazioT = 'Sem identificação') => html`<span class="nomeado">${bola(nome)}<span>${nome ? html`<b>${nome}</b>` : html`<i class="fraco">${vazioT}</i>`}${sub ? html`<small>${sub}</small>` : ''}</span></span>`;
// Quem cuida do lead: rosto e nome. Sem ninguém, diz isso em cinza.
export const cuida = (nome) => (nome && nome !== 'Sem SDR' ? html`<span class="cuida">${rosto(nome)}<span>${nome}</span></span>` : html`<span class="cuida ninguem"><span class="bola" data-c="n" aria-hidden="true">${ic('pessoa')}</span><span>Sem responsável</span></span>`);
export const diaPorNome = (d) => { const k = difDias(hoje(), d); return k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : `${['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][semana(d)]}, ${dm(d)}`; };
// Próximas reuniões: a mesma ficha no Início e no Resumo do CRM.
export const proximas = (l, max, curto) => (l.length ? html`<ul class="reus${curto ? ' curtas' : ''}">${l.slice(0, max).map((r) => html`<li><button type="button" class="reu-b" data-acao="abrir" data-tipo="lead" data-id="${r.lead?.id ?? ''}" ${r.lead ? '' : _b('disabled')}>${folhinha(r.diaInicio)}<span class="reu-t"><b>${r.nome}</b><small>${[`${diaPorNome(r.diaInicio)} às ${hora(r.inicio)}`, r.pessoa !== r.nome && r.pessoa].filter(Boolean).join(' · ')}</small>${curto ? cuida(r.nomeSdr) : ''}</span>${r.confirmada ? selo('Confirmada', 'Concluiu') : selo('Sem confirmação', 'parcial')}${curto ? '' : html`<span class="reu-q">${cuida(r.nomeSdr)}${enderecosTxt(r.lead) ? html`<small>${enderecosTxt(r.lead)}</small>` : ''}</span>${passos(r)}`}</button></li>`)}</ul>` : vazio('Nenhuma reunião marcada.', 'Quando um lead escolher um horário, a reunião aparece aqui.', 'cal'));
// Nota de 0 a 100 em anel.
export const anel = (v, tom = 'azul') => (v == null ? html`<span class="fraco">${TRACO}</span>` : html`<span class="anel" data-tom="${tom}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.500"/>${v > 0 ? html`<circle cx="18" cy="18" r="15.500" pathLength="100" stroke-dasharray="${Math.min(100, v)} 100"/>` : ''}</svg><b>${n(v)}</b></span>`);
// Nome de peça vem com traço baixo do sistema de anúncios: na tela vira texto comum.
const ACENTO = { estatico: 'estático', video: 'vídeo', videos: 'vídeos', diagnostico: 'diagnóstico', automacao: 'automação', reuniao: 'reunião', orcamento: 'orçamento', relatorio: 'relatório', relatorios: 'relatórios' };
export const bonito = (t) => maiuscula(String(t ?? '').replace(/[_-]+/g, ' ').trim().replace(/[a-z]+/gi, (p) => ACENTO[p] || p));
export const tomDe = (k) => TOM[k] || 'neutro';

// Tabela com ordem por coluna e páginas. colunas: {k, t, v: valor para ordenar, c: célula, num, larga}
// extra: coluna de detalhe, escondida até a pessoa pedir.
// vai: endereço para onde a linha leva ao clicar (em vez de abrir uma ficha).
const ORDEM = new Intl.Collator('pt-BR', { numeric: true }); // um só para a tabela toda: criar a cada comparação travava a troca de tela
export function tabelaH(id, todas, linhas, est, { abre, vai, por = 25, total, vazioT } = {}) {
  const extras = todas.filter((c) => c.extra).length, cols = est.tudo ? todas : todas.filter((c) => !c.extra);
  const o = cols.find((c) => c.k === est.ord) || cols.find((c) => c.padrao) || cols[0], desc = est.ord ? est.desc : o.padrao !== 'asc';
  const vs = new Map(linhas.map((l) => [l, o.v(l)]));
  const ord = [...linhas].sort((a, b) => { const x = vs.get(a), y = vs.get(b); if (x == null || x === '') return y == null || y === '' ? 0 : 1; if (y == null || y === '') return -1; const r = typeof x === 'string' ? ORDEM.compare(x, y) : x - y; return desc ? -r : r; });
  const pags = Math.max(1, Math.ceil(ord.length / por)), p = Math.min(est.pag || 0, pags - 1), vis = ord.slice(p * por, p * por + por);
  if (!linhas.length) return vazio(vazioT || 'Nada encontrado com esses filtros.', 'Tente tirar um filtro ou aumentar o período.');
  // Coluna com `b`: barrinha embaixo do número, na proporção da maior linha.
  const maior = new Map(cols.filter((c) => c.b).map((c) => [c, Math.max(...linhas.map((l) => Number(c.v(l)) || 0))]));
  const barra = (c, l) => { const m = maior.get(c), v = m > 0 ? (Number(c.v(l)) || 0) / m : 0; return m > 0 ? html`<span class="tb" data-tom="${c.b}"><i style="transform:scaleX(${v.toFixed(3)})"></i></span>` : ''; };
  return html`<div class="rola" tabindex="0" role="region" aria-label="Tabela"><table class="tab" data-tab="${id}"><thead><tr>${cols.map((c) => html`<th class="${c.num ? 'num' : ''}" ${c === o ? _b(`aria-sort="${desc ? 'descending' : 'ascending'}"`) : ''}><button type="button" data-acao="ordenar" data-tab="${id}" data-k="${c.k}">${c.t}</button></th>`)}</tr></thead>
  <tbody>${vis.map((l) => { const a = abre?.(l), h = !a && vai?.(l); return html`<tr ${a ? _b(`tabindex="0" data-acao="abrir" data-tipo="${a[0]}" data-id="${Number.isFinite(a[1]) ? a[1] : String(a[1]).replace(/[^\w-]/g, '')}"`) : h ? html`tabindex="0" data-acao="ir" data-href="${h}" title="Ver a visão geral de ${l.nome ?? ''}"` : ''}>${cols.map((c) => html`<td class="${c.num ? 'num' : ''} ${c.larga ? 'larga' : ''}">${c.c ? c.c(l) : (c.v(l) ?? TRACO)}${c.b ? barra(c, l) : ''}</td>`)}</tr>`; })}</tbody>${total ? html`<tfoot><tr>${cols.map((c, i) => html`<td class="${c.num ? 'num' : ''}">${i ? (c.c ? c.c(total) : c.v(total)) : 'Total'}</td>`)}</tr></tfoot>` : ''}</table></div>
  ${extras ? html`<button type="button" class="bt2 m-col" data-acao="colunas" data-tab="${id}" aria-expanded="${!!est.tudo}">${est.tudo ? 'Mostrar só o essencial' : `Ver mais ${extras} colunas`}</button>` : ''}
  ${pags > 1 ? html`<div class="pags"><span>${n(p * por + 1)} a ${n(Math.min(ord.length, p * por + por))} de ${n(ord.length)}</span><button type="button" class="bt2" data-acao="pagina" data-tab="${id}" data-p="${p - 1}" ${p ? '' : _b('disabled')}>Anterior</button><button type="button" class="bt2" data-acao="pagina" data-tab="${id}" data-p="${p + 1}" ${p < pags - 1 ? '' : _b('disabled')}>Próxima</button></div>` : ''}`;
}

export const combina = (x, q) => { if (!q) return true; const dg = q.replace(/\D/g, ''); return semAcento(q).split(/\s+/).filter(Boolean).every((p) => x.busca.includes(p)) || (dg.length >= 4 && /^[\d\s()+.-]+$/.test(q) && x.digitos.includes(dg)); };
export const opcoes = (l, f, ordem) => { const c = conta(l, f.v); return ordem ? c.sort((a, b) => { const x = ordem.indexOf(a[0]), y = ordem.indexOf(b[0]); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }) : c; };
