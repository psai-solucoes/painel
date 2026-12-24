// Filtros da tela. Tudo mora no endereço (#/tela/aba?...), então dá para salvar ou mandar o link da visão.
import { html, bruto, hoje, somaDias, difDias, dm, n } from './util.js';
import { ic, tic, bola, combina } from './pecas.js';
import { rosto } from './rostos.js';
import { marca } from './marcas.js';

export const ATALHOS = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7d', 'Últimos 7 dias'], ['30d', 'Últimos 30 dias'], ['mes', 'Este mês'], ['mesp', 'Mês passado'], ['tudo', 'Todo o período']];
// A agenda olha para a frente, então tem períodos e endereço próprios.
const AGENDA = [['tudo', 'Todas as datas'], ['prox', 'Daqui para a frente'], ['hoje', 'Hoje'], ['7d', 'Próximos 7 dias'], ['mes', 'Este mês'], ['ja', 'Já passaram']];
export const naAgenda = () => est.tela === 'agenda';
export const chaves = () => (naAgenda() ? ['pa', 'pade', 'paate'] : ['p', 'de', 'ate']);
export const est = { tela: 'inicio', aba: '', q: new URLSearchParams() };
export function lerEndereco() {
  const [c, q] = location.hash.replace(/^#\/?/, '').split('?'); const [tela, aba] = c.split('/');
  est.tela = tela || 'inicio'; est.aba = aba || ''; est.q = new URLSearchParams((q || '').replace(/com\+o\+SDR|com%20o%20SDR/g, 'com+o+respons%C3%A1vel')); // endereço salvo com o nome antigo segue valendo
}
const monta = (tela, aba, q) => { const s = q.toString(); return `#/${tela}${aba ? '/' + aba : ''}${s ? '?' + s : ''}`; };
export const aqui = (aba, muda = {}) => { const q = new URLSearchParams(est.q); for (const [k, v] of Object.entries(muda)) v == null ? q.delete(k) : q.set(k, v); return monta(est.tela, aba ?? est.aba, q); };
export const ir = (tela, aba = '', extra = {}) => { const q = new URLSearchParams(); for (const k of ['p', 'de', 'ate', 'pa', 'pade', 'paate', 'testes']) if (est.q.has(k)) q.set(k, est.q.get(k)); for (const [k, v] of Object.entries(extra)) if (v != null) q.set(k, v); return monta(tela, aba, q); };
export const gravar = () => history.replaceState(null, '', monta(est.tela, est.aba, est.q));

const ok = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && !Number.isNaN(Date.parse(d));
const fimDoMes = (h) => { const [a, m] = h.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
export function periodo(so) { // so: as datas de um atalho, sem olhar o endereço
  const h = hoje(), ag = naAgenda(), [kp, kd, ka] = chaves(), padrao = ag ? 'tudo' : '30d'; let k = so || est.q.get(kp) || padrao, de = null, ate = h;
  if (k === 'livre') { de = est.q.get(kd); ate = est.q.get(ka); if (!ok(de) || !ok(ate)) k = padrao; else if (de > ate) [de, ate] = [ate, de]; }
  else if (!(ag ? AGENDA : ATALHOS).some((a) => a[0] === k)) k = padrao;
  if (ag) {
    if (k === 'tudo') de = ate = null; else if (k === 'prox') { de = h; ate = null; } else if (k === 'hoje') de = ate = h;
    else if (k === '7d') { de = h; ate = somaDias(h, 6); } else if (k === 'mes') { de = h.slice(0, 8) + '01'; ate = fimDoMes(h); } else if (k === 'ja') { de = null; ate = h; }
  } else if (k === 'ontem') de = ate = somaDias(h, -1);
  else if (k === '7d') de = somaDias(h, -6);
  else if (k === '30d') { de = somaDias(h, -29); ate = h; }
  else if (k === 'mes') de = h.slice(0, 8) + '01';
  else if (k === 'mesp') { ate = somaDias(h.slice(0, 8) + '01', -1); de = ate.slice(0, 8) + '01'; }
  else if (k === 'hoje') de = h;
  else if (k === 'tudo') { de = null; ate = h; }
  const rot = k === 'livre' ? 'Período' : (ag ? AGENDA : ATALHOS).find((a) => a[0] === k)[1];
  const tam = de && ate ? difDias(de, ate) + 1 : null;
  return { k, de, ate, rot, tam, antes: tam ? { de: somaDias(de, -tam), ate: somaDias(de, -1) } : null };
}
const rotDatas = (p) => (!p.de && !p.ate ? 'Passadas e futuras' : !p.ate ? `Desde ${dm(p.de)}` : !p.de ? `Até ${dm(p.ate)}` : p.de === p.ate ? dm(p.de) : `${dm(p.de)} a ${dm(p.ate)}`);
export const dentro = (p, d) => !!d && (!p.de || d >= p.de) && (!p.ate || d <= p.ate);
export function diasDe(p, datas) {
  let de = p.de; const prim = datas.filter(Boolean).sort()[0] || p.ate;
  // Começa no primeiro dia com registro, para não abrir um vazio antes de o sistema existir.
  if (!de || prim > de) de = difDias(prim, p.ate) < 6 ? (p.de && p.de > somaDias(p.ate, -6) ? p.de : somaDias(p.ate, -6)) : prim;
  const tot = difDias(de, p.ate) + 1, bloco = tot > 62 ? 7 : 1, l = []; for (let i = 0; i < tot; i += bloco) l.push(somaDias(de, i));
  return { l, soma: (ds) => { const v = l.map(() => 0); for (const [d, q = 1] of ds) { const i = Math.floor(difDias(de, d) / bloco); if (i >= 0 && i < v.length) v[i] += q; } return v; }, semanal: bloco > 1 };
}

export const escolha = (k) => est.q.getAll(k);
// O valor guardado no endereço não muda; aqui fica só como ele aparece escrito.
const nomeOp = (f, v) => f.r?.(v) ?? (v === 'Sem SDR' ? 'Sem responsável' : v);
const ICONE = { etapa: 'fluxo', sdr: 'pessoa', origem: 'canal', segmento: 'predio', uf: 'mapa', status: 'mira', situacao: 'mira', sit: 'mira', estado: 'mira', faixa: 'raio', tipo: 'corre', chegada: 'corre', vez: 'chat', motivo: 'x', campanha: 'camp', conjunto: 'quadro', criativo: 'imagem', trouxe: 'estrela', como: 'toque', conf: 'ok', canal: 'chat', quem: 'toque', fonte: 'busca', equipe: 'crm', prazo: 'relogio', aparelho: 'celular', grupo: 'quadro', uso: 'olho', resp: 'robo' };
const cara = (f, v) => (f.k === 'sdr' ? (v === 'Sem SDR' ? bola(null) : rosto(v)) : f.k === 'resp' ? rosto(v) : f.k === 'canal' ? marca(v) : '');
export const passa = (x, facetas, menos) => facetas.every((f) => { if (f.k === menos) return true; const s = escolha(f.k); return !s.length || [f.v(x)].flat().some((v) => s.includes(v)); }) && combina(x, est.q.get('q'));
export const comTestes = () => est.q.get('testes') === '1';
export const ativos = (facetas) => facetas.reduce((a, f) => a + escolha(f.k).length, 0);

// Uma linha só: período, busca e um botão de filtros. O que está ligado aparece logo abaixo e sai com um toque.
export function barra(facetas, { antes = '', busca = 'Buscar', semPeriodo, semTestes } = {}) {
  const p = periodo(), qt = ativos(facetas) + (comTestes() && !semTestes ? 1 : 0);
  return html`<div class="barra">
    ${antes}
    ${semPeriodo ? '' : html`<button type="button" class="per" data-k="${p.k}" data-acao="periodo" aria-haspopup="dialog">${ic('cal')}<b>${p.rot}</b><span>${rotDatas(p)}</span>${ic('seta')}</button>`}
    <label class="campo-b">${ic('busca')}<input type="search" id="q" placeholder="${busca}" value="${est.q.get('q') || ''}" autocomplete="off" spellcheck="false" aria-label="${busca}"></label>
    ${facetas.length ? html`<button type="button" class="bt2 bt-f" data-acao="filtros" aria-haspopup="dialog" ${qt ? bruto('data-on') : ''}>${ic('filtro')}Filtros${qt ? html`<b>${n(qt)}</b>` : ''}</button>` : ''}
  </div>${qt ? html`<div class="fichas" aria-label="Filtros ligados">${facetas.flatMap((f) => escolha(f.k).map((v) => html`<button type="button" data-acao="tirar" data-f="${f.k}" data-v="${v}" aria-label="Tirar o filtro ${f.t}: ${nomeOp(f, v)}"><small>${f.t}</small><b>${nomeOp(f, v)}</b>${ic('x')}</button>`))}${comTestes() && !semTestes ? html`<button type="button" data-acao="tirar" data-f="testes" data-v="1" aria-label="Esconder os testes"><b>Mostrando testes</b>${ic('x')}</button>` : ''}<button type="button" class="limpa" data-acao="limpar">Limpar tudo</button></div>` : ''}`;
}
export function menuPeriodo() {
  const p = periodo(), ag = naAgenda(), max = ag ? '' : bruto(`max="${hoje()}"`), fim = p.ate || (ag ? somaDias(hoje(), 30) : hoje());
  return html`<div class="m-per"><div class="m-at">${(ag ? AGENDA : ATALHOS).map(([k, t]) => html`<button type="button" data-acao="atalho" data-k="${k}" aria-pressed="${k === p.k}"><b>${t}</b><small>${rotDatas(periodo(k))}</small></button>`)}</div>
  <form class="m-liv" data-form="livre"><b>${tic('cal')}Escolher as datas</b><label>De<input type="date" name="de" required ${max} value="${p.de || somaDias(fim, -29)}"></label><label>Até<input type="date" name="ate" required ${max} value="${fim}"></label><button class="bt">Aplicar</button></form></div>`;
}
// Todos os filtros da tela num painel só, um grupo aberto por vez.
export function menuFiltros(grupos, { aberto, total, semTestes } = {}) {
  return html`<div class="m-fil"><header><h2>Filtros</h2><button type="button" class="ico-bt" data-acao="fechar-filtros" aria-label="Fechar os filtros">${ic('x')}</button></header>
  <div class="m-gs">${grupos.map(([f, ops]) => { const s = escolha(f.k), tudo = [...ops, ...s.filter((v) => !ops.some((o) => o[0] === v)).map((v) => [v, 0])];
    return html`<details name="grupo" data-g="${f.k}" ${f.k === aberto ? bruto('open') : ''}><summary>${tic(ICONE[f.k] || 'filtro', s.length ? 'azul' : 'neutro')}<b>${f.t}</b><span ${s.length ? bruto('data-on') : ''}>${s.length === 1 ? nomeOp(f, s[0]) : s.length ? `${n(s.length)} ligados` : tudo.length ? `${n(tudo.length)} ${tudo.length === 1 ? 'opção' : 'opções'}` : 'Vazio'}</span>${ic('seta')}</summary>
    <div class="m-fac">${tudo.length > 9 ? html`<input type="search" data-acha placeholder="Procurar" aria-label="Procurar em ${f.t}">` : ''}<div class="m-lis">${tudo.length ? tudo.map(([v, q]) => html`<label><input type="checkbox" data-muda="faceta" data-k="${f.k}" value="${v}" ${s.includes(v) ? bruto('checked') : ''}><i>${ic('ok')}</i>${cara(f, v)}<span>${nomeOp(f, v)}</span><em>${n(q)}</em></label>`) : html`<p>Nenhum dado neste período.</p>`}</div></div></details>`; })}
  ${semTestes ? '' : html`<label class="chave"><input type="checkbox" data-muda="testes" ${comTestes() ? bruto('checked') : ''}><i></i>Mostrar cadastros de teste</label>`}</div>
  <footer><button type="button" class="bt2" data-acao="limpar">Limpar</button><button type="button" class="bt" data-acao="fechar-filtros">Ver ${n(total)} ${total === 1 ? 'resultado' : 'resultados'}</button></footer></div>`;
}
