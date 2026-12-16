// Overview: a leitura do período inteiro, do anúncio até a venda.
import { D, COLUNAS, chegada } from '../dados.js';
import { html, n, pct, pt, brl, dur, dm, conta, TRACO, plural } from '../util.js';
import { ic, cartao, funil, colunas, tabelaH, rosca, delta, vazio, tomDe } from '../pecas.js';
import { est, ir, dentro, diasDe, passa, comTestes } from '../filtros.js';
import { REGUA, julga, ehLead, soma, evasao, fatos } from '../contas.js';

const SEM_GASTO = 'sem gasto registrado', FORM = 'checagem';
const NOMES = { capa: 'Evasão na capa', pagina: 'Evasão nas páginas', conclusao: 'Conclusão do formulário', cpl: 'Custo por lead', cpd: 'Custo por diagnóstico', perfil: 'Leads no perfil', comparecimento: 'Comparecimento', contato: 'Tempo até o 1º contato' };

function custo(v, antes, base, um) {
  if (v == null) return { sinal: { tom: 'neutro', grav: 0 }, base: base || SEM_GASTO };
  if (!antes) return { sinal: { tom: 'neutro', grav: 0 }, base: um };
  return { sinal: julga(((v - antes) / antes) * 100, REGUA.custo), base: `${um} · antes ${brl(antes)}` };
}
function montaSinais(N, A, ev) {
  const capa = ev.find((e) => e.capa), pags = ev.filter((e) => !e.capa && e.chegaram >= REGUA.pagina.base), pior = pags.sort((a, b) => b.queda - a.queda)[0] || ev.filter((e) => !e.capa).sort((a, b) => b.queda - a.queda)[0];
  const conc = N.form.concluiu, com = N.form.comecou, qCom = pct(conc, com), cl = custo(N.cpl, A?.cpl, N.gasto ? 'nenhum lead ainda' : null, plural(N.pagos, 'lead de anúncio', 'leads de anúncio')), cd = custo(N.cpd, A?.cpd, N.gasto ? 'nenhum marcado ainda' : null, plural(N.diagPagos, 'marcado por anúncio', 'marcados por anúncio'));
  const noDe = (v) => `${v} de referência`;
  return [
    { k: 'cpl', valor: brl(N.cpl), met: 'por lead', regua: 'régua: período anterior', ...cl, fazer: 'O lead ficou mais caro que no período anterior. Compare os criativos e pause o que traz visita e não traz lead.' },
    { k: 'cpd', valor: brl(N.cpd), met: 'por diagnóstico marcado', regua: 'régua: período anterior', ...cd, fazer: 'Marcar diagnóstico ficou mais caro. Veja se caiu a qualidade do lead ou se demorou o contato.' },
    { k: 'capa', valor: pt(capa?.queda), met: 'abrem e saem sem responder', sinal: julga(capa?.queda, REGUA.capa, capa?.chegaram), regua: `até ${REGUA.capa.limite}% é aceitável`, base: `${n(capa?.pararam)} de ${n(capa?.chegaram)} visitas`, fazer: 'A promessa do anúncio ou da página pode não bater com a capa. Teste título e imagem da capa.' },
    { k: 'pagina', valor: pt(pior?.queda), met: pior ? `em "${pior.titulo}"` : 'sem páginas', sinal: julga(pior?.queda, REGUA.pagina, pior?.chegaram), regua: `alerta acima de ${REGUA.pagina.bom}%`, base: pior ? `${n(pior.pararam)} de ${n(pior.chegaram)} pararam` : 'sem visitas', fazer: `É onde mais gente desiste depois de começar. Simplifique as perguntas de "${pior?.titulo}".` },
    { k: 'conclusao', valor: pt(qCom), met: 'de quem começa, termina', sinal: julga(qCom, REGUA.conclusao, com, true), regua: noDe(`${REGUA.conclusao.bom}%`), base: `${n(conc)} de ${n(com)} começaram`, fazer: 'Poucos terminam depois de começar. Veja abaixo em qual página eles param.' },
    { k: 'perfil', valor: pt(pct(N.qual, N.leads)), met: 'dos leads no perfil', sinal: julga(pct(N.qual, N.leads), REGUA.perfil, N.leads, true), regua: noDe(`${REGUA.perfil.bom}%`), base: `${n(N.qual)} de ${n(N.leads)} leads`, fazer: 'Está chegando gente fora do perfil. Reveja o público e a mensagem do anúncio.' },
    { k: 'comparecimento', valor: pt(pct(N.feitos, N.feitos + N.faltou)), met: 'apareceram na reunião', sinal: julga(pct(N.feitos, N.feitos + N.faltou), REGUA.comparecimento, N.feitos + N.faltou, true), regua: noDe(`${REGUA.comparecimento.bom}%`), base: `${plural(N.feitos, 'feita', 'feitas')} · ${plural(N.faltou, 'falta', 'faltas')}`, fazer: 'Muita falta. Confira se o lembrete e a confirmação estão saindo e se a reunião está longe demais da marcação.' },
    { k: 'contato', valor: dur(N.contato), met: 'até a 1ª mensagem', sinal: julga(N.contato, REGUA.contato, N.comContato), regua: `referência: até ${REGUA.contato.bom} min`, base: `${plural(N.comContato, 'lead', 'leads')} · horário de trabalho`, fazer: 'O lead espera demais pela primeira mensagem. Quanto mais cedo, mais conversa.' },
  ].map((s) => ({ ...s, nome: NOMES[s.k] }));
}
const ROT = { bom: 'Dentro da régua', alerta: 'Atenção', ruim: 'Gargalo', neutro: 'Ainda sem leitura' };

