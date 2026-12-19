// Agendamentos: toda reunião de diagnóstico, marcada pelo site ou na conversa.
import { D, REUNIAO } from '../dados.js';
import { html, bruto, n, pct, pt, quando, hora, hoje, dm, semana, somaDias, difDias, conta, mediana, dur, link, csv, plural } from '../util.js';
import { cabeca, segmento, kpis, cartao, barras, tabelaH, selo, vazio, ic, dobras, lembra, enderecos, enderecosTxt } from '../pecas.js';
import { est, aqui, periodo, dentro, passa, comTestes } from '../filtros.js';
import { registrar } from '../acoes.js';

export const facetas = [
  { k: 'estado', t: 'Situação', v: (r) => r.estado, r: (v) => REUNIAO[v] || v, ordem: ['marcada', 'semreg', 'realizada', 'faltou', 'cancelada'] }, { k: 'sdr', t: 'SDR', v: (r) => r.nomeSdr },
  { k: 'chegada', t: 'De onde veio', v: (r) => r.chegada, ordem: ['Campanha', 'Orgânico', 'Prospecção'] }, { k: 'campanha', t: 'Campanha', v: (r) => r.campanha || 'Sem campanha' }, { k: 'como', t: 'Como marcou', v: (r) => r.como },
  { k: 'conf', t: 'Confirmação', v: (r) => r.conf, ordem: ['Lead confirmou', 'Marcou pelo formulário', 'Sem confirmação'] },
  { k: 'trouxe', t: 'Formato do vídeo', v: (r) => r.trouxe },
];
export const busca = 'Buscar lead, empresa, código ou telefone';
const aba = () => (est.aba === 'tabela' ? 'tabela' : 'agenda');
export const base = (per = periodo()) => D.reunioes.filter((r) => (comTestes() || !r.teste) && dentro(per, r.diaInicio));
export const topo = () => cabeca('Agendamentos', 'Quem tem diagnóstico marcado, quando, e o que já aconteceu.');
export const antes = () => segmento([['agenda', 'Agenda', aqui(''), 'cal'], ['tabela', 'Tabela', aqui('tabela'), 'lista']], aba(), 'Jeito de ver');

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const ordem = (l, desc) => [...l].sort((a, b) => ((a.inicio < b.inicio) === !desc ? -1 : 1));
export function corpo(l) {
  if (aba() === 'tabela') return html`<section class="card"><div class="card-h"><h2>${plural(l.length, 'agendamento', 'agendamentos')}</h2><button type="button" class="bt2" data-acao="csv">Baixar planilha</button></div>${tabelaH('reunioes', cols, l, est.tabs?.reunioes || {}, { abre, vazioT: 'Nenhum agendamento com esses filtros.' })}</section>`;
  const c = (g) => l.filter(g).length, e = (k) => c((r) => r.estado === k), prox = ordem(l.filter((r) => r.estado === 'marcada')), falta = ordem(l.filter((r) => r.estado === 'semreg'), true), ja = ordem(l.filter((r) => ['realizada', 'faltou', 'cancelada'].includes(r.estado)), true);
  const feitas = e('realizada'), faltas = e('faltou'), p1 = prox[0], propostos = D.leads.filter((x) => x.status === 'horario_proposto' && !x.reuniao && !x.teste);
  return html`${kpis([
    { r: 'Próximas', v: n(prox.length), s: p1 ? `a primeira é ${rotDia(p1.diaInicio).toLowerCase()}, ${hora(p1.inicio)}` : 'nenhuma marcada' },
    { r: 'Confirmadas', v: n(prox.filter((r) => r.confirmada).length), s: `de ${plural(prox.length, 'próxima', 'próximas')}` }, { r: 'Realizadas', v: n(feitas), s: falta.length ? `${plural(falta.length, 'passou', 'passaram')} sem registro` : 'diagnósticos feitos' },
    { r: 'Comparecimento', v: pt(pct(feitas, feitas + faltas)), s: `${plural(feitas, 'feita', 'feitas')} · ${plural(faltas, 'falta', 'faltas')}` }])}
  <div class="ag"><div class="ag-l">${falta.length ? cartao('Já passaram, falta registrar', lista(falta), { nota: 'O horário passou e ninguém anotou se a reunião aconteceu. Marque aqui: sem isso, o comparecimento sai errado. Errou? O aviso tem Desfazer.' }) : ''}
    ${cartao('Próximas reuniões', prox.length ? lista(prox) : vazio('Nenhuma reunião marcada daqui para a frente.'), { sub: prox.length ? plural(prox.length, 'reunião', 'reuniões') : null })}</div>
    <div class="ag-d">${calendario(base({ de: null, ate: null }).filter((r) => passa(r, facetas)), p1)}${propostos.length ? cartao('Horário proposto', html`<ul class="falas">${propostos.map((x) => html`<li><button type="button" data-acao="abrir" data-tipo="lead" data-id="${x.id}"><span>${x.titulo}</span><small>${x.codigo_lead} · ${x.nomeSdr}</small></button></li>`)}</ul>`, { nota: 'O SDR ofereceu um horário e o lead ainda não fechou. Os filtros não valem aqui.' }) : ''}</div></div>
  ${dobras([ja.length && ['ja', 'Reuniões encerradas', `${n(feitas)} ${feitas === 1 ? 'feita' : 'feitas'}, ${n(faltas)} ${faltas === 1 ? 'falta' : 'faltas'}, ${n(e('cancelada'))} ${e('cancelada') === 1 ? 'cancelada' : 'canceladas'}`, lista(ja)],
    ['origem', 'De onde vieram e quem marcou', `${n(c((r) => r.chegada === 'Campanha'))} de campanha`, html`${kpis([{ r: 'Canceladas', v: n(e('cancelada')), s: `${plural(c((r) => r.vezes_remarcada > 0), 'foi remarcada', 'foram remarcadas')}` },
    { r: 'Vieram de campanha', v: n(c((r) => r.chegada === 'Campanha')), s: `${n(c((r) => r.chegada === 'Orgânico'))} orgânico · ${n(c((r) => r.chegada === 'Prospecção'))} prospecção` }, { r: 'Antecedência', v: dur(mediana(l.map((r) => (r.antecedencia_horas ?? (r.marcada_em ? (new Date(r.inicio) - new Date(r.marcada_em)) / 36e5 : null)) * 60 || null))), s: 'mediana, de marcar até a reunião' }])}<div class="tres">${cartao('De onde vieram', barras(conta(l, (r) => r.chegada), { acao: 'chegada', vazioT: 'Nenhuma reunião.' }), { sub: 'clique para filtrar' })}${cartao('Por SDR', barras(conta(l, (r) => r.nomeSdr), { acao: 'sdr', cor: 's4', vazioT: 'Nenhuma reunião.' }), { sub: 'clique para filtrar' })}${cartao('Como marcaram', barras(conta(l, (r) => r.como), { acao: 'como', cor: 's2', vazioT: 'Nenhuma reunião.' }), { sub: 'clique para filtrar' })}${cartao('Formato do vídeo que trouxe', barras(conta(l, (r) => r.trouxe), { acao: 'trouxe', cor: 's5', vazioT: 'Nenhuma reunião.' }), { sub: 'clique para filtrar' })}</div>`]])}`;
}
function rotDia(d) { const k = difDias(hoje(), d); return k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : k === -1 ? 'Ontem' : `${SEM[semana(d)]}, ${dm(d)}`; }
const abre = (r) => (r.lead ? ['lead', r.lead.id] : null);
function lista(l) {
  let ult = null;
  return html`<ul class="ag-u">${l.map((r) => { const novo = r.diaInicio !== ult; ult = r.diaInicio; const v = r.estado === 'marcada' ? link(r.link_video) : null; return html`${novo ? html`<li class="ag-dia" data-hoje="${r.diaInicio === hoje()}"><b>${rotDia(r.diaInicio)}</b>${/,/.test(rotDia(r.diaInicio)) ? '' : html`<span>${SEM[semana(r.diaInicio)]}, ${dm(r.diaInicio)}</span>`}</li>` : ''}<li class="ag-i" data-tom="${r.estado}"><time>${hora(r.inicio)}${r.duracao_min ? html`<small>${n(r.duracao_min)} min</small>` : ''}</time>
    <button type="button" ${r.lead ? bruto(`data-acao="abrir" data-tipo="lead" data-id="${Number(r.lead.id)}"`) : bruto('disabled')}><b>${r.nome}</b><small>${[r.pessoa !== r.nome && r.pessoa, r.lead?.codigo_lead, r.nomeSdr].filter(Boolean).join(' · ')}</small>
    <span class="ag-s">${r.estado !== 'marcada' ? selo(REUNIAO[r.estado], r.estado === 'semreg' ? 'parcial' : r.estado) : r.confirmada ? selo('Confirmada', 'Concluiu') : selo('Sem confirmação', 'parcial')}<em class="selo">${r.chegada}${r.campanha ? `: ${r.campanha}` : ''}</em>${r.vezes_remarcada ? html`<em class="selo">Remarcada ${plural(r.vezes_remarcada, 'vez', 'vezes')}</em>` : ''}${r.briefing_respondido_em ? html`<em class="selo" data-tom="bom">Briefing respondido</em>` : ''}${r.motivo_cancelamento ? html`<small>${r.motivo_cancelamento}</small>` : ''}</span>${r.estado === 'marcada' ? lembra(r) : ''}</button>${enderecos(r.lead)}
    ${v ? html`<a class="bt2" href="${v}" target="_blank" rel="noopener noreferrer">Abrir vídeo</a>` : r.estado === 'marcada' ? html`<span class="ag-v">Sem link de vídeo</span>` : r.estado === 'semreg' ? registrar(r) : ''}</li>`; })}</ul>`;
}
// A cor do dia segue a reunião mais importante dele, nesta ordem.
const TONS = ['marcada', 'realizada', 'semreg', 'faltou', 'cancelada'];
function calendario(l, p1) {
  const m = /^\d{4}-(0\d|1[0-2])$/.test(est.q.get('m') || '') ? est.q.get('m') : (p1?.diaInicio || hoje()).slice(0, 7), [a, me] = m.split('-').map(Number), prim = `${m}-01`, vaga = (semana(prim) + 6) % 7, tot = new Date(Date.UTC(a, me, 0)).getUTCDate();
  const per = periodo(), outro = (k) => new Date(Date.UTC(a, me - 1 + k, 15)).toISOString().slice(0, 7), g = new Map(); for (const r of l) g.set(r.diaInicio, [...(g.get(r.diaInicio) || []), r]);
  return html`<section class="card cal"><div class="card-h"><h2>${MESES[me - 1]} de ${a}</h2><span class="cal-n"><button type="button" class="ico-bt" data-acao="param" data-k="m" data-v="${outro(-1)}" aria-label="Mês anterior"><span class="vira">${ic('seta')}</span></button><button type="button" class="ico-bt" data-acao="param" data-k="m" data-v="${outro(1)}" aria-label="Próximo mês"><span class="vira d">${ic('seta')}</span></button></span></div>
  <div class="cal-g">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((x) => html`<small>${x}</small>`)}${Array.from({ length: vaga }, () => html`<span></span>`)}${Array.from({ length: tot }, (_, i) => { const d = somaDias(prim, i), rs = ordem(g.get(d) || []); return rs.length ? html`<button type="button" data-tom="${TONS.find((t) => rs.some((r) => r.estado === t)) || 'cancelada'}" data-acao="dia" data-v="${d}" aria-pressed="${per.k === 'livre' && per.de === d && per.ate === d}" data-hoje="${d === hoje()}" data-dica="${rs.map((r) => `${hora(r.inicio)} ${r.nome}`).join(' · ')}" aria-label="${dm(d)}: ${plural(rs.length, 'reunião', 'reuniões')}">${i + 1}<i>${rs.slice(0, 4).map((r) => html`<u data-tom="${r.estado}"></u>`)}</i></button>` : html`<span data-hoje="${d === hoje()}">${i + 1}</span>`; })}</div><ul class="cal-l">${TONS.filter((t, i) => i < 2 || l.some((r) => r.estado === t)).map((t) => html`<li><i data-tom="${t}"></i>${t === 'marcada' ? 'Agendada' : REUNIAO[t]}</li>`)}</ul></section>`;
}
const cols = [
  { k: 'ini', t: 'Reunião', v: (r) => r.inicio, c: (r) => html`<b>${quando(r.inicio)}</b>`, padrao: 'desc' }, { k: 'nome', t: 'Lead', v: (r) => r.nome, larga: 1 }, { k: 'pes', t: 'Contato', extra: 1, v: (r) => r.pessoa, larga: 1 }, { k: 'end', t: 'Site e Instagram', extra: 1, v: (r) => enderecosTxt(r.lead), larga: 1 }, { k: 'est', t: 'Situação', v: (r) => REUNIAO[r.estado], c: (r) => selo(REUNIAO[r.estado], r.estado === 'semreg' ? 'parcial' : r.estado) },
  { k: 'sdr', t: 'SDR', v: (r) => r.nomeSdr }, { k: 'che', t: 'De onde veio', v: (r) => r.chegada }, { k: 'cam', t: 'Campanha', extra: 1, v: (r) => r.campanha, larga: 1 }, { k: 'com', t: 'Como marcou', extra: 1, v: (r) => r.como }, { k: 'con', t: 'Confirmou', v: (r) => r.conf },
  { k: 'tro', t: 'Formato do vídeo', v: (r) => r.trouxe },
  { k: 'bri', t: 'Briefing', extra: 1, v: (r) => (r.briefing_respondido_em ? 'Respondido' : 'Não') }, { k: 'rem', t: 'Remarcações', extra: 1, num: 1, v: (r) => r.vezes_remarcada || 0 }, { k: 'mar', t: 'Marcada em', extra: 1, v: (r) => r.marcada_em, c: (r) => quando(r.marcada_em) },
];
export const planilha = (l) => csv('psai-agendamentos', [['Data', (r) => r.diaInicio], ['Hora', (r) => hora(r.inicio)], ['Duração (min)', (r) => r.duracao_min], ['Código', (r) => r.lead?.codigo_lead], ['Lead', (r) => r.nome], ['Contato', (r) => r.pessoa], ['Site e Instagram', (r) => enderecosTxt(r.lead)], ['Situação', (r) => REUNIAO[r.estado]], ['SDR', (r) => r.nomeSdr], ['De onde veio', (r) => r.chegada], ['Campanha', (r) => r.campanha], ['Como marcou', (r) => r.como], ['Confirmou', (r) => r.conf], ['Formato do vídeo', (r) => r.trouxe], ['Remarcações', (r) => r.vezes_remarcada || 0], ['Marcada em', (r) => (r.marcada_em ? quando(r.marcada_em) : '')], ['Motivo do cancelamento', (r) => r.motivo_cancelamento]], l);
