// As automações em jeito de agenda, como a tela Rotinas da Central: o dia de hoje no relógio e, depois, cada uma pelo motivo que a faz começar.
import { est, escolha } from './filtros.js';
import { D, AUTO } from './dados.js';
import { html, bruto, pinta, $, n, dia, hoje, hora, semana, difDias, semAcento, plural, conta, maiuscula } from './util.js';
import { ic, selo } from './pecas.js';
import { rosto, corDe } from './rostos.js';

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'], DIAS_T = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], LETRA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'], TODOS = [0, 1, 2, 3, 4, 5, 6];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const minutos = (t) => { const [h, m] = hora(t).split('h').map(Number); return h * 60 + m; };
const horaDe = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
const agora = () => { const d = hoje(); return { data: d, dia: semana(d), min: minutos(Date.now()) }; };

/** Entende o texto "Quando roda" ("Seg a sex, 9h", "a cada 5 minutos", "Quando chega um lead", "Uma vez"). O que não entende continua como texto. */
export function lerQuando(texto, proxima) {
  const q = semAcento(texto).replace(/-feira/g, '').replace(/\b(seg|ter|qua|qui|sex|sab|dom)\b\.?/g, (x) => DIAS.find((d) => d.startsWith(x))).trim();
  const horas = [...new Set([...q.matchAll(/\b(\d{1,2})(?:h|:)(\d{2})?(?![\d/])/g)].map((m) => Number(m[1]) * 60 + Number(m[2] || 0)).filter((m) => m < 1440))].sort((a, b) => a - b);
  if (/^uma vez/.test(q)) return { tipo: 'data', data: dia(proxima), horas: proxima ? [minutos(proxima)] : [], dias: [] };
  if (/^(quando|sempre que|assim que|ao|apos|depois)\b/.test(q)) return { tipo: 'aviso', horas: [], dias: [] };
  const c = /\ba cada (?:(\d+) ?)?(min|h)/.exec(q) || (/de hora em hora/.test(q) && [0, 1, 'h']);
  if (c) { const v = Number(c[1] || 1); return { tipo: 'intervalo', cada: v * (c[2] === 'h' ? 60 : 1), rotulo: `${v} ${c[2]}`, horas: [], dias: [] }; }
  if (/^a cada\b/.test(q)) return { tipo: 'aviso', horas: [], dias: [] };
  const f = /(domingo|segunda|terca|quarta|quinta|sexta|sabado)s? (?:a|ate) (domingo|segunda|terca|quarta|quinta|sexta|sabado)/.exec(q); let dias = [];
  if (f) for (let i = DIAS.indexOf(f[1]), k = 0; k < 7; k++, i = (i + 1) % 7) { dias.push(i); if (DIAS[i] === f[2]) break; }
  else if (/dias? ute?is|dia util/.test(q)) dias = [1, 2, 3, 4, 5];
  else { dias = TODOS.filter((i) => new RegExp(`\\b${DIAS[i]}s?\\b`).test(q)); if (!dias.length && /todo dia(?! \d{1,2}(?!\d|h|:))|todos os dias|diari/.test(q)) dias = TODOS; }
  return horas.length && dias.length ? { tipo: 'horario', horas, dias } : { tipo: 'outro', horas, dias };
}
const lidas = new Map(); // o mesmo texto se repete a cada tela: lê uma vez
const ler = (a) => { const k = `${a.quando}|${a.proxima}`; if (!lidas.has(k)) { if (lidas.size > 3000) lidas.clear(); lidas.set(k, lerQuando(a.quando, a.proxima)); } return lidas.get(k); };

/** Minutos até rodar de novo. Só para o que tem horário ou data. */
function falta(a, t) {
  const l = ler(a); if (l.tipo === 'data') { if (!l.data) return null; const m = difDias(t.data, l.data) * 1440 + l.horas[0] - t.min; return m >= 0 ? m : null; }
  if (l.tipo !== 'horario') return null; let menor = null;
  for (let d = 0; d < 8; d++) if (l.dias.includes((t.dia + d) % 7)) for (const h of l.horas) { const m = d * 1440 + h - t.min; if (m >= 0 && (menor == null || m < menor)) menor = m; }
  return menor;
}
/** Quando roda de novo, em palavras: "Hoje, 17h00", "Quando acontecer". */
export function vem(a) {
  const t = agora(), l = ler(a), m = falta(a, t); if (l.tipo === 'aviso') return 'Quando acontecer'; if (l.tipo === 'intervalo') return 'Sem parar'; if (m == null) return null;
  const c = t.min + m; return `${diaBonito(new Date(Date.parse(`${t.data}T12:00Z`) + Math.floor(c / 1440) * 864e5).toISOString().slice(0, 10), t.data)}, ${horaDe(c % 1440)}`;
}
const emQuanto = (m) => (m < 1 ? 'agora' : m < 60 ? `em ${m} min` : `em ${Math.floor(m / 60)} h${m < 180 && m % 60 ? ` ${m % 60} min` : ''}`);
const diaBonito = (d, h) => { const k = difDias(h, d); return k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : k === -1 ? 'Ontem' : `${maiuscula(DIAS_T[semana(d)].slice(0, 3))}, ${d.slice(8)}/${d.slice(5, 7)}`; };
const viva = (a) => a.sit === 'ligada' || a.sit === 'agendada';

