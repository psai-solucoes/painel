// Ficha do lead (painel que abre pela direita). As ações dos sócios vêm de acoes.js.
import { polegares, surge } from './movimento.js';
import { esfera } from './esfera.js';
import { rosto } from './rostos.js';
import { D, detalhe, FAIXAS, CANAIS, SITUACOES, REUNIAO, formato } from './dados.js';
import { html, bruto, pinta, $, n, plural, dur, quando, data, link, maiuscula, TRACO, reporAviso, reais, dia, hora } from './util.js';
import { ic, tic, selo, vazio, site, insta, fatos, passos, folhinha, bola, cuida, diaPorNome, bonito } from './pecas.js';
import { texto } from './telas/formularios.js';
import * as ac from './acoes.js';
// O link do briefing é pessoal de cada lead: a conversa aparece, o código do link não.
const semLink = (t) => t && t.replace(/(?:https?:\/\/)?[\w.-]+\/f\/briefing\?\S+/gi, '[link pessoal do briefing]');

const bloco = (t, c) => (c ? html`<section class="bl"><h3>${t}</h3>${c}</section>` : '');
const texto1 = (i, tom, t) => html`<div class="recado">${tic(i, tom)}<p class="txt">${t}</p></div>`;
const copia = (v, t = v) => (v ? html`<button type="button" class="copia" data-acao="copiar" data-v="${v}" title="Copiar">${t}${ic('copia')}</button>` : null);
// +5541990000041 vira +55 41 99000-0041 só para ler; o que se copia é o número inteiro.
const foneBonito = (v) => String(v || '').replace(/^\+?55(\d{2})(\d{4,5})(\d{4})$/, '+55 $1 $2-$3');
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
  return html`<ol class="obs">${p.slice(0, 3).map(li)}</ol>${p.length > 3 ? html`<details class="mais-elos obs-mais"><summary>${p.length === 4 ? 'Ver a anotação anterior' : `Ver as ${p.length - 3} anotações anteriores`}${ic('seta')}</summary><ol class="obs">${p.slice(3).map(li)}</ol></details>` : ''}`;
}
const ABAS = [['resumo', 'Resumo'], ['acoes', 'Ações'], ['form', 'Formulário'], ['conversa', 'Conversa'], ['historia', 'Histórico']];

