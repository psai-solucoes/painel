// Metas: as metas da empresa para 2027, o ritmo de vendas para chegar lá e a recompensa de cada marco. O faturamento soma as vendas registradas no CRM em 2027.
import { D } from '../dados.js';
import { html, bruto, n, plural, maiuscula, reais, dia, dm, hoje, difDias } from '../util.js';
import { cabeca, cartao, kpis, numeros, selo, tic, anel } from '../pecas.js';

export const facetas = [], busca = '', semBarra = true, semPeriodo = true, semTestes = true, semLeads = true;
export const base = () => [], planilha = () => false;
export const ANO = '2027';
export const topo = () => cabeca(`Metas ${ANO}`, 'Onde a PSAI quer chegar, o ritmo para chegar lá e o prêmio de cada marco.');

export const METAS = [
  { k: 'faturamento', t: 'Faturamento no ano', alvo: 500000, s: 'soma das vendas registradas no CRM' },
  { k: 'recorrencia', t: 'Recorrência', alvo: 100000, s: 'receita que se repete todo mês' },
  { k: 'caixa', t: 'Caixa', alvo: 100000, s: 'dinheiro guardado na empresa' },
];
const ALVO = METAS[0].alvo;
export const MARCOS = [
  { v: 150000, t: 'Viagem pelo Brasil com a família', s: 'Os 3 sócios e as famílias, para um lugar onde nenhum dos 3 foi.', i: 'mapa', c: 'ciano' },
  { v: 250000, t: 'Setup novo de trabalho', s: 'Equipamento novo para trabalhar.', i: 'painel', c: 'violeta' },
  { v: 500000, t: 'Viagem de 10 dias para a Europa', s: 'Os 3 sócios, paga pela empresa. Orçamento de R$ 60 mil.', i: 'bussola', c: 'bom' },
];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/* Valor médio de uma venda: o que o sócio digitou fica guardado neste navegador; sem isso, usa a média das vendas reais. */
const GUARDA = 'psai.ticket';
let memoria = null;
const guardado = () => { try { return Number(localStorage.getItem(GUARDA)) || memoria; } catch { return memoria; } };
export function definirTicket(v) {
  const x = Number(String(v).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); memoria = x > 0 ? x : null;
  try { memoria ? localStorage.setItem(GUARDA, String(memoria)) : localStorage.removeItem(GUARDA); } catch { /* fica na memória */ }
}
const reaisVendidos = () => D.leads.filter((l) => !l.teste && l.valor_venda > 0);
export function ticket() {
  const v = reaisVendidos(), media = v.length ? v.reduce((a, l) => a + l.valor_venda, 0) / v.length : null;
  return { valor: guardado() || media, media, n: v.length, digitado: !!guardado() };
}

const rs = (v) => reais(Math.ceil(v));
const pc = (v, a) => Math.min(100, Math.round((v / a) * 100));
export function faturamento() {
  const vendas = D.leads.filter((l) => !l.teste && l.valor_venda && dia(l.venda_em)?.startsWith(ANO));
  return { total: vendas.reduce((a, l) => a + l.valor_venda, 0), vendas, ultima: vendas.map((l) => l.venda_em).sort().pop() };
}

const diasNoMes = (m) => new Date(Date.UTC(+ANO, m + 1, 0)).getUTCDate();
const uteis = (m, de, ate) => { let k = 0; for (let d = de; d <= ate; d++) { const s = new Date(Date.UTC(+ANO, m, d)).getUTCDay(); if (s && s < 6) k++; } return k; };
const quantas = (v, t) => (t && v > 0 ? Math.ceil(v / t) : 0);

