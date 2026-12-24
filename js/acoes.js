// Ações dos sócios no lead: reunião aconteceu, faltou, remarcar, venda, contrato, anotações...
// Cada ação chama uma função fechada do banco, que confere a conta, anota quem fez e guarda o "antes" para desfazer.
import { rpc, enviarArquivo, baixarArquivo } from './api.js';
import { D, ETAPAS, REUNIAO } from './dados.js';
import { html, $, reais, data, quando, avisar, dia, hoje, somaDias, n } from './util.js';
import { ic, tic, fatos, cuida } from './pecas.js';
import { rosto } from './rostos.js';

export const SOCIOS = ['Pedro', 'Anderson', 'Leandro'];
const GUARDA = 'psai.painel.autor';
let memoria = '';
export const quem = () => { try { return localStorage.getItem(GUARDA) || memoria; } catch { return memoria; } };
export function definirQuem(v) {
  memoria = SOCIOS.includes(v) ? v : '';
  try { memoria ? localStorage.setItem(GUARDA, memoria) : localStorage.removeItem(GUARDA); } catch { /* fica na memória */ }
  if (S.erro === ERROS.autor_invalido) S.erro = '';
  gancho.menu?.(); gancho.redesenhar?.();
}

// A ficha e o app ligam aqui o que só eles sabem fazer (redesenhar, ler de novo, abrir um lead).
const gancho = {};
export const ligar = (g) => Object.assign(gancho, g);

// Estado da área de ações da ficha aberta.
const S = { abre: null, erro: '', ocupado: false, ultimas: null, lendoU: false, briefing: null };
export function novoLead() { Object.assign(S, { abre: null, erro: '', ocupado: false, ultimas: null, lendoU: false, briefing: null }); }

const ERROS = {
  sem_permissao: 'Esta conta não pode registrar ações.', autor_invalido: 'Escolha quem está registrando.', lead_nao_encontrado: 'Lead não encontrado.',
  reuniao_nao_encontrada: 'Reunião não encontrada.', reuniao_ainda_nao_comecou: 'A reunião ainda não começou.',
  reuniao_do_calcom: 'Essa reunião foi marcada pelo Cal.com: remarque ou cancele por lá.', data_invalida: 'Escolha uma data no futuro.',
  motivo_obrigatorio: 'Escreva o motivo.', link_invalido: 'O link da gravação precisa começar com https://', transcricao_grande_demais: 'A transcrição é longa demais: o limite é de 300 mil letras.',
  etapa_invalida: 'Escolha uma etapa da lista.', use_venda: 'Para marcar uma venda, use "Venda fechada" e coloque o valor.', motivo_invalido: 'Escolha um motivo da lista.',
  sdr_invalido: 'Escolha um responsável da lista.', valor_invalido: 'Coloque um valor maior que zero.', arquivo_invalido: 'Esse arquivo não serve. Use PDF, Word ou imagem.',
  arquivo_nao_encontrado: 'O arquivo não chegou. Tente enviar de novo.', texto_obrigatorio: 'Escreva o texto.', acao_desconhecida: 'O painel não reconheceu essa ação.',
  acao_nao_encontrada: 'Ação não encontrada.', ja_desfeita: 'Essa ação já foi desfeita.', nao_desfaz: 'Essa ação não tem como desfazer.',
  antiga_demais: 'Só dá para desfazer ações dos últimos 7 dias.', tem_acao_mais_nova: 'Desfaça antes a ação mais nova deste lead.',
};
function erroTexto(e) {
  const c = String(e?.codigo || e?.message || ''), ja = /^reuniao_ja_(\w+)/.exec(c);
  if (ja) return `Essa reunião já está como "${(REUNIAO[ja[1]] || ja[1]).toLowerCase()}".`;
  if (ERROS[c]) return ERROS[c];
  if (e?.status === 413 || /too large|exceeded/i.test(c)) return 'O arquivo passou de 20 MB.';
  if (/mime|type/i.test(c)) return 'Esse arquivo não serve. Use PDF, Word ou imagem.';
  if (e?.status === 403 || e?.status === 401) return 'Esta conta não pode registrar ações.';
  return e instanceof TypeError ? 'Sem conexão. Confira a internet e tente de novo.' : 'Não deu para gravar agora. Tente de novo.';
}
const ROT = {
  reuniao_realizada: 'Reunião aconteceu', reuniao_faltou: 'Lead não apareceu', reuniao_remarcar: 'Reunião remarcada', reuniao_cancelar: 'Reunião cancelada',
  registro_call: 'Gravação e transcrição', etapa: 'Etapa mudada', perdido: 'Marcado como perdido', nao_contatar: 'Não contatar mais', pausar: 'Pausado',
  trocar_sdr: 'Responsável trocado', venda: 'Venda fechada', contrato: 'Contrato anexado', contrato_remover: 'Contrato removido', nota: 'Anotação', ligacao: 'Ligação registrada', link_briefing: 'Link do briefing gerado',
};
const OK = { ...ROT, reuniao_realizada: 'Pronto: reunião marcada como feita', reuniao_faltou: 'Pronto: falta registrada', registro_call: 'Gravação e transcrição salvas', nota: 'Anotação salva', etapa: 'Etapa mudada', venda: 'Venda registrada', link_briefing: 'Link do briefing pronto' };

