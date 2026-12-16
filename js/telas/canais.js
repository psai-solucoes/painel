// Canais: por qual método cada lead foi alcançado, quantos por dia e quanto cada canal converte.
import { D } from '../dados.js';
import { html, n, pct, pt, brl, dur, dm, semana, conta, mediana, csv, plural, TRACO } from '../util.js';
import { cabeca, kpis, cartao, barras, colunas, funil, tabelaH, delta, vazio } from '../pecas.js';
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
export const topo = () => cabeca('Captação · Métodos', 'Canais', 'Cada lead conta uma vez, no canal e no dia do primeiro contato.');
const ok = (x) => comTestes() || !x.teste;
const visitas = (per) => D.fichas.filter((x) => x.form?.tipo !== 'briefing' && !/^briefing/.test(x.slug) && ok(x) && dentro(per, x.dia));
export const base = (per = periodo()) => [...D.leads.filter((l) => ok(l) && l.alcDia && dentro(per, l.alcDia)), ...visitas(per)];
const gasto = (per) => D.invest.filter((i) => dentro(per, i.data)).map((i) => ({ ...i, pago: true, metodo: 'Anúncios da Meta', busca: String(i.campanha).toLowerCase(), digitos: '' })).filter((i) => passa(i, facetas));

const num = (k, t) => ({ k, t, num: 1, v: (x) => x[k], c: (x) => n(x[k]) });
const taxa = (k, t, a, b) => ({ k, t, num: 1, v: (x) => pct(x[a], x[b]), c: (x) => pt(pct(x[a], x[b])) });
const reais = (k, t) => ({ k, t, num: 1, v: (x) => x[k] || null, c: (x) => (x[k] ? brl(x[k]) : TRACO) });
const soDe = (x) => ({ ...x, vis: x.visitas || null });
const cols = (rot, resumo) => [{ k: 'nome', t: rot, v: (x) => x.nome, c: (x) => html`<b>${x.nome}</b>${x.sub ? html`<small class="abaixo">${x.sub}</small>` : ''}` }, { ...num('leads', 'Alcançados'), padrao: 'desc' }, num('falou', 'Conversaram'), taxa('tf', '% conversa', 'falou', 'leads'), num('diag', 'Marcados'), taxa('td', '% marca', 'diag', 'leads'), num('feitos', 'Feitos'), num('venda', 'Vendas'),
  ...(resumo ? [] : [num('perdido', 'Perdidos'), { k: 'levou', t: 'Responde em', num: 1, v: (x) => x.levou, c: (x) => dur(x.levou) }, { ...num('vis', 'Visitas'), c: (x) => (x.vis ? n(x.vis) : TRACO) }, reais('gasto', 'Gasto'), reais('cpl', 'Custo/lead'), reais('cpd', 'Custo/marcado')])];
const monta = (xs, inv, f) => [...new Set([...xs.map(f), ...inv.map(f)])].map((k) => { const d = xs.filter((x) => f(x) === k), l = d.filter(ehLead); return soDe({ nome: k, ...soma(d, inv.filter((i) => f(i) === k)), levou: mediana(l.map((x) => x.t.lead_levou_min)), sub: (d[0] || {}).pago || /^Anúncios/.test(k) ? (d.some(ehLead) ? PAGO : `${PAGO} · ainda sem leads`) : d.length ? `${ORG} · ${[...new Set(d.map((x) => quem(x).toLowerCase()))].join(' e ')}` : `${ORG} · ainda sem leads` }); });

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
  return html`${kpis([
    { r: 'Leads alcançados', v: n(l.length), d: delta(l.length, al?.length), s: `mais ${n(fila)} na fila, sem contato`, linha: porDia },
    { r: 'Por dia', v: ativos ? n(l.length / ativos) : TRACO, s: `média de ${plural(ativos, 'dia com contato', 'dias com contato')}` },
    { r: 'Conversaram', v: pt(pct(N.falou, N.leads)), s: `${n(N.falou)} de ${n(N.leads)} alcançados` },
    { r: 'Marcaram diagnóstico', v: pt(pct(N.diag, N.leads)), s: `${n(N.diag)} de ${n(N.leads)} alcançados` },
    { r: 'Orgânico', v: n(org.length), s: `${pt(pct(org.length, l.length))} dos alcançados` },
    { r: 'Tráfego pago', v: n(pg.length), s: N.gasto ? `${brl(N.gasto)} investidos` : 'nenhum gasto registrado' },
    { r: 'Canal que mais marca', v: melhor?.nome || TRACO, s: melhor ? `${pt(pct(melhor.diag, melhor.leads))} dos alcançados marcam` : 'pouca base: precisa de 20 leads no canal' },
    { r: 'Vendas', v: n(N.venda), s: plural(N.feitos, 'diagnóstico feito', 'diagnósticos feitos') }])}
  ${cartao('Leads alcançados por dia', colunas(dias.l, series), { sub: dias.semanal ? 'por semana' : 'por dia e canal', nota: 'Alcançado é quem recebeu a nossa primeira mensagem ou deixou o contato no formulário. Passe o mouse na coluna para ver os números.' })}
  <div class="duas iguais">${jornada(ORG, org, 'Nenhum lead orgânico com esses filtros.', 'Conversa dos SDRs, bio, direct, site e e-mail.')}${jornada(PAGO, pg, 'Nenhum lead de anúncio neste período.', 'Entra sozinho quando uma campanha nossa estiver no ar.')}</div>
  ${cartao('Conversão por canal', tabelaH('canais', cs, ls, est.tabs?.canais || {}, { total: ls.length > 1 ? soDe({ nome: 'Total', ...N, levou: mediana(l.map((x) => x.t.lead_levou_min)) }) : null }), { sub: html`<button type="button" class="bt2" data-acao="csv">Baixar planilha</button>`, nota: 'Conversaram são os leads que responderam de verdade; resposta automática não conta. Visitas são aberturas do formulário. Canal com poucos leads ainda não serve para comparar.' })}
  ${diario(l, per)}
  <div class="duas iguais">${mensagens(per)}${cartao('Onde achamos o lead', tabelaH('fontes', cols('Fonte', true).filter((c) => c.k !== 'venda'), monta(l, [], (x) => x.origemNome).map((x) => ({ ...x, sub: null })), est.tabs?.fontes || {}, {}), { nota: 'O lugar em que o lead foi encontrado antes do contato.' })}</div>`;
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
