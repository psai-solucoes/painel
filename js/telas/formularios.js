import { D, SITUACOES, FAIXAS } from '../dados.js';
import { html, n, pct, pt, dur, mediana, quando, conta, horaNum, csv, TRACO, plural } from '../util.js';
import { ic, cabeca, abas, kpis, cartao, funil, barras, colunas, calor, rosca, tabelaH, selo, delta, vazio, elos, dobras } from '../pecas.js';
import { REGUA, evasao } from '../contas.js';
import { est, aqui, ir, periodo, dentro, diasDe, passa, comTestes } from '../filtros.js';
import { origens } from './gerencial.js';

const SO = (v) => v ?? 'Não respondeu';
export const facetas = [
  { k: 'sit', t: 'Situação', v: (x) => x.sit, r: (v) => SITUACOES[v] || v, ordem: Object.keys(SITUACOES) },
  { k: 'origem', t: 'Origem', v: (x) => x.origem }, { k: 'campanha', t: 'Campanha', v: (x) => x.campanha || 'Sem campanha' },
  { k: 'equipe', t: 'Equipe', v: (x) => SO(x.dados.equipe), ordem: ['Só eu', '2 a 4', '5 a 20', '21 a 80', 'Mais de 80'] },
  { k: 'prazo', t: 'Prazo', v: (x) => SO(x.dados.prazo), ordem: ['Este mês', 'Nos próximos 3 meses', 'Só estou pesquisando'] },
  { k: 'faixa', t: 'Temperatura', v: (x) => x.faixa || 'sem', r: (v) => FAIXAS[v] || 'Sem nota' }, { k: 'aparelho', t: 'Aparelho', v: (x) => x.dispositivo },
];
export const busca = 'Buscar por nome, resposta, e-mail ou telefone';
const lista = () => D.formularios.filter((f) => comTestes() || !f.teste);
const aba = () => (['preenchimentos', 'respostas', 'origens'].includes(est.aba) ? est.aba : 'geral');
function escolhido() {
  const l = lista(), s = est.q.get('f');
  if (s === 'todos' && aba() === 'preenchimentos') return null;
  return l.find((f) => f.slug === s) || l.find((f) => f.slug === 'checagem') || l[0] || null;
}
export function base(per = periodo()) { const f = escolhido(); return D.fichas.filter((x) => (comTestes() || !x.teste) && (!f || x.slug === f.slug) && dentro(per, x.dia)); }

export const topo = () => html`${cabeca('Formulários', 'Quantas pessoas abrem, quantas terminam e onde elas param.', copiaLink())}
  ${abas([['geral', 'Visão geral', aqui('')], ['preenchimentos', 'Preenchimentos', aqui('preenchimentos')], ['respostas', 'Respostas', aqui('respostas')], ['origens', 'Origens', aqui('origens')]], aba(), 'Formulários')}`;
// O link do formulário escolhido fica sempre à mão, no topo.
function copiaLink() { const f = escolhido(), x = f && D.links.find((k) => k.grupo === 'Formulários' && k.url.replace(/\/$/, '').endsWith(`/${f.slug}`)); return x ? html`<button type="button" class="bt2" data-acao="copiar" data-v="${x.url}">${ic('copia')}Copiar link do formulário</button>` : ''; }
export function antes() {
  const f = escolhido(), l = lista();
  return html`<div class="seg" role="group" aria-label="Formulário">${l.map((x) => html`<button type="button" data-acao="param" data-k="f" data-v="${x.slug}" aria-pressed="${x === f}">${x.nome}</button>`)}${aba() === 'preenchimentos' ? html`<button type="button" data-acao="param" data-k="f" data-v="todos" aria-pressed="${!f}">Todos</button>` : ''}</div>`;
}
const numeros = (l) => {
  const c = (f) => l.filter(f).length;
  return { abriram: l.length, comecou: c((x) => x.comecou), deixou: c((x) => x.deixou), concluiu: c((x) => x.sit === 'concluiu'), fora: c((x) => x.sit === 'fora'), tempo: mediana(l.filter((x) => x.sit === 'concluiu').map((x) => x.min)), reuniao: new Set(l.filter((x) => x.reuniao).map((x) => x.lead.id)).size, quente: c((x) => x.faixa === 'quente') };
};

