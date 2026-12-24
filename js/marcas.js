// Logos oficiais dos softwares e das redes. O nome de cada um não vai escrito aqui: a chave é o nome embaralhado por chave().
// Para somar um: salve o SVG em img/marcas/<chave do nome>.svg e ponha a linha abaixo. O número 1 diz que o logo já tem fundo e ocupa o quadro todo.
import { html } from './util.js';
import { ic } from './pecas.js';
import { chave, pedacos } from './rostos.js';

const LOGOS = {
  '1g0ev7b': ['1g0ev7b', 0], '28xz6': ['1g0ev7b', 0], '1o66tmk': ['1o66tmk', 0], '48zj7j': ['1o66tmk', 0], '4azqpb': ['4azqpb', 0], '1o8714c': ['4azqpb', 0],
  'jikszp': ['4azqpb', 0], '1togdvm': ['1togdvm', 0], '3ykqjg': ['1togdvm', 0], 'bfnqhu': ['1togdvm', 0], '1lifa7w': ['1togdvm', 0], 'l77xsd': ['l77xsd', 0],
  'ykmrcg': ['l77xsd', 0], '1rzjsct': ['l77xsd', 0], '1igbrbu': ['1igbrbu', 0], '1wo79ui': ['1igbrbu', 0], '1crxk0a': ['1crxk0a', 0], 'we88y2': ['1crxk0a', 0],
  '1yz8dag': ['1yz8dag', 0], '1s8m42z': ['1s8m42z', 1], '11q82qs': ['11q82qs', 0], 'ykmrpo': ['11q82qs', 0], '1hoz63c': ['11q82qs', 0], 'u6xrtd': ['11q82qs', 0],
  '1o2i82z': ['11q82qs', 0], '1esajnj': ['1esajnj', 0], 'ykmv18': ['ykmv18', 1], 'eqibmm': ['eqibmm', 0], '1nx99y1': ['1nx99y1', 0], '8j23w7': ['8j23w7', 1],
  'z5dgul': ['z5dgul', 0], '1xr6cmx': ['z5dgul', 0], '3hon1': ['z5dgul', 0], '1hyojwz': ['1hyojwz', 1], 'vhh4wi': ['vhh4wi', 0], 'c5ykjg': ['c5ykjg', 1],
  '2jdv88': ['2jdv88', 0], 'h5u0ff': ['h5u0ff', 1], '6z6s17': ['h5u0ff', 1], 'ykqlvl': ['h5u0ff', 1], '1diy8vo': ['1diy8vo', 1], '3774dx': ['1diy8vo', 1],
};
const acha = (t) => { for (const p of pedacos(t)) { const l = LOGOS[chave(p)]; if (l) return l; } return null; };
const doEndereco = (u) => { try { const h = new URL(u).hostname.replace(/^www\./, ''); return /(^|\.)psaisolucoes\.com\.br$/.test(h) ? 'psai' : acha(h.split('.').slice(0, -1).join(' ').replace(/ com$/, '')); } catch { return null; } };
const RESERVA = [[/telefone|ligac/, 'fone'], [/e ?-?mail/, 'carta'], [/busca/, 'busca'], [/site|pagina/, 'mundo'], [/formulario|briefing/, 'form'], [/contratar/, 'form'], [/agenda|calend/, 'cal'], [/painel/, 'painel'], [/funciona|aliment/, 'bussola'], [/video|grava/, 'video'], [/chave|senha/, 'olho']];
const quadro = (l) => html`<span class="marca ${l[1] ? 'cheia' : ''}"><img src="img/marcas/${l[0]}.svg" alt="" width="24" height="24" loading="lazy" decoding="async"></span>`;
/** O quadrinho com o logo. Sem logo conhecido, vai a marca da PSAI (endereço nosso) ou um ícone. */
export function marca(nome, url) {
  const l = acha(nome) || (url ? doEndereco(url) : null);
  if (Array.isArray(l)) return quadro(l);
  if (l === 'psai') return html`<span class="marca cheia"><img src="favicon.svg" alt="" width="24" height="24"></span>`;
  const t = String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return html`<span class="marca sem" aria-hidden="true">${ic(RESERVA.find(([r]) => r.test(t))?.[1] || 'elo')}</span>`;
}
/** Nome com o logo do lado, para as tabelas. */
export const comMarca = (nome, sub) => html`<span class="com-marca">${marca(nome)}<span><b>${nome}</b>${sub ? html`<small class="abaixo">${sub}</small>` : ''}</span></span>`;
