// Automações: o que roda sozinho na PSAI, o que está programado e tudo o que já rodou.
import { D, AUTO } from '../dados.js';
import { html, n, quando, faz, dm, csv, plural, TRACO } from '../util.js';
import { cabeca, kpis, cartao, tabelaH, selo, dobras, mais, pontos } from '../pecas.js';
import { est, periodo, dentro } from '../filtros.js';
import { rosto, comRosto } from '../rostos.js';
import { rostos, hojeNoRelogio, porMotivo, paradas, vem } from '../rotinas.js';

export const semTestes = true, semLeads = true;
const ORDEM = Object.keys(AUTO);
export const facetas = [
  { k: 'situacao', t: 'Situação', v: (a) => a.sit, r: (v) => AUTO[v] || v, ordem: ORDEM }, { k: 'resp', t: 'Quem faz', v: (a) => a.responsavel },
  { k: 'tipo', t: 'Tipo', v: (a) => (/^uma vez/i.test(a.quando) ? 'Uma vez só' : 'Repete sozinha') },
];
export const busca = 'Buscar automação';
export const topo = () => cabeca('Automações', 'O que roda sozinho na PSAI e se está funcionando.');
// O período vale para as ocorrências; a lista de automações aparece sempre inteira.
export const base = () => D.autos;

