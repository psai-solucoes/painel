import { D, ETAPAS, COLUNAS, STATUS, FAIXAS, CANAIS } from '../dados.js';
import { html, bruto, n, pct, pt, dur, mediana, quando, faz, conta, csv, TRACO, plural } from '../util.js';
import { cabeca, segmento, kpis, cartao, funil, barras, colunas, tabelaH, selo, tomDe, delta, vazio, dobras, ic, bola, nomeado, cuida, proximas } from '../pecas.js';
import { est, aqui, periodo, dentro, diasDe, passa, comTestes } from '../filtros.js';

export const facetas = [
  { k: 'etapa', t: 'Etapa', v: (l) => l.coluna, ordem: COLUNAS }, { k: 'sdr', t: 'Responsável', v: (l) => l.nomeSdr }, { k: 'origem', t: 'Origem', v: (l) => l.origemNome },
  { k: 'segmento', t: 'Segmento', v: (l) => l.familia }, { k: 'uf', t: 'Estado', v: (l) => l.uf || 'Sem estado' }, { k: 'status', t: 'Situação', v: (l) => l.status, r: (v) => STATUS[v] || v },
  { k: 'faixa', t: 'Temperatura', v: (l) => l.faixa || 'sem', r: (v) => FAIXAS[v] || 'Sem nota' }, { k: 'tipo', t: 'Chegada', v: (l) => (l.formulario ? (l.pago ? 'Formulário, por anúncio' : 'Formulário, sem anúncio') : 'Prospecção') },
  { k: 'vez', t: 'De quem é a vez', v: (l) => (l.perdido ? 'Encerrado' : l.vez ? 'Nossa resposta' : l.nivel ? 'Resposta do lead' : 'Primeiro contato') }, { k: 'motivo', t: 'Motivo da perda', v: (l) => l.motivoNome || 'Sem perda' },
];
export const busca = 'Buscar empresa, contato ou telefone';
const aba = () => (['tabela', 'dashboard'].includes(est.aba) ? est.aba : 'quadro');
export const base = (per = periodo()) => D.leads.filter((l) => (comTestes() || !l.teste) && dentro(per, l.dia));
export const topo = () => html`<div class="topo-crm">${cabeca('CRM de leads', 'Em que etapa está cada lead que entrou no período.')}</div>`;
export const antes = () => segmento([['quadro', 'Quadro', aqui(''), 'quadro'], ['tabela', 'Tabela', aqui('tabela'), 'lista'], ['dashboard', 'Resumo', aqui('dashboard'), 'graf']], aba(), 'Jeito de ver');

export function corpo(l) { return aba() === 'tabela' ? tabela(l) : aba() === 'dashboard' ? painel(l) : quadro(l); }

const PASSO = 30;
function quadro(l) {
  const g = new Map(COLUNAS.map((c) => [c, []])); for (const x of l) g.get(x.coluna).push(x);
  const data = (x) => x.ult || x.criado_em;
  return html`<div class="quadro" tabindex="0" role="region" aria-label="Quadro de leads por etapa">${COLUNAS.map((c) => {
    const ls = g.get(c).sort((a, b) => (c === 'Diagnóstico agendado' ? (a.reuniao?.inicio || '9') < (b.reuniao?.inicio || '9') ? -1 : 1 : (b.vez || 0) - (a.vez || 0) || (c === 'Sem contato' ? (b.nota_total || b.pontos || 0) - (a.nota_total || a.pontos || 0) : 0) || (data(a) < data(b) ? 1 : -1)));
    const lim = est.mais?.[c] || PASSO;
    return html`<section class="col" aria-label="${c}"><header><i data-tom="${tomDe(c)}"></i><h2>${c}</h2><span>${n(ls.length)}</span></header><div class="col-l">${ls.slice(0, lim).map(carta)}${ls.length > lim ? html`<button type="button" class="bt2 cheio" data-acao="mais" data-c="${c}">Mostrar mais ${n(Math.min(PASSO, ls.length - lim))}</button>` : ''}${ls.length ? '' : html`<p class="col-v">${ic('crm')}Ninguém nesta etapa</p>`}</div></section>`;
  })}</div>`;
}
function carta(l) {
  const contato = [l.nome_contato !== l.titulo && l.nome_contato, l.cargo].filter(Boolean).join(', '), r = l.reuniao, t = l.ult || l.criado_em;
  return html`<button type="button" class="carta" data-acao="abrir" data-tipo="lead" data-id="${l.id}"><span class="c-1">${bola(l.titulo)}<b title="${[l.titulo, contato].filter(Boolean).join('\n')}"><span>${l.titulo}</span>${contato ? html`<small>${contato}</small>` : ''}</b><time title="${l.ult ? 'Último contato' : 'Entrou'}: ${quando(t)}">${faz(t)}</time></span>
    <span class="c-4">${cuida(l.sdr ? l.nomeSdr : null)}${l.faixa ? selo(FAIXAS[l.faixa] || l.faixa, l.faixa) : ''}${l.vez ? html`<span class="selo" data-tom="alerta">Responder</span>` : ''}${r && r.sit === 'marcada' ? html`<span class="selo com-ic" data-tom="violeta">${ic('cal')}${quando(r.inicio)}</span>` : ''}${l.motivoNome && l.perdido ? html`<em class="fraco">${l.motivoNome}</em>` : ''}</span></button>`;
}