/** Os rostos para filtrar por quem faz. Mexe no mesmo filtro "Quem faz" da tela, que fica no endereço. */
export function rostos() {
  const l = conta(D.autos, (a) => a.responsavel), s = escolha('resp'); if (l.length < 2) return '';
  const bt = (v, t, on) => html`<button type="button" data-acao="filtrar" data-f="resp" data-v="${v}" aria-pressed="${on}">${v ? rosto(v, true) : ''}<span>${t}</span></button>`;
  return html`<div class="rot-quem" role="group" aria-label="Mostrar só o que é de">${bt('', 'Todos', !s.length)}${l.map(([k]) => bt(k, k, s.includes(k)))}</div>`;
}

let naTela = [];
/** O dia de hoje em uma linha de 24 horas, com o rosto de quem trabalha em cada hora. */
export function hojeNoRelogio(l) { naTela = l; return html`<section class="card rot-hoje" id="rot-hoje">${miolo(l)}</section>`; }
function miolo(l) {
  const t = agora(), x = l.flatMap((a) => { const q = ler(a), vale = q.tipo === 'horario' ? a.sit === 'ligada' && q.dias.includes(t.dia) : q.tipo === 'data' && q.data === t.data && (viva(a) || a.sit === 'concluida'); return vale ? q.horas.map((h) => ({ a, h })) : []; }).sort((a, b) => a.h - b.h);
  const seguir = x.filter((i) => i.h >= t.min && viva(i.a));
  const linha = () => html`<div class="rot-dia" style="--agora:${(t.min / 1440).toFixed(4)}" role="img" aria-label="${x.map((i) => `${horaDe(i.h)} ${i.a.nome}`).join('; ')}"><i class="rot-trilho"><i></i></i><div class="rot-horas">${[...Array(24).keys()].map((h) => {
    const v = x.filter((i) => Math.floor(i.h / 60) === h), qs = [...new Set(v.map((i) => i.a.responsavel))], mais = qs.length > 3;
    return html`<div class="rot-h ${(h + 1) * 60 <= t.min ? 'foi' : ''} ${v.length ? 'tem' : ''}" ${v.length ? html`data-dica="${v.map((i) => `${horaDe(i.h)} ${i.a.nome}`).join(' · ')}"` : ''}><span>${mais ? html`<em>+${qs.length - 2}</em>` : ''}${qs.slice(0, mais ? 2 : 3).map((r) => rosto(r))}</span><i></i><small>${h % 3 ? '' : `${h}h`}</small></div>`; })}</div><span class="rot-agora"><b>${horaDe(t.min)}</b></span></div>`;
  return html`<div class="card-h"><h2>Hoje</h2><span class="sub">${x.length ? `${plural(x.length, 'tarefa', 'tarefas')} no relógio, ${seguir.length ? `${n(seguir.length)} pela frente` : 'todas já passaram'}` : 'Nada com hora marcada para hoje'}</span></div>${x.length ? linha() : ''}
  ${seguir.length ? html`<ul class="rot-seguir">${seguir.slice(0, 4).map((i, k) => html`<li class="${k ? '' : 'ja'}"><b>${horaDe(i.h)}</b><span><b>${i.a.nome}</b><small>${i.a.responsavel} · ${emQuanto(i.h - t.min)}</small></span>${rosto(i.a.responsavel)}</li>`)}</ul>` : ''}`;
}
// A hora na linha anda de minuto em minuto, sem mexer no resto da tela.
if (typeof document !== 'undefined') setInterval(() => { const e = !document.hidden && $('#rot-hoje'); if (e) pinta(e, miolo(naTela)); }, 6e4);