// Ritmo: a meta do mês é o que falta do ano dividido pelos meses que sobram (o mês atual conta). Antes de 2027, o mês de referência é janeiro.
export function ritmo(f = faturamento(), h = hoje()) {
  const antes = h < `${ANO}-01-01`, depois = h > `${ANO}-12-31`;
  const m = antes ? 0 : depois ? 11 : Number(h.slice(5, 7)) - 1, d = antes ? 1 : depois ? diasNoMes(11) + 1 : Number(h.slice(8, 10));
  const porMes = MESES.map(() => 0);
  for (const l of f.vendas) porMes[Number(dia(l.venda_em).slice(5, 7)) - 1] += l.valor_venda;
  const antesDoMes = porMes.slice(0, m).reduce((a, v) => a + v, 0), mesesRestam = 12 - m;
  const metaMes = Math.max(0, (ALVO - antesDoMes) / mesesRestam), vendidoMes = porMes[m], faltaMes = Math.max(0, metaMes - vendidoMes);
  const dias = Math.max(0, diasNoMes(m) - d + 1), diasUteis = dias ? uteis(m, d, diasNoMes(m)) : 0;
  return { antes, depois, m, porMes, metaMes, vendidoMes, faltaMes, dias, diasUteis, mesesRestam, faltaAno: Math.max(0, ALVO - f.total), plano: ALVO / 12 };
}
// Em que mês cada marco chega se, deste mês em diante, a empresa vender a meta do mês.
const mesDoMarco = (v, f, r) => { const k = r.metaMes ? Math.ceil((v - f.total) / r.metaMes) : 1; return r.m + k - 1 > 11 ? null : MESES[r.m + k - 1]; };

// Uma linha da lista "quanto falta": ícone, nome, valor, vendas e a barra do que já entrou.
const linhaFalta = ({ i, tom, t, s, v, q, p }) => html`<li>${tic(i, tom)}<div><b>${t}</b>${s ? html`<small>${s}</small>` : ''}${p == null ? '' : html`<div class="trilho"><i style="width:${p}%"></i></div>`}</div><div class="falta-v"><strong>${v}</strong>${q ? html`<small>${q}</small>` : ''}</div></li>`;
function quadroRitmo(f, r, t) {
  const tk = t.valor, vendas = (v) => (tk ? plural(quantas(v, tk), 'venda', 'vendas') : '');
  const campo = html`<label class="meta-tk"><span>Valor médio de uma venda</span><input data-muda="ticket" inputmode="decimal" placeholder="Ex.: 5.000" value="${t.digitado ? String(t.valor).replace('.', ',') : ''}" aria-label="Valor médio de uma venda, em reais"></label>`;
  const origem = t.digitado ? `Valor digitado neste navegador.${t.media ? ` A média real das vendas é ${reais(t.media)}.` : ''}` : t.media ? `Hoje usa a média das ${t.n} vendas registradas. Digite outro valor para simular.` : 'Ainda não há venda registrada. Digite um valor para ver quantas vendas faltam em cada linha.';
  const mes = MESES[r.m], sub = r.antes ? `${mes} ainda não começou` : r.depois ? `O ano de ${ANO} terminou` : 'Quanto vender e em quantas vendas';
  return cartao(r.depois ? `Ritmo de ${ANO}` : `Ritmo de ${mes.toLowerCase()} de ${ANO}`, html`${numeros([
    { r: 'Meta do mês', v: rs(r.metaMes), s: r.m ? `O que falta do ano dividido por ${r.mesesRestam} meses` : `${reais(ALVO)} divididos por 12 meses`, i: 'alvo' },
    { r: 'Vendido no mês', v: reais(r.vendidoMes), s: r.metaMes ? `${pc(r.vendidoMes, r.metaMes)}% da meta do mês` : '', i: 'trofeu', tom: 'bom' },
    { r: 'Falta no mês', v: rs(r.faltaMes), s: r.faltaMes ? vendas(r.faltaMes) : 'Meta do mês batida', i: 'sobe', tom: 'violeta' },
    { r: 'Dias restantes', v: String(r.dias), s: `${plural(r.diasUteis, 'dia útil', 'dias úteis')}${r.faltaMes && r.diasUteis ? `, ${rs(r.faltaMes / r.diasUteis)} em cada um` : ''}`, i: 'cal', tom: 'ciano' }])}
    <div class="meta-c">${tic('cifra', 'violeta')}${campo}<small>${origem}</small></div>
    <ul class="falta">
      ${linhaFalta({ i: 'alvo', tom: 'azul', t: 'Meta do ano', s: `Fechar ${reais(ALVO)} em ${ANO}`, v: `Faltam ${reais(r.faltaAno)}`, q: vendas(r.faltaAno), p: pc(f.total, ALVO) })}
      ${linhaFalta({ i: 'graf', tom: 'neutro', t: 'Ritmo do ano', s: 'O mesmo valor em todos os meses', v: `${rs(r.plano)} por mês`, q: tk ? `${vendas(r.plano)} por mês` : '' })}
    </ul>`, { sub });
}