const cols = [
  { k: 'cod', t: 'Código', v: (l) => l.codigo_lead, c: (l) => html`<span class="cod">${l.codigo_lead}</span>` }, { k: 'emp', t: 'Empresa', v: (l) => l.titulo, c: (l) => nomeado(l.titulo, l.nome_contato !== l.titulo && l.nome_contato), larga: 1 }, { k: 'con', t: 'Contato', extra: 1, v: (l) => l.nome_contato, larga: 1 },
  { k: 'eta', t: 'Etapa', v: (l) => COLUNAS.indexOf(l.coluna), c: (l) => selo(l.coluna) }, { k: 'sta', t: 'Situação', extra: 1, v: (l) => l.statusNome }, { k: 'sdr', t: 'Responsável', v: (l) => (l.sdr ? l.nomeSdr : null), c: (l) => cuida(l.sdr ? l.nomeSdr : null) },
  { k: 'seg', t: 'Segmento', extra: 1, v: (l) => l.segmento, larga: 1 }, { k: 'loc', t: 'Cidade', extra: 1, v: (l) => [l.cidade, l.uf].filter(Boolean).join(', ') || null }, { k: 'ori', t: 'Origem', extra: 1, v: (l) => l.origemNome },
  { k: 'not', t: 'Nota', extra: 1, num: 1, v: (l) => l.nota_total ?? l.pontos, c: (l) => html`${n(l.nota_total ?? l.pontos)}${l.faixa ? html` ${selo(FAIXAS[l.faixa] || l.faixa, l.faixa)}` : ''}` },
  { k: 'reu', t: 'Reunião', v: (l) => l.reuniao?.inicio, c: (l) => (l.reuniao ? quando(l.reuniao.inicio) : html`<span class="fraco">Sem reunião</span>`) }, { k: 'ult', t: 'Último contato', v: (l) => l.ult, c: (l) => (l.ult ? quando(l.ult) : html`<span class="fraco">Sem contato</span>`) }, { k: 'cri', t: 'Entrou', v: (l) => l.criado_em, c: (l) => quando(l.criado_em), padrao: 'desc' },
];
const tabela = (l) => html`<section class="card"><div class="card-h"><h2>${plural(l.length, 'lead', 'leads')}</h2><button type="button" class="bt2" data-acao="csv">Baixar planilha</button></div>${tabelaH('leads', cols, l, est.tabs?.leads || {}, { abre: (x) => ['lead', x.id] })}</section>`;