// Meio círculo com um traço por sinal avaliado.
function medidor(s) {
  const av = s.filter((x) => x.sinal.tom !== 'neutro'), ok = av.filter((x) => x.sinal.tom === 'bom').length, tot = Math.max(av.length, 1), arco = Math.PI * 80, vao = av.length > 1 ? 5 : 0, cada = (arco - vao * (tot - 1)) / tot;
  const ord = ['bom', 'alerta', 'ruim'].flatMap((t) => av.filter((x) => x.sinal.tom === t)), q = (t) => av.filter((x) => x.sinal.tom === t).length;
  return html`<div class="med"><svg viewBox="0 0 200 112" role="img" aria-label="${ok} de ${av.length} sinais dentro da régua"><path class="fundo" d="M20 100a80 80 0 0 1 160 0"/>${ord.map((x, i) => html`<path data-tom="${x.sinal.tom}" d="M20 100a80 80 0 0 1 160 0" stroke-dasharray="${cada} ${arco * 2}" stroke-dashoffset="${-i * (cada + vao)}"/>`)}</svg>
  <strong>${av.length ? html`${ok}<small>/${av.length}</small>` : TRACO}</strong><span>${av.length ? 'sinais dentro da régua' : 'sem base para avaliar'}</span>
  <p>${q('ruim') ? html`<em class="selo" data-tom="ruim">${q('ruim')} em gargalo</em>` : ''}${q('alerta') ? html`<em class="selo" data-tom="alerta">${q('alerta')} em atenção</em>` : ''}${s.length - av.length ? html`<em class="selo">${s.length - av.length} sem leitura</em>` : ''}</p></div>`;
}
function heroi(s, N, per) {
  const g = [...s].filter((x) => x.sinal.tom === 'ruim').sort((a, b) => b.sinal.grav - a.sinal.grav)[0] || s.find((x) => x.sinal.tom === 'alerta'), av = s.some((x) => x.sinal.tom !== 'neutro');
  const dias = per.de ? (per.de === per.ate ? dm(per.de) : `${dm(per.de)} a ${dm(per.ate)}`) : 'todo o período';
  return html`<section class="card hero painelzao">${medidor(s)}<div class="leit"><span class="hero-r">Leitura do período · ${dias}</span>
    <h2>${g ? html`<i data-tom="${g.sinal.tom}"></i>${g.sinal.tom === 'ruim' ? 'Gargalo' : 'Atenção'} · ${g.nome}` : av ? 'Nenhum gargalo no período' : 'Ainda é cedo para apontar um gargalo'}</h2>
    <p>${g ? html`<b>${g.valor}</b> ${g.met} (${g.base}; ${g.regua}). ${g.fazer}` : av ? 'Os sinais com base suficiente estão dentro da régua.' : 'Cada sinal precisa de um mínimo de visitas, leads ou reuniões para valer. Os números abaixo já contam.'}</p>
    <div class="hero-s"><div><strong>${N.gasto ? brl(N.gasto) : TRACO}</strong><span>${N.gasto ? 'investidos' : SEM_GASTO}</span></div><div><strong>${n(N.leads)}</strong><span>${N.leads === 1 ? 'lead do formulário' : 'leads do formulário'}</span></div><div><strong>${n(N.diag)}</strong><span>${N.diag === 1 ? 'diagnóstico marcado' : 'diagnósticos marcados'}</span></div><div><strong>${n(N.venda)}</strong><span>${N.venda === 1 ? 'venda' : 'vendas'}</span></div></div></div></section>`;
}
const telha = (s) => html`<section class="card telha" data-tom="${s.sinal.tom}"><div class="card-h"><h3>${s.nome}</h3><span class="selo" data-tom="${s.sinal.tom}">${ROT[s.sinal.tom]}</span></div><p><strong>${s.valor}</strong> ${s.met}</p><footer><span>${s.regua}</span><span>${s.base}</span></footer>${['ruim', 'alerta'].includes(s.sinal.tom) ? html`<small>${s.fazer}</small>` : ''}</section>`;