let atual = null;
export function abrir(tipo, id) {
  const x = tipo === 'ficha' ? D.fichas.find((f) => f.id === id) : null, l = tipo === 'lead' ? D.tLead.get(Number(id)) : x?.lead; if (!x && !l) return;
  ac.novoLead(); atual = { l, x, aba: x ? 'form' : 'resumo', det: null, erro: false }; const d = $('#ficha'); desenhar(); if (!d.open) d.showModal(); polegares(d, true); d.scrollTop = 0;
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
export function trocar(a) { if (atual) { atual.aba = a; desenhar(); surge($('#ficha .g-corpo')); $('#ficha [aria-selected=true]')?.focus(); } }

function desenhar() {
  const { l, x, aba } = atual, t = l?.titulo || x?.nome || 'Sem identificação';
  pinta($('#ficha'), html`<header class="g-cab">${bola(l ? t : '')}<div><p class="sobre">${l ? l.codigo_lead : 'Visita sem contato'}</p><h2>${t}</h2><p class="g-sub">${l ? [l.nome_contato !== t && l.nome_contato, l.cargo, l.papel].filter(Boolean).join(' · ') : quando(x.inicio)}</p></div><button type="button" class="ico-bt" data-acao="fechar-ficha" aria-label="Fechar ficha">${ic('x')}</button></header>
  ${l ? html`<div class="g-selos">${selo(l.coluna)}${l.statusNome !== l.coluna && !(l.status === 'reuniao_marcada' && l.coluna === 'Diagnóstico agendado') ? html`<span class="selo" data-tom="neutro">${l.statusNome}</span>` : ''}${l.faixa ? selo(FAIXAS[l.faixa] || l.faixa, l.faixa) : ''}${l.vez ? html`<span class="selo" data-tom="alerta">Espera a nossa resposta</span>` : ''}${l.opt_out ? html`<span class="selo" data-tom="ruim">Pediu para parar</span>` : ''}${l.status === 'em_espera' && l.em_espera_ate ? html`<span class="selo" data-tom="alerta">Pausado até ${data(l.em_espera_ate)}</span>` : ''}${l.valor_venda ? html`<span class="selo" data-tom="bom">Venda ${reais(l.valor_venda)}</span>` : ''}${l.teste ? html`<span class="selo" data-tom="neutro">Teste</span>` : ''}</div>
  <div class="g-abas" role="tablist">${ABAS.map(([k, r]) => html`<button type="button" role="tab" aria-selected="${k === aba}" data-acao="aba-ficha" data-k="${k}">${r}${k === 'form' && l.fichas.length ? html`<em>${l.fichas.length}</em>` : ''}</button>`)}</div>` : ''}
  <div class="g-corpo">${!l || aba === 'form' ? forms(l, x) : aba === 'conversa' ? conversa() : aba === 'historia' ? historia() : aba === 'acoes' ? ac.aba(l) : resumo(l)}</div>`);
  const f = $('#ficha .esfera'); if (f) esfera(f);
  reporAviso(); polegares($('#ficha'));
}
function espera() { return atual.erro ? vazio('Não deu para carregar agora.', 'Feche a ficha e abra de novo.', 'alerta') : html`<div class="lendo curta" role="status"><div class="esfera"></div><b>Lendo a ficha...</b></div>`; }

function resumo(l) {
  const e = atual.det?.extra || {}, t = l.t;
  const horario = (r) => `${diaPorNome(dia(r.inicio))} às ${hora(r.inicio)}`, contato1 = t.primeira_mensagem_em || l.primeiro_contato_em;
  return html`${l.reunioes.map((r) => html`<section class="reu" data-tom="${r.sit}">${folhinha(dia(r.inicio))}<div class="reu-t"><b>${r.titulo || 'Reunião de diagnóstico'}</b><small>${horario(r)}</small>${r.sdr ? cuida(D.nomeSdr(r.sdr)) : ''}</div>${selo(REUNIAO[r.sit] || r.situacao, r.sit)}${r.motivo_cancelamento ? html`<p class="reu-m">Motivo: ${r.motivo_cancelamento}</p>` : ''}${r.estado === 'marcada' ? passos(r) : ''}${r.sit === 'marcada' && link(r.link_video) ? html`<a class="bt reu-v" href="${link(r.link_video)}" target="_blank" rel="noopener noreferrer">${ic('video')}Abrir a chamada de vídeo</a>` : ''}${ac.reuniao(l, r, atual.det)}</section>`)}
  ${bloco('Contato', fatos([['Telefone', copia(l.fone, foneBonito(l.fone)), 'fone', 'bom'], ['E-mail', copia(l.email_publico), 'carta', 'azul'], ['Site', site(l.site), 'mundo', 'ciano'], ['Instagram', insta(l.instagram), 'imagem', 'violeta'], ['LinkedIn', site(l.linkedin, 'Abrir perfil'), 'pessoa', 'azul']]))}
  ${bloco('Comercial', fatos([['Responsável', cuida(l.sdr ? l.nomeSdr : null), 'pessoa'], ['Entrou', quando(l.criado_em), 'cal'], ['Primeiro contato', contato1 ? quando(contato1) : null, 'toque'], ['Último contato', l.ult ? quando(l.ult) : null, 'relogio'], ['Tempo de resposta do lead', t.lead_levou_min != null ? dur(t.lead_levou_min) : null, 'chat', 'ciano'], ['Nossa resposta média', t.nossa_resposta_media_util_min != null ? html`${dur(t.nossa_resposta_media_util_min)}<small>Em horário de trabalho</small>` : null, 'chat', 'azul'], ['Mensagens', t.enviadas || t.recebidas ? html`${n((t.enviadas || 0) + (t.recebidas || 0))}<small>${plural(t.enviadas || 0, 'nossa', 'nossas')}, ${n(t.recebidas || 0)} do lead</small>` : null, 'chat'], ['Motivo da perda', l.motivoNome, 'x', 'ruim'], ['Detalhe da perda', e.motivo_perda_detalhe, 'texto', 'ruim']]))}
  ${ac.temNegocio(l) ? bloco('Negócio', ac.negocio(l)) : ''}
  ${bloco('Empresa', fatos([['Segmento', l.segmento, 'predio'], ['Cidade', [l.cidade, l.uf].filter(Boolean).join(', '), 'mapa'], ['Tamanho da equipe', l.equipe || l.tamanho_time, 'crm'], ['Horas por semana na rotina', l.horas_semana, 'relogio'], ['O que trava', l.trava, 'alerta', 'alerta'], ['Prazo', l.prazo, 'cal']]))}
  ${bloco('De onde veio', fatos([['Origem', l.origemNome, 'canal', 'azul'], ['Canal', l.origemForm, 'bussola', 'azul'], ['Campanha', bonito(l.campanha), 'camp', 'violeta'], ['Conjunto de anúncios', bonito(l.conjunto), 'quadro', 'violeta'], ['Criativo', l.criativo ? html`${bonito(l.criativo)}${formato(l.criativo) !== TRACO ? html`<small>${formato(l.criativo)}</small>` : ''}` : null, 'imagem', 'violeta'], ['Anúncio', l.anuncio !== l.criativo ? bonito(l.anuncio) : null, 'imagem', 'violeta'], ['Fonte', link(e.fonte) ? site(e.fonte) : e.fonte, 'elo']]))}
  ${l.nota_total != null ? bloco('Nota da pesquisa', html`<div class="notas"><p><strong>${n(l.nota_total)}</strong><span>de 20 pontos</span></p><div>${[['Dor', l.nota_dor], ['Encaixe', l.nota_fit], ['Momento', l.nota_momento], ['Alcance', l.nota_alcance]].map(([k, v]) => html`<div><span>${k}</span><div class="trilho"><i style="width:${((Number(v) || 0) / 5) * 100}%"></i></div><b>${n(v)} de 5</b></div>`)}</div></div>`) : l.pontos != null ? bloco('Nota do formulário', html`<div class="notas so"><p><strong>${n(l.pontos)}</strong><span>${Number(l.pontos) === 1 ? 'ponto' : 'pontos'}</span></p><div class="g-selos">${l.faixa ? selo(FAIXAS[l.faixa] || l.faixa, l.faixa) : ''}${l.qualificado ? html`<span class="selo" data-tom="bom">Dentro do perfil</span>` : ''}</div></div>`) : ''}
  ${atual.det ? html`${e.sinal ? bloco('O que chamou atenção', texto1('raio', 'alerta', e.sinal)) : ''}${e.abordagem_sugerida ? bloco('Abordagem sugerida', texto1('chat', 'azul', e.abordagem_sugerida)) : ''}${e.obs ? bloco('Observações', obs(e.obs)) : ''}` : espera()}`;
}
function forms(l, x) {
  const fs = l ? [...(x ? [x] : []), ...l.fichas.filter((f) => f !== x)] : [x]; if (!fs.length) return vazio('Este lead não passou pelo formulário.', 'Ele veio da prospecção, então não há respostas para mostrar.', 'form');
  return fs.map((f, i) => {
    const ps = [...(f.ver?.perguntas.values() || [])], r = ps.filter((p) => texto(f.dados[p.nome])), nome = (p) => { const v = f.dados[p.nome], o = new Map(p.opcoes.map((q) => [q.v, q.t])); return Array.isArray(v) ? v.map((q) => o.get(q) ?? texto(q)).join(', ') : o.get(v) ?? texto(v); };
    return html`<details class="resp" ${i ? '' : bruto('open')}><summary>${tic('form', 'azul')}<span><b>${f.form?.nome || f.slug}</b><small>${quando(f.inicio)} · ${f.origem} · ${f.dispositivo}</small></span>${selo(SITUACOES[f.sit], f.sit)}</summary>
    ${fatos([['Última página', f.sit === 'concluiu' ? 'Enviou o formulário' : f.parou, 'sair'], ['Tempo no formulário', f.min != null ? dur(f.min) : null, 'relogio'], ['Campanha', bonito(f.campanha), 'camp', 'violeta'], ['Criativo', bonito(f.criativo), 'imagem', 'violeta']])}${r.length ? html`<dl class="qa">${r.map((p) => html`<div><dt>${p.titulo}</dt><dd>${nome(p)}</dd></div>`)}</dl>` : vazio('Nenhuma pergunta respondida.', '', 'form')}</details>`;
  });
}
function conversa() {
  const c = atual.det?.conversa; if (!c) return espera(); if (!c.length) return vazio('Ainda não há conversa.', 'A primeira mensagem com este lead aparece aqui.', 'chat');
  let d0 = '';
  return html`<ol class="chat">${c.map((m) => { const d = dia(m.ocorrido_em), nd = d !== d0; d0 = d; return html`${nd ? html`<li class="dia">${diaPorNome(d)}</li>` : ''}<li class="${m.direcao === 'enviada' ? 'nos' : 'eles'}">${m.direcao === 'enviada' ? rosto(D.nomeSdr(m.sdr)) : bola(atual.l?.titulo)}<p>${semLink(m.texto) || html`<i class="fraco">Mensagem sem texto registrado.</i>`}</p><small>${m.direcao === 'enviada' ? D.nomeSdr(m.sdr) : 'Lead'} · ${CANAIS[m.canal] || m.canal} · ${quando(m.ocorrido_em).split(' · ')[1]}${m.automatica && m.direcao === 'recebida' ? ' · resposta automática' : ''}</small></li>`; })}</ol>`;
}
const TIPO = {
  lead_criado: ['Lead entrou', 'pessoa', 'azul'], qualificado: ['Dentro do perfil', 'estrela', 'bom'], diagnostico_agendado: ['Diagnóstico marcado', 'cal', 'violeta'], diagnostico_cancelado: ['Diagnóstico cancelado', 'x', 'ruim'], diagnostico_remarcado: ['Diagnóstico remarcado', 'gira', 'alerta'],
  diagnostico_realizado: ['Diagnóstico feito', 'ok', 'bom'], diagnostico_faltou: ['Faltou ao diagnóstico', 'x', 'ruim'], diagnostico_confirmado: ['Confirmou o diagnóstico', 'ok', 'bom'], reenvio_formulario: ['Respondeu o formulário de novo', 'form', 'ciano'], formulario_respondido: ['Respondeu o formulário', 'form', 'ciano'],
  mensagem_enviada: ['Mensagem enviada', 'chat', 'azul'], resposta_lead: ['Lead respondeu', 'chat', 'ciano'], proposta_enviada: ['Proposta enviada', 'cifra', 'violeta'], ganho: ['Venda', 'trofeu', 'bom'], perdido: ['Perdido', 'x', 'ruim'], nota: ['Anotação', 'texto', 'neutro'], ligacao: ['Ligação', 'fone', 'azul'], pausado: ['Pausado', 'relogio', 'alerta'],
  nao_contatar: ['Não contatar mais', 'x', 'ruim'], sdr_trocado: ['Responsável trocado', 'pessoa', 'azul'], etapa_mudada: ['Etapa mudada', 'fluxo', 'azul'], venda_atualizada: ['Valor da venda mudado', 'cifra', 'bom'], contrato_anexado: ['Contrato anexado', 'form', 'bom'], contrato_removido: ['Contrato removido', 'form', 'neutro'], acao_desfeita: ['Ação desfeita', 'gira', 'neutro'], transcricao_recebida: ['Transcrição do Read AI', 'video', 'violeta'],
};
// O que o sócio escreveu ou escolheu no painel aparece junto do evento.
function fala(e) {
  const d = e.detalhe || {};
  if (e.tipo === 'transcricao_recebida') return [d.falas ? `${n(d.falas)} falas` : 'Sem falas'];
  if (e.fonte !== 'painel') return [];
  return [d.motivo && e.tipo !== 'perdido' && e.tipo !== 'nao_contatar' && `Motivo: ${d.motivo}`, d.detalhe, d.valor != null && `Valor: ${reais(Number(d.valor))}`, d.ate && `Até ${data(d.ate)}`, d.sdr && `Responsável: ${D.nomeSdr(d.sdr)}`, d.inicio && `Novo horário: ${quando(d.inicio)}`, d.nome && e.tipo === 'contrato_anexado' && d.nome, e.tipo === 'ligacao' && (d.direcao === 'recebida' ? 'O lead ligou' : 'Nós ligamos'), e.autor && `Por ${e.autor}`].filter(Boolean);
}
function historia() {
  const h = atual.det?.linha; if (!h) return espera();
  const l = atual.l, ev = [
    ...h.map((e) => { const [t, i, tom] = TIPO[e.tipo] || [maiuscula(e.tipo.replace(/_/g, ' ')), 'graf', 'neutro']; return { em: e.ocorrido_em, t, i, tom, p: e.fonte === 'painel' && e.detalhe?.texto, s: [e.etapa_depois && e.etapa_depois !== e.etapa_antes && `Etapa: ${e.etapa_depois}`, e.tipo !== 'ligacao' && e.canal && (CANAIS[e.canal] || e.canal), e.motivo && ['perdido', 'nao_contatar'].includes(e.tipo) && (D.motivos?.find((m) => m.codigo === e.motivo)?.texto || e.motivo), ...fala(e)].filter(Boolean).join(' · ') }; }),
    ...(h.some((e) => e.tipo === 'lead_criado') ? [] : [{ em: l.criado_em, t: 'Lead entrou', s: l.origemNome, i: 'pessoa', tom: 'azul' }]),
    ...(l.t.primeira_mensagem_em ? [{ em: l.t.primeira_mensagem_em, t: 'Nossa primeira mensagem', i: 'toque', tom: 'azul' }] : []),
    ...(l.t.primeira_resposta_em ? [{ em: l.t.primeira_resposta_em, t: 'Primeira resposta do lead', i: 'chat', tom: 'ciano' }] : []),
    ...(l.perdido_em ? [{ em: l.perdido_em, t: 'Perdido', s: l.motivoNome, i: 'x', tom: 'ruim' }] : []),
  ].sort((a, b) => (a.em < b.em ? 1 : -1));
  let d0 = '';
  return html`<ol class="vida">${ev.map((e) => { const d = dia(e.em), novo = d !== d0; d0 = d; return html`${novo ? html`<li class="dia">${diaPorNome(d)}</li>` : ''}<li>${tic(e.i, e.tom)}<div><b>${e.t}</b>${e.p ? html`<p>${e.p}</p>` : ''}${e.s ? html`<span>${e.s}</span>` : ''}</div><small>${hora(e.em)}</small></li>`; })}</ol>`;
}