export function corpo(l) {
  const a = aba(); if (a === 'preenchimentos') return tabela(l); if (a === 'respostas') return respostas(l); if (a === 'origens') return origens(l, periodo(), escolhido()?.slug === 'checagem');
  const per = periodo(), f = escolhido(); if (!f) return vazio('Nenhum formulário publicado.');
  return geral(l, f, per.antes ? base(per.antes).filter((x) => passa(x, facetas)) : null, { extra: [links(f)] });
}
function links(f) {
  const ls = D.links.filter((x) => x.grupo === 'Formulários' && (!x.interno || comTestes())), lugar = f.slug === 'checagem' ? D.links.filter((x) => /^Antes de contratar/.test(x.grupo)) : [];
  if (!ls.length) return null;
  return ['links', 'Links dos formulários', 'copiar e colar', html`<div class="lado">${elos(ls)}</div>${lugar.length ? html`<details class="mais-elos"><summary>${ic('seta')}Um link para cada lugar (${n(lugar.length)})</summary><p class="nota">É o mesmo formulário. Cada link marca de onde a pessoa veio.</p><div class="lado">${elos(lugar)}</div></details>` : ''}<p class="nota"><a href="${ir('links')}">Ver todos os links da PSAI</a></p>`];
}
export function geral(l, f, lAntes, { filtro = 'origem', extra } = {}) {
  const per = periodo(), N = numeros(l), A = lAntes ? numeros(lAntes) : null, tem = A?.abriram > 0;
  const dias = diasDe(per, l.map((x) => x.dia)), serie = (q) => dias.soma(l.filter(q).map((x) => [x.dia]));
  const telas = f.ver?.telas || [], origens = conta(l, (x) => x.origem);
  const passos = [{ t: 'Abriram o formulário', v: l.length }, ...telas.slice(1).map((t, i) => ({ t: `Chegaram em "${t.titulo}"`, v: l.filter((x) => x.nivel >= i + 1).length })), { t: 'Concluíram', v: N.concluiu }];
  const parou = conta(l.filter((x) => !['concluiu', 'fora', 'agora'].includes(x.sit)), (x) => x.parou);
  return html`${kpis([
    { r: 'Abriram', v: n(N.abriram), d: tem && delta(N.abriram, A.abriram), s: 'visitas ao formulário', linha: serie(() => true) },
    { r: 'Começaram', v: pt(pct(N.comecou, N.abriram)), d: tem && delta(pct(N.comecou, N.abriram), pct(A.comecou, A.abriram), { pontos: 1 }), s: `${n(N.comecou)} de ${n(N.abriram)} responderam algo` },
    { r: 'Deixaram WhatsApp', v: n(N.deixou), d: tem && delta(N.deixou, A.deixou), s: `${pt(pct(N.deixou, N.abriram))} de quem abriu` },
    { r: 'Concluíram', v: n(N.concluiu), d: tem && delta(N.concluiu, A.concluiu), s: `${pt(pct(N.concluiu, N.abriram))} de quem abriu`, linha: serie((x) => x.sit === 'concluiu') }])}
  <div class="duas">${leitura(l, f, N)}${cartao('Caminho até o envio', funil(passos), { sub: f.nome })}</div>
  ${dobras([
    ['parou', 'Onde as pessoas param', parou[0] ? `${n(parou[0][1])} em "${parou[0][0]}"` : 'ninguém parou no meio', barras(parou, { cor: 's5', vazioT: 'Ninguém parou no meio.' })],
    ['dias', 'Dia a dia', plural(l.length, 'visita no período', 'visitas no período'), colunas(dias.l, [{ t: 'Concluíram', cor: 's3', v: serie((x) => x.sit === 'concluiu') }, { t: 'Deixaram WhatsApp e pararam', cor: 's5', v: serie((x) => x.sit !== 'concluiu' && x.deixou) }, { t: 'Saíram antes do WhatsApp', cor: 's1', v: serie((x) => x.sit !== 'concluiu' && !x.deixou) }])],
    ['origem', 'De onde vieram e por qual aparelho', origens[0] ? `mais de ${origens[0][0]}` : 'sem visitas', html`<div class="duas iguais">${cartao('Origem', barras(origens, { acao: filtro }), { sub: 'clique para filtrar' })}${cartao('Aparelho', rosca(conta(l, (x) => x.dispositivo)))}</div>`],
    ['hora', 'Dia e hora em que abrem', 'horário de Brasília', calor(l.map((x) => [x.dia, horaNum(x.inicio)]))],
    ['mais', 'Situação, tempo e leads quentes', `${dur(N.tempo)} para concluir`, html`<div class="duas iguais">${cartao('Situação', rosca(conta(l, (x) => SITUACOES[x.sit])))}${kpis([
      { r: 'Tempo para concluir', v: dur(N.tempo), s: 'mediana, do abrir ao enviar' }, { r: 'Fora do perfil', v: n(N.fora), s: 'equipe de 1 pessoa (até 17/12, também mais de 80)' },
    { r: 'Leads quentes', v: n(N.quente), s: 'pela nota do formulário' }, { r: 'Com reunião', v: n(N.reuniao), s: 'leads com diagnóstico marcado ou feito' }])}</div>`],
    ...(extra || [])])}`;
}
// O gargalo é a página que mais passa da régua dela. A capa perde muita gente mesmo, então tem régua própria.
function leitura(l, f, N) {
  if (!N.abriram) return cartao('Leitura do período', vazio('Ninguém abriu o formulário neste período.', 'Aumente o período ou troque o formulário.'));
  const ev = evasao(l, f).filter((e) => e.chegaram).map((e) => { const r = e.capa ? REGUA.capa : REGUA.pagina; return { ...e, r, peso: e.queda / r.bom }; }), p = ev.sort((a, b) => b.peso - a.peso)[0];
  if (!p) return cartao('Leitura do período', vazio('Todo mundo ainda está preenchendo.'));
  const tom = N.abriram < 30 || p.chegaram < 10 ? 'neutro' : !p.pararam || p.queda <= p.r.bom ? 'bom' : p.queda > p.r.limite ? 'ruim' : 'alerta';
  return html`<section class="card hero"><div class="card-h"><span class="hero-r">${tom === 'bom' || tom === 'neutro' ? 'Onde mais gente sai' : 'O ponto que precisa de atenção'}</span><span class="selo" data-tom="${tom}">${{ bom: 'Dentro da régua', alerta: 'Atenção', ruim: 'Perda forte', neutro: 'Ainda sem leitura' }[tom]}</span></div>
  <div class="hero-n"><strong>${pt(p.queda)}</strong><span>${p.pararam ? (p.capa ? 'saem na capa, sem responder' : `param em "${p.titulo}"`) : 'ninguém parou no meio'}</span></div>
  <div class="trilho g"><i style="width:${p.queda}%"></i></div>
  <p class="nota">De ${plural(p.chegaram, 'pessoa que chegou', 'pessoas que chegaram')} nessa página, ${n(p.pararam)} ${p.pararam === 1 ? 'parou' : 'pararam'} nela. ${p.capa ? `Na capa, perder até ${REGUA.capa.limite}% é aceitável.` : `Depois da capa, o alerta é acima de ${REGUA.pagina.bom}%.`}${tom === 'neutro' ? ' A base ainda é pequena: use como pista, não como regra.' : ''}</p>
  <div class="hero-s"><div><strong>${pt(pct(N.concluiu, N.comecou))}</strong><span>de quem começa, conclui</span></div><div><strong>${n(l.filter((x) => x.deixou && x.sit !== 'concluiu').length)}</strong><span>com WhatsApp, sem concluir</span></div><div><strong>${n(N.reuniao)}</strong><span>com reunião</span></div></div></section>`;
}

