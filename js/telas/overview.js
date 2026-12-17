// Visão geral: só os números do período, do anúncio até a venda. Não aponta gargalo, porque ainda não há histórico para comparar.
import { D, COLUNAS, chegada } from '../dados.js';
import { html, n, pct, pt, brl, dur, dm, TRACO, plural } from '../util.js';
import { cartao, funil, colunas, tabelaH, rosca, delta, vazio, tomDe, dobras, kpis } from '../pecas.js';
import { est, ir, dentro, diasDe, passa, comTestes, escolha } from '../filtros.js';
import { ehLead, soma, evasao, fatos } from '../contas.js';

const SEM_GASTO = 'sem gasto registrado', FORM = 'checagem';

function formulario(fs, ls, ev) {
  const c = (g) => fs.filter(g).length, abriu = fs.length, comp = c((x) => x.sit === 'concluiu'), parc = c((x) => x.sit === 'parcial'), fora = c((x) => x.sit === 'fora'), meio = c((x) => x.sit === 'abandonou'), so = c((x) => x.sit === 'abriu'), agora = c((x) => x.sit === 'agora');
  const portas = html`<span class="portas"><a class="bt2" href="${ir('gerencial', 'anti-curioso')}">Ver respostas</a><a class="bt2" href="${ir('formularios', 'preenchimentos')}">Ver um a um</a></span>`;
  if (!abriu) return cartao('Como o formulário está recebendo', vazio('Ninguém abriu o formulário neste período.'), { sub: portas });
  const faixas = [['Terminaram', comp, 'bom'], ['Deixaram WhatsApp e pararam', parc, 'alerta'], ['Fora do perfil', fora, 'neutro'], ['Pararam antes do WhatsApp', meio, 'ruim'], ['Só abriram', so, 'apagado'], ['Preenchendo agora', agora, 'azul']].filter((x) => x[1]);
  return cartao('Como o formulário está recebendo', html`<p class="txt">De <b>${plural(abriu, 'visita', 'visitas')}</b>, <b>${n(comp)}</b> ${comp === 1 ? 'terminou' : 'terminaram'} (${pt(pct(comp, abriu))}), <b>${n(parc)}</b> ${parc === 1 ? 'deixou' : 'deixaram'} o WhatsApp sem terminar e <b>${n(so)}</b> ${so === 1 ? 'saiu' : 'saíram'} sem responder nada.</p>
  <div class="faixa" role="img" aria-label="${faixas.map(([t, v]) => `${t}: ${v}`).join('; ')}">${faixas.map(([t, v, k]) => html`<i data-tom="${k}" style="flex-grow:${v}" data-dica="${t}: ${n(v)} (${pt(pct(v, abriu))})"></i>`)}</div><ul class="leg">${faixas.map(([t, v, k]) => html`<li><i data-tom="${k}"></i>${t} <b>${n(v)}</b> <em>${pt(pct(v, abriu))}</em></li>`)}</ul>
  <h3 class="sub-t">Evasão por página</h3><ol class="evas">${ev.map((e) => html`<li><span class="e-n">${e.i + 1}</span><span class="e-t">${e.titulo}</span><span class="e-c">${n(e.chegaram)} ${e.chegaram === 1 ? 'chegou' : 'chegaram'}</span><b>${e.queda ? `-${pt(e.queda)}` : e.chegaram ? '0%' : TRACO}</b><span class="trilho"><i style="width:${e.queda || 0}%"></i></span><small>${e.pararam ? `${plural(e.pararam, 'pessoa parou', 'pessoas pararam')} aqui` : e.chegaram ? 'ninguém parou aqui' : 'ninguém chegou ainda'}</small></li>`)}</ol>`,
  { sub: portas, nota: `A barra mostra quanto cada página perde de quem chegou nela.${fora ? ' Quem está fora do perfil sai por regra e não conta como evasão.' : ''} No CRM ficaram ${n(ls.length)} ${ls.length === 1 ? "lead" : "leads"}: ${n(ls.filter((x) => !x.parcial).length)} com o formulário completo e ${n(ls.filter((x) => x.parcial).length)} incompleto.` });
}

