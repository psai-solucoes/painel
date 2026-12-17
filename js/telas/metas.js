// Metas: as metas da empresa para 2027 e a recompensa de cada marco. O faturamento soma as vendas registradas no CRM em 2027.
import { D } from '../dados.js';
import { html, reais, dia, dm } from '../util.js';
import { cabeca, cartao, kpis, selo, ic } from '../pecas.js';

export const facetas = [], busca = '', semBarra = true, semPeriodo = true, semTestes = true, semLeads = true;
export const base = () => [], planilha = () => false;
export const ANO = '2027';
export const topo = () => cabeca(`Metas ${ANO}`, 'Onde a PSAI quer chegar no ano e o que os sócios ganham a cada marco.');

export const METAS = [
  { k: 'faturamento', t: 'Faturamento no ano', alvo: 500000, s: 'soma das vendas registradas no CRM' },
  { k: 'recorrencia', t: 'Recorrência', alvo: 100000, s: 'receita que se repete todo mês' },
  { k: 'caixa', t: 'Caixa', alvo: 100000, s: 'dinheiro guardado na empresa' },
];
export const MARCOS = [
  { v: 150000, t: 'Viagem pelo Brasil com a família', s: 'Os 3 sócios e as famílias, para um lugar onde nenhum dos 3 foi.', i: 'casa' },
  { v: 250000, t: 'Setup novo de trabalho', s: 'Equipamento novo para trabalhar.', i: 'raio' },
  { v: 500000, t: 'Viagem de 10 dias para a Europa', s: 'Os 3 sócios, paga pela empresa. Orçamento de R$ 60 mil.', i: 'alvo' },
];

const pc = (v, a) => Math.min(100, Math.round((v / a) * 100));
export function faturamento() {
  const vendas = D.leads.filter((l) => !l.teste && l.valor_venda && dia(l.venda_em)?.startsWith(ANO));
  return { total: vendas.reduce((a, l) => a + l.valor_venda, 0), vendas, ultima: vendas.map((l) => l.venda_em).sort().pop() };
}

export function corpo() {
  const f = faturamento(), comecou = dia(Date.now()) >= `${ANO}-01-01`, prox = MARCOS.find((m) => f.total < m.v);
  const sub = (v) => (comecou ? `${pc(v, 500000)}% da meta` : `conta a partir de 01/01/${ANO}`);
  const trilha = html`<div class="meta-t"><div class="trilho g"><i style="width:${pc(f.total, 500000)}%"></i></div>${MARCOS.map((m) => html`<span class="meta-m" style="left:${pc(m.v, 500000)}%" data-ok="${f.total >= m.v}" title="${reais(m.v)}: ${m.t}"></span>`)}</div>
    <div class="meta-e"><span>R$ 0</span>${MARCOS.map((m) => html`<span style="left:${pc(m.v, 500000)}%">${reais(m.v)}</span>`)}</div>`;
  return html`${kpis([
    { r: METAS[0].t, v: reais(f.total), s: `de ${reais(METAS[0].alvo)}. ${sub(f.total)}`, u: '#/crm?p=tudo&etapa=Venda' },
    ...METAS.slice(1).map((m) => ({ r: m.t, v: 'Sem medição', s: `meta de ${reais(m.alvo)}: ${m.s}. O painel ainda não tem esse número` })),
  ])}
  ${cartao(`Faturamento ${ANO}`, html`${trilha}<p class="meta-p">${f.vendas.length ? html`<b>${f.vendas.length} ${f.vendas.length === 1 ? 'venda' : 'vendas'}</b> em ${ANO}, a última em ${dm(dia(f.ultima))}. ` : html`Nenhuma venda registrada em ${ANO} ainda. `}${prox ? html`Faltam <b>${reais(prox.v - f.total)}</b> para: ${prox.t}.` : 'Todas as recompensas conquistadas.'}</p>`, { sub: html`<a href="#/crm?p=tudo&etapa=Venda">Ver vendas no CRM</a>` })}
  ${cartao('Recompensas', html`<ul class="metas-r">${MARCOS.map((m) => html`<li data-ok="${f.total >= m.v}"><span class="meta-i">${ic(m.i)}</span><div><small>Ao faturar ${reais(m.v)}</small><b>${m.t}</b><p>${m.s}</p></div>${f.total >= m.v ? selo('Conquistada', 'Concluiu') : html`<em>faltam ${reais(m.v - f.total)}</em>`}</li>`)}</ul>`, { sub: 'do ano todo, pelo faturamento', nota: 'O faturamento conta só as vendas com valor e data de fechamento preenchidos no lead (CRM, botão Venda fechada). Leads de teste ficam de fora.' })}`;
}
