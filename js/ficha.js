// Ficha do lead (painel que abre pela direita). As ações dos sócios vêm de acoes.js.
import { D, detalhe, FAIXAS, CANAIS, SITUACOES, REUNIAO, formato } from './dados.js';
import { html, bruto, pinta, $, n, dur, quando, data, link, maiuscula, TRACO, reporAviso, reais } from './util.js';
import { ic, selo, vazio, lembra } from './pecas.js';
import { texto } from './telas/formularios.js';
import * as ac from './acoes.js';
// O link do briefing é pessoal de cada lead: a conversa aparece, o código do link não.
const semLink = (t) => t && t.replace(/(?:https?:\/\/)?[\w.-]+\/f\/briefing\?\S+/gi, '[link pessoal do briefing]');

const dl = (l) => { const v = l.filter(([, x]) => x != null && x !== ''); return v.length ? html`<dl class="dados">${v.map(([k, x]) => html`<div><dt>${k}</dt><dd>${x}</dd></div>`)}</dl>` : ''; };
const bloco = (t, c) => (c ? html`<section class="bl"><h3>${t}</h3>${c}</section>` : '');
const copia = (v) => (v ? html`<button type="button" class="copia" data-acao="copiar" data-v="${v}" title="Copiar">${v}${ic('copia')}</button>` : null);
const site = (u, t) => { const h = link(u); return h ? html`<a href="${h}" target="_blank" rel="noopener noreferrer">${t || h.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 48)}${ic('fora')}</a>` : u || null; };
const insta = (u) => { if (!u) return null; const m = /^@?([\w.]{2,30})$/.exec(u.trim()); return m ? site(`https://instagram.com/${m[1]}`, '@' + m[1]) : site(u); };
// Observações chegam num texto corrido ("[16/12 09:12] ... | [16/12 09:33] ..."): vira uma lista por data, a mais nova em cima.
const TAG = /\[([^\][]{0,40}?\d{1,2}\/\d{1,2}[^\][]{0,30})\]\s*/g;
const curto = (t) => t.replace(/https?:\/\/(?:www\.)?([\w-]+(?:\.[\w-]+)+)[^\s;,)]*?(?=[\s;,)]|\.(?:\s|$)|$)/g, '$1').replace(/\s*\|\s*/g, '\n').trim();
function partesObs(t) {
  const s = semLink(String(t)), out = []; let m, ult = 0, rot = null; TAG.lastIndex = 0;
  while ((m = TAG.exec(s))) { const a = curto(s.slice(ult, m.index)); if (a) out.push({ rot, t: a }); rot = m[1].trim(); ult = TAG.lastIndex; }
  const f = curto(s.slice(ult)); if (f) out.push({ rot, t: f });
  return out;
}
const rotulo = (r) => { const m = /^(\d{1,2}\/\d{1,2})\s+(\d{1,2}):(\d{2})$/.exec(r); return m ? `${m[1]} · ${m[2]}h${m[3]}` : r; };
function obs(t) {
  const p = partesObs(t).reverse(); if (p.length < 2) return html`<p class="txt">${curto(semLink(String(t)))}</p>`;
  const li = (x) => html`<li><span class="ob-q">${x.rot ? rotulo(x.rot) : 'Sem data'}</span><p>${x.t}</p></li>`;
  return html`<ol class="obs">${p.slice(0, 3).map(li)}</ol>${p.length > 3 ? html`<details class="mais-elos obs-mais"><summary>Ver as ${p.length - 3} anotações anteriores${ic('seta')}</summary><ol class="obs">${p.slice(3).map(li)}</ol></details>` : ''}`;
}
const ABAS = [['resumo', 'Resumo'], ['acoes', 'Ações'], ['form', 'Formulário'], ['conversa', 'Conversa'], ['historia', 'Histórico']];

