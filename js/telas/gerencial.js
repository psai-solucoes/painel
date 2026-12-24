import { D, formato, FAIXAS } from '../dados.js';
import { html, bruto, n, pct, pt, brl, dur, mediana, conta, quando, csv, TRACO, plural } from '../util.js';
import { cabeca, kpis, cartao, colunas, tabelaH, vazio, dobras, ic, tic, delta, mais, fatias, legenda, bonito } from '../pecas.js';
import { est, ir, periodo, dentro, diasDe, passa, comTestes } from '../filtros.js';
import { soma, fatos } from '../contas.js';
import { overview } from './overview.js';
import { comMarca } from '../marcas.js';

const SEM = 'Sem campanha', SEMC = 'Sem criativo';
export const facetas = [
  { k: 'campanha', t: 'Campanha', v: (x) => x.campanha || SEM }, { k: 'conjunto', t: 'Conjunto', v: (x) => x.conjunto || 'Sem conjunto' }, { k: 'criativo', t: 'Criativo', v: (x) => x.criativo || SEMC },
  { k: 'origem', t: 'Origem', v: (x) => x.canal },
];
export const busca = 'Buscar campanha, criativo ou lead';
const ABAS = { '': ['Visão geral', 'Os números do período, do anúncio até a venda.'], campanhas: ['Campanhas', 'Quanto cada campanha custa e o que ela traz.'], criativos: ['Criativos', 'Qual anúncio ou post traz lead e diagnóstico.'], meta: ['Eventos da Meta', 'O que o sistema avisa para a Meta aprender quem é um bom lead.'] };
const aba = () => (ABAS[est.aba] ? est.aba : '');
export const nome = () => ABAS[aba()][0];
export const topo = () => cabeca(...ABAS[aba()], aba() === 'criativos' ? acessos() : '');
// Na tela Criativos: atalhos para ver as peças. Os endereços vêm da tela Links (banco), para não ficarem no código público.
function acessos() {
  const ach = (nome) => D.links.find((l) => l.nome === nome)?.url, ger = ach('Gerenciador de anúncios'), pasta = ach('Vídeos gravados');
  const l = [[ger?.replace('/manage/campaigns', '/manage/ads'), 'Ver criativos na Meta', 'Abre os anúncios no Gerenciador da Meta (pede login)'], [pasta, 'Pasta dos vídeos', 'Abre a pasta do Google Drive com os vídeos gravados']].filter(([u]) => u);
  return l.map(([u, t, d]) => html`<a class="bt2" href="${u}" target="_blank" rel="noopener" title="${d}">${ic('elo')}${t}</a>`);
}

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
  if (a === 'campanhas') return html`${aviso()}${resumo(xs, inv, per)}${quadro('campanhas', 'Resultado por campanha', 'Campanha', xs, inv, (x) => x.campanha || SEM, 'Conta os leads do formulário. "Sem campanha" é quem chegou fora de anúncio.')}${quadro('conjuntos', 'Resultado por conjunto de anúncios', 'Conjunto', xs.filter((x) => x.campanha), inv, (x) => x.conjunto || 'Sem conjunto', null)}`;
  if (a === 'criativos') return criativos(xs, inv);
  ultimo = null; return html`${overview(xs, inv, per, { base, invest, facetas, aviso })}`;
}
// Os quatro números que decidem, iguais ao total da tabela de baixo.
function resumo(xs, inv, per) {
  const N = soma(xs, inv), A = per.antes ? soma(base(per.antes).filter((x) => passa(x, facetas)), invest(per.antes)) : null, d = (k, o) => A?.[k] && N[k] ? delta(N[k], A[k], o) : null;
  return kpis([{ r: 'Gasto em anúncios', v: N.gasto ? brl(N.gasto) : TRACO, s: N.gasto ? 'No período' : 'Nenhum gasto registrado' }, { r: 'Leads', v: n(N.leads), d: d('leads'), s: `${n(N.pagos)} de anúncio` },
    { r: 'Custo por lead', v: N.cpl ? brl(N.cpl) : TRACO, d: d('cpl', { inverso: 1 }), s: 'Só leads de anúncio' }, { r: 'Marcaram diagnóstico', v: n(N.diag), d: d('diag'), s: N.cpd ? `${brl(N.cpd)} cada, nos anúncios` : `${n(N.feitos)} já ${N.feitos === 1 ? 'feito' : 'feitos'}` }]);
}
const aviso = () => (D.invest.length ? '' : html`<p class="aviso"><b>Ainda não há gasto registrado.</b> Gasto, impressões e cliques entram sozinhos, quando uma campanha nossa estiver no ar.</p>`);