function quadroMeses(r, t) {
  let acum = 0;
  const linhas = MESES.map((nome, i) => { const meta = i > r.m ? r.metaMes : Math.max(0, (ALVO - acum) / (12 - i)); acum += r.porMes[i]; const esperado = r.plano * (i + 1), dif = acum - esperado, passou = !r.antes && (r.depois || i < r.m); return { nome, i, meta, vendido: r.porMes[i], acum, esperado, dif, passou }; });
  const sit = (x) => (x.i === r.m && !r.antes && !r.depois ? (r.faltaMes ? html`<span class="selo" data-tom="azul">Em andamento</span>` : selo('Meta batida', 'Concluiu')) : x.passou ? (x.dif >= 0 ? selo('No ritmo', 'Concluiu') : html`<span class="selo" data-tom="alerta">${rs(-x.dif)} atrás</span>`) : html`<small>Ainda não chegou</small>`);
  return cartao('Mês a mês', html`<ol class="meses">${linhas.map((x) => html`<li ${x.i === r.m && !r.depois ? bruto('aria-current="true"') : ''}><div class="mes-h"><b>${x.nome}</b>${sit(x)}</div><strong>${reais(x.vendido)}</strong><small>vendidos de ${rs(x.meta)}</small><div class="trilho"><i style="width:${x.meta ? pc(x.vendido, x.meta) : 0}%"></i></div><dl><div><dt>Acumulado</dt><dd>${reais(x.acum)}</dd></div><div><dt>Esperado até aqui</dt><dd>${rs(x.esperado)}</dd></div></dl></li>`)}</ol>`, { sub: `${rs(r.plano)} por mês para fechar ${reais(ALVO)}`, nota: 'A meta se ajusta sozinha: se um mês vender menos, o que faltou é dividido entre os meses que sobram.' });
}

// Meta só de janeiro de 2027: leads que chegaram pelos anúncios. Mesma conta da tela Campanhas: lead do formulário com campanha, no dia em que entrou (horário de Brasília).
export const META_LEADS = { de: `${ANO}-01-01`, ate: `${ANO}-01-31`, alvo: 50 };
export function leadsDeCampanha(h = hoje()) {
  const { de, ate, alvo } = META_LEADS, total = D.leads.filter((l) => !l.teste && l.formulario && l.pago && l.dia >= de && l.dia <= ate).length;
  const antes = h < de, depois = h > ate;
  return { total, alvo, falta: Math.max(0, alvo - total), antes, depois, dias: depois ? 0 : difDias(antes ? de : h, ate) + 1, comeca: antes ? difDias(h, de) : 0 };
}
function quadroLeads(x = leadsDeCampanha()) {
  const bateu = !x.falta, q = new URLSearchParams({ p: 'livre', de: META_LEADS.de, ate: META_LEADS.ate, tipo: 'Formulário, por anúncio' });
  const situacao = bateu ? selo('Meta batida', 'Concluiu') : x.antes ? selo('Ainda não começou') : x.depois ? html`<span class="selo" data-tom="alerta">Terminou, faltaram ${n(x.falta)}</span>` : selo('Em andamento');
  return cartao(`Leads de campanhas em janeiro de ${ANO}`, html`<div class="roda"><div class="roda-a">${anel(pc(x.total, x.alvo), bateu ? 'bom' : 'azul')}<div><strong>${n(x.total)} de ${n(x.alvo)}</strong><span>leads vindos de campanhas</span>${situacao}</div></div>${numeros([
    { r: 'Já entraram', v: n(x.total), s: x.antes ? `Conta a partir de ${dm(META_LEADS.de)}/${ANO}` : `${pc(x.total, x.alvo)}% da meta`, i: 'crm' },
    { r: x.depois ? 'Faltaram' : 'Faltam', v: n(x.falta), s: bateu ? 'Meta batida' : x.falta === 1 ? 'lead' : 'leads', i: 'alvo', tom: 'violeta' },
    { r: 'Dias restantes', v: n(x.dias), s: x.antes ? `Começa em ${plural(x.comeca, 'dia', 'dias')}` : x.depois ? 'Janeiro terminou' : 'Contando hoje', i: 'cal', tom: 'ciano' }])}</div>`, { sub: html`<a href="#/crm?${q}">Ver esses leads no CRM</a>`, nota: `Conta sozinho os leads do formulário que vieram de anúncio, de ${dm(META_LEADS.de)} a ${dm(META_LEADS.ate)}. Prospecção, quem chegou sem anúncio e testes ficam de fora.` });
}

