// Canais: por qual método cada lead foi alcançado, quantos por dia e quanto cada canal converte.
import { D } from '../dados.js';
import { html, n, pct, pt, brl, dur, dm, semana, conta, mediana, csv, plural, hoje, TRACO } from '../util.js';
import { cabeca, kpis, cartao, barras, colunas, funil, tabelaH, delta, vazio, dobras } from '../pecas.js';
import { est, periodo, dentro, diasDe, passa, comTestes, ativos as filtrosAtivos } from '../filtros.js';
import { ehLead, soma } from '../contas.js';

const ORG = 'Orgânico', PAGO = 'Tráfego pago', tipo = (x) => (x.pago ? PAGO : ORG), quem = (x) => (x.ativo ? 'Nós chamamos' : 'Veio até nós');
const ORDEM = ['WhatsApp', 'E-mail', 'Direct do Instagram', 'LinkedIn', 'Telefone', 'Link na bio', 'Stories e posts', 'Instagram ou Facebook', 'Site da PSAI', 'Busca na internet', 'Link direto', 'Outro canal'];
// Cor fixa por canal: o mesmo canal tem a mesma cor em qualquer período ou filtro.
const COR = { WhatsApp: 's3', 'E-mail': 's5', 'Direct do Instagram': 's4', 'Link na bio': 's2' }, OUTROS = 'Outros canais', TRAF = 'Tráfego pago';
const USAMOS = ['WhatsApp', 'E-mail', 'Direct do Instagram', 'Link na bio', 'Anúncios da Meta'];
const grupo = (x) => (x.pago ? TRAF : COR[x.metodo] ? x.metodo : OUTROS), GRUPOS = [...Object.keys(COR), TRAF, OUTROS], corDe = (g) => COR[g] || (g === TRAF ? 's1' : 's6');
export const facetas = [
  { k: 'tipo', t: 'Tipo', v: tipo, ordem: [ORG, PAGO] }, { k: 'canal', t: 'Canal', v: (x) => x.metodo, ordem: ORDEM }, { k: 'quem', t: 'Quem começou', v: quem },
  { k: 'sdr', t: 'SDR', v: (x) => x.nomeSdr || 'Sem SDR' }, { k: 'fonte', t: 'Onde achamos', v: (x) => x.origemNome || 'Formulário PSAI' }, { k: 'campanha', t: 'Campanha', v: (x) => x.campanha || 'Sem campanha' },
];
export const busca = 'Buscar lead, empresa ou código';
export const topo = () => cabeca('Canais', 'Por onde chegamos nas pessoas e qual caminho vira reunião.');
const ok = (x) => comTestes() || !x.teste;
const visitas = (per) => D.fichas.filter((x) => x.form?.tipo !== 'briefing' && !/^briefing/.test(x.slug) && ok(x) && dentro(per, x.dia));
export const base = (per = periodo()) => [...D.leads.filter((l) => ok(l) && l.alcDia && dentro(per, l.alcDia)), ...visitas(per)];
const gasto = (per) => D.invest.filter((i) => dentro(per, i.data)).map((i) => ({ ...i, pago: true, metodo: 'Anúncios da Meta', busca: String(i.campanha).toLowerCase(), digitos: '' })).filter((i) => passa(i, facetas));

const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) });
const taxa = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(x[a], x[b]), c: (x) => pt(pct(x[a], x[b])) });
const reais = (k, t) => ({ k, t, num: 1, v: (x) => x[k] || null, c: (x) => (x[k] ? brl(x[k]) : TRACO) });
const soDe = (x) => ({ ...x, vis: x.visitas || null });
const cols = (rot, resumo) => [{ k: 'nome', t: rot, v: (x) => x.nome, c: (x) => html`<b>${x.nome}</b>${x.sub ? html`<small class="abaixo">${x.sub}</small>` : ''}` }, { ...num('leads', 'Alcançados'), padrao: 'desc' }, num('falou', 'Conversaram'), taxa('tf', '% conversa', 'falou', 'leads'), num('diag', 'Marcados'), taxa('td', '% marca', 'diag', 'leads'), { ...num('feitos', 'Feitos'), extra: !resumo }, num('venda', 'Vendas'),
  ...(resumo ? [] : [num('perdido', 'Perdidos'), { k: 'levou', t: 'Responde em', num: 1, v: (x) => x.levou, c: (x) => dur(x.levou) }, { ...num('vis', 'Visitas'), c: (x) => (x.vis ? n(x.vis) : TRACO) }, reais('gasto', 'Gasto'), reais('cpl', 'Custo/lead'), reais('cpd', 'Custo/marcado')].map((c) => ({ ...c, extra: 1 })))];
