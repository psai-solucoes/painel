// Início: o que pede ação agora, as próximas reuniões e como foi a semana. Sem filtros: daqui a pessoa vai direto para a tela certa.
import { D } from '../dados.js';
import { html, bruto, n, hoje, somaDias, difDias, dm, semana, hora, faz, plural } from '../util.js';
import { cabeca, cartao, kpis, funil, delta, selo, vazio, ic, lembra, enderecosTxt } from '../pecas.js';

export const facetas = [], busca = '', semBarra = true, semPeriodo = true, semTestes = true, semLeads = true;
export const base = () => [], planilha = () => false;
export const topo = () => cabeca('Início', 'O que precisa de você agora e como foram os últimos 7 dias.');

const para = (tela, q) => `#/${tela}?${new URLSearchParams(q)}`;
const nomes = (l, f = (x) => x.titulo) => { const t = [...new Set(l.map(f).filter(Boolean))]; return t.slice(0, 2).join(', ') + (t.length > 2 ? ` e mais ${n(t.length - 2)}` : ''); };
const DS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const rot = (d) => { const k = difDias(hoje(), d); return k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : `${DS[semana(d)]}, ${dm(d)}`; };

function pendencias(ls, rs) {
  const ant = (a, b) => (a < b ? -1 : 1), amanha = somaDias(hoje(), 1), corte = somaDias(hoje(), -2);
  const esperam = ls.filter((l) => l.vez && !l.perdido).sort((a, b) => ant(a.ultima_resposta_lead_em || a.ult || '', b.ultima_resposta_lead_em || b.ult || '')), novos = ls.filter((l) => l.formulario && !l.nivel && !l.perdido);
  const passou = rs.filter((r) => r.estado === 'semreg'), semConf = rs.filter((r) => r.estado === 'marcada' && r.diaInicio <= amanha && !r.confirmada), prop = ls.filter((l) => l.status === 'horario_proposto' && !l.reuniao && !l.perdido);
  const falhou = D.autos.filter((a) => a.oc.some((o) => o.falha && o.dia >= corte)), desde = esperam[0] && (esperam[0].ultima_resposta_lead_em || esperam[0].ult);
  return [
    { q: esperam.length, tom: 'ruim', t: esperam.length === 1 ? 'lead espera a nossa resposta' : 'leads esperam a nossa resposta', s: `${nomes(esperam)}${desde ? `. O mais antigo, há ${faz(desde)}` : ''}`, u: para('crm', { p: 'tudo', vez: 'Nossa resposta' }) },
    { q: novos.length, tom: 'ruim', t: novos.length === 1 ? 'lead do formulário sem primeiro contato' : 'leads do formulário sem primeiro contato', s: nomes(novos), u: `${para('crm', { p: 'tudo', etapa: 'Sem contato' })}&${new URLSearchParams([['tipo', 'Formulário, por anúncio'], ['tipo', 'Formulário, sem anúncio']])}` },
    { q: semConf.length, tom: 'alerta', t: semConf.length === 1 ? 'reunião até amanhã sem confirmação' : 'reuniões até amanhã sem confirmação', s: nomes(semConf, (r) => `${r.nome}, ${rot(r.diaInicio).toLowerCase()} às ${hora(r.inicio)}`), u: para('agenda', { pa: 'prox', conf: 'Sem confirmação' }) },
    { q: passou.length, tom: 'alerta', t: passou.length === 1 ? 'reunião passou sem registro' : 'reuniões passaram sem registro', s: `${nomes(passou, (r) => r.nome)}. Falta anotar se aconteceu`, u: para('agenda', { estado: 'semreg' }) },
    { q: falhou.length, tom: 'alerta', t: falhou.length === 1 ? 'automação falhou há pouco' : 'automações falharam há pouco', s: nomes(falhou, (a) => a.nome), u: para('automacoes', { p: '7d' }) },
    { q: prop.length, tom: 'azul', t: prop.length === 1 ? 'lead recebeu horários e não escolheu' : 'leads receberam horários e não escolheram', s: nomes(prop), u: para('crm', { p: 'tudo', status: 'horario_proposto' }) },
  ].filter((x) => x.q);
}

const PERGUNTAS = [
  ['Qual canal traz mais reunião?', 'canais', 'canal'], ['Onde as pessoas desistem do formulário?', 'formularios', 'form'], ['Quanto custa cada lead de anúncio?', 'gerencial/campanhas', 'camp'],
  ['Em que etapa está cada lead?', 'crm', 'crm'], ['As automações estão funcionando?', 'automacoes', 'raio'], ['Preciso copiar um link', 'links', 'elo'],
];