const cols = [
  { k: 'inicio', t: 'Quando', v: (x) => x.inicio, c: (x) => quando(x.inicio), padrao: 'desc' },
  { k: 'nome', t: 'Nome', v: (x) => x.nome, c: (x) => html`<b>${x.nome || 'Sem identificação'}</b>` }, { k: 'sit', t: 'Situação', v: (x) => SITUACOES[x.sit], c: (x) => selo(SITUACOES[x.sit], x.sit) },
  { k: 'parou', t: 'Última página', v: (x) => x.nivel, c: (x) => (x.sit === 'concluiu' ? 'Enviou' : x.parou) }, { k: 'rotina', t: 'Rotina que mais pesa', v: (x) => x.dados.rotina || x.dados.rotina_descricao, c: (x) => x.dados.rotina || x.dados.rotina_descricao || TRACO, larga: 1, extra: 1 },
  { k: 'equipe', t: 'Equipe', extra: 1, v: (x) => x.dados.equipe }, { k: 'prazo', t: 'Prazo', extra: 1, v: (x) => x.dados.prazo }, { k: 'pontos', t: 'Nota', num: 1, v: (x) => x.pontos, c: (x) => (x.faixa ? html`${n(x.pontos)} ${selo(FAIXAS[x.faixa] || x.faixa, x.faixa)}` : n(x.pontos)) },
  { k: 'origem', t: 'Origem', extra: 1, v: (x) => x.origem }, { k: 'min', t: 'Tempo', num: 1, extra: 1, v: (x) => x.min, c: (x) => dur(x.min) }, { k: 'reuniao', t: 'Reunião', v: (x) => x.reuniao?.inicio, c: (x) => (x.reuniao ? quando(x.reuniao.inicio) : TRACO) },
];
const tabela = (l) => html`<section class="card"><div class="card-h"><h2>${plural(l.length, 'preenchimento', 'preenchimentos')}</h2><button type="button" class="bt2" data-acao="csv">Baixar planilha</button></div>${tabelaH('fichas', cols, l, est.tabs?.fichas || {}, { abre: (x) => ['ficha', x.id] })}</section>`;