function formulario(fs, ls, ev) {
  const c = (g) => fs.filter(g).length, abriu = fs.length, comp = c((x) => x.sit === 'concluiu'), parc = c((x) => x.sit === 'parcial'), fora = c((x) => x.sit === 'fora'), meio = c((x) => x.sit === 'abandonou'), so = c((x) => x.sit === 'abriu'), agora = c((x) => x.sit === 'agora');
  const portas = html`<span class="portas"><a class="bt2" href="${ir('gerencial', 'anti-curioso')}">Ver respostas</a><a class="bt2" href="${ir('formularios', 'preenchimentos')}">Ver um a um</a></span>`;
  if (!abriu) return cartao('Como o formulário está recebendo', vazio('Ninguém abriu o formulário neste período.'), { sub: portas });
  const faixas = [['Terminaram', comp, 'bom'], ['Deixaram WhatsApp e pararam', parc, 'alerta'], ['Fora do perfil', fora, 'neutro'], ['Pararam antes do WhatsApp', meio, 'ruim'], ['Só abriram', so, 'apagado'], ['Preenchendo agora', agora, 'azul']].filter((x) => x[1]);
  return cartao('Como o formulário está recebendo', html`<p class="txt">De <b>${plural(abriu, 'visita', 'visitas')}</b>, <b>${n(comp)}</b> ${comp === 1 ? 'terminou' : 'terminaram'} (${pt(pct(comp, abriu))}), <b>${n(parc)}</b> ${parc === 1 ? 'deixou' : 'deixaram'} o WhatsApp sem terminar e <b>${n(so)}</b> ${so === 1 ? 'saiu' : 'saíram'} sem responder nada.</p>
  <div class="faixa" role="img" aria-label="${faixas.map(([t, v]) => `${t}: ${v}`).join('; ')}">${faixas.map(([t, v, k]) => html`<i data-tom="${k}" style="flex-grow:${v}" data-dica="${t}: ${n(v)} (${pt(pct(v, abriu))})"></i>`)}</div><ul class="leg">${faixas.map(([t, v, k]) => html`<li><i data-tom="${k}"></i>${t} <b>${n(v)}</b> <em>${pt(pct(v, abriu))}</em></li>`)}</ul>
  <h3 class="sub-t">Evasão por página</h3><ol class="evas">${ev.map((e) => { const r = e.capa ? REGUA.capa : REGUA.pagina, j = julga(e.queda, r, e.chegaram); return html`<li><span class="e-n">${e.i + 1}</span><span class="e-t">${e.titulo}</span><span class="e-c">${n(e.chegaram)} ${e.chegaram === 1 ? 'chegou' : 'chegaram'}</span><b data-tom="${j.tom}">${e.queda ? `-${pt(e.queda)}` : e.chegaram ? '0%' : TRACO}</b><span class="trilho"><i data-tom="${j.tom}" style="width:${e.queda || 0}%"></i></span><small>${e.pararam ? `${plural(e.pararam, 'pessoa parou', 'pessoas pararam')} aqui` : e.chegaram ? 'ninguém parou aqui' : 'ninguém chegou ainda'}</small></li>`; })}</ol>`,
  { sub: portas, nota: `A barra mostra quanto cada página perde de quem chegou nela.${fora ? ' Quem está fora do perfil sai por regra e não conta como evasão.' : ''} No CRM ficaram ${n(ls.length)} ${ls.length === 1 ? "lead" : "leads"}: ${n(ls.filter((x) => !x.parcial).length)} com o formulário completo e ${n(ls.filter((x) => x.parcial).length)} incompleto.` });
}