const linhas = (xs, inv, f) => { const ks = new Set([...xs.map(f), ...inv.map(f)]); return [...ks].filter((k) => k != null).map((k) => ({ nome: k, ...soma(xs.filter((x) => f(x) === k), inv.filter((x) => f(x) === k)) })); };
const dinheiro = (k, t) => ({ k, t, num: 1, v: (x) => x[k] || null, c: (x) => (x[k] ? brl(x[k]) : TRACO) });
const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) });
const taxa = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(x[a], x[b]), c: (x) => pt(pct(x[a], x[b])) });
const D_ = (c) => ({ ...c, extra: 1 });
// Primeiro o que decide: gasto, lead, diagnóstico e o custo de cada um. O detalhe vem depois.
const colsBase = (rot, c = (x) => html`<b>${x.nome}</b>`) => [{ k: 'nome', t: rot, v: (x) => x.nome, c: (x) => (x.nome === 'Total' ? 'Total' : c(x)) }, { ...dinheiro('gasto', 'Gasto'), b: 'violeta' }, D_(num('visitas', 'Visitas')), { ...num('leads', 'Leads'), padrao: 'desc', b: 'azul' }, dinheiro('cpl', 'Custo por lead'), D_(num('completo', 'Formulário completo')), D_(num('parcial', 'Pararam no meio')), { ...num('diag', 'Marcaram'), b: 'bom' }, dinheiro('cpd', 'Custo por diagnóstico'), D_(num('feitos', 'Fizeram')), D_(dinheiro('cpf', 'Custo por diagnóstico feito')), num('venda', 'Vendas'), ...[taxa('tv', '% que virou lead', 'leads', 'visitas'), taxa('tq', '% no perfil', 'qual', 'leads'), taxa('td', '% que marcou', 'diag', 'leads'), ...(D.invest.length ? [num('imp', 'Impressões'), num('cli', 'Cliques'), taxa('ctr', 'Taxa de clique', 'cli', 'imp'), dinheiro('cpc', 'Custo por clique')] : [])].map(D_)];
let ultimo = null;
// Clicar numa linha abre a visão geral só daquele item (campanha, conjunto, criativo ou origem).
// Visão geral oculta por enquanto (pedido dos sócios em 17/12). Para voltar: GERAL = true e devolver o item no menu (app.js).
export const GERAL = false;
const FILTRO = { campanhas: 'campanha', conjuntos: 'conjunto', criativos: 'criativo', origens: 'origem' };
const vai = (id) => (l) => ir('gerencial', '', { [FILTRO[id]]: l.nome });
function quadro(id, titulo, rot, xs, inv, f, nota, { semPlanilha, celula } = {}) {
  const ls = linhas(xs, inv, f), cs = colsBase(rot, celula); if (id !== 'conjuntos') ultimo = { id, cs, ls };
  return cartao(titulo, tabelaH(id, cs, ls, est.tabs?.[id] || {}, { vai: GERAL ? vai(id) : null, total: ls.length > 1 ? { nome: 'Total', ...soma(xs, inv) } : null, vazioT: id === 'conjuntos' ? 'Nenhum conjunto de anúncios com visita neste período.' : undefined }), { nota: [nota, GERAL && 'Clique numa linha para ver a visão geral só dela.'].filter(Boolean).join(' '), sub: id === 'conjuntos' || semPlanilha ? null : html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>` });
}

const FORMA = { Vídeo: 'video', Carrossel: 'quadro', Stories: 'celular', Imagem: 'imagem' };
function criativos(xs, inv) {
  const com = xs.filter((x) => x.criativo), invC = inv.filter((i) => i.criativo);
  const ls = linhas(com, invC, (x) => x.criativo).map((l) => { const de = com.filter((x) => x.criativo === l.nome); return { ...l, formato: formato(l.nome), pago: de.some((x) => x.pago) || invC.some((i) => i.criativo === l.nome), camp: conta(de.filter((x) => x.campanha), (x) => x.campanha)[0]?.[0] }; });
  if (!ls.length) { ultimo = null; return html`${aviso()}<section class="card">${vazio('Nenhum criativo trouxe visita neste período.', 'Cada anúncio aparece aqui assim que a primeira pessoa clicar nele e abrir o formulário.')}</section>`; }
  const base2 = colsBase('Criativo', (x) => html`<span class="com-marca">${tic(FORMA[x.formato] || 'imagem', 'neutro')}<b title="${x.nome}">${bonito(x.nome)}</b></span>`), cs = [base2[0], { k: 'formato', t: 'Formato', extra: 1, v: (x) => x.formato }, { k: 'tipo', t: 'Tipo', extra: 1, v: (x) => (x.pago ? 'Anúncio' : 'Orgânico'), c: (x) => (x.pago == null ? '' : html`<span class="selo" data-tom="${x.pago ? 'azul' : 'neutro'}">${x.pago ? 'Anúncio' : 'Orgânico'}</span>`) }, ...base2.slice(1)];
  ultimo = { id: 'criativos', cs, ls };
  const melhor = [...ls].sort((a, b) => b.feitos - a.feitos || b.diag - a.diag || b.leads - a.leads || b.visitas - a.visitas), pouca = ls.reduce((a, x) => a + x.visitas, 0) < 30;
  const textos = linhas(com.filter((x) => x.anuncio !== x.criativo), invC.filter((x) => x.anuncio !== x.criativo), (x) => x.anuncio);
  return html`${aviso()}<div class="criativos">${melhor.slice(0, 3).map((c, i) => html`<section class="card cria"><div class="cria-t">${tic(FORMA[c.formato] || 'imagem', ['azul', 'violeta', 'ciano'][i])}<div><h2 title="${c.nome}">${bonito(c.nome)}</h2><span class="sub">${c.camp || 'Fora de campanha'}</span></div><span class="pos" aria-label="${i + 1}º lugar">${i + 1}º</span></div>
    <div class="cria-s"><span class="selo" data-tom="${c.pago ? 'azul' : 'neutro'}">${c.pago ? 'Anúncio' : 'Orgânico'}</span>${c.formato !== TRACO ? html`<span class="selo" data-tom="neutro">${c.formato}</span>` : ''}${c.cpl ? html`<span class="selo" data-tom="violeta">${brl(c.cpl)} por lead</span>` : ''}</div>
    ${fatos([['Visitas', c.visitas], ['Leads', c.leads], ['Marcaram', c.diag]])}</section>`)}</div>
  ${cartao('Todos os criativos', tabelaH('criativos', cs, ls, est.tabs?.criativos || {}, { vai: GERAL ? vai('criativos') : null, total: ls.length > 1 ? { nome: 'Total', formato: '', pago: null, ...soma(com, invC) } : null }), { sub: html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>`, nota: `${GERAL ? 'Clique numa linha para ver a visão geral só daquele criativo. ' : ''}Os três cartões de cima são os que mais levaram a diagnóstico feito. No empate, vale quem marcou mais, depois leads e visitas.${pouca ? ' Menos de 30 visitas no total: ainda é cedo para escolher um vencedor.' : ''}` })}
  ${dobras([textos.length && ['textos', 'Por texto do anúncio', plural(textos.length, 'texto', 'textos'), cartao('Por texto do anúncio', tabelaH('textos', colsBase('Anúncio e texto', (x) => html`<b title="${x.nome}">${bonito(x.nome)}</b>`), textos, est.tabs?.textos || {}, {}), { nota: 'O final do nome (a1, a2) mostra qual texto acompanhou o mesmo criativo.' })]])}`;
}

// Aba Origens da tela Formulários (saiu da Visão gerencial em 17/12). Usa as visitas que a tela mostra, com os mesmos filtros,
// e os leads que saíram delas. O gasto só entra no formulário que recebe anúncio.
export function origens(fs, per, comGasto) {
  const ls = [...new Set(fs.map((x) => x.lead).filter((l) => l?.formulario && (comTestes() || !l.teste)))];
  for (const x of fs) x.canal = x.origem; for (const l of ls) l.canal = l.origemForm;
  const inv = comGasto ? invest(per).map((i) => ({ ...i, canal: 'Anúncio da Meta' })) : [];
  const N = soma([...fs, ...ls], inv), top = conta(ls, (l) => l.canal)[0];
  return html`${comGasto ? aviso() : ''}${kpis([{ r: 'Visitas', v: n(N.visitas), s: plural(new Set(fs.map((x) => x.canal)).size, 'origem diferente', 'origens diferentes') }, { r: 'Leads', v: n(N.leads), s: `${n(N.pagos)} de anúncio` }, { r: 'Viraram lead', v: pt(pct(N.leads, N.visitas)), s: 'De quem abriu o formulário', i: 'sobe', tom: 'bom' }, { r: 'Quem mais trouxe leads', v: top ? pt(pct(top[1], ls.length)) : TRACO, s: top ? `${top[0]}: ${plural(top[1], 'lead', 'leads')}` : 'Nenhum lead no período', i: 'trofeu', tom: 'violeta' }])}
  ${quadro('origens', 'Resultado por origem', 'Origem', [...fs, ...ls], inv, (x) => x.canal, 'Origem é onde a pessoa estava antes de abrir o formulário.', { semPlanilha: true, celula: (x) => comMarca(x.nome) })}`;
}

const EVENTOS = { PartialAndComplete: ['Deixou o WhatsApp', 'O foco das campanhas, terminando ou não', 'chat', 'ciano'], Complete: ['Terminou o formulário', 'Respondeu até o fim', 'form', 'azul'], Lead: ['Lead novo', 'Primeiro contato', 'pessoa', 'azul'], LeadQualificado: ['Lead no perfil', 'Equipe e momento certos', 'alvo', 'azul'], Contact: ['Respondeu', 'O lead falou com a gente', 'chat', 'ciano'], Schedule: ['Diagnóstico marcado', 'Reunião na agenda', 'cal', 'violeta'], DiagnosticoRealizado: ['Diagnóstico feito', 'A reunião aconteceu', 'ok', 'bom'], PilotoFechado: ['Venda', 'Fechou com a PSAI', 'trofeu', 'bom'] };
// Um cartão por aviso: quanto entrou, de onde veio e se algo foi recusado.
const evento = (x) => html`<li class="ev" ${x.env || x.fal || x.fila ? '' : bruto('data-zero')}><div class="ev-t">${tic(x.i, x.env || x.fal ? x.tom : 'neutro')}<div><b>${x.t}</b><small>${x.s}</small></div></div>
  <div class="ev-n"><strong>${n(x.env)}</strong><span>${x.env === 1 ? 'entregue' : 'entregues'}</span>${x.fal ? html`<span class="selo" data-tom="ruim">${plural(x.fal, 'recusado', 'recusados')}</span>` : x.fila ? html`<span class="selo" data-tom="alerta">${n(x.fila)} na fila</span>` : x.env ? html`<span class="selo" data-tom="bom">Tudo entregue</span>` : ''}</div>
  ${fatias([{ v: x.camp, cor: 's1', t: 'De campanha' }, { v: x.env - x.camp, cor: 's3', t: 'Sem campanha' }, { v: x.fila, cor: 's6', t: 'Na fila' }, { v: x.fal, cor: 'ruim', t: 'Recusados' }], x.env + x.fila + x.fal)}<small class="ev-u">${x.ult ? `Último: ${quando(x.ult)}` : 'Nenhum envio no período'}</small></li>`;
function meta(per) {
  const l = D.meta.filter((m) => dentro(per, m.dia) && (comTestes() || !m.teste)), c = (g) => l.filter(g).length; ultimo = null;
  const env = (m) => m.situacao === 'enviado', can = (m) => m.situacao === 'cancelado', fal = (m) => /erro|falh|recus/.test(m.situacao), ult = l.filter(env).map((m) => m.enviado_em).filter(Boolean).sort().at(-1);
  const dias = diasDe(per, l.map((m) => m.dia)), vai = c((m) => !can(m));
  const ls = Object.entries(EVENTOS).map(([k, [t, s, i, tom]]) => { const d = l.filter((m) => m.event_name === k); return { k, t, s, i, tom, camp: d.filter((m) => env(m) && m.chegada === 'Campanha').length, env: d.filter(env).length, fila: d.filter((m) => !env(m) && !can(m) && !fal(m)).length, fal: d.filter(fal).length, can: d.filter(can).length, ult: d.filter(env).map((m) => m.enviado_em).filter(Boolean).sort().at(-1) }; });
  const de = (q) => c((m) => env(m) && m.chegada === q), serie = (t, cor, q = t) => ({ t, cor, v: dias.soma(l.filter((m) => env(m) && m.chegada === q).map((m) => [m.dia])) });
  return html`${c(env) && !de('Campanha') ? html`<p class="aviso calmo"><b>Nenhum destes eventos veio de campanha.</b> O sistema avisa a Meta a cada ação real de um lead (preencheu, respondeu, marcou), venha de onde vier. Assim ela já aprende antes do primeiro anúncio.</p>` : ''}${kpis([{ r: 'Eventos entregues', v: n(c(env)), s: 'Aceitos pela Meta' }, { r: 'Vieram de campanha', v: n(de('Campanha')), s: `${n(de('Orgânico'))} sem anúncio · ${n(de('Prospecção'))} da prospecção` }, { r: 'Recusados', v: n(c(fal)), s: vai ? `${pt(pct(c(env), vai))} chegaram na Meta` : 'Nada saiu no período' }, { r: 'Último envio', v: ult ? quando(ult).split(' · ')[0] : TRACO, s: ult ? `Às ${quando(ult).split(' · ')[1]}, horário de Brasília` : 'Nada saiu no período' }])}
  ${cartao('O que a Meta recebe', html`<ol class="evs">${ls.map((x) => evento(x))}</ol>${legenda([{ cor: 's1', t: 'De campanha' }, { cor: 's3', t: 'Sem campanha' }, { cor: 's6', t: 'Na fila' }, { cor: 'ruim', t: 'Recusados' }])}${mais('eventos', 'Ver tudo em tabela', tabelaH('eventos', [{ k: 't', t: 'Evento', v: (x) => x.t, c: (x) => html`<b>${x.t}</b><small class="abaixo">${x.s}</small>` }, { ...num('env', 'Entregues'), padrao: 'desc' }, num('camp', 'De campanha'), D_(num('fila', 'Na fila')), num('fal', 'Recusados'), D_(num('can', 'Cancelados')), { k: 'ult', t: 'Último', num: 1, v: (x) => x.ult, c: (x) => quando(x.ult) }], ls, est.tabs?.eventos || {}), 'lista')}`, { sub: 'Do primeiro contato até a venda', nota: 'Cancelados são quase sempre testes, que não vão para a Meta. Os filtros de campanha e criativo não valem aqui.' })}
  ${dobras([['dias', 'Entregas por dia', `${n(c(env))} no período`, cartao('Entregas por dia', colunas(dias.l, [serie('De campanha', 's1', 'Campanha'), serie('Formulário, sem anúncio', 's3', 'Orgânico'), serie('Prospecção', 's4'), serie('Sem lead ligado', 's6', 'Sem lead')].filter((s, i) => !i || s.v.some(Boolean))), { sub: dias.semanal ? 'Por semana' : 'Por dia e origem do lead' })]])}`;
}
export function planilha() {
  if (!ultimo) return false;
  csv(`psai-${ultimo.id}`, ultimo.cs.map((c) => [c.t, (x) => { const v = c.v(x); return typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : v; }]), ultimo.ls); return true;
}