export function respostas(l, f = escolhido(), soOpcoes) {
  const ps = [...(f?.ver?.perguntas.values() || [])].filter((p) => !/^lead_(nome|whatsapp|email)$/.test(p.nome) && (!soOpcoes || p.opcoes.length));
  const tem = l.filter((x) => Object.keys(x.dados).length);
  if (!ps.length || !tem.length) return vazio('Ainda não há respostas neste período.', 'Quem só abre a capa não deixa resposta.');
  return html`<div class="duas iguais">${ps.map((p) => {
    const r = tem.filter((x) => { const v = x.dados[p.nome]; return v != null && v !== '' && !(Array.isArray(v) && !v.length); }), q = plural(r.length, 'resposta', 'respostas');
    if (p.opcoes.length) { const t = new Map(p.opcoes.map((o) => [o.v, o.t])), c = new Map(conta(r, (x) => x.dados[p.nome])); const o = [...p.opcoes.map((x) => [x.t, c.get(x.v) || 0]), ...[...c].filter(([k]) => !t.has(k)).map(([k, v]) => [typeof k === 'object' ? 'Outra' : k, v])]; return cartao(p.titulo, r.length ? barras(o, { total: r.length }) : vazio('Ninguém respondeu ainda.'), { sub: q }); }
    return cartao(p.titulo, r.length ? html`<ul class="falas">${r.slice(0, 8).map((x) => html`<li><button type="button" data-acao="abrir" data-tipo="ficha" data-id="${x.id}"><span>${texto(x.dados[p.nome])}</span><small>${x.nome || 'Sem identificação'} · ${quando(x.inicio)}</small></button></li>`)}</ul>` : vazio('Ninguém respondeu ainda.'), { sub: r.length > 8 ? `${q}, 8 mais novas` : q });
  })}</div>`;
}
export const texto = (v) => (Array.isArray(v) ? v.map(texto).join(', ') : v && typeof v === 'object' ? Object.values(v).map(texto).join(', ') : String(v ?? ''));
export function planilha(l) {
  const ps = new Map(); for (const x of l) for (const p of x.ver?.perguntas.values() || []) if (!ps.has(p.nome)) ps.set(p.nome, p.titulo);
  csv('psai-formularios', [['Quando', (x) => quando(x.inicio)], ['Formulário', (x) => x.form?.nome || x.slug], ['Situação', (x) => SITUACOES[x.sit]], ['Última página', (x) => x.parou], ['Código do lead', (x) => x.lead?.codigo_lead], ['Origem', (x) => x.origem], ['Campanha', (x) => x.campanha], ['Aparelho', (x) => x.dispositivo], ['Nota', (x) => x.pontos], ['Temperatura', (x) => FAIXAS[x.faixa]], ['Reunião', (x) => (x.reuniao ? quando(x.reuniao.inicio) : '')], ...[...ps].map(([k, t]) => [t, (x) => texto(x.dados[k])])], l);
}