const CHEG = ['Campanha', 'Orgânico', 'Prospecção'];
// Quando a pessoa chega clicando numa campanha (ou conjunto, criativo, origem), diz de quem são os números.
function foco(facetas) {
  const l = facetas.flatMap((f) => escolha(f.k).map((v) => `${f.t}: ${v}`)); if (!l.length) return '';
  return html`<p class="aviso calmo foco"><span>Visão geral de <b>${l.join(' · ')}</b></span><span class="portas"><a class="bt2" href="${ir('gerencial', 'campanhas')}">Voltar para Campanhas</a><a class="bt2" href="${ir('gerencial', '')}">Ver tudo</a></span></p>`;
}

export function overview(xs, inv, per, { base, invest, facetas, aviso }) {
  const junta = (x, i) => { const r = soma(x, i), f = x.filter((y) => !ehLead(y)); r.form = { comecou: f.filter((y) => y.comecou && !['agora', 'fora'].includes(y.sit)).length, concluiu: f.filter((y) => y.sit === 'concluiu').length }; return r; };
  const N = junta(xs, inv), xa = per.antes ? base(per.antes).filter((x) => passa(x, facetas)) : [], A = xa.length ? junta(xa, invest(per.antes)) : null;
  const f = D.formularios.find((x) => x.slug === FORM), fs = xs.filter((x) => !ehLead(x) && x.slug === FORM), ls = xs.filter(ehLead), ev = evasao(fs, f);
  const prosp = D.leads.filter((x) => !x.formulario && (comTestes() || !x.teste) && dentro(per, x.dia) && passa(Object.assign(x, { canal: 'Prospecção' }), facetas)), todos = [...ls, ...prosp];
  const dd = (k, inverso) => (A && A[k] ? delta(N[k], A[k], { inverso }) : ''), $$ = (v) => (v == null ? null : brl(v));
  const dias = diasDe(per, ls.map((x) => x.dia)), serie = (g) => dias.soma(ls.filter(g).map((x) => [x.dia]));
  const cheg = CHEG.map((nome) => { const d = todos.filter((x) => chegada(x) === nome), r = soma(d, nome === 'Campanha' ? inv : []); return { nome, ...r }; }).filter((x) => x.leads || x.nome !== 'Prospecção');
  const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) }), tx = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(a(x), b(x)), c: (x) => pt(pct(a(x), b(x))) }), din = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => brl(x[k]) });
  const etapas = COLUNAS.map((c) => ({ c, v: CHEG.map((k) => todos.filter((l) => l.coluna === c && chegada(l) === k).length) })), usa = CHEG.map((k) => todos.some((l) => chegada(l) === k)), tot = todos.length;
  const capa = ev.find((e) => e.capa), conc = N.form.concluiu, com = N.form.comecou, pres = N.feitos + N.faltou;
  const dPer = per.de ? (per.de === per.ate ? dm(per.de) : `${dm(per.de)} a ${dm(per.ate)}`) : 'todo o período', comp = per.antes ? 'comparado ao período anterior' : 'no período';
  return html`${foco(facetas)}${kpis([
    { r: 'Investido', v: N.gasto ? brl(N.gasto) : TRACO, d: dd('gasto', 1), s: N.gasto ? dPer : SEM_GASTO },
    { r: 'Visitas ao formulário', v: n(N.visitas), d: dd('visitas'), s: dPer },
    { r: 'Leads', v: n(N.leads), d: dd('leads'), s: `${n(N.completo)} completos · ${n(N.parcial)} incompletos` },
    { r: 'Custo por lead', v: N.cpl == null ? TRACO : brl(N.cpl), d: dd('cpl', 1), s: N.gasto ? 'só leads de anúncio' : SEM_GASTO },
    { r: 'Diagnósticos marcados', v: n(N.diag), d: dd('diag'), s: `${pt(pct(N.diag, N.leads))} dos leads` },
    { r: 'Custo por diagnóstico', v: N.cpd == null ? TRACO : brl(N.cpd), d: dd('cpd', 1), s: N.gasto ? 'marcados por anúncio' : SEM_GASTO },
    { r: 'Diagnósticos feitos', v: n(N.feitos), d: dd('feitos'), s: `${plural(N.faltou, 'falta', 'faltas')}` },
    { r: 'Vendas', v: n(N.venda), d: dd('venda'), s: N.cpv == null ? comp : `${brl(N.cpv)} por venda` },
  ])}
  <div class="duas iguais">${cartao('Da visita à venda', funil([{ t: 'Visitas ao formulário', v: N.visitas }, { t: 'Começaram a responder', v: N.comecou, s: 'das visitas' }, { t: 'Viraram lead', v: N.leads, s: 'de quem começou' }, { t: 'Responderam a gente', v: N.falou, s: 'dos leads' }, { t: 'Diagnóstico marcado', v: N.diag, s: 'de quem respondeu' }, { t: 'Diagnóstico feito', v: N.feitos, s: 'dos marcados' }, { t: 'Venda', v: N.venda, s: 'dos diagnósticos' }]))}
  ${cartao('Taxas do período', fatos([
    ['Visita vira lead', pt(pct(N.leads, N.visitas)), `${n(N.leads)} de ${n(N.visitas)} visitas`],
    ['Saem na capa sem responder', pt(capa?.queda), capa ? `${n(capa.pararam)} de ${n(capa.chegaram)} visitas` : ''],
    ['De quem começa, termina', pt(pct(conc, com)), `${n(conc)} de ${n(com)}`],
    ['Leads no perfil', pt(pct(N.qual, N.leads)), `${n(N.qual)} de ${n(N.leads)} leads`],
    ['Lead vira diagnóstico', pt(pct(N.diag, N.leads)), `${n(N.diag)} de ${n(N.leads)} leads`],
    ['Comparecimento', pt(pct(N.feitos, pres)), `${n(N.feitos)} de ${n(pres)} reuniões`],
    ['Tempo até a 1ª mensagem', dur(N.contato), N.comContato ? `metade dos leads · ${plural(N.comContato, 'lead', 'leads')}` : ''],
  ].map(([k, v, d]) => [k, v, d ? html`<small class="fato-b">${d}</small>` : ''])), { sub: dPer, nota: 'Só os números, sem julgamento: ainda não há histórico suficiente para dizer o que é bom ou ruim.' })}</div>
  ${dobras([
    ['numeros', 'Números e custos', N.gasto ? `${brl(N.gasto)} investidos` : SEM_GASTO, html`${aviso()}<div class="duas iguais">${cartao('Dados da mídia', fatos([['Gasto', $$(N.gasto || null), dd('gasto', 1)], ['Impressões', N.imp || null], ['Alcance', N.alc || null], ['Frequência', N.alc ? (N.imp / N.alc).toFixed(1).replace('.', ',') : null], ['Custo por mil', $$(N.cpm)], ['Cliques no link', N.cli || null], ['Taxa de clique', N.imp ? pt(pct(N.cli, N.imp)) : null], ['Custo por clique', $$(N.cpc)], ['Visitas ao formulário', N.visitas, dd('visitas')]]), { sub: per.antes ? 'comparado ao período anterior' : 'no período' })}${cartao('No período', fatos([['Leads', N.leads, dd('leads')], ['Completos', N.completo, dd('completo')], ['Incompletos', N.parcial], ['Custo por lead', $$(N.cpl), dd('cpl', 1)], ['Custo por completo', $$(N.cpp), dd('cpp', 1)], ['Visita vira lead', pt(pct(N.leads, N.visitas))], ['Diagnóstico marcado', N.diag, dd('diag')], ['Custo por marcado', $$(N.cpd), dd('cpd', 1)], ['Diagnóstico feito', N.feitos], ['Custo por feito', $$(N.cpf), dd('cpf', 1)], ['Vendas', N.venda], ['Custo por venda', $$(N.cpv)]]), { sub: 'leads do formulário', nota: N.gasto ? 'Custos contam só os leads que vieram de anúncio.' : null })}</div>`],
    ['form', 'O formulário, página por página', `${n(N.form.concluiu)} de ${n(N.visitas)} terminaram`, formulario(fs, ls, ev)],
    ['cheg', 'Campanha, orgânico e prospecção', plural(todos.length, 'lead', 'leads'), cartao('Campanha, orgânico e prospecção', tabelaH('chegada', [{ k: 'nome', t: 'De onde veio', v: (x) => CHEG.indexOf(x.nome), c: (x) => html`<b>${x.nome}</b>`, padrao: 'asc' }, num('leads', 'Leads'), { ...num('falou', 'Falaram'), extra: 1 }, num('diag', 'Marcadas'), tx('tm', 'Lead vira reunião', (x) => x.diag, (x) => x.leads), num('feitos', 'Feitas'), { ...num('faltou', 'Faltas'), extra: 1 }, { ...tx('tc', 'Presença', (x) => x.feitos, (x) => x.feitos + x.faltou), extra: 1 }, { ...num('proposta', 'Propostas'), extra: 1 }, num('venda', 'Vendas'), din('cpl', 'Custo/lead'), din('cpd', 'Custo/reunião')], cheg, est.tabs?.chegada || {}, { total: { nome: 'Total', ...soma(todos, inv) } }), { sub: html`<a class="bt2" href="${ir('agenda')}">Ver agendamentos</a>`, nota: 'Campanha é quem veio de anúncio. Orgânico é quem chegou ao formulário sem anúncio. Prospecção é quem a gente procurou. Conta pela data em que o lead entrou. O custo divide o gasto só por quem veio de anúncio.' })],
    ['etapas', 'Etapa no CRM', `${n(N.parcial)} com formulário incompleto`, html`<div class="duas inv">${cartao('Etapa no CRM', tot ? html`<ul class="leg">${CHEG.map((k, i) => (usa[i] ? html`<li><i style="background:var(--s${i + 1})"></i>${k}</li>` : ''))}</ul><ul class="etapas">${etapas.map((e) => { const q = e.v.reduce((a, b) => a + b, 0); return html`<li><span class="selo" data-tom="${tomDe(e.c)}">${e.c}</span><span class="trilho">${e.v.map((v, i) => (v ? html`<i style="width:${(v / tot) * 100}%;background:var(--s${i + 1})" data-dica="${e.c} · ${CHEG[i]}: ${n(v)}"></i>` : ''))}</span><b>${n(q)}</b><em>${pt(pct(q, tot))}</em></li>`; })}</ul>` : vazio('Nenhum lead no período.'), { sub: html`<a class="bt2" href="${ir('crm')}">Abrir CRM</a>` })}${cartao('Completo ou incompleto', rosca([['Completo', N.completo], ['Incompleto', N.parcial]].filter((x) => x[1])), { sub: 'leads do formulário', nota: 'Incompleto é quem deixou o WhatsApp e não terminou. Os dois viram lead no CRM.' })}</div>`],
    ['dias', 'Leads do formulário por dia', plural(N.leads, 'lead', 'leads'), cartao('Leads do formulário por dia', colunas(dias.l, [{ t: 'Completos', cor: 's3', v: serie((x) => !x.parcial) }, { t: 'Incompletos', cor: 's5', v: serie((x) => x.parcial) }]), { sub: dias.semanal ? 'por semana' : 'por dia' })]])}`;
}
