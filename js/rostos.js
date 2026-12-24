// O rosto dos agentes, os mesmos da Central de clientes: cada um com a sua forma, cor, olhar e detalhe.
// O nome do agente não vai escrito aqui: a chave é o nome embaralhado por chave(). Agente novo sem linha própria ganha um rosto fixo, tirado do nome.
import { html, bruto, semAcento, $$ } from './util.js';
import { ic } from './pecas.js';
import { parado } from './movimento.js';

const limpa = (t) => semAcento(t).replace(/[^a-z0-9]+/g, ' ').trim();
export const chave = (t) => { let h = 5381; for (const c of limpa(t)) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
/** O nome inteiro e depois os pedaços dele, do maior para o menor: "Direct do Instagram" acaba achando "instagram". */
export const pedacos = (t) => { const p = limpa(t).split(' ').filter(Boolean).slice(0, 12), l = []; for (let q = p.length; q; q--) for (let i = 0; i + q <= p.length; i++) l.push(p.slice(i, i + q).join(' ')); return l; };

const ROSTOS = {
  '4eftit': ['esfera', '#2f5bff', '#9db8ff', 'oval', 'bone'], 'ojmmjr': ['seixo', '#ff7a66', '#ffc2b3', 'ponto', 'topete'],
  'x2iubm': ['quadro', '#8b5cf6', '#d3c1ff', 'oculos', 'topete'], '7tlfds': ['pilula', '#ec4899', '#ffc0de', 'oval', 'fone'],
  '1wamxyl': ['esfera', '#f59e0b', '#ffe0a3', 'ponto', 'antena'], '4eco26': ['seixo', '#10b981', '#a7ecd0', 'oculos', 'antena'],
  'ykdqdj': ['esfera', '#fb7185', '#ffd0d8', 'oval', 'fone'], 'n6n8tk': ['quadro', '#0ea5e9', '#b3e3fb', 'ponto', 'fone'],
  'goahlf': ['pilula', '#14b8a6', '#b0ece4', 'ponto', 'bone'], 'kwmrtl': ['seixo', '#64748b', '#cbd5e1', 'oval', 'bone'],
  '12rpm4w': ['quadro', '#6366f1', '#c7c9ff', 'oculos', null], '1mh1tqb': ['esfera', '#334155', '#94a3b8', 'oculos', 'fone'],
  '4je4el': ['pilula', '#22c55e', '#bdf3cf', 'ponto', 'antena'], '1isyoc9': ['quadro', '#a16207', '#f1d9a0', 'oval', 'orelhas'],
  '1xvp8ah': ['seixo', '#d946ef', '#f5c4fb', 'oculos', 'orelhas'],
};
const CORES = [['#ff6b57', '#ffb8a6'], ['#3f6fff', '#a4bdff'], ['#17b581', '#8cecc9'], ['#7d5cff', '#c9b8ff'], ['#ff9f1a', '#ffd893'], ['#12a5c4', '#8ee5f2'], ['#f4558f', '#ffb3cf'], ['#56607c', '#b3bcd4'], ['#e8692f', '#ffc19c'], ['#35915f', '#9fe0bd'], ['#bb4fd0', '#efb7f7'], ['#2f67a6', '#98c4ef']];
const FORMAS = ['esfera', 'quadro', 'seixo', 'pilula'], OLHOS = ['oval', 'ponto', 'oculos'], ENFEITES = ['antena', 'fone', 'orelhas', 'topete', 'bone', null];
// Meia largura, meia altura, centro e o quanto a forma é "quadrada" (2 = elipse).
const MEDIDAS = { esfera: [25, 23.4, 40, 2.35], quadro: [25.4, 22.4, 40.5, 3.7], pilula: [22.4, 25.4, 39.5, 2.9], seixo: [28, 21.6, 41.5, 2.6] };
const rgbDe = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hexDe = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const mistura = (a, b, p) => hexDe(rgbDe(a).map((v, i) => v + (rgbDe(b)[i] - v) * p));
/** Contorno macio (superelipse) em quatro curvas. */
const macio = (x, y, a, b, n) => {
  const k = (8 * 2 ** (-1 / n) - 4) / 3, f = (v) => +v.toFixed(2), u = a * k, v = b * k;
  return `M${f(x + a)} ${f(y)}C${f(x + a)} ${f(y + v)} ${f(x + u)} ${f(y + b)} ${f(x)} ${f(y + b)}S${f(x - a)} ${f(y + v)} ${f(x - a)} ${f(y)}S${f(x - u)} ${f(y - b)} ${f(x)} ${f(y - b)}S${f(x + a)} ${f(y - v)} ${f(x + a)} ${f(y)}Z`;
};

const guardados = new Map();
function quem(nome) {
  if (guardados.has(nome)) return guardados.get(nome);
  let f = null; for (const p of pedacos(nome)) if ((f = ROSTOS[chave(p)])) break;
  if (!f) { const s = parseInt(chave(nome), 36), [a, b] = CORES[s % 12]; f = [FORMAS[(s >> 4) % 4], a, b, OLHOS[(s >> 6) % 3], ENFEITES[(s >> 8) % 6]]; }
  const r = { forma: f[0], cor: f[1], cor2: f[2], olhos: f[3], enfeite: f[4] }; guardados.set(nome, r); return r;
}
/** O desenho: casca acetinada, visor de vidro escuro e olhos de luz. */
function desenho(c, id) {
  const { cor, cor2 } = c, dorme = false;
  const [w, h, cy, n] = MEDIDAS[c.forma] || MEDIDAS.esfera, topo = cy - h, X = 36, claro = mistura(cor, cor2, 0.62), fundo = mistura(cor, "#0b1030", 0.42), luz = mistura(cor2, "#ffffff", 0.62);
  const vw = w * 0.775, vh = h * 0.6, vy = cy + h * 0.1, visor = macio(X, vy, vw, vh, 3.1), louca = `url(#${id}p)`, casca = `url(#${id}c)`;
  const lados = (dx, larg, alto, tinta, y = cy + 1) => [-1, 1].map((d) => `<rect x="${(X + d * (w + dx) - larg / 2).toFixed(2)}" y="${(y - alto / 2).toFixed(2)}" width="${larg}" height="${alto}" rx="${larg / 2}" fill="${tinta}"/>`).join("");
  const atras = {
    antena: `<path d="M${X} ${topo + 3}V${topo - 5.5}" stroke="${fundo}" stroke-width="2.8" stroke-linecap="round"/><circle cx="${X}" cy="${topo - 7}" r="6.6" fill="${cor2}" opacity=".32"/><circle class="cr-luz" cx="${X}" cy="${topo - 7}" r="4.1" fill="${luz}"/>`,
    orelhas: [-1, 1].map((d) => { const x = X + d * w * 0.62, y = topo + 1.5; return `<g transform="rotate(${d * 17} ${x} ${y})"><path d="M${x - 8.6} ${y + 9}C${x - 8.4} ${y - 4} ${x - 3.4} ${y - 9.5} ${x} ${y - 9.5}S${x + 8.4} ${y - 4} ${x + 8.6} ${y + 9}Z" fill="${casca}"/><path d="M${x - 4.2} ${y + 8}C${x - 4} ${y - 1} ${x - 2} ${y - 4.6} ${x} ${y - 4.6}S${x + 4} ${y - 1} ${x + 4.2} ${y + 8}Z" fill="${cor2}" opacity=".85"/></g>`; }).join(""),
    topete: `<path d="M${X} ${topo + 3}C${X} ${topo - 3} ${X - 0.4} ${topo - 5} ${X - 0.2} ${topo - 7}" stroke="${fundo}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M${X - 0.2} ${topo - 4.4}C${X - 3.4} ${topo - 12.4} ${X - 10} ${topo - 12.4} ${X - 13.4} ${topo - 10.4}C${X - 11.6} ${topo - 4.8} ${X - 6} ${topo - 1.8} ${X - 0.2} ${topo - 4.4}Z" fill="${claro}"/><path d="M${X - 0.2} ${topo - 5}C${X + 0.6} ${topo - 14} ${X + 7} ${topo - 16.4} ${X + 11.6} ${topo - 15.6}C${X + 11.8} ${topo - 9} ${X + 6} ${topo - 3.4} ${X - 0.2} ${topo - 5}Z" fill="${cor2}"/>`,
    fone: `<path d="M${X - w - 0.6} ${cy}C${X - w - 0.6} ${topo - 9.5} ${X + w + 0.6} ${topo - 9.5} ${X + w + 0.6} ${cy}" fill="none" stroke="${louca}" stroke-width="4.4"/>`,
  }[c.enfeite] || "";
  const pecas = c.enfeite === "fone" ? "" : c.enfeite === "orelhas" ? "" : lados(0.3, 5.6, 13, c.enfeite === "bone" ? louca : fundo);
  const sobre = {
    fone: lados(0.6, 9, 18, louca) + lados(2.6, 3, 9, claro),
    bone: `<g clip-path="url(#${id}k)"><path d="M0 0H72V${cy - h * 0.42}Q${X} ${cy - h * 0.94} 0 ${cy - h * 0.42}Z" fill="${louca}"/><path d="M0 ${cy - h * 0.42}Q${X} ${cy - h * 0.94} 72 ${cy - h * 0.42}" stroke="${fundo}" stroke-width="1.1" fill="none" opacity=".45"/><rect x="${X - 3.1}" y="0" width="6.2" height="${cy - h * 0.68}" fill="${cor}"/></g>`,
  }[c.enfeite] || "";
  const ox = vw * (c.forma === "pilula" ? 0.43 : 0.41), oy = vy - vh * 0.1;
  const olho = (x) => {
    if (dorme) return `<path d="M${(x - 4).toFixed(2)} ${(oy + 0.5).toFixed(2)}q4 3.4 8 0" stroke="${luz}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".75"/>`;
    if (c.olhos === "ponto") return `<circle cx="${x}" cy="${oy}" r="5.6" fill="${cor2}" opacity=".26"/><circle cx="${x}" cy="${oy}" r="3.7" fill="${luz}"/>`;
    if (c.olhos === "oculos") return `<circle cx="${x}" cy="${oy}" r="4.5" fill="none" stroke="${cor2}" stroke-width="5" opacity=".24"/><circle cx="${x}" cy="${oy}" r="4.2" fill="none" stroke="${luz}" stroke-width="2.5"/>`;
    return `<rect x="${x - 4.4}" y="${oy - 6.8}" width="8.8" height="13.6" rx="4.4" fill="${cor2}" opacity=".26"/><rect x="${x - 2.7}" y="${oy - 5}" width="5.4" height="10" rx="2.7" fill="${luz}"/>`;
  };
  const by = vy + vh * 0.5;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -4 76 76"><defs>
<linearGradient id="${id}c" x1=".25" y1="0" x2=".7" y2="1"><stop stop-color="${claro}"/><stop offset=".48" stop-color="${cor}"/><stop offset="1" stop-color="${mistura(cor, "#0b1030", 0.3)}"/></linearGradient>
<linearGradient id="${id}p" x1=".3" y1="0" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#bcc5db"/></linearGradient>
<radialGradient id="${id}b" cx=".34" cy=".1" r=".62"><stop stop-color="#fff" stop-opacity=".72"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}v" x1=".3" y1="0" x2=".6" y2="1"><stop stop-color="${mistura(cor, "#0a0e1e", 0.72)}"/><stop offset=".55" stop-color="#080b17"/><stop offset="1" stop-color="${mistura(cor, "#070a15", 0.82)}"/></linearGradient>
<linearGradient id="${id}r" x1=".2" y1="0" x2=".5" y2=".62"><stop stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${c.enfeite === "bone" ? `<clipPath id="${id}k"><path d="${macio(X, cy, w, h, n)}"/></clipPath>` : ""}</defs>
<g class="cr-cabeca">${atras}${pecas}<path d="${macio(X, cy, w, h, n)}" fill="${casca}"/>${c.enfeite === "bone" ? sobre : ""}<path d="${macio(X, cy, w, h, n)}" fill="url(#${id}b)"/>${c.enfeite === "fone" ? sobre : ""}<path d="${visor}" fill="${fundo}" stroke="${claro}" stroke-opacity=".55" stroke-width="2.4"/><path d="${visor}" fill="url(#${id}v)"/><path d="${macio(X, vy - vh * 0.16, vw * 0.9, vh * 0.74, 3)}" fill="url(#${id}r)"/><g class="cr-olhos" style="transform-origin:36px ${oy.toFixed(2)}px">${olho(+(X - ox).toFixed(2))}${olho(+(X + ox).toFixed(2))}</g><path d="M${X - 3.6} ${by.toFixed(2)}q3.6 ${dorme ? 0.6 : 3.4} 7.2 0" stroke="${luz}" stroke-width="2" fill="none" stroke-linecap="round" opacity="${dorme ? 0.6 : 0.95}"/></g></svg>`;
}
// Desenho pronto por agente: nas listas vai como imagem, que o navegador desenha uma vez só e não pesa ao rolar.
const imagens = new Map();
const imagem = (nome) => { if (!imagens.has(nome)) imagens.set(nome, 'data:image/svg+xml,' + encodeURIComponent(desenho(quem(nome), 'r'))); return imagens.get(nome); };
const doBanco = (nome) => /(banco|base) de dados|^banco$|^sistema/.test(limpa(nome));
let serie = 0;
/** O rosto de quem faz. vivo: desenho dentro da página, que pisca de vez em quando; use só em poucos. */
export function rosto(nome, vivo) {
  if (!nome) return '';
  if (doBanco(nome)) return html`<span class="rosto banco" aria-hidden="true">${ic('banco')}</span>`;
  return vivo ? html`<span class="rosto vivo" aria-hidden="true">${bruto(desenho(quem(nome), 'rv' + ++serie))}</span>` : html`<span class="rosto"><img src="${imagem(nome)}" alt="" width="40" height="40" decoding="async"></span>`;
}
export const corDe = (nome) => (nome && !doBanco(nome) ? quem(nome).cor : '#2f5bff');
export const comRosto = (nome) => (nome ? html`<span class="com-rosto">${rosto(nome)}<span>${nome}</span></span>` : null);

// Um rosto pisca por vez, por um instante: entre uma piscada e outra nada se mexe.
if (typeof document !== 'undefined') setInterval(() => {
  if (document.hidden || parado()) return;
  const l = $$('.rosto.vivo .cr-olhos'), e = l[Math.floor(Math.random() * l.length)];
  e?.animate([{ transform: 'none' }, { transform: 'scaleY(.08)', offset: 0.45 }, { transform: 'none' }], { duration: 230, easing: 'ease-in-out' });
}, 1700);