// O 3D (movimento.js) lê os passos daqui; sem ele, fica a lista de barras.
const caminho = (l) => html`<div class="caminho" data-blocos="${JSON.stringify(l)}">${funil(l)}</div>`;

export function corpo() {
  const ls = D.leads.filter((l) => !l.teste), rs = D.reunioes.filter((r) => !r.teste), h = hoje(), pend = pendencias(ls, rs);
  const prox = rs.filter((r) => r.estado === 'marcada').sort((a, b) => (a.inicio < b.inicio ? -1 : 1)), alc = ls.filter((l) => l.alcDia);
  const entre = (a, b) => (d) => !!d && d >= a && d <= b, agora = entre(somaDias(h, -6), h), antes = entre(somaDias(h, -13), somaDias(h, -7));
  const num = (f, rotulo, s, u) => { const v = f(agora), a = f(antes); return { r: rotulo, v: n(v), d: a ? delta(v, a) : '', s, u }; };
  const falas = (p) => new Set(D.inter.filter((i) => !i.teste && i.direcao === 'recebida' && !i.automatica && p(i.dia)).map((i) => i.lead_id)).size;
  return html`<div class="duas inv"><section class="card pend"><div class="card-h"><h2>Precisa de você</h2>${pend.length ? html`<span class="sub">do mais urgente ao menos</span>` : ''}</div>${pend.length ? html`<ul>${pend.map((p) => html`<li><a href="${p.u}" data-tom="${p.tom}"><strong>${n(p.q)}</strong><span><b>${p.t}</b><small>${p.s}</small></span>${ic('seta')}</a></li>`)}</ul>` : html`<div class="vazio"><b>Tudo em dia.</b><p>Nenhum lead esperando, nenhuma reunião sem registro e nenhuma falha recente.</p></div>`}</section>
  ${cartao('Próximas reuniões', prox.length ? html`<ul class="px">${prox.slice(0, 4).map((r) => html`<li><button type="button" data-acao="abrir" data-tipo="lead" data-id="${r.lead?.id ?? ''}" ${r.lead ? '' : bruto('disabled')}><time><b>${rot(r.diaInicio)}</b>${hora(r.inicio)}</time><span><b>${r.nome}</b><small>${[r.pessoa !== r.nome && r.pessoa, r.nomeSdr, enderecosTxt(r.lead)].filter(Boolean).join(' · ')}</small>${lembra(r)}</span>${r.confirmada ? selo('Confirmada', 'Concluiu') : selo('Sem confirmação', 'parcial')}</button></li>`)}</ul>` : vazio('Nenhuma reunião marcada.'), { sub: html`<a href="${para('agenda', { pa: 'prox' })}">Ver agenda</a>` })}</div>
  <h2 class="divide">Últimos 7 dias</h2>
  ${kpis([
    num((p) => alc.filter((l) => p(l.alcDia)).length, 'Leads alcançados', 'receberam a nossa 1ª mensagem ou vieram até nós', para('canais', { p: '7d' })),
    num(falas, 'Responderam', 'leads que conversaram com a gente', para('crm/dashboard', { p: '7d' })),
    num((p) => rs.filter((r) => r.estado !== 'cancelada' && p(r.dia)).length, 'Reuniões marcadas', 'sem contar as canceladas', para('agenda', { pa: 'tudo' })),
    num((p) => ls.filter((l) => l.formulario && p(l.dia)).length, 'Leads do formulário', 'deixaram o WhatsApp', para('formularios', { p: '7d' }))])}
  <div class="duas iguais">${cartao('Do primeiro contato à venda', caminho([{ t: 'Alcançados', v: alc.length }, ...[['Conversaram', 2], ['Marcaram reunião', 3], ['Fizeram a reunião', 4], ['Viraram venda', 6]].map(([t, k]) => ({ t, v: alc.filter((l) => l.nivel >= k).length }))]), { sub: 'desde o começo' })}
  ${cartao('O que você quer saber?', html`<ul class="perg">${PERGUNTAS.map(([t, u, i]) => html`<li><a href="#/${u}">${ic(i)}<span>${t}</span>${ic('seta')}</a></li>`)}</ul>`)}</div>`;
}