const numeros = (l) => { const c = (f) => l.filter(f).length; return { nome: 'Total', total: l.length, contato: c((x) => x.nivel >= 1), conversa: c((x) => x.nivel >= 2), diag: c((x) => x.nivel >= 3), feito: c((x) => x.nivel >= 4), proposta: c((x) => x.nivel >= 5), venda: c((x) => x.nivel >= 6), perdido: c((x) => x.perdido), vez: c((x) => x.vez), espera: mediana(l.map((x) => x.t.lead_levou_min)), resposta: mediana(l.map((x) => x.t.nossa_resposta_media_util_min)) }; };
function painel(l) {
  const per = periodo(), N = numeros(l), A = per.antes ? numeros(base(per.antes).filter((x) => passa(x, facetas))) : null, tem = A?.total > 0, ids = new Set(l.map((x) => x.id));
  const it = D.inter.filter((i) => ids.has(i.lead_id) && dentro(per, i.dia)), dias = diasDe(per, [...l.map((x) => x.dia), ...it.map((i) => i.dia)]), serie = (f) => dias.soma(it.filter(f).map((i) => [i.dia]));
  if (!l.length) return html`<section class="card">${vazio('Nenhum lead com esses filtros.', 'Tente tirar um filtro ou aumentar o período.')}</section>`;
  const sd = conta(l, (x) => x.nomeSdr).map(([k]) => ({ ...numeros(l.filter((x) => x.nomeSdr === k)), nome: k }));
  const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) }), tx = (k, t, a, b, bom) => ({ k, t, num: 1, v: (x) => pct(x[a], x[b]), c: (x) => { const v = pct(x[a], x[b]); return v == null || x[b] < 10 ? pt(v) : html`<span class="selo" data-tom="${v >= bom ? 'bom' : 'neutro'}">${pt(v)}</span>`; } });
  const prox = D.reunioes.filter((r) => r.sit === 'marcada' && ids.has(r.lead_id) && new Date(r.inicio) > Date.now() - 36e5).sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  return html`${kpis([
    { r: 'Leads no período', v: n(N.total), d: tem && delta(N.total, A.total), s: 'entraram no CRM', linha: dias.soma(l.map((x) => [x.dia])) },
    { r: 'Conversaram', v: pt(pct(N.conversa, N.contato)), s: `${n(N.conversa)} de ${n(N.contato)} contatados` }, { r: 'Marcaram diagnóstico', v: n(N.diag), d: tem && delta(N.diag, A.diag), s: `${n(N.feito)} já ${N.feito === 1 ? 'feito' : 'feitos'}` },
    { r: 'Esperando a nossa resposta', v: n(N.vez), s: 'o lead falou por último' }])}
  <div class="duas">${cartao('Funil do período', funil([{ t: 'Entraram', v: N.total }, { t: 'Contato feito', v: N.contato, s: 'dos leads' }, { t: 'Em conversa', v: N.conversa, s: 'dos contatados' }, { t: 'Diagnóstico agendado', v: N.diag, s: 'das conversas' }, { t: 'Diagnóstico feito', v: N.feito, s: 'dos agendados' }, { t: 'Proposta', v: N.proposta, s: 'dos diagnósticos feitos' }, { t: 'Venda', v: N.venda, s: 'das propostas' }]), { nota: 'Cada etapa soma quem chegou nela ou passou dela, mesmo quem foi perdido depois.' })}
  ${cartao('Próximas reuniões', proximas(prox, 4, true), { sub: prox.length > 4 ? html`<a href="#/agenda?pa=prox">Ver todas as ${n(prox.length)}</a>` : html`<a href="#/agenda?pa=prox">Ver agenda</a>` })}</div>
  ${dobras([
    ['sdrs', 'Resultado por responsável', plural(sd.length, 'responsável', 'responsáveis'), cartao('Resultado por responsável', tabelaH('sdrs', [{ k: 'nome', t: 'Responsável', v: (x) => x.nome, c: (x) => (x.nome === 'Total' ? 'Total' : cuida(x.nome)) }, { ...num('total', 'Leads'), padrao: 'desc', b: 'azul' }, { ...num('contato', 'Contatados'), extra: 1 }, tx('tc', '% contatado', 'contato', 'total', 80), { ...num('conversa', 'Conversaram'), extra: 1 }, tx('tr', '% que conversou', 'conversa', 'contato', 15), num('diag', 'Marcaram'), { ...num('feito', 'Fizeram'), extra: 1 }, num('venda', 'Vendas'), num('vez', 'Esperando resposta'), { ...num('perdido', 'Perdidos'), extra: 1 }, { k: 'resposta', t: 'Tempo de resposta', extra: 1, num: 1, v: (x) => x.resposta, c: (x) => dur(x.resposta) }], sd, est.tabs?.sdrs || {}, { total: sd.length > 1 ? N : null }))],
    ['dias', 'Conversas por dia', plural(it.length, 'mensagem', 'mensagens'), cartao('Conversas por dia', colunas(dias.l, [{ t: 'Enviadas por nós', cor: 's1', v: serie((i) => i.direcao === 'enviada') }, { t: 'Respostas de pessoas', cor: 's3', v: serie((i) => i.direcao === 'recebida' && !i.automatica) }, { t: 'Respostas automáticas', cor: 's6', v: serie((i) => i.direcao === 'recebida' && i.automatica) }]), { sub: dias.semanal ? 'Por semana' : 'Por dia' })],
    ['perfil', 'Origem e perfil dos leads', 'Origem, segmento e estado', html`<div class="tres">${cartao('Origem', barras(conta(l, (x) => x.origemNome), { acao: 'origem' }), { sub: 'Clique para filtrar' })}${cartao('Segmento', barras(conta(l, (x) => x.familia).slice(0, 10), { acao: 'segmento', cor: 's4', total: l.length }), { sub: 'Clique para filtrar' })}${cartao('Estado', barras(conta(l, (x) => x.uf || 'Sem estado').slice(0, 10), { acao: 'uf', cor: 's2', total: l.length }), { sub: 'Clique para filtrar' })}</div>`],
    ['perdas', 'Perdas, tempos e notas', `${n(N.perdido)} ${N.perdido === 1 ? 'perdido' : 'perdidos'}`, html`${kpis([{ r: 'Contatados', v: pt(pct(N.contato, N.total)), s: `${n(N.contato)} receberam mensagem` }, { r: 'Tempo de resposta do lead', v: dur(N.espera), s: 'metade responde antes disso' }, { r: 'Nosso tempo de resposta', v: dur(N.resposta), s: 'no horário de trabalho; metade sai antes disso' }, { r: 'Perdidos', v: n(N.perdido), s: `${pt(pct(N.perdido, N.total))} dos leads` }])}<div class="tres">${cartao('Por que perdemos', barras(conta(l.filter((x) => x.perdido), (x) => x.motivoNome || 'Sem motivo'), { acao: 'motivo', cor: 's6', vazioT: 'Nenhuma perda no período.' }))}${cartao('Canal das mensagens', barras(conta(it.filter((i) => i.direcao === 'enviada'), (i) => CANAIS[i.canal] || i.canal), { vazioT: 'Nenhuma mensagem no período.' }), { sub: 'Enviadas por nós' })}${cartao('Nota da pesquisa', barras(notas(l), { cor: 's3', vazioT: 'Nenhum lead com nota.' }), { sub: 'De 5 a 20' })}</div>`]])}`;
}
const notas = (l) => { const c = l.filter((x) => x.nota_total != null); return [['17 a 20', 17, 20], ['13 a 16', 13, 16], ['9 a 12', 9, 12], ['5 a 8', 0, 8]].map(([t, a, b]) => [t, c.filter((x) => x.nota_total >= a && x.nota_total <= b).length]).filter(() => c.length); };
export const planilha = (l) => csv('psai-leads', [['Código', (x) => x.codigo_lead], ['Empresa', (x) => x.empresa], ['Contato', (x) => x.nome_contato], ['Cargo', (x) => x.cargo], ['Etapa', (x) => x.coluna], ['Situação', (x) => x.statusNome], ['Responsável', (x) => (x.sdr ? x.nomeSdr : '')], ['Segmento', (x) => x.segmento], ['Cidade', (x) => x.cidade], ['UF', (x) => x.uf], ['Origem', (x) => x.origemNome], ['Campanha', (x) => x.campanha], ['Criativo', (x) => x.criativo], ['Nota', (x) => x.nota_total ?? x.pontos], ['Temperatura', (x) => FAIXAS[x.faixa]], ['Telefone', (x) => x.digitos], ['E-mail', (x) => x.email_publico], ['Motivo da perda', (x) => x.motivoNome], ['Reunião', (x) => (x.reuniao ? quando(x.reuniao.inicio) : '')], ['Último contato', (x) => (x.ult ? quando(x.ult) : '')], ['Entrou', (x) => quando(x.criado_em)]], l);