export function corpo() {
  const f = faturamento(), r = ritmo(f), t = ticket(), comecou = !r.antes, prox = MARCOS.find((m) => f.total < m.v);
  const sub = (v) => (comecou ? `${pc(v, ALVO)}% da meta` : `Começa a contar em 01/01/${ANO}`);
  const trilha = html`<div class="meta-t"><div class="trilho g"><i style="width:${pc(f.total, ALVO)}%"></i></div>${MARCOS.map((m) => html`<span class="meta-m" style="left:${pc(m.v, ALVO)}%" data-ok="${f.total >= m.v}" title="${reais(m.v)}: ${m.t}"></span>`)}</div>
    <div class="meta-e"><span>R$ 0</span>${MARCOS.map((m) => html`<span style="left:${pc(m.v, ALVO)}%">R$ ${n(m.v / 1000)} mil</span>`)}</div>`;
  return html`${kpis([
    { r: METAS[0].t, v: reais(f.total), s: `de ${reais(ALVO)}. ${sub(f.total)}`, u: '#/crm?p=tudo&etapa=Venda', i: 'cifra', tom: 'azul' },
    ...METAS.slice(1).map((m) => ({ r: `Meta de ${m.t.toLowerCase()}`, v: reais(m.alvo), s: `${maiuscula(m.s)}. O painel ainda não mede este número`, i: m.k === 'caixa' ? 'banco' : 'sobe', tom: m.k === 'caixa' ? 'ciano' : 'bom' })),
  ])}
  ${quadroLeads()}
  ${quadroRitmo(f, r, t)}
  ${cartao(`Faturamento ${ANO}`, html`${trilha}<p class="meta-p">${f.vendas.length ? html`<b>${f.vendas.length} ${f.vendas.length === 1 ? 'venda' : 'vendas'}</b> em ${ANO}, a última em ${dm(dia(f.ultima))}. ` : html`Nenhuma venda registrada em ${ANO} ainda. `}${prox ? html`Faltam <b>${reais(prox.v - f.total)}</b> para: ${prox.t}.` : 'Todas as recompensas conquistadas.'}</p>`, { sub: html`<a href="#/crm?p=tudo&etapa=Venda">Ver vendas no CRM</a>` })}
  ${quadroMeses(r, t)}
  ${cartao('Recompensas', html`<ul class="premios">${MARCOS.map((m) => { const ok = f.total >= m.v, quandoChega = !ok && !r.depois && mesDoMarco(m.v, f, r); return html`<li data-ok="${ok}">${tic(m.i, m.c)}<small>Ao faturar ${reais(m.v)}</small><b>${m.t}</b><p>${m.s}</p><div class="trilho"><i style="width:${pc(f.total, m.v)}%"></i></div>${ok ? selo('Conquistada', 'Concluiu') : html`<em>Faltam ${reais(m.v - f.total)}${t.valor ? `, ${plural(quantas(m.v - f.total, t.valor), 'venda', 'vendas')}` : ''}</em>`}${ok || r.depois ? '' : html`<small>${quandoChega ? `Batendo a meta do mês, chega em ${quandoChega.toLowerCase()}` : 'Nem batendo a meta do mês chega até dezembro'}</small>`}</li>`; })}</ul>`, { sub: 'Pelo faturamento do ano todo', nota: 'O faturamento soma as vendas com valor e data de fechamento preenchidos no lead (CRM, botão Venda fechada). Testes ficam de fora.' })}`;
}
