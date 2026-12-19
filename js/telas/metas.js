// Metas: as metas da empresa para 2027, o ritmo de vendas para chegar lá e a recompensa de cada marco. O faturamento soma as vendas registradas no CRM em 2027.
import { D } from '../dados.js';
import { html, bruto, n, plural, reais, dia, dm, hoje, difDias } from '../util.js';
import { cabeca, cartao, kpis, selo, ic } from '../pecas.js';

export const facetas = [], busca = '', semBarra = true, semPeriodo = true, semTestes = true, semLeads = true;
export const base = () => [], planilha = () => false;
export const ANO = '2027';
export const topo = () => cabeca(`Metas ${ANO}`, 'Onde a PSAI quer chegar no ano, o ritmo de vendas para chegar lá e o que os sócios ganham a cada marco.');

export const METAS = [
  { k: 'faturamento', t: 'Faturamento no ano', alvo: 500000, s: 'soma das vendas registradas no CRM' },
  { k: 'recorrencia', t: 'Recorrência', alvo: 100000, s: 'receita que se repete todo mês' },
  { k: 'caixa', t: 'Caixa', alvo: 100000, s: 'dinheiro guardado na empresa' },
];
const ALVO = METAS[0].alvo;
export const MARCOS = [
  { v: 150000, t: 'Viagem pelo Brasil com a família', s: 'Os 3 sócios e as famílias, para um lugar onde nenhum dos 3 foi.', i: 'casa' },
  { v: 250000, t: 'Setup novo de trabalho', s: 'Equipamento novo para trabalhar.', i: 'raio' },
  { v: 500000, t: 'Viagem de 10 dias para a Europa', s: 'Os 3 sócios, paga pela empresa. Orçamento de R$ 60 mil.', i: 'alvo' },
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

function quadroRitmo(f, r, t) {
  const tk = t.valor, vendas = (v) => (tk ? html`<b>${quantas(v, tk)}</b> ${quantas(v, tk) === 1 ? 'venda' : 'vendas'}` : html`<span class="meta-q">informe o valor médio</span>`);
  const campo = html`<label class="meta-tk"><span>Valor médio de uma venda</span><input data-muda="ticket" inputmode="decimal" placeholder="Ex.: 5.000" value="${t.digitado ? String(t.valor).replace('.', ',') : ''}" aria-label="Valor médio de uma venda, em reais"></label>`;
  const origem = t.digitado ? `valor digitado neste navegador${t.media ? `. Média real das vendas: ${reais(t.media)}` : ''}` : t.media ? `média das ${t.n} vendas registradas. Digite outro valor para simular` : 'ainda não há venda registrada. Digite um valor para calcular as vendas';
  const mes = MESES[r.m], quando = r.antes ? `${mes} de ${ANO} (ainda não começou)` : r.depois ? `o ano de ${ANO} terminou` : `${mes} de ${ANO}`;
  const blocos = [
    ['Meta do mês', rs(r.metaMes), r.m ? `o que falta do ano dividido pelos ${r.mesesRestam} meses que sobram` : `${reais(ALVO)} dividido por 12 meses`],
    ['Vendido no mês', reais(r.vendidoMes), r.metaMes ? `${pc(r.vendidoMes, r.metaMes)}% da meta do mês` : ''],
    ['Falta no mês', rs(r.faltaMes), r.faltaMes ? vendas(r.faltaMes) : 'meta do mês batida'],
    ['Dias restantes', String(r.dias), `${r.diasUteis} ${r.diasUteis === 1 ? 'dia útil' : 'dias úteis'}${r.faltaMes && r.diasUteis ? `. ${rs(r.faltaMes / r.diasUteis)} por dia útil` : ''}`],
  ];
  return cartao(`Ritmo de ${quando}`, html`<div class="meta-k">${blocos.map(([a, b, c]) => html`<div><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`)}</div>
    <div class="meta-c">${campo}<small>${origem}</small></div>
    <ul class="meta-l">
      <li><span>Para bater o ano faltam</span><b>${reais(r.faltaAno)}</b><em>${vendas(r.faltaAno)}</em></li>
      ${MARCOS.filter((x) => x.v > f.total).map((x) => html`<li><span>${x.t} (${reais(x.v)}): faltam</span><b>${reais(x.v - f.total)}</b><em>${vendas(x.v - f.total)}${r.depois ? '' : mesDoMarco(x.v, f, r) ? `. Batendo a meta do mês, chega em ${mesDoMarco(x.v, f, r).toLowerCase()}` : `. Nem batendo a meta do mês chega até dezembro`}</em></li>`)}
      <li><span>Ritmo da meta, todo mês</span><b>${rs(r.plano)}</b><em>${vendas(r.plano)}${tk ? ' por mês' : ''}</em></li>
    </ul>`, { sub: 'quanto vender e em quantas vendas' });
}

function quadroMeses(r, t) {
  let acum = 0;
  const linhas = MESES.map((nome, i) => { const meta = i > r.m ? r.metaMes : Math.max(0, (ALVO - acum) / (12 - i)); acum += r.porMes[i]; const esperado = r.plano * (i + 1), dif = acum - esperado, passou = !r.antes && (r.depois || i < r.m); return { nome, i, meta, vendido: r.porMes[i], acum, esperado, dif, passou }; });
  return cartao('Mês a mês', html`<div class="meta-tab"><table><thead><tr><th>Mês</th><th>Meta</th><th>Vendido</th><th>Acumulado</th><th>Esperado até o fim do mês</th><th>Situação</th></tr></thead><tbody>${linhas.map((x) => html`<tr ${x.i === r.m && !r.depois ? bruto('aria-current="true"') : ''}><td>${x.nome}</td><td>${rs(x.meta)}</td><td>${x.vendido ? reais(x.vendido) : '–'}</td><td>${reais(x.acum)}</td><td>${rs(x.esperado)}</td><td>${x.i === r.m && !r.antes && !r.depois ? (r.faltaMes ? html`<span class="selo" data-tom="neutro">Em andamento, faltam ${rs(r.faltaMes)}</span>` : selo('Meta do mês batida', 'Concluiu')) : x.passou ? (x.dif >= 0 ? selo('No ritmo', 'Concluiu') : html`<span class="selo" data-tom="alerta">${rs(-x.dif)} atrás</span>`) : html`<span class="meta-q">a vir</span>`}</td></tr>`)}</tbody></table></div>`, { sub: `meta de ${rs(r.plano)} por mês para fechar ${reais(ALVO)}`, nota: `A meta do mês atual e dos próximos se ajusta sozinha: se um mês vender menos, o que faltou é dividido entre os meses que sobram.${t.valor ? '' : ' Digite o valor médio de uma venda no quadro acima para ver quantas vendas cada valor representa.'}` });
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
  const blocos = [
    ['Meta', n(x.alvo), 'leads vindos de campanhas'],
    ['Já entraram', n(x.total), x.antes ? `conta a partir de ${dm(META_LEADS.de)}/${ANO}` : `${pc(x.total, x.alvo)}% da meta`],
    [x.depois ? 'Faltaram' : 'Faltam', n(x.falta), bateu ? 'meta batida' : x.falta === 1 ? 'lead' : 'leads'],
    ['Dias restantes', n(x.dias), x.antes ? `janeiro inteiro. Começa em ${plural(x.comeca, 'dia', 'dias')}` : x.depois ? 'janeiro terminou' : 'contando hoje'],
  ];
  return cartao(`Leads de campanhas em janeiro de ${ANO}`, html`<div class="meta-k">${blocos.map(([a, b, c]) => html`<div><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`)}</div>
    <div class="meta-t"><div class="trilho g"><i style="width:${pc(x.total, x.alvo)}%"></i></div></div>
    <p class="meta-p">${situacao}</p>`, { sub: html`<a href="#/crm?${q}">Ver esses leads no CRM</a>`, nota: `Meta só de janeiro. Conta sozinho os leads do formulário que vieram de anúncio e entraram de ${dm(META_LEADS.de)} a ${dm(META_LEADS.ate)}, como na tela Campanhas. Prospecção dos SDRs, quem chegou fora de anúncio e leads de teste ficam de fora.` });
}

export function corpo() {
  const f = faturamento(), r = ritmo(f), t = ticket(), comecou = !r.antes, prox = MARCOS.find((m) => f.total < m.v);
  const sub = (v) => (comecou ? `${pc(v, ALVO)}% da meta` : `conta a partir de 01/01/${ANO}`);
  const trilha = html`<div class="meta-t"><div class="trilho g"><i style="width:${pc(f.total, ALVO)}%"></i></div>${MARCOS.map((m) => html`<span class="meta-m" style="left:${pc(m.v, ALVO)}%" data-ok="${f.total >= m.v}" title="${reais(m.v)}: ${m.t}"></span>`)}</div>
    <div class="meta-e"><span>R$ 0</span>${MARCOS.map((m) => html`<span style="left:${pc(m.v, ALVO)}%">${reais(m.v)}</span>`)}</div>`;
  return html`${kpis([
    { r: METAS[0].t, v: reais(f.total), s: `de ${reais(ALVO)}. ${sub(f.total)}`, u: '#/crm?p=tudo&etapa=Venda' },
    ...METAS.slice(1).map((m) => ({ r: m.t, v: 'Sem medição', s: `meta de ${reais(m.alvo)}: ${m.s}. O painel ainda não tem esse número` })),
  ])}
  ${quadroLeads()}
  ${quadroRitmo(f, r, t)}
  ${cartao(`Faturamento ${ANO}`, html`${trilha}<p class="meta-p">${f.vendas.length ? html`<b>${f.vendas.length} ${f.vendas.length === 1 ? 'venda' : 'vendas'}</b> em ${ANO}, a última em ${dm(dia(f.ultima))}. ` : html`Nenhuma venda registrada em ${ANO} ainda. `}${prox ? html`Faltam <b>${reais(prox.v - f.total)}</b> para: ${prox.t}.` : 'Todas as recompensas conquistadas.'}</p>`, { sub: html`<a href="#/crm?p=tudo&etapa=Venda">Ver vendas no CRM</a>` })}
  ${quadroMeses(r, t)}
  ${cartao('Recompensas', html`<ul class="metas-r">${MARCOS.map((m) => html`<li data-ok="${f.total >= m.v}"><span class="meta-i">${ic(m.i)}</span><div><small>Ao faturar ${reais(m.v)}</small><b>${m.t}</b><p>${m.s}</p></div>${f.total >= m.v ? selo('Conquistada', 'Concluiu') : html`<em>faltam ${reais(m.v - f.total)}${t.valor ? `, ${quantas(m.v - f.total, t.valor)} vendas` : ''}</em>`}</li>`)}</ul>`, { sub: 'do ano todo, pelo faturamento', nota: 'O faturamento conta só as vendas com valor e data de fechamento preenchidos no lead (CRM, botão Venda fechada). Leads de teste ficam de fora.' })}`;
}