let atual = null;
export function abrir(tipo, id) {
  const x = tipo === 'ficha' ? D.fichas.find((f) => f.id === id) : null, l = tipo === 'lead' ? D.tLead.get(Number(id)) : x?.lead; if (!x && !l) return;
  ac.novoLead(); atual = { l, x, aba: x ? 'form' : 'resumo', det: null, erro: false }; const d = $('#ficha'); desenhar(); if (!d.open) d.showModal(); d.scrollTop = 0;
  if (l) le();
}
function le() { const eu = atual, d = $('#ficha'); detalhe(eu.l.id).then((r) => { eu.det = r; }, () => { eu.erro = true; }).then(() => { if (atual === eu && d.open) redesenhar(); }); }
// Depois de uma ação, a ficha passa a mostrar os dados lidos de novo, no mesmo ponto da tela.
export function renovar() {
  const d = $('#ficha'); if (!atual?.l || !d.open) return; const l = D.tLead.get(atual.l.id); if (!l) return;
  atual.l = l; if (atual.x) atual.x = D.fichas.find((f) => f.id === atual.x.id) || atual.x; atual.det = null; atual.erro = false; redesenhar(); le();
}
function redesenhar() { const d = $('#ficha'); if (!atual || !d.open) return; const y = d.scrollTop; desenhar(); d.scrollTop = y; }
ac.ligar({ redesenhar, renovar, abrir, lead: () => ($('#ficha').open ? atual?.l : null) });
export function trocar(a) { if (atual) { atual.aba = a; desenhar(); $('#ficha [aria-selected=true]')?.focus(); } }

function desenhar() {
  const { l, x, aba } = atual, t = l?.titulo || x?.nome || 'Sem identificação';
  pinta($('#ficha'), html`<header class="g-cab"><div><p class="sobre">${l ? l.codigo_lead : 'Visita sem contato'}</p><h2>${t}</h2><p class="g-sub">${l ? [l.nome_contato !== t && l.nome_contato, l.cargo, l.papel].filter(Boolean).join(' · ') : quando(x.inicio)}</p></div><button type="button" class="ico-bt" data-acao="fechar-ficha" aria-label="Fechar ficha">${ic('x')}</button></header>
  ${l ? html`<div class="g-selos">${selo(l.coluna)}${l.statusNome !== l.coluna ? html`<span class="selo" data-tom="neutro">${l.statusNome}</span>` : ''}${l.faixa ? selo(FAIXAS[l.faixa] || l.faixa, l.faixa) : ''}${l.vez ? html`<span class="selo" data-tom="alerta">Espera nossa resposta</span>` : ''}${l.opt_out ? html`<span class="selo" data-tom="ruim">Pediu para parar</span>` : ''}${l.status === 'em_espera' && l.em_espera_ate ? html`<span class="selo" data-tom="alerta">Pausado até ${data(l.em_espera_ate)}</span>` : ''}${l.valor_venda ? html`<span class="selo" data-tom="bom">Venda ${reais(l.valor_venda)}</span>` : ''}${l.teste ? html`<span class="selo" data-tom="neutro">Teste</span>` : ''}</div>
  <div class="g-abas" role="tablist">${ABAS.map(([k, r]) => html`<button type="button" role="tab" aria-selected="${k === aba}" data-acao="aba-ficha" data-k="${k}">${r}${k === 'form' && l.fichas.length ? html`<em>${l.fichas.length}</em>` : ''}</button>`)}</div>` : ''}
  <div class="g-corpo">${!l || aba === 'form' ? forms(l, x) : aba === 'conversa' ? conversa() : aba === 'historia' ? historia() : aba === 'acoes' ? ac.aba(l) : resumo(l)}</div>`);
  reporAviso();
}
function espera() { return atual.erro ? vazio('Não deu para carregar agora.', 'Feche e abra a ficha de novo.') : html`<div class="carrega" aria-label="Carregando"><i></i><i></i><i></i></div>`; }