const letras = (ds) => html`<span class="rot-sem" role="img" aria-label="${ds.length === 7 ? 'Todos os dias' : ds.map((d) => DIAS_T[d]).join(', ')}">${[1, 2, 3, 4, 5, 6, 0].map((d) => html`<i ${ds.includes(d) ? bruto('class="on"') : ''}>${LETRA[d]}</i>`)}</span>`;
function cartaoDe(a, t, conta) {
  const l = ler(a), m = viva(a) ? falta(a, t) : null, k = `rot-${a.chave}`, dt = l.tipo === 'data' && l.data, frase = a.quando || 'Sem horário anotado';
  const sinal = l.tipo === 'aviso' ? html`<span class="rot-s">${ic('raio')}</span>` : l.tipo === 'intervalo' ? html`<span class="rot-s volta"><b>${l.rotulo}</b></span>` : dt ? html`<span class="rot-s data"><small>${MESES[Number(dt.slice(5, 7)) - 1]}</small><b>${Number(dt.slice(8))}</b></span>` : html`<span class="rot-s">${ic('relogio')}</span>`;
  const meio = l.tipo === 'horario' ? html`<span class="rot-hs">${l.horas.slice(0, 4).map((h) => html`<b>${horaDe(h)}</b>`)}${l.horas.length > 4 ? html`<em>+${l.horas.length - 4}</em>` : ''}${letras(l.dias)}</span>` : html`<small>${dt ? `${diaBonito(dt, t.data)}, ${horaDe(l.horas[0])}` : frase}</small>`;
  return html`<details class="rot-c ${viva(a) ? '' : 'off'}" data-dobra="${k}" style="--cb:${corDe(a.responsavel)}" ${est.abertos?.[k] ? bruto('open') : ''}><summary>${sinal}<span class="rot-n"><b>${a.nome}</b>${meio}</span><span class="rot-q">${rosto(a.responsavel)}<small>${a.responsavel}</small>${m != null && m < 1440 ? html`<em>${emQuanto(m)}</em>` : ''}</span></summary>
  <div class="rot-mais">${a.descricao ? html`<p>${a.descricao}</p>` : ''}<dl><div><dt>Situação</dt><dd>${selo(AUTO[a.sit], a.sit)}</dd></div><div><dt>Quando roda</dt><dd>${frase}</dd></div>${conta(a).map(([r, v]) => html`<div><dt>${r}</dt><dd>${v}</dd></div>`)}</dl></div></details>`;
}
const MAX = 24;
const lista = (l, t, conta) => html`<div class="rot-l">${l.slice(0, MAX).map((a) => cartaoDe(a, t, conta))}</div>${l.length > MAX ? html`<p class="nota">Mostrando ${MAX} de ${n(l.length)}. As outras estão na tabela abaixo.</p>` : ''}`;

/** As automações vivas, pelo motivo. conta(a) devolve os números de cada uma: [[rótulo, valor]]. */
export function porMotivo(l, conta) {
  const t = agora(), vivas = l.filter(viva), de = (...ts) => vivas.filter((a) => ts.includes(ler(a).tipo)), cedo = (a, b) => (falta(a, t) ?? 1e9) - (falta(b, t) ?? 1e9);
  const bloco = (nome, sub, x) => (x.length ? html`<section class="rot-b"><header><h2>${nome}</h2><p>${sub}</p></header>${lista(x, t, conta)}</section>` : '');
  return html`${bloco('Quando algo acontece', 'Um aviso chega e a automação começa na hora.', de('aviso'))}${bloco('Com hora marcada', 'Começa sozinha no dia e no horário.', de('horario', 'outro').sort(cedo))}
  ${bloco('De tempos em tempos', 'Confere sem parar, o dia todo.', de('intervalo').sort((a, b) => ler(a).cada - ler(b).cada))}${bloco('Uma vez só', 'Já está na agenda. Depois de feita, sai daqui.', de('data').sort(cedo))}`;
}
/** O que está parado, para as dobras do fim da tela: [id, título, resumo, corpo]. */
export function paradas(l, conta) {
  const t = agora(), x = l.filter((a) => !viva(a)).sort((a, b) => String(b.ultima || b.proxima || '').localeCompare(String(a.ultima || a.proxima || ''))), p = x.filter((a) => a.sit === 'pausada'), f = x.filter((a) => a.sit !== 'pausada');
  return [p.length && ['pausadas', 'Pausadas', plural(p.length, 'automação', 'automações'), lista(p, t, conta)], f.length && ['feitas', 'Já terminadas', plural(f.length, 'automação', 'automações'), lista(f, t, conta)]];
}