const futura = (a) => a.proxima && new Date(a.proxima) > Date.now() ? a.proxima : null;
const proxima = (a) => (futura(a) ? quando(a.proxima) : a.sit === 'ligada' ? vem(a) || TRACO : TRACO);
// Agente só grava tarefa única e falha: nas que se repetem, uma data antiga pareceria automação parada.
const soFalha = (a) => a.sit === 'ligada' && !a.chave.startsWith('psai-') && !a.oc[0]?.falha;
const roda = (a, per) => a.oc.filter((o) => dentro(per, o.dia));
const soma = (l, k) => l.reduce((t, o) => t + o[k], 0);
export function corpo(l) {
  const per = periodo(), c = (s) => l.filter((a) => a.sit === s).length, oc = l.flatMap((a) => roda(a, per)), falhas = oc.filter((o) => o.falha), prox = l.filter((a) => a.sit === 'agendada' && futura(a)).sort((a, b) => (a.proxima < b.proxima ? -1 : 1))[0];
  const cols = [
    { k: 'nome', t: 'Automação', v: (a) => a.nome, c: (a) => html`<span class="nomeado">${rosto(a.responsavel)}<span><b>${a.nome}</b>${a.descricao ? html`<small class="abaixo">${a.descricao}</small>` : ''}</span></span>` }, { k: 'sit', t: 'Situação', v: (a) => ORDEM.indexOf(a.sit), c: (a) => selo(AUTO[a.sit], a.sit), padrao: 'asc' },
    { k: 'quando', t: 'Quando roda', v: (a) => a.quando }, { k: 'resp', t: 'Quem faz', extra: 1, v: (a) => a.responsavel, c: (a) => comRosto(a.responsavel) ?? TRACO }, { k: 'prox', t: 'Próxima', v: futura, c: proxima }, { k: 'ult', t: 'Última', v: (a) => (soFalha(a) ? null : a.ultima), c: (a) => (soFalha(a) ? html`<span class="fraco" data-dica="Nesta, só a falha fica anotada">Não anotada</span>` : a.ultima ? html`<span title="${quando(a.ultima)}">${/agora|min|h$/.test(faz(a.ultima)) ? (faz(a.ultima) === 'agora' ? 'Agora' : `Há ${faz(a.ultima)}`) : quando(a.ultima)}</span>` : TRACO) },
    { k: 'exe', t: 'Execuções', extra: 1, num: 1, v: (a) => soma(roda(a, per), 'n'), c: (a) => n(soma(roda(a, per), 'n')) }, { k: 'fal', t: 'Falhas', num: 1, b: 'ruim', v: (a) => soma(roda(a, per), 'falha'), c: (a) => n(soma(roda(a, per), 'falha')) },
  ];
  const numeros = (a) => [['Próxima', proxima(a)], ['Última', soFalha(a) ? 'Só a falha fica anotada' : quando(a.ultima)], ['Execuções no período', n(soma(roda(a, per), 'n'))], ['Falhas no período', n(soma(roda(a, per), 'falha'))]];
  const colsOc = [
    { k: 'em', t: 'Quando', v: (o) => o.em, c: (o) => (o.n > 1 ? html`${dm(o.dia)} <small class="fraco">o dia todo</small>` : quando(o.em)), padrao: 'desc' }, { k: 'nome', t: 'Automação', v: (o) => o.auto.nome, c: (o) => html`<b>${o.auto.nome}</b>` }, { k: 'resp', t: 'Quem fez', v: (o) => o.auto.responsavel, c: (o) => comRosto(o.auto.responsavel) ?? TRACO },
    { k: 'res', t: 'Resultado', v: (o) => (o.falha ? 0 : 1), c: (o) => (o.falha ? selo(o.n > 1 ? plural(o.falha, 'falha', 'falhas') : 'Falhou', 'faltou') : selo('Deu certo', 'Concluiu')) }, { k: 'n', t: 'Execuções', num: 1, v: (o) => o.n, c: (o) => n(o.n) }, { k: 'det', t: 'Detalhe', v: (o) => o.detalhe, c: (o) => (o.detalhe ? html`<span class="quebra">${o.detalhe}</span>` : TRACO) },
  ];
  return html`${rostos()}${kpis([
    { r: 'Ligadas', v: n(c('ligada')), s: 'rodam sozinhas', i: 'raio' }, { r: 'Programadas', v: n(c('agendada')), s: prox ? `a próxima é ${quando(prox.proxima)}` : 'nenhuma na fila' },
    { r: 'Execuções', v: n(soma(oc, 'n')), s: 'anotadas no período', i: 'gira' }, { r: 'Falhas', v: n(soma(oc, 'falha')), s: falhas.length ? `a última foi ${quando(falhas.map((o) => o.em).sort().at(-1))}` : 'nenhuma no período' }])}
  ${falhas.length ? cartao('Precisam de atenção', html`<ul class="falhas">${falhas.sort((a, b) => (a.em < b.em ? 1 : -1)).slice(0, 3).map((o) => html`<li>${rosto(o.auto.responsavel)}<div><b>${o.auto.nome}</b><small>${o.auto.responsavel}</small><p>${o.detalhe || (o.n > 1 ? `${plural(o.falha, 'falha', 'falhas')} em ${n(o.n)} execuções no dia` : 'Falhou, sem detalhe anotado')}</p></div><time>${quando(o.em)}</time></li>`)}</ul>`, { sub: falhas.length > 3 ? `As 3 mais novas de ${n(falhas.length)}` : null }) : ''}
  ${hojeNoRelogio(l)}${porMotivo(l, numeros)}
  ${cartao('Todas as automações', tabelaH('autos', cols, l, est.tabs?.autos || {}, { por: 20, vazioT: 'Nenhuma automação com esses filtros.' }), { sub: html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>` })}
  ${dobras([...paradas(l, numeros), ['ocorr', 'Tudo o que já rodou', `${n(soma(oc, 'n'))} execuções no período`, cartao('Tudo o que já rodou', html`${tabelaH('ocorr', colsOc, oc, est.tabs?.ocorr || {}, { por: 20, vazioT: 'Nada rodou neste período.' })}${mais('conta', 'O que entra nesta lista', pontos(['As do banco de dados vêm somadas por dia.', 'Dos agentes entram as tarefas de uma vez só e toda falha.', 'Tarefa que se repete e deu certo não entra.']))}`)], ['feito', 'O que saiu em cada dia', 'Leads, mensagens e reuniões', feito(per)]])}`;
}
// O resultado do trabalho, dia por dia, para saber se as automações estão rendendo.
function feito(per) {
  const g = new Map(), poe = (d, k, q = 1) => { if (!dentro(per, d)) return; const x = g.get(d) || { d, achou: 0, env: 0, resp: 0, form: 0, reu: 0, meta: 0 }; x[k] += q; g.set(d, x); };
  for (const l of D.leads) if (!l.teste) poe(l.dia, l.formulario ? 'form' : 'achou');
  for (const i of D.inter) if (!i.teste) { if (i.direcao === 'enviada') poe(i.dia, 'env'); else if (!i.automatica) poe(i.dia, 'resp'); }
  for (const r of D.reunioes) if (!r.teste) poe(r.dia, 'reu'); for (const m of D.meta) if (!m.teste && m.situacao === 'enviado') poe(m.dia, 'meta');
  const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) }), ls = [...g.values()], tot = { d: null }; for (const k of ['achou', 'form', 'env', 'resp', 'reu', 'meta']) tot[k] = soma(ls, k);
  return cartao('O que saiu em cada dia', tabelaH('feito', [{ k: 'd', t: 'Dia', v: (x) => x.d, c: (x) => html`<b>${dm(x.d)}</b>`, padrao: 'desc' }, num('achou', 'Leads encontrados'), num('form', 'Leads do formulário'), num('env', 'Mensagens enviadas'), num('resp', 'Respostas'), num('reu', 'Reuniões marcadas'), num('meta', 'Eventos da Meta')], ls, est.tabs?.feito || {}, { por: 15, total: ls.length > 1 ? tot : null, vazioT: 'Nada registrado neste período.' }), { nota: 'Soma o que as automações e as pessoas fizeram. Os filtros não valem aqui.' });
}
export const planilha = (l) => { const per = periodo(); csv('psai-automacoes', [['Automação', (a) => a.nome], ['O que faz', (a) => a.descricao], ['Situação', (a) => AUTO[a.sit]], ['Quando roda', (a) => a.quando], ['Quem faz', (a) => a.responsavel], ['Próxima', (a) => (futura(a) ? quando(a.proxima) : '')], ['Última', (a) => (a.ultima ? quando(a.ultima) : '')], ['Execuções', (a) => soma(roda(a, per), 'n')], ['Falhas', (a) => soma(roda(a, per), 'falha')]], l); };