function resumo(l) {
  const e = atual.det?.extra || {}, t = l.t;
  return html`${l.reunioes.map((r) => html`<section class="reu" data-tom="${r.sit}"><div><b>${r.titulo || 'Reunião de diagnóstico'}</b><span>${quando(r.inicio)}${r.duracao_min ? ` · ${n(r.duracao_min)} min` : ''}${r.sdr ? ` · ${D.nomeSdr(r.sdr)}` : ''}</span>${r.motivo_cancelamento ? html`<small>${r.motivo_cancelamento}</small>` : ''}${r.estado === 'marcada' ? lembra(r) : ''}</div>${selo(REUNIAO[r.sit] || r.situacao, r.sit)}${r.sit === 'marcada' && link(r.link_video) ? html`<a class="bt2" href="${link(r.link_video)}" target="_blank" rel="noopener noreferrer">Abrir vídeo</a>` : ''}${ac.reuniao(l, r, atual.det)}</section>`)}
  ${ac.temNegocio(l) ? bloco('Negócio', ac.negocio(l)) : ''}
  ${bloco('Contato', dl([['Telefone', copia(l.fone)], ['E-mail', copia(l.email_publico)], ['Site', site(l.site)], ['Instagram', insta(l.instagram)], ['LinkedIn', site(l.linkedin, 'Abrir perfil')]]))}
  ${bloco('Empresa', dl([['Segmento', l.segmento], ['Cidade', [l.cidade, l.uf].filter(Boolean).join(', ')], ['Equipe', l.equipe || l.tamanho_time], ['Horas por semana na rotina', l.horas_semana], ['O que trava', l.trava], ['Prazo', l.prazo]]))}
  ${bloco('Comercial', dl([['SDR', l.sdr ? l.nomeSdr : 'Sem SDR'], ['Entrou', quando(l.criado_em)], ['Primeiro contato', t.primeira_mensagem_em || l.primeiro_contato_em ? quando(t.primeira_mensagem_em || l.primeiro_contato_em) : null], ['Último contato', l.ult ? quando(l.ult) : null], ['Lead levou para responder', t.lead_levou_min != null ? dur(t.lead_levou_min) : null], ['A gente leva para responder', t.nossa_resposta_media_util_min != null ? `${dur(t.nossa_resposta_media_util_min)} em horário de trabalho` : null], ['Mensagens', t.enviadas || t.recebidas ? `${n(t.enviadas || 0)} enviadas · ${n(t.recebidas || 0)} recebidas` : null], ['Motivo da perda', l.motivoNome], ['Detalhe da perda', e.motivo_perda_detalhe]]))}
  ${bloco('De onde veio', dl([['Origem', l.origemNome], ['Canal', l.origemForm], ['Campanha', l.campanha], ['Conjunto', l.conjunto], ['Criativo', l.criativo ? `${l.criativo}${formato(l.criativo) !== TRACO ? ` (${formato(l.criativo)})` : ''}` : null], ['Anúncio', l.anuncio !== l.criativo ? l.anuncio : null], ['Fonte', link(e.fonte) ? site(e.fonte) : e.fonte]]))}
  ${l.nota_total != null ? bloco('Nota da pesquisa', html`<div class="notas">${[['Dor', l.nota_dor], ['Encaixe', l.nota_fit], ['Momento', l.nota_momento], ['Alcance', l.nota_alcance]].map(([k, v]) => html`<div><span>${k}</span><div class="trilho"><i style="width:${((Number(v) || 0) / 5) * 100}%"></i></div><b>${n(v)}</b></div>`)}<p>Total <b>${n(l.nota_total)}</b> de 20</p></div>`) : l.pontos != null ? bloco('Nota do formulário', html`<p class="txt">${n(l.pontos)} pontos${l.faixa ? `, ${(FAIXAS[l.faixa] || l.faixa).toLowerCase()}` : ''}${l.qualificado ? ', dentro do perfil' : ''}</p>`) : ''}
  ${atual.det ? html`${e.sinal ? bloco('Sinal que chamou atenção', html`<p class="txt">${e.sinal}</p>`) : ''}${e.abordagem_sugerida ? bloco('Abordagem sugerida', html`<p class="txt">${e.abordagem_sugerida}</p>`) : ''}${e.obs ? bloco('Observações', obs(e.obs)) : ''}` : espera()}`;
}
function forms(l, x) {
  const fs = l ? [...(x ? [x] : []), ...l.fichas.filter((f) => f !== x)] : [x]; if (!fs.length) return vazio('Este lead não passou pelo formulário.', 'Veio da prospecção.');
  return fs.map((f, i) => {
    const ps = [...(f.ver?.perguntas.values() || [])], r = ps.filter((p) => texto(f.dados[p.nome])), nome = (p) => { const v = f.dados[p.nome], o = new Map(p.opcoes.map((q) => [q.v, q.t])); return Array.isArray(v) ? v.map((q) => o.get(q) ?? texto(q)).join(', ') : o.get(v) ?? texto(v); };
    return html`<details class="resp" ${i ? '' : bruto('open')}><summary><span><b>${f.form?.nome || f.slug}</b><small>${quando(f.inicio)} · ${f.origem} · ${f.dispositivo}</small></span>${selo(SITUACOES[f.sit], f.sit)}</summary>
    ${dl([['Última página', f.sit === 'concluiu' ? 'Enviou' : f.parou], ['Tempo', f.min != null ? dur(f.min) : null], ['Campanha', f.campanha], ['Criativo', f.criativo]])}${r.length ? html`<dl class="qa">${r.map((p) => html`<div><dt>${p.titulo}</dt><dd>${nome(p)}</dd></div>`)}</dl>` : html`<p class="nota">Não chegou a responder nenhuma pergunta.</p>`}</details>`;
  });
}
function conversa() {
  const c = atual.det?.conversa; if (!c) return espera(); if (!c.length) return vazio('Ainda não há conversa.', 'Nenhuma mensagem registrada com este lead.');
  let d0 = '';
  return html`<ol class="chat">${c.map((m) => { const d = data(m.ocorrido_em), nd = d !== d0; d0 = d; return html`${nd ? html`<li class="dia">${d}</li>` : ''}<li class="${m.direcao === 'enviada' ? 'nos' : 'eles'}"><p>${semLink(m.texto) || '(sem texto registrado)'}</p><small>${m.direcao === 'enviada' ? D.nomeSdr(m.sdr) : 'Lead'} · ${CANAIS[m.canal] || m.canal} · ${quando(m.ocorrido_em).split(' · ')[1]}${m.automatica && m.direcao === 'recebida' ? ' · resposta automática' : ''}</small></li>`; })}</ol>`;
}
const TIPO = { lead_criado: 'Lead entrou', qualificado: 'Dentro do perfil', diagnostico_agendado: 'Diagnóstico marcado', diagnostico_cancelado: 'Diagnóstico cancelado', diagnostico_remarcado: 'Diagnóstico remarcado', diagnostico_realizado: 'Diagnóstico feito', diagnostico_faltou: 'Faltou no diagnóstico', diagnostico_confirmado: 'Confirmou o diagnóstico', reenvio_formulario: 'Respondeu o formulário de novo', formulario_respondido: 'Respondeu o formulário', mensagem_enviada: 'Mensagem enviada', resposta_lead: 'Lead respondeu', proposta_enviada: 'Proposta enviada', ganho: 'Venda', perdido: 'Perdido', nota: 'Anotação', ligacao: 'Ligação', pausado: 'Pausado', nao_contatar: 'Não contatar mais', sdr_trocado: 'SDR trocado', etapa_mudada: 'Etapa mudada', venda_atualizada: 'Valor da venda mudado', contrato_anexado: 'Contrato anexado', contrato_removido: 'Contrato tirado', acao_desfeita: 'Ação desfeita', transcricao_recebida: 'Transcrição do Read AI' };
// O que o sócio escreveu ou escolheu no painel aparece junto do evento.
function fala(e) {
  const d = e.detalhe || {};
  if (e.tipo === 'transcricao_recebida') return [d.falas ? `${n(d.falas)} falas` : 'Sem falas'];
  if (e.fonte !== 'painel') return [];
  return [d.texto, d.motivo && e.tipo !== 'perdido' && e.tipo !== 'nao_contatar' && `Motivo: ${d.motivo}`, d.detalhe, d.valor != null && `Valor: ${reais(Number(d.valor))}`, d.ate && `Até ${data(d.ate)}`, d.sdr && `SDR: ${D.nomeSdr(d.sdr)}`, d.inicio && `Novo horário: ${quando(d.inicio)}`, d.nome && e.tipo === 'contrato_anexado' && d.nome, e.tipo === 'ligacao' && (d.direcao === 'recebida' ? 'O lead ligou' : 'Nós ligamos'), e.autor && `por ${e.autor}`].filter(Boolean);
}
function historia() {
  const h = atual.det?.linha; if (!h) return espera();
  const l = atual.l, ev = [...h.map((e) => ({ em: e.ocorrido_em, t: TIPO[e.tipo] || maiuscula(e.tipo.replace(/_/g, ' ')), s: [e.etapa_depois && e.etapa_depois !== e.etapa_antes && `Etapa: ${e.etapa_depois}`, e.tipo !== 'ligacao' && e.canal && (CANAIS[e.canal] || e.canal), e.motivo && ['perdido', 'nao_contatar'].includes(e.tipo) && (D.motivos?.find((m) => m.codigo === e.motivo)?.texto || e.motivo), ...fala(e)].filter(Boolean).join(' · ') })), ...(h.some((e) => e.tipo === 'lead_criado') ? [] : [{ em: l.criado_em, t: 'Lead entrou', s: l.origemNome }]), ...(l.t.primeira_mensagem_em ? [{ em: l.t.primeira_mensagem_em, t: 'Primeira mensagem nossa', s: '' }] : []), ...(l.t.primeira_resposta_em ? [{ em: l.t.primeira_resposta_em, t: 'Primeira resposta do lead', s: '' }] : []), ...(l.perdido_em ? [{ em: l.perdido_em, t: 'Perdido', s: l.motivoNome || '' }] : [])].sort((a, b) => (a.em < b.em ? 1 : -1));
  return html`<ol class="linha">${ev.map((e) => html`<li><b>${e.t}</b>${e.s ? html`<span>${e.s}</span>` : ''}<small>${quando(e.em)}</small></li>`)}</ol>`;
}