const CHEG = ['Campanha', 'Orgânico', 'Prospecção'];
export function overview(xs, inv, per, { base, invest, facetas, aviso }) {
  const junta = (x, i) => { const r = soma(x, i), f = x.filter((y) => !ehLead(y)); r.form = { comecou: f.filter((y) => y.comecou && !['agora', 'fora'].includes(y.sit)).length, concluiu: f.filter((y) => y.sit === 'concluiu').length }; return r; };
  const N = junta(xs, inv), xa = per.antes ? base(per.antes).filter((x) => passa(x, facetas)) : [], A = xa.length ? junta(xa, invest(per.antes)) : null;
  const f = D.formularios.find((x) => x.slug === FORM), fs = xs.filter((x) => !ehLead(x) && x.slug === FORM), ls = xs.filter(ehLead), ev = evasao(fs, f), s = montaSinais(N, A, ev);
  const prosp = D.leads.filter((x) => !x.formulario && (comTestes() || !x.teste) && dentro(per, x.dia) && passa(Object.assign(x, { canal: 'Prospecção' }), facetas)), todos = [...ls, ...prosp];
  const dd = (k, inverso) => (A && A[k] ? delta(N[k], A[k], { inverso }) : ''), $$ = (v) => (v == null ? null : brl(v));
  const dias = diasDe(per, ls.map((x) => x.dia)), serie = (g) => dias.soma(ls.filter(g).map((x) => [x.dia]));
  const cheg = CHEG.map((nome) => { const d = todos.filter((x) => chegada(x) === nome), r = soma(d, nome === 'Campanha' ? inv : []); return { nome, ...r }; }).filter((x) => x.leads || x.nome !== 'Prospecção');
  const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) }), tx = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(a(x), b(x)), c: (x) => pt(pct(a(x), b(x))) }), din = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => brl(x[k]) });
  const etapas = COLUNAS.map((c) => ({ c, v: CHEG.map((k) => todos.filter((l) => l.coluna === c && chegada(l) === k).length) })), usa = CHEG.map((k) => todos.some((l) => chegada(l) === k)), tot = todos.length;
  return html`${heroi(s, N, per)}${aviso()}
  <div class="duas iguais">${cartao('Dados da mídia', fatos([['Gasto', $$(N.gasto || null), dd('gasto', 1)], ['Impressões', N.imp || null], ['Alcance', N.alc || null], ['Frequência', N.alc ? (N.imp / N.alc).toFixed(1).replace('.', ',') : null], ['Custo por mil', $$(N.cpm)], ['Cliques no link', N.cli || null], ['Taxa de clique', N.imp ? pt(pct(N.cli, N.imp)) : null], ['Custo por clique', $$(N.cpc)], ['Visitas ao formulário', N.visitas, dd('visitas')]]), { sub: per.antes ? 'comparado ao período anterior' : 'no período' })}
  ${cartao('No período', fatos([['Leads', N.leads, dd('leads')], ['Completos', N.completo, dd('completo')], ['Incompletos', N.parcial], ['Custo por lead', $$(N.cpl), dd('cpl', 1)], ['Custo por completo', $$(N.cpp), dd('cpp', 1)], ['Visita vira lead', pt(pct(N.leads, N.visitas))], ['Diagnóstico marcado', N.diag, dd('diag')], ['Custo por marcado', $$(N.cpd), dd('cpd', 1)], ['Diagnóstico feito', N.feitos], ['Custo por feito', $$(N.cpf), dd('cpf', 1)], ['Vendas', N.venda], ['Custo por venda', $$(N.cpv)]]), { sub: 'leads do formulário', nota: N.gasto ? 'Custos contam só os leads que vieram de anúncio.' : null })}</div>
  <div class="secao"><h2>Sinais do período</h2><p>Os cortes são uma referência inicial, até a PSAI ter histórico próprio. Sinal com pouca base fica sem leitura.</p></div>
  <div class="telhas">${s.map(telha)}</div>
  <div class="duas inv">${formulario(fs, ls, ev)}${cartao('Da visita à venda', funil([{ t: 'Visitas ao formulário', v: N.visitas }, { t: 'Começaram a responder', v: N.comecou, s: 'das visitas' }, { t: 'Viraram lead', v: N.leads, s: 'de quem começou' }, { t: 'Responderam a gente', v: N.falou, s: 'dos leads' }, { t: 'Diagnóstico marcado', v: N.diag, s: 'de quem respondeu' }, { t: 'Diagnóstico feito', v: N.feitos, s: 'dos marcados' }, { t: 'Venda', v: N.venda, s: 'dos diagnósticos' }]))}</div>
  ${cartao('Campanha, orgânico e prospecção', tabelaH('chegada', [{ k: 'nome', t: 'De onde veio', v: (x) => CHEG.indexOf(x.nome), c: (x) => html`<b>${x.nome}</b>`, padrao: 'asc' }, num('leads', 'Leads'), num('falou', 'Falaram'), num('diag', 'Marcadas'), tx('tm', 'Lead vira reunião', (x) => x.diag, (x) => x.leads), num('feitos', 'Feitas'), num('faltou', 'Faltas'), tx('tc', 'Presença', (x) => x.feitos, (x) => x.feitos + x.faltou), num('proposta', 'Propostas'), num('venda', 'Vendas'), din('cpl', 'Custo/lead'), din('cpd', 'Custo/reunião')], cheg, est.tabs?.chegada || {}, { total: { nome: 'Total', ...soma(todos, inv) } }), { sub: html`<a class="bt2" href="${ir('agenda')}">Ver agendamentos</a>`, nota: 'Campanha é quem veio de anúncio. Orgânico é quem chegou ao formulário sem anúncio. Prospecção é quem a gente procurou. Conta pela data em que o lead entrou. O custo divide o gasto só por quem veio de anúncio.' })}
  <div class="duas inv">${cartao('Etapa no CRM', tot ? html`<ul class="leg">${CHEG.map((k, i) => (usa[i] ? html`<li><i style="background:var(--s${i + 1})"></i>${k}</li>` : ''))}</ul><ul class="etapas">${etapas.map((e) => { const q = e.v.reduce((a, b) => a + b, 0); return html`<li><span class="selo" data-tom="${tomDe(e.c)}">${e.c}</span><span class="trilho">${e.v.map((v, i) => (v ? html`<i style="width:${(v / tot) * 100}%;background:var(--s${i + 1})" data-dica="${e.c} · ${CHEG[i]}: ${n(v)}"></i>` : ''))}</span><b>${n(q)}</b><em>${pt(pct(q, tot))}</em></li>`; })}</ul>` : vazio('Nenhum lead no período.'), { sub: html`<a class="bt2" href="${ir('crm')}">Abrir CRM</a>` })}${cartao('Completo ou incompleto', rosca([['Completo', N.completo], ['Incompleto', N.parcial]].filter((x) => x[1])), { sub: 'leads do formulário', nota: 'Incompleto é quem deixou o WhatsApp e não terminou. Os dois viram lead no CRM.' })}</div>
  ${cartao('Leads do formulário por dia', colunas(dias.l, [{ t: 'Completos', cor: 's3', v: serie((x) => !x.parcial) }, { t: 'Incompletos', cor: 's5', v: serie((x) => x.parcial) }]), { sub: dias.semanal ? 'por semana' : 'por dia' })}`;
}
