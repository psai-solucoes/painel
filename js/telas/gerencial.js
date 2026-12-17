import { D, formato, FAIXAS } from '../dados.js';
import { html, n, pct, pt, brl, dur, mediana, conta, quando, csv, TRACO, plural } from '../util.js';
import { cabeca, kpis, cartao, colunas, tabelaH, vazio, dobras } from '../pecas.js';
import { est, ir, periodo, dentro, diasDe, passa, comTestes } from '../filtros.js';
import { geral, respostas } from './formularios.js';
import { ehLead, soma, fatos } from '../contas.js';
import { overview } from './overview.js';

const SEM = 'Sem campanha', SEMC = 'Sem criativo';
export const facetas = [
  { k: 'campanha', t: 'Campanha', v: (x) => x.campanha || SEM }, { k: 'conjunto', t: 'Conjunto', v: (x) => x.conjunto || 'Sem conjunto' }, { k: 'criativo', t: 'Criativo', v: (x) => x.criativo || SEMC },
  { k: 'origem', t: 'Origem', v: (x) => x.canal },
];
export const busca = 'Buscar campanha, criativo ou lead';
const ABAS = { '': ['Visão geral', 'Os números do período, do anúncio até a venda.'], campanhas: ['Campanhas', 'Quanto cada campanha custa e o que ela traz.'], criativos: ['Criativos', 'Qual anúncio ou post traz lead e diagnóstico.'], 'anti-curioso': ['Anti-curioso', 'Como as pessoas andam no formulário Antes de contratar.'], origens: ['Origens', 'De onde vieram os leads do formulário.'], meta: ['Eventos da Meta', 'O que o sistema avisa para a Meta aprender quem é um bom lead.'] };
const aba = () => (ABAS[est.aba] ? est.aba : '');
export const nome = () => ABAS[aba()][0];
export const topo = () => cabeca(...ABAS[aba()]);

// As visitas ao formulário e os leads que saíram delas entram juntos, com os mesmos filtros.
export function base(per = periodo()) {
  const ok = (x) => comTestes() || !x.teste;
  const f = D.fichas.filter((x) => x.form?.tipo !== 'briefing' && !/^briefing/.test(x.slug) && ok(x) && dentro(per, x.dia));
  const l = D.leads.filter((x) => x.formulario && ok(x) && dentro(per, x.dia));
  for (const x of f) x.canal = x.origem; for (const x of l) x.canal = x.origemForm;
  return [...f, ...l];
}
function invest(per) { return D.invest.filter((i) => dentro(per, i.data) && passa({ ...i, canal: 'Anúncio da Meta', busca: `${i.campanha} ${i.anuncio || ''}`.toLowerCase(), digitos: '' }, facetas)); }

export function corpo(xs) {
  const a = aba(), per = periodo(), inv = invest(per);
  if (a === 'meta') return meta(per);
  if (a === 'anti-curioso') return anti(xs, per);
  if (a === 'campanhas') return html`${aviso()}${quadro('campanhas', 'Performance por campanha', 'Campanha', xs, inv, (x) => x.campanha || SEM, 'Conta os leads do formulário. "Sem campanha" é quem chegou fora de anúncio.')}${quadro('conjuntos', 'Por conjunto de anúncios', 'Conjunto', xs.filter((x) => x.campanha), inv, (x) => x.conjunto || 'Sem conjunto', null)}`;
  if (a === 'criativos') return criativos(xs, inv);
  if (a === 'origens') return quadro('origens', 'Por origem', 'Origem', xs, inv.map((i) => ({ ...i, canal: 'Anúncio da Meta' })), (x) => x.canal, 'De onde a pessoa veio antes de abrir o formulário.');
  ultimo = null; return html`${overview(xs, inv, per, { base, invest, facetas, aviso })}`;
}
const aviso = () => (D.invest.length ? '' : html`<p class="aviso"><b>Ainda não há gasto registrado.</b> Gasto, impressões e cliques entram sozinhos, quando uma campanha nossa estiver no ar.</p>`);