const monta = (xs, inv, f) => [...new Set([...xs.map(f), ...inv.map(f)])].map((k) => { const d = xs.filter((x) => f(x) === k), l = d.filter(ehLead); return soDe({ nome: k, ...soma(d, inv.filter((i) => f(i) === k)), levou: mediana(l.map((x) => x.t.lead_levou_min)), sub: (d[0] || {}).pago || /^Anúncios/.test(k) ? (d.some(ehLead) ? PAGO : `${PAGO} · ainda sem leads`) : d.length ? `${ORG} · ${[...new Set(d.map((x) => quem(x).toLowerCase()))].join(' e ')}` : `${ORG} · ainda sem leads` }); });

// Fila de hoje por prioridade: a hierarquia do playbook dos SDRs (seção 4, Anderson, 14/12). Mudou a ordem lá, muda aqui.
// Região é o estado de um sócio. Cada lead cai num nível só: quem é de SC, PE ou PB nos níveis da região; o resto, nos do rodízio.
const REGIOES = ['SC', 'PE', 'PB'], FORA = 'Fora', META_DIA = 80;
export const NIVEIS = [['Marketing com vaga', 'na região'], ['Qualquer ramo com vaga', 'na região'], ['Marketing com vaga', 'fora da região (rodízio)'], ['Marketing sem vaga', 'na região'], ['Qualquer ramo sem vaga', 'na região'], ['Qualquer ramo com vaga', 'fora da região (rodízio)'], ['Empresas de fora de SC, PE e PB e sem vaga aberta publicada', 'rodízio entre os SDRs']];
export function nivelFila(l) {
  const mkt = /marketing|publicidade|propaganda|comunica/i.test(l.segmento || ''), vaga = l.estrategia_abordagem === 'vaga_aberta';
  return REGIOES.includes(l.uf) ? (vaga ? (mkt ? 1 : 2) : mkt ? 4 : 5) : vaga ? (mkt ? 3 : 6) : 7;
}
export const naFila = () => D.leads.filter((l) => !l.teste && l.status === 'novo' && Number(l.aprovado_por_pedro) === 1 && !Number(l.opt_out) && !l.alcDia);
// Campanha: quem veio de anúncio e deixou o número no formulário, completo ou não. Espera até a nossa primeira mensagem.
export const deCampanha = () => D.leads.filter((l) => !l.teste && l.formulario && l.pago && l.fone);
const espera = (l) => l.nivel === 0 && !l.perdido && !Number(l.opt_out);
// O formulário não pergunta o estado: sem ele, vale o DDD do número.
const UF_DDD = { 47: 'SC', 48: 'SC', 49: 'SC', 81: 'PE', 87: 'PE', 83: 'PB' }, ufDe = (l) => l.uf || (l.formulario && UF_DDD[String(l.fone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 2)]) || null;
const contaFila = (d) => ({ leads: d.length, wa: d.filter((l) => l.whatsapp_publico).length, email: d.filter((l) => !l.whatsapp_publico && l.email_publico).length, nada: d.filter((l) => !l.whatsapp_publico && !l.email_publico).length });
// Dois recortes por nível, escolhidos no botão: a base inteira, em qualquer situação, ou só quem espera a primeira mensagem.
// Os dois contam os leads criados até o fim do período da tela. Quem está na fila é sempre o de agora: o banco não guarda a fila de cada dia.
export function porPrioridade(lista = 'fila', ate = periodo().ate, h = hoje()) {
  const dia = !ate || ate > h ? h : ate, base = D.leads.filter((l) => !l.teste && l.dia <= dia), camp = new Set(deCampanha()), fila = new Set([...naFila(), ...[...camp].filter(espera)]);
  const naLista = base.filter((l) => fila.has(l)), xs = lista === 'total' ? base : naLista, achados = xs.filter((l) => !l.formulario), outros = xs.filter((l) => l.formulario && !camp.has(l));
  const linha = (d) => ({ ...contaFila(d), ...Object.fromEntries([...REGIOES, FORA].map((r) => [r, contaFila(d.filter((l) => (REGIOES.includes(ufDe(l)) ? ufDe(l) : FORA) === r))])) });
  const linhas = [{ nivel: 0, nome: 'Campanha', sub: 'deixou o número no formulário', ...linha(xs.filter((l) => camp.has(l))) }, ...NIVEIS.map(([nome, sub], i) => ({ nivel: i + 1, nome, sub, ...linha(achados.filter((l) => nivelFila(l) === i + 1)) }))];
  if (outros.length) linhas.push({ nivel: 8, nome: 'Outros do formulário', sub: 'sem anúncio ou sem número', ...linha(outros) });
  return { dia, hoje: dia === h, linhas, total: { nome: 'Total', ...linha(xs) }, achados: contaFila(achados), qt: { fila: naLista.length, total: base.length } };
}
function quadroFila() {
  const lista = est.q.get('lista') === 'total' ? 'total' : 'fila', x = porPrioridade(lista), data = `${dm(x.dia)}/${x.dia.slice(0, 4)}`, dias = x.achados.wa / META_DIA;
  const reg = (r, t) => ({ k: r, t, num: 1, v: (l) => l[r].leads, c: (l) => (l[r].leads ? html`${n(l[r].leads)}<small class="abaixo">${n(l[r].wa)} com WhatsApp</small>` : TRACO) });
  const cs = [{ k: 'nivel', t: 'Prioridade', padrao: 'asc', v: (l) => l.nivel, c: (l) => html`<b>${l.nivel > 0 && l.nivel < 8 ? `${l.nivel}. ` : ''}${l.nome}</b><small class="abaixo">${l.sub}</small>` }, { ...num('leads', lista === 'total' ? 'Total' : 'Na fila'), c: (l) => html`<b>${n(l.leads)}</b>` }, num('wa', 'Com WhatsApp'), num('email', 'Só e-mail'), num('nada', 'Sem os dois'), reg('SC', 'SC'), reg('PE', 'PE'), reg('PB', 'PB'), reg(FORA, 'Fora')];
  return cartao('Leads por prioridade', html`<div class="foco"><div class="seg" role="group" aria-label="Quais leads contar">${[['total', 'Total'], ['fila', 'Na fila']].map(([k, t]) => html`<button type="button" data-acao="param" data-k="lista" data-v="${k}" aria-pressed="${k === lista}">${t} <span>${n(x.qt[k])}</span></button>`)}</div><span class="sub">${lista === 'total' ? 'todos os leads da base, em qualquer situação' : 'ainda não receberam a primeira mensagem'}</span></div>
  ${tabelaH('fila', cs, x.linhas, est.tabs?.fila || {}, { total: x.total })}${lista === 'fila' && x.hoje ? html`<p class="meta-p">Sem contar a campanha, a fila tem <b>${plural(x.achados.wa, 'lead', 'leads')} com WhatsApp</b>. Na meta de ${META_DIA} por dia, isso dá para <b>${dias.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${dias >= 2 ? 'dias' : 'dia'}</b>.</p>` : ''}`,
    { sub: html`leads criados até <b>${data}</b>${x.hoje ? ' (hoje)' : ''}`, nota: `${lista === 'total' ? 'Total conta todos os leads da base: na fila, já chamados, em conversa, com reunião e perdidos.' : `Na fila está quem foi aprovado e ainda não recebeu a primeira mensagem, além de quem veio da campanha e espera contato.${x.hoje ? '' : ' A fila é a de agora, só com os leads criados até essa data.'}`} A data é o último dia do período escolhido na tela; o início do período e os outros filtros não mudam este quadro. Campanha é quem veio de anúncio e deixou o número no formulário, mesmo sem terminar; o estado dele sai do DDD. Região é SC, PE ou PB; fora é o resto do Brasil. Vaga é vaga aberta publicada. Leads de teste ficam de fora.` });
}

// Teste pedido pelo Anderson em 19/12: 3 dias seguidos com 80 leads novos, aprovados e com WhatsApp.
export const TESTE_DIAS = ['2026-12-19', '2026-12-20', '2026-12-21'];
export function entradaPorDia(h = hoje()) {
  const ls = D.leads.filter((l) => !l.teste && !l.formulario && l.dia), conta1 = (nome, d) => { const a = d.filter((l) => Number(l.aprovado_por_pedro) === 1), w = a.filter((l) => l.whatsapp_publico); return { nome, achados: d.length, aprov: a.length, wa: w.length, fila: w.filter((l) => l.status === 'novo' && !l.alcDia && !Number(l.opt_out)).length }; };
  const um = (d) => ({ ...conta1(d, ls.filter((l) => l.dia === d)), falta: Math.max(0, META_DIA - ls.filter((l) => l.dia === d && Number(l.aprovado_por_pedro) === 1 && l.whatsapp_publico).length) });
  return { teste: TESTE_DIAS.map((d) => ({ ...um(d), fase: d > h ? 'vem' : d === h ? 'hoje' : 'foi' })), dias: [...new Set([...ls.map((l) => l.dia), ...TESTE_DIAS.filter((d) => d <= h)])].sort().reverse().map(um) };
}
function quadroEntrada() {
  const { teste, dias } = entradaPorDia(), pc = (x) => Math.min(100, Math.round((x.wa / META_DIA) * 100));
  const fala = (x) => (x.fase === 'vem' ? 'ainda não começou' : !x.falta ? 'meta batida' : x.fase === 'hoje' ? `${x.falta === 1 ? 'falta' : 'faltam'} ${n(x.falta)}, dia em andamento` : `${x.falta === 1 ? 'faltou' : 'faltaram'} ${n(x.falta)}`);
  const cs = [{ k: 'nome', t: 'Dia', padrao: 'desc', v: (x) => x.nome, c: (x) => html`<b>${dm(x.nome)}</b> <span class="sub">${DS[semana(x.nome)]}</span>` }, { ...num('wa', 'Com WhatsApp'), c: (x) => html`<b>${n(x.wa)}</b>` }, { k: 'meta', t: `Da meta de ${META_DIA}`, num: 1, v: (x) => x.wa, c: (x) => `${Math.round((x.wa / META_DIA) * 100)}%` }, num('achados', 'Achados'), num('aprov', 'Aprovados'), num('fila', 'Ainda na fila')];
  return cartao(`Leads novos por dia: meta de ${META_DIA} com WhatsApp`, html`<div class="meta-k">${teste.map((x) => html`<div><span>${dm(x.nome)}, ${DS[semana(x.nome)]}</span><strong>${x.fase === 'vem' ? TRACO : `${n(x.wa)} de ${META_DIA}`}</strong><small>${fala(x)}</small><div class="trilho"><i style="width:${pc(x)}%"></i></div></div>`)}</div><h3 class="meio">Todos os dias</h3>${tabelaH('entrada', cs, dias, est.tabs?.entrada || {}, { por: 7 })}`, { sub: `teste de ${dm(TESTE_DIAS[0])} a ${dm(TESTE_DIAS.at(-1))}`, nota: 'Conta no dia em que o lead entrou no sistema, pelo horário de Brasília. Vale para a meta o lead que nós achamos, aprovado e com WhatsApp. Leads de campanha e de teste ficam de fora. Não muda com o período e os filtros.' });
}

let ultimo = null;
export function corpo(xs) {
  const per = periodo(), l = xs.filter(ehLead), inv = gasto(per), N = soma(xs, inv), A = per.antes ? base(per.antes).filter((x) => passa(x, facetas)) : [], a = A.filter(ehLead);
  // Comparar só vale se o período anterior já tinha registro; antes disso o sistema não existia.
  const al = a.length ? a : null, dias = diasDe(per, l.map((x) => x.alcDia)), porDia = dias.soma(l.map((x) => [x.alcDia])), ativos = new Set(l.map((x) => x.alcDia)).size;
  const ls = monta(xs, inv, (x) => x.metodo); // Sem filtro, os canais que a PSAI usa aparecem mesmo zerados.
  if (xs.length && !filtrosAtivos(facetas) && !est.q.get('q')) for (const k of USAMOS) if (!ls.some((x) => x.nome === k)) ls.push(...monta([], [{ k }], (x) => x.k));
  const melhor = ls.filter((x) => x.leads >= 20 && x.diag).sort((p, q) => q.diag / q.leads - p.diag / p.leads)[0];
  const org = l.filter((x) => !x.pago), pg = l.filter((x) => x.pago), fila = D.leads.filter((x) => ok(x) && !x.alcDia && !x.perdido).length;
  const series = GRUPOS.map((g) => ({ t: g, cor: corDe(g), v: dias.soma(l.filter((x) => grupo(x) === g).map((x) => [x.alcDia])) })).filter((s) => s.v.some(Boolean));
  const cs = cols('Canal'); ultimo = { cs, ls };
  return html`${quadroFila()}
  ${quadroEntrada()}
  ${kpis([
    { r: 'Leads alcançados', v: n(l.length), d: delta(l.length, al?.length), s: ativos ? `média de ${n(l.length / ativos)} por dia` : `${n(fila)} na fila`, linha: porDia },
    { r: 'Conversaram', v: pt(pct(N.falou, N.leads)), s: `${n(N.falou)} de ${n(N.leads)} alcançados` },
    { r: 'Marcaram diagnóstico', v: pt(pct(N.diag, N.leads)), s: `${n(N.diag)} de ${n(N.leads)} alcançados` },
    { r: 'Vendas', v: n(N.venda), s: plural(N.feitos, 'diagnóstico feito', 'diagnósticos feitos') }])}
  ${cartao('Leads alcançados por dia', colunas(dias.l, series), { sub: dias.semanal ? 'por semana' : 'por dia e canal', nota: `Alcançado é quem recebeu a nossa primeira mensagem ou deixou o contato no formulário. Mais ${n(fila)} estão na fila, sem contato.` })}
  ${cartao('Qual canal funciona melhor', tabelaH('canais', cs, ls, est.tabs?.canais || {}, { total: ls.length > 1 ? soDe({ nome: 'Total', ...N, levou: mediana(l.map((x) => x.t.lead_levou_min)) }) : null }), { sub: html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>`, nota: `${melhor ? `Quem mais marca hoje: ${melhor.nome}, ${pt(pct(melhor.diag, melhor.leads))} dos alcançados. ` : ''}Resposta automática não conta como conversa. Canal com menos de 20 leads ainda não serve para comparar.` })}
  ${dobras([
    ['tipo', 'Orgânico e tráfego pago', `${n(org.length)} orgânicos, ${n(pg.length)} de anúncio`, html`<div class="duas iguais">${jornada(ORG, org, 'Nenhum lead orgânico com esses filtros.', 'Conversa dos SDRs, bio, direct, site e e-mail.')}${jornada(PAGO, pg, 'Nenhum lead de anúncio neste período.', 'Entra sozinho quando uma campanha nossa estiver no ar.')}</div>`],
    ['dias', 'Dia a dia por canal', plural(ativos, 'dia com contato', 'dias com contato'), diario(l, per)],
    ['msgs', 'Mensagens enviadas e respostas', 'por canal', mensagens(per)],
    ['fontes', 'Onde achamos cada lead', 'antes do contato', cartao('Onde achamos o lead', tabelaH('fontes', cols('Fonte', true).filter((c) => c.k !== 'venda'), monta(l, [], (x) => x.origemNome).map((x) => ({ ...x, sub: null })), est.tabs?.fontes || {}, {}), { nota: 'O lugar em que o lead foi encontrado antes do contato.' })]])}`;
}
function jornada(t, l, nada, sub) {
  const c = (k) => l.filter((x) => x.nivel >= k).length;
  return cartao(t, l.length ? html`${funil([{ t: 'Alcançados', v: l.length }, { t: 'Conversaram', v: c(2) }, { t: 'Diagnóstico marcado', v: c(3) }, { t: 'Diagnóstico feito', v: c(4) }, { t: 'Venda', v: c(6) }])}<h3 class="meio">Por canal</h3>${barras(conta(l, (x) => x.metodo), { acao: 'canal' })}` : vazio(nada, sub), { sub: l.length ? plural(l.length, 'lead', 'leads') : null });
}
const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// As mensagens são dos leads que passam no filtro, mesmo que o primeiro contato tenha sido antes do período.
const trocas = (per) => D.inter.filter((i) => ok(i) && i.lead?.alcDia && dentro(per, i.dia) && passa(i.lead, facetas)), real = (i) => i.direcao === 'recebida' && !i.automatica, leadsDe = (l) => new Set(l.map((i) => i.lead_id)).size;
function diario(l, per) {
  const ms = trocas(per), gs = GRUPOS.filter((g) => l.some((x) => grupo(x) === g)), ds = [...new Set([...l.map((x) => x.alcDia), ...ms.map((i) => i.dia)])];
  const linha = (nome, a, m) => ({ nome, ...Object.fromEntries(gs.map((g) => [g, a.filter((x) => grupo(x) === g).length])), total: a.length, env: m.filter((i) => i.direcao === 'enviada').length, toc: leadsDe(m.filter((i) => i.direcao === 'enviada')), resp: leadsDe(m.filter(real)) });
  const cs = [{ k: 'nome', t: 'Dia', v: (x) => x.nome, padrao: 'desc', c: (x) => (x.nome === 'Σ' ? 'Σ' : html`<b>${dm(x.nome)}</b> <span class="sub">${DS[semana(x.nome)]}</span>`) }, { ...num('total', 'Alcançados') }, ...gs.map((g) => num(g, g.replace(' do Instagram', '').replace('Tráfego pago', 'Pago').replace(' canais', ''))), num('env', 'Mensagens'), num('toc', 'Receberam'), num('resp', 'Responderam')];
  return cartao('Dia a dia por canal', tabelaH('dias', cs, ds.map((d) => linha(d, l.filter((x) => x.alcDia === d), ms.filter((i) => i.dia === d))), est.tabs?.dias || {}, { por: 14, total: ds.length > 1 ? linha('Σ', l, ms) : null }), { nota: 'Alcançados são leads novos no dia. Mensagens são todas as que enviamos, também para quem já tinha sido alcançado antes. Receberam e Responderam contam leads.' });
}
function mensagens(per) {
  const ms = trocas(per), ls = conta(ms, (i) => i.metodo).map(([nome]) => { const d = ms.filter((i) => i.metodo === nome), e = d.filter((i) => i.direcao === 'enviada'); return { nome, env: e.length, toc: leadsDe(e), resp: leadsDe(d.filter(real)) }; });
  return cartao('Mensagens por canal', tabelaH('msgs', [{ k: 'nome', t: 'Canal', v: (x) => x.nome, c: (x) => html`<b>${x.nome}</b>` }, { ...num('env', 'Enviadas'), padrao: 'desc' }, num('toc', 'Leads'), num('resp', 'Responderam'), taxa('tr', 'Taxa', 'resp', 'toc')], ls, est.tabs?.msgs || {}, { vazioT: 'Nenhuma mensagem com esses filtros.' }), { nota: 'Aqui um lead chamado em dois canais aparece nos dois.' });
}
export const planilha = () => { csv('psai-canais', ultimo.cs.map((c) => [c.t, (x) => { const v = c.v(x); return typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : v; }]), ultimo.ls); };