/* ── peças ── */
const chips = () => html`<div class="ac-quem" role="group" aria-label="Quem está registrando"><span>Registrando como</span>${SOCIOS.map((s) => html`<button type="button" data-acao="ac" data-f="quem" data-v="${s}" aria-pressed="${quem() === s}">${rosto(s)}${s}</button>`)}</div>`;
const campo = (rot, c, dica) => html`<label>${rot}${c}${dica ? html`<small class="ac-dica">${dica}</small>` : ''}</label>`;
function form(f, titulo, campos, botao, { reu = '', aviso = '', perigo = false } = {}) {
  return html`<form class="ac-f" data-form="ac" data-f="${f}" data-reu="${reu}" novalidate><b class="ac-t">${titulo}</b>${chips()}${aviso ? html`<p class="ac-dica">${aviso}</p>` : ''}${campos || ''}
  <p class="ac-erro" role="alert">${S.erro}</p><div class="ac-bts"><button class="bt${perigo ? ' perigo' : ''}" ${S.ocupado ? html`disabled` : ''}>${S.ocupado ? 'Gravando...' : botao}</button><button type="button" class="bt2" data-acao="ac" data-f="fechar">Cancelar</button></div></form>`;
}
const ICONE = { realizada: 'ok', faltou: 'x', remarcar: 'cal', cancelar: 'x', call: 'video', venda: 'trofeu', contrato: 'form', contrato_remover: 'x', nota: 'texto', ligacao: 'fone', link_briefing: 'elo', etapa: 'fluxo', trocar_sdr: 'pessoa', pausar: 'relogio', perdido: 'x', nao_contatar: 'x' };
const bt = (f, t, { reu = '', tom = '', lead = '' } = {}) => html`<button type="button" class="bt2${tom ? ' ' + tom : ''}" data-acao="ac" data-f="${f}" data-reu="${reu}" data-lead="${lead}" aria-expanded="${S.abre === (reu ? `${f}:${reu}` : f)}">${ICONE[f] ? ic(ICONE[f]) : ''}${t}</button>`;
const fora = (u, t) => html`<a class="bt2" href="${u}" target="_blank" rel="noopener noreferrer">${t}${ic('fora')}</a>`;
const opcoes = (l, sel) => l.map(([v, t]) => html`<option value="${v}" ${v === sel ? html`selected` : ''}>${t}</option>`);
// Datas digitadas valem no horário de Brasília (sem horário de verão desde 2019), em qualquer computador.
const brasilia = (d, h = '12:00') => `${d}T${h}:00-03:00`;
const agoraLocal = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 16);
// Aceita "4500", "4.500,50" e "4500.50".
export function valorDe(s) {
  let t = String(s ?? '').replace(/[^\d,.]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const v = Number(t); return t && Number.isFinite(v) ? Math.round(v * 100) / 100 : NaN;
}

/* ── reunião (cartão na ficha) ── */
export function reuniao(l, r, det) {
  const sit = r.situacao, comecou = new Date(r.inicio) <= Date.now() + 15 * 6e4, cal = r.uid ? encodeURIComponent(r.uid) : null, o = { reu: r.id }, bts = [];
  if (sit === 'marcada' || sit === 'remarcada') {
    if (comecou) bts.push(bt('realizada', 'Reunião aconteceu', { ...o, tom: 'bom' }), bt('faltou', 'Não apareceu', { ...o, tom: 'ruim' }));
    bts.push(cal ? fora(`https://cal.com/reschedule/${cal}`, 'Remarcar no Cal.com') : bt('remarcar', 'Remarcar', o), cal ? fora(`https://cal.com/booking/${cal}?cancel=true`, 'Cancelar no Cal.com') : bt('cancelar', 'Cancelar', o));
  } else if (sit === 'faltou') { bts.push(bt('realizada', 'Na verdade aconteceu', o)); if (!cal) bts.push(bt('remarcar', 'Remarcar', o)); }
  const tr = det?.transcricao?.get(r.id);
  if (sit !== 'cancelada') bts.push(bt('call', r.gravacao_url || tr ? 'Editar gravação e transcrição' : 'Gravação e transcrição', o));
  const k = S.abre?.endsWith(`:${r.id}`) ? S.abre.split(':')[0] : null;
  return html`${r.gravacao_url || tr ? html`<div class="ac-x">${r.gravacao_url ? html`<a href="${r.gravacao_url}" target="_blank" rel="noopener noreferrer">${/^https:\/\/app\.read\.ai\//.test(r.gravacao_url) ? 'Ver no Read AI (vídeo e resumo)' : 'Ver gravação'}${ic('fora')}</a>` : ''}${tr ? html`<details><summary>Ver transcrição</summary><p class="txt">${tr}</p></details>` : ''}</div>` : ''}
  ${bts.length ? html`<div class="ac-g">${bts}</div>` : ''}${cal && (sit === 'marcada' || sit === 'remarcada') && !k ? html`<small class="ac-dica">Marcada pelo Cal.com: remarcar e cancelar abrem lá, e o painel atualiza sozinho.</small>` : ''}${k ? formReuniao(r, k, det) : ''}`;
}
function formReuniao(r, k, det) {
  const o = { reu: r.id };
  if (k === 'realizada') return form('realizada', 'Confirmar: a reunião aconteceu', '', 'Confirmar', o);
  if (k === 'faltou') return form('faltou', 'Confirmar: o lead não apareceu', '', 'Confirmar falta', { ...o, aviso: 'Conta uma falta para o lead. Dá para desfazer.' });
  if (k === 'remarcar') return form('remarcar', 'Remarcar a reunião', html`${campo('Novo dia e horário (Brasília)', html`<input type="datetime-local" name="inicio" required min="${agoraLocal()}" step="300">`)}${campo('Motivo (opcional)', html`<input name="motivo" maxlength="300">`)}`, 'Remarcar', { ...o, aviso: 'O painel não avisa o lead. Combine o novo horário com ele.' });
  if (k === 'cancelar') return form('cancelar', 'Cancelar a reunião', campo('Motivo', html`<input name="motivo" required maxlength="300">`), 'Cancelar reunião', { ...o, perigo: true, aviso: 'O painel não avisa o lead.' });
  if (k === 'call') {
    const pronto = !!det, tr = det?.transcricao?.get(r.id) || '';
    return form('call', 'Gravação e transcrição da reunião', html`${campo('Link do vídeo da gravação', html`<input type="url" name="gravacao_url" value="${r.gravacao_url || ''}" placeholder="https://..." inputmode="url">`)}
    ${campo('Transcrição', pronto ? html`<textarea name="transcricao" rows="8" data-pronto="1" placeholder="Cole aqui o texto da transcrição">${tr}</textarea>` : html`<textarea name="transcricao" rows="3" disabled>Carregando...</textarea>`, r.transcricao_fonte && r.transcricao_fonte !== 'painel' ? `Veio sozinha${r.transcricao_fonte === 'readai' ? ' do Read AI' : ''}. Se você mudar o texto, o Read AI não troca mais.` : null)}`, 'Salvar', o);
  }
  return '';
}

/* ── negócio: valor da venda e contrato ── */
export const temNegocio = (l) => !!(l.reunioes.length || l.status === 'ganho' || l.valor_venda || l.contrato_path);
export function negocio(l) {
  const k = S.abre, ganho = l.status === 'ganho';
  const linhas = [['Valor da venda', l.valor_venda != null ? reais(l.valor_venda) : html`<i class="fraco">Ainda não informado</i>`, 'cifra', l.valor_venda != null ? 'bom' : 'neutro'], ['Fechada em', l.venda_em ? data(l.venda_em) : null, 'cal', 'bom'],
    ['Contrato', l.contrato_path ? html`<button type="button" class="copia" data-acao="ac" data-f="baixar">${l.contrato_nome || 'Baixar o contrato'}${ic('baixa')}</button>` : html`<i class="fraco">Nenhum anexado</i>`, 'form', l.contrato_path ? 'bom' : 'neutro']];
  return html`${fatos(linhas)}
  <div class="ac-g">${bt('venda', ganho ? 'Mudar valor da venda' : 'Venda fechada', { tom: ganho ? '' : 'bom' })}${bt('contrato', l.contrato_path ? 'Trocar contrato' : 'Anexar contrato')}${l.contrato_path ? bt('contrato_remover', 'Remover contrato') : ''}</div>
  ${k === 'venda' ? form('venda', ganho ? 'Mudar valor da venda' : 'Venda fechada', html`${campo('Valor (R$)', html`<input name="valor" inputmode="decimal" required value="${l.valor_venda != null ? String(l.valor_venda).replace('.', ',') : ''}" placeholder="Ex.: 4.500,00">`)}${campo('Data do fechamento', html`<input type="date" name="em" value="${dia(l.venda_em) || hoje()}" max="${hoje()}">`)}`, 'Salvar venda', { aviso: ganho ? '' : 'O lead vai para Venda e as mensagens automáticas param.' }) : ''}
  ${k === 'contrato' ? form('contrato', 'Anexar contrato', campo('Arquivo', html`<input type="file" name="arquivo" required accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp">`, 'PDF, Word ou imagem, até 20 MB. Só a conta dos sócios consegue abrir.'), 'Enviar contrato') : ''}
  ${k === 'contrato_remover' ? form('contrato_remover', 'Remover o contrato deste lead', '', 'Remover contrato', { perigo: true, aviso: 'O arquivo continua guardado e só deixa de aparecer aqui. Dá para desfazer.' }) : ''}`;
}

/* ── aba Ações da ficha ── */
export function aba(l) {
  if (S.ultimas == null && !S.lendoU) lerUltimas(l.id);
  const k = S.abre, sdrs = (D.sdrs || []).map((s) => [s.sdr, s.nome]);
  const pausa = l.status === 'em_espera' && l.em_espera_ate ? `Pausado até ${data(l.em_espera_ate)}` : null;
  const lead = {
    nota: () => form('nota', 'Anotar', campo('Anotação', html`<textarea name="texto" rows="4" required maxlength="5000"></textarea>`), 'Salvar anotação', { aviso: 'A anotação fica no Histórico do lead, com o seu nome.' }),
    ligacao: () => form('ligacao', 'Registrar ligação', html`${campo('Quem ligou', html`<select name="direcao">${opcoes([['enviada', 'Nós ligamos'], ['recebida', 'O lead ligou']], 'enviada')}</select>`)}${campo('Como foi (opcional)', html`<textarea name="texto" rows="3" maxlength="5000"></textarea>`)}`, 'Registrar'),
    link_briefing: () => form('link_briefing', 'Gerar link do briefing', '', 'Gerar link', { aviso: 'O link é pessoal deste lead. O painel não manda nada para ele: copie e envie você.' }),
    etapa: () => form('etapa', 'Mudar etapa', campo('Etapa', html`<select name="etapa">${opcoes(ETAPAS.filter((e) => e !== 'Venda').map((e) => [e, e]), l.etapa)}</select>`, 'Para marcar uma venda, use "Venda fechada", que pede o valor.'), 'Mudar etapa'),
    perdido: () => form('perdido', 'Marcar como perdido', html`${campo('Motivo', html`<select name="motivo" required><option value="">Escolha</option>${opcoes((D.motivos || []).map((m) => [m.codigo, m.texto]), l.motivo_perda)}</select>`)}${campo('Detalhe (opcional)', html`<input name="detalhe" maxlength="500">`)}`, 'Marcar perdido', { perigo: true, aviso: 'As mensagens automáticas para este lead param.' }),
    pausar: () => form('pausar', 'Pausar até uma data', campo('Volta em', html`<input type="date" name="ate" required min="${somaDias(hoje(), 1)}" value="${somaDias(hoje(), 30)}">`), 'Pausar', { aviso: 'O responsável não manda nada até essa data.' }),
    nao_contatar: () => form('nao_contatar', 'Não contatar mais', campo('Detalhe (opcional)', html`<input name="detalhe" maxlength="500">`), 'Não contatar mais', { perigo: true, aviso: 'O lead sai de todas as mensagens automáticas. Dá para desfazer.' }),
    trocar_sdr: () => form('trocar_sdr', 'Trocar o responsável', campo('Novo responsável', html`<select name="sdr">${opcoes(sdrs, l.sdr)}</select>`), 'Trocar responsável', { aviso: 'As próximas reuniões e as mensagens que ainda vão sair passam para o novo responsável.' }),
  };
  const grupo = (titulo, itens, nota) => html`<section class="bl"><h3>${titulo}</h3>${nota || ''}<div class="ac-g">${itens.map(([f, t, tom]) => bt(f, t, { tom }))}</div>${itens.some(([f]) => f === k) ? lead[k]() : ''}</section>`;
  return html`${chips()}
  <section class="bl"><h3>Negócio</h3>${negocio(l)}</section>
  ${grupo('Registrar', [['nota', 'Anotar'], ['ligacao', 'Registrar ligação'], ['link_briefing', 'Gerar link do briefing']])}
  ${S.briefing ? html`<div class="ac-link"><span>${S.briefing}</span><button type="button" class="bt2" data-acao="copiar" data-v="${S.briefing}">Copiar</button></div>` : ''}
  ${grupo('Situação do lead', [['etapa', 'Mudar etapa'], ['trocar_sdr', 'Trocar responsável'], ['pausar', pausa ? 'Mudar pausa' : 'Pausar até uma data'], ['perdido', 'Marcar perdido', 'ruim'], ['nao_contatar', 'Não contatar mais', 'ruim']], fatos([['Etapa', l.etapa || 'Sem contato', 'fluxo', 'azul'], ['Responsável', cuida(l.sdr ? l.nomeSdr : null), 'pessoa'], ['Pausa', pausa, 'relogio', 'alerta'], ['Contato', l.status === 'nao_contatar' ? 'Marcado para não contatar' : null, 'x', 'ruim']]))}
  <section class="bl"><h3>Últimas ações registradas</h3>${ultimas()}</section>`;
}
const DE = { reuniao_realizada: 'realizada', reuniao_faltou: 'faltou', reuniao_remarcar: 'remarcar', reuniao_cancelar: 'cancelar', registro_call: 'call' };
const TOM = { reuniao_realizada: 'bom', venda: 'bom', contrato: 'bom', reuniao_faltou: 'ruim', reuniao_cancelar: 'ruim', perdido: 'ruim', nao_contatar: 'ruim', pausar: 'alerta', nota: 'neutro' };
function ultimas() {
  const u = S.ultimas; if (!u) return html`<div class="carrega"><i></i></div>`;
  if (!u.length) return html`<div class="recado">${tic('gira', 'neutro')}<p class="txt">Nenhuma ação registrada ainda. O que você gravar aqui aparece nesta lista e pode ser desfeito.</p></div>`;
  return html`<ul class="ac-u">${u.map((a) => html`<li>${tic(ICONE[DE[a.acao] || a.acao] || 'ok', a.desfeita_em ? 'neutro' : TOM[a.acao] || 'azul')}<span><b>${a.desfeita_em ? html`<s>${ROT[a.acao] || a.acao}</s>` : ROT[a.acao] || a.acao}</b><small>${a.autor} · ${quando(a.em)}${a.desfeita_em ? ` · desfeita em ${quando(a.desfeita_em)}` : ''}</small></span>${a.desfaz ? html`<button type="button" class="bt2" data-acao="desfazer" data-id="${a.id}">Desfazer</button>` : ''}</li>`)}</ul><p class="ac-dica">Dá para desfazer até 7 dias depois, começando pela mais nova.</p>`;
}
async function lerUltimas(id) {
  S.lendoU = true;
  try { S.ultimas = await rpc('psai_painel_ultimas', { p_lead_id: Number(id) }); } catch { S.ultimas = []; }
  S.lendoU = false; if (gancho.lead?.()?.id === id) gancho.redesenhar?.();
}

/* ── cliques e envios ── */
const DIRETAS = { realizada: 'reuniao_realizada', faltou: 'reuniao_faltou', link_briefing: 'link_briefing' };
export function clique(b) {
  const f = b.dataset.f, reu = b.dataset.reu || '', lid = Number(b.dataset.lead) || gancho.lead?.()?.id, chave = reu ? `${f}:${reu}` : f;
  if (f === 'quem') return definirQuem(b.dataset.v);
  if (f === 'fechar') { S.abre = null; S.erro = ''; return gancho.redesenhar?.(); }
  if (f === 'baixar') return baixar(gancho.lead?.());
  // De fora da ficha (Agendamentos): grava direto; sem saber quem é, abre a ficha com a confirmação.
  if (b.dataset.lead && gancho.lead?.()?.id !== lid) {
    if (quem() && DIRETAS[f]) return executar(lid, DIRETAS[f], reu ? { reuniao_id: reu } : {});
    gancho.abrir?.('lead', lid); S.abre = chave; S.erro = ''; return gancho.redesenhar?.();
  }
  if (S.abre === chave) { S.abre = null; S.erro = ''; return gancho.redesenhar?.(); }
  if (quem() && DIRETAS[f] && f !== 'link_briefing') return executar(lid, DIRETAS[f], { reuniao_id: reu });
  S.abre = chave; S.erro = ''; gancho.redesenhar?.();
  requestAnimationFrame(() => $('#ficha .ac-f :is(input:not([type=hidden]),select,textarea):not(:disabled)')?.focus({ preventScroll: false }));
}
export async function enviar(fm) {
  const f = fm.dataset.f, reu = fm.dataset.reu || undefined, l = gancho.lead?.(); if (!l || S.ocupado) return;
  const v = (k) => (fm.elements[k]?.value ?? '').trim(), falha = (t) => { S.erro = t; gancho.redesenhar?.(); };
  if (fm.querySelector(':invalid') && f !== 'contrato') { const c = fm.querySelector(':invalid'); return falha(c.name === 'inicio' ? 'Escolha um dia e horário no futuro.' : c.name === 'motivo' ? (f === 'perdido' ? 'Escolha o motivo.' : 'Escreva o motivo.') : c.name === 'texto' ? 'Escreva a anotação.' : c.name === 'ate' ? 'Escolha uma data a partir de amanhã.' : c.name === 'valor' ? ERROS.valor_invalido : 'Confira o que falta preencher.'); }
  let acao, p = {};
  switch (f) {
    case 'realizada': acao = 'reuniao_realizada'; p = { reuniao_id: reu }; break;
    case 'faltou': acao = 'reuniao_faltou'; p = { reuniao_id: reu }; break;
    case 'remarcar': acao = 'reuniao_remarcar'; p = { reuniao_id: reu, inicio: `${v('inicio')}:00-03:00`, motivo: v('motivo') }; break;
    case 'cancelar': acao = 'reuniao_cancelar'; p = { reuniao_id: reu, motivo: v('motivo') }; break;
    case 'call': {
      const u = v('gravacao_url'); if (u && !/^https:\/\//i.test(u)) return falha(ERROS.link_invalido);
      acao = 'registro_call'; p = { reuniao_id: reu, gravacao_url: u };
      const t = fm.elements.transcricao; if (t?.dataset.pronto && t.value !== t.defaultValue) p.transcricao = t.value; break; // só manda se mudou (assim a do Read AI continua chegando)
    }
    case 'venda': { const x = valorDe(v('valor')); if (!(x > 0)) return falha(ERROS.valor_invalido); acao = 'venda'; p = { valor: x, ...(v('em') && { em: brasilia(v('em')) }) }; break; }
    case 'contrato': return contrato(l, fm, falha);
    case 'contrato_remover': acao = 'contrato_remover'; break;
    case 'nota': acao = 'nota'; p = { texto: v('texto') }; break;
    case 'ligacao': acao = 'ligacao'; p = { direcao: v('direcao'), texto: v('texto') }; break;
    case 'link_briefing': acao = 'link_briefing'; break;
    case 'etapa': acao = 'etapa'; p = { etapa: v('etapa') }; break;
    case 'perdido': acao = 'perdido'; p = { motivo: v('motivo'), detalhe: v('detalhe') }; break;
    case 'pausar': acao = 'pausar'; p = { ate: brasilia(v('ate'), '09:00') }; break;
    case 'nao_contatar': acao = 'nao_contatar'; p = { detalhe: v('detalhe') }; break;
    case 'trocar_sdr': acao = 'trocar_sdr'; p = { sdr: v('sdr') }; break;
    default: return;
  }
  return executar(l.id, acao, p);
}
// Tipos aceitos pela pasta de contratos; alguns navegadores não dizem o tipo do arquivo, então vai pela extensão.
const TIPOS = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
async function contrato(l, fm, falha) {
  const a = fm.elements.arquivo?.files?.[0]; if (!a) return falha('Escolha o arquivo do contrato.');
  const ext = (a.name.split('.').pop() || '').toLowerCase(); if (!TIPOS[ext]) return falha('Use PDF, Word ou imagem.');
  if (a.size > 20 * 1024 * 1024) return falha('O arquivo passou de 20 MB.');
  if (!quem()) return falha(ERROS.autor_invalido);
  const nome = a.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+/, '').slice(-80) || `contrato.${ext}`, caminho = `${l.id}/${Date.now()}-${nome}`;
  S.ocupado = true; S.erro = ''; gancho.redesenhar?.();
  try { await enviarArquivo(caminho, new File([a], nome, { type: TIPOS[ext] })); }
  catch (e) { S.ocupado = false; return falha(erroTexto(e)); }
  S.ocupado = false; return executar(l.id, 'contrato', { path: caminho, nome: a.name.slice(0, 200) });
}
async function executar(leadId, acao, p) {
  if (!quem()) { S.erro = ERROS.autor_invalido; if (!S.abre) avisar('Escolha quem é você no menu (embaixo, à esquerda).'); return gancho.redesenhar?.(); }
  if (S.ocupado) return; S.ocupado = true; S.erro = ''; gancho.redesenhar?.();
  let j;
  try { j = await rpc('psai_painel_acao', { p_lead_id: Number(leadId), p_acao: acao, p: { ...p, autor: quem() } }); }
  catch (e) { S.ocupado = false; S.erro = erroTexto(e); if (!S.abre) avisar(S.erro); return gancho.redesenhar?.(); }
  S.ocupado = false; S.abre = null; S.ultimas = null; if (acao === 'link_briefing') S.briefing = j?.link || null;
  await gancho.recarregar?.();
  avisar(acao === 'reuniao_faltou' && j?.faltas > 1 ? `Falta registrada. É a ${n(j.faltas)}ª deste lead.` : OK[acao] || 'Registrado', j?.desfaz ? { acao: 'desfazer', id: j.acao_id, t: 'Desfazer' } : undefined);
}
export async function desfazer(id) {
  if (!quem()) return avisar('Escolha quem é você no menu (embaixo, à esquerda) para desfazer.');
  if (S.ocupado) return; S.ocupado = true;
  try {
    const j = await rpc('psai_painel_desfazer', { p_acao_id: Number(id), p_autor: quem() }); S.ultimas = null; S.ocupado = false;
    await gancho.recarregar?.();
    avisar(j?.aviso === 'meta_ja_avisada' ? 'Desfeito. A Meta já tinha recebido o aviso do diagnóstico feito; esse aviso não volta.' : 'Desfeito');
  } catch (e) { S.ocupado = false; avisar(erroTexto(e)); }
}
async function baixar(l) {
  if (!l?.contrato_path) return;
  try { const b = await baixarArquivo(l.contrato_path), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = l.contrato_nome || 'contrato'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10e3); }
  catch { avisar('Não deu para baixar o contrato agora.'); }
}

// Agendamentos: botões para registrar as reuniões que já passaram sem registro.
export const registrar = (r) => (r.lead ? html`<span class="ag-ac">${bt('realizada', 'Aconteceu', { reu: r.id, lead: r.lead.id, tom: 'bom' })}${bt('faltou', 'Não apareceu', { reu: r.id, lead: r.lead.id, tom: 'ruim' })}</span>` : '');