const linhas = (xs, inv, f) => { const ks = new Set([...xs.map(f), ...inv.map(f)]); return [...ks].filter((k) => k != null).map((k) => ({ nome: k, ...soma(xs.filter((x) => f(x) === k), inv.filter((x) => f(x) === k)) })); };
const dinheiro = (k, t) => ({ k, t, num: 1, v: (x) => x[k] || null, c: (x) => (x[k] ? brl(x[k]) : TRACO) });
const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) });
const taxa = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(x[a], x[b]), c: (x) => pt(pct(x[a], x[b])) });
const D_ = (c) => ({ ...c, extra: 1 });
// Primeiro o que decide: gasto, lead, diagnóstico e o custo de cada um. O detalhe vem depois.
const colsBase = (rot) => [{ k: 'nome', t: rot, v: (x) => x.nome, c: (x) => html`<b>${x.nome}</b>` }, dinheiro('gasto', 'Gasto'), D_(num('visitas', 'Visitas')), { ...num('leads', 'Leads'), padrao: 'desc' }, dinheiro('cpl', 'Custo/lead'), D_(num('completo', 'Completos')), D_(num('parcial', 'Incompletos')), num('diag', 'Marcados'), dinheiro('cpd', 'Custo/marcado'), D_(num('feitos', 'Feitos')), D_(dinheiro('cpf', 'Custo/feito')), num('venda', 'Vendas'), ...[taxa('tv', 'Visita → lead', 'leads', 'visitas'), taxa('tq', 'No perfil', 'qual', 'leads'), taxa('td', 'Lead → marcado', 'diag', 'leads'), ...(D.invest.length ? [num('imp', 'Impressões'), num('cli', 'Cliques'), taxa('ctr', 'Taxa de clique', 'cli', 'imp'), dinheiro('cpc', 'Custo/clique')] : [])].map(D_)];
let ultimo = null;
// Clicar numa linha abre a visão geral só daquele item (campanha, conjunto, criativo ou origem).
// Visão geral oculta por enquanto (pedido dos sócios em 17/12). Para voltar: GERAL = true e devolver o item no menu (app.js).
export const GERAL = false;
const FILTRO = { campanhas: 'campanha', conjuntos: 'conjunto', criativos: 'criativo', origens: 'origem' };
const vai = (id) => (l) => ir('gerencial', '', { [FILTRO[id]]: l.nome });
function quadro(id, titulo, rot, xs, inv, f, nota) {
  const ls = linhas(xs, inv, f), cs = colsBase(rot); if (id !== 'conjuntos') ultimo = { id, cs, ls };
  return cartao(titulo, tabelaH(id, cs, ls, est.tabs?.[id] || {}, { vai: GERAL ? vai(id) : null, total: ls.length > 1 ? { nome: 'Total', ...soma(xs, inv) } : null, vazioT: id === 'conjuntos' ? 'Nenhum conjunto de anúncios com visita neste período.' : undefined }), { nota: [nota, GERAL && 'Clique numa linha para ver a visão geral só dela.'].filter(Boolean).join(' '), sub: id === 'conjuntos' ? null : html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>` });
}

function criativos(xs, inv) {
  const com = xs.filter((x) => x.criativo), invC = inv.filter((i) => i.criativo);
  const ls = linhas(com, invC, (x) => x.criativo).map((l) => { const de = com.filter((x) => x.criativo === l.nome); return { ...l, formato: formato(l.nome), pago: de.some((x) => x.pago) || invC.some((i) => i.criativo === l.nome), camp: conta(de.filter((x) => x.campanha), (x) => x.campanha)[0]?.[0] }; });
  if (!ls.length) { ultimo = null; return html`${aviso()}<section class="card">${vazio('Nenhum criativo trouxe visita neste período.', 'Cada anúncio aparece aqui assim que a primeira pessoa clicar nele e abrir o formulário.')}</section>`; }
  const base2 = colsBase('Criativo'), cs = [base2[0], { k: 'formato', t: 'Formato', extra: 1, v: (x) => x.formato }, { k: 'tipo', t: 'Tipo', extra: 1, v: (x) => (x.pago ? 'Anúncio' : 'Orgânico'), c: (x) => (x.pago == null ? '' : html`<span class="selo" data-tom="${x.pago ? 'azul' : 'neutro'}">${x.pago ? 'Anúncio' : 'Orgânico'}</span>`) }, ...base2.slice(1)];
  ultimo = { id: 'criativos', cs, ls };
  const melhor = [...ls].sort((a, b) => b.feitos - a.feitos || b.diag - a.diag || b.leads - a.leads || b.visitas - a.visitas), pouca = ls.reduce((a, x) => a + x.visitas, 0) < 30;
  const textos = linhas(com.filter((x) => x.anuncio !== x.criativo), invC.filter((x) => x.anuncio !== x.criativo), (x) => x.anuncio);
  return html`${aviso()}<div class="criativos">${melhor.slice(0, 3).map((c, i) => html`<section class="card cria"><div class="card-h"><span class="pos">${i + 1}º</span><span class="selo" data-tom="${c.pago ? 'azul' : 'neutro'}">${c.pago ? 'Anúncio' : 'Orgânico'}${c.formato !== TRACO ? ` · ${c.formato}` : ''}</span></div><h2 title="${c.nome}">${c.nome.replace(/[_-]+/g, ' ')}</h2><span class="sub">${c.camp || 'Fora de campanha'}</span>
    ${fatos([['Visitas', c.visitas], ['Leads', c.leads], ['Marcados', c.diag]])}</section>`)}</div>
  ${cartao('Todos os criativos', tabelaH('criativos', cs, ls, est.tabs?.criativos || {}, { vai: GERAL ? vai('criativos') : null, total: ls.length > 1 ? { nome: 'Total', formato: '', pago: null, ...soma(com, invC) } : null }), { sub: html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>`, nota: `${GERAL ? 'Clique numa linha para ver a visão geral só daquele criativo. ' : ''}A ordem dos cartões é por diagnósticos feitos, depois marcados, leads e visitas.${pouca ? ' Menos de 30 visitas no total: ainda é cedo para escolher um vencedor.' : ''}` })}
  ${dobras([textos.length && ['textos', 'Por texto do anúncio', plural(textos.length, 'texto', 'textos'), cartao('Por texto do anúncio', tabelaH('textos', colsBase('Anúncio e texto'), textos, est.tabs?.textos || {}, {}), { nota: 'O final do nome (_a1, _a2) mostra qual texto acompanhou o mesmo criativo.' })]])}`;
}

function anti(xs, per) {
  const f = D.formularios.find((x) => x.slug === 'checagem'); if (!f) return vazio('Formulário não encontrado.');
  const l = xs.filter((x) => !ehLead(x) && x.slug === 'checagem'), antes = per.antes ? base(per.antes).filter((x) => !ehLead(x) && x.slug === 'checagem' && passa(x, facetas)) : null;
  const gr = (k) => linhasForm(l, k);
  return geral(l, f, antes, { extra: [
    ['resp', 'O que as pessoas responderam', plural(l.filter((x) => Object.keys(x.dados).length).length, 'pessoa respondeu', 'pessoas responderam'), respostas(l, f, true)],
    ['camp', 'Por campanha e criativo', 'quem termina e quem larga', cartao('Campanha e criativo no formulário', html`${tabelaH('fcamp', colsForm('Campanha'), gr((x) => x.campanha || SEM), est.tabs?.fcamp || {}, {})}${l.some((x) => x.criativo) ? tabelaH('fcria', colsForm('Criativo'), gr((x) => x.criativo || SEMC), est.tabs?.fcria || {}, {}) : ''}`, { nota: 'Mostra se o anúncio traz gente que termina o formulário ou que larga no meio.' })]] });
}
const linhasForm = (l, k) => conta(l, k).map(([nome]) => { const d = l.filter((x) => k(x) === nome), c = (g) => d.filter(g).length; return { nome, abriram: d.length, comecou: c((x) => x.comecou), deixou: c((x) => x.deixou), concluiu: c((x) => x.sit === 'concluiu'), fora: c((x) => x.sit === 'fora'), quente: c((x) => x.faixa === 'quente'), tempo: mediana(d.filter((x) => x.sit === 'concluiu').map((x) => x.min)) }; });
const colsForm = (r) => [{ k: 'nome', t: r, v: (x) => x.nome, c: (x) => html`<b>${x.nome}</b>` }, { ...num('abriram', 'Abriram'), padrao: 'desc' }, D_(num('comecou', 'Começaram')), num('deixou', 'Deixaram WhatsApp'), num('concluiu', 'Concluíram'), taxa('tc', 'Taxa de conclusão', 'concluiu', 'abriram'), D_(num('fora', 'Fora do perfil')), num('quente', FAIXAS.quente + 's'), { k: 'tempo', t: 'Tempo', extra: 1, num: 1, v: (x) => x.tempo, c: (x) => dur(x.tempo) }];

const EVENTOS = { PartialAndComplete: ['Parcial ou completo', 'Foco da campanha: deixou o WhatsApp, terminando ou não'], Complete: ['Completo', 'Terminou o formulário'], Lead: ['Lead', 'Contato novo'], LeadQualificado: ['Lead no perfil', 'Equipe e momento dentro do perfil'], Contact: ['Respondeu', 'O lead respondeu a gente'], Schedule: ['Diagnóstico marcado', 'Reunião na agenda'], DiagnosticoRealizado: ['Diagnóstico feito', 'Reunião aconteceu'], PilotoFechado: ['Venda', 'Fechou com a PSAI'] };
function meta(per) {
  const l = D.meta.filter((m) => dentro(per, m.dia) && (comTestes() || !m.teste)), c = (g) => l.filter(g).length; ultimo = null;
  const env = (m) => m.situacao === 'enviado', can = (m) => m.situacao === 'cancelado', fal = (m) => /erro|falh|recus/.test(m.situacao), ult = l.filter(env).map((m) => m.enviado_em).filter(Boolean).sort().at(-1);
  const dias = diasDe(per, l.map((m) => m.dia)), vai = c((m) => !can(m));
  const ls = Object.entries(EVENTOS).map(([k, [t, s]]) => { const d = l.filter((m) => m.event_name === k); return { k, t, s, camp: d.filter((m) => env(m) && m.chegada === 'Campanha').length, env: d.filter(env).length, fila: d.filter((m) => !env(m) && !can(m) && !fal(m)).length, fal: d.filter(fal).length, can: d.filter(can).length, ult: d.filter(env).map((m) => m.enviado_em).filter(Boolean).sort().at(-1) }; });
  const de = (q) => c((m) => env(m) && m.chegada === q), serie = (t, cor, q = t) => ({ t, cor, v: dias.soma(l.filter((m) => env(m) && m.chegada === q).map((m) => [m.dia])) });
  return html`${c(env) && !de('Campanha') ? html`<p class="aviso calmo"><b>Nenhum destes eventos veio de campanha.</b> O sistema avisa a Meta a cada ação real de um lead (preencheu, respondeu, marcou), venha ele de onde vier. Assim o pixel já aprende antes de o primeiro anúncio rodar.</p>` : ''}${kpis([{ r: 'Eventos entregues', v: n(c(env)), s: 'aceitos pela Meta' }, { r: 'Vieram de campanha', v: n(de('Campanha')), s: `${n(de('Orgânico'))} do formulário, sem anúncio · ${n(de('Prospecção'))} da prospecção` }, { r: 'Recusados', v: n(c(fal)), s: `${pt(pct(c(env), vai))} de entrega` }, { r: 'Último envio', v: ult ? quando(ult) : TRACO, s: 'horário de Brasília' }])}
  ${cartao('O que a Meta recebe', tabelaH('eventos', [{ k: 't', t: 'Evento', v: (x) => x.t, c: (x) => html`<b>${x.t}</b><small class="abaixo">${x.s}</small>` }, { ...num('env', 'Entregues'), padrao: 'desc' }, num('camp', 'De campanha'), D_(num('fila', 'Na fila')), num('fal', 'Recusados'), D_(num('can', 'Cancelados')), { k: 'ult', t: 'Último', num: 1, v: (x) => x.ult, c: (x) => quando(x.ult) }], ls, est.tabs?.eventos || {}), { nota: 'Cancelados são, em geral, testes que não devem ir para a Meta. Os filtros de campanha e criativo não valem nesta aba.' })}
  ${dobras([['dias', 'Entregas por dia', 'e de onde veio o lead', cartao('Entregas por dia', colunas(dias.l, [serie('De campanha', 's1', 'Campanha'), serie('Formulário, sem anúncio', 's3', 'Orgânico'), serie('Prospecção', 's4'), serie('Sem lead ligado', 's6', 'Sem lead')].filter((s, i) => !i || s.v.some(Boolean))), { sub: dias.semanal ? 'por semana' : 'por dia e origem do lead' })]])}`;
}
export function planilha() {
  if (!ultimo) return false;
  csv(`psai-${ultimo.id}`, ultimo.cs.map((c) => [c.t, (x) => { const v = c.v(x); return typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : v; }]), ultimo.ls); return true;
}
