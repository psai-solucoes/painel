// Lê as tabelas e monta o que as telas usam. Aqui nada é gravado; as ações dos sócios ficam em acoes.js.
import { tabela } from './api.js';
import { semAcento, maiuscula, agrupa, dia, TRACO } from './util.js';

export const ETAPAS = ['Sem contato', 'Contato feito', 'Em conversa', 'Diagnóstico agendado', 'Diagnóstico feito', 'Proposta', 'Venda'];
export const COLUNAS = [...ETAPAS, 'Perdido'];
export const STATUS = { novo: 'Novo', contatado: 'Contatado', conversando: 'Conversando', respondeu: 'Respondeu', horario_proposto: 'Horário proposto', reuniao_marcada: 'Reunião marcada', nao_compareceu: 'Não compareceu', diagnostico_feito: 'Diagnóstico feito', devolvido: 'Devolvido', perdido: 'Perdido', nao_contatar: 'Não contatar', em_espera: 'Em espera', aberto: 'Aberto', ganho: 'Ganho', teste: 'Teste' };
export const FAIXAS = { quente: 'Quente', morno: 'Morno', frio: 'Frio' };
export const CANAIS = { whatsapp: 'WhatsApp', email: 'E-mail', instagram: 'Instagram', instagram_direct: 'Instagram', linkedin: 'LinkedIn', telefone: 'Telefone' };
export const SITUACOES = { concluiu: 'Concluiu', fora: 'Fora do perfil', parcial: 'Parou com WhatsApp', abandonou: 'Parou no meio', abriu: 'Só abriu', agora: 'Preenchendo agora' };
export const REUNIAO = { marcada: 'Marcada', remarcada: 'Remarcada', realizada: 'Realizada', cancelada: 'Cancelada', faltou: 'Faltou', no_show: 'Faltou', semreg: 'Falta registrar' };
export const AUTO = { ligada: 'Ligada', agendada: 'Programada', falhou: 'Falhou', concluida: 'Concluída', pausada: 'Pausada', cancelada: 'Cancelada', removida: 'Removida' };
export const chegada = (l) => (!l ? 'Sem lead' : l.pago ? 'Campanha' : l.formulario ? 'Orgânico' : 'Prospecção');
const ORIGENS = { solides: 'Sólides', infojobs: 'InfoJobs', outro_site_de_vagas: 'Outros sites de vagas', linkedin: 'LinkedIn', google_maps: 'Google Maps', diretorio: 'Diretórios', site_empresa: 'Site da empresa', gupy: 'Gupy', formulario_psai: 'Formulário PSAI', indicacao: 'Indicação', outro: 'Outra' };
const FORMS = { checagem: 'Antes de contratar', briefing: 'Briefing da empresa', 'checagem-teste': 'Teste: Antes de contratar', 'briefing-teste': 'Teste: Briefing', 'pre-diagnostico-teste': 'Teste: Pré-diagnóstico' };
const MET_CONVERSA = { whatsapp: 'WhatsApp', email: 'E-mail', instagram: 'Direct do Instagram', instagram_direct: 'Direct do Instagram', linkedin: 'LinkedIn', telefone: 'Telefone' };
const MET_CODIGO = { 'email-assinatura': 'E-mail', 'ig-bio': 'Link na bio', 'ig-stories': 'Stories e posts', 'li-perfil': 'LinkedIn', 'li-post': 'LinkedIn', 'site-botao': 'Site da PSAI' };
// Cada formato de vídeo tem o seu link para a bio (ig-video-react, ig-video-lista...).
const metCodigo = (c) => MET_CODIGO[c] || (/^ig-video-/.test(c || '') ? 'Link na bio' : null);
// O canal de cada visita ao formulário, pela etiqueta do link; sem etiqueta, pela página de onde a pessoa saiu.
function metodoVisita(u, codigo, ref, fb, pago) {
  const o = String(u?.utm_source || '').toLowerCase(), m = String(u?.utm_medium || '').toLowerCase(), insta = /^(ig|instagram)/.test(o);
  if (pago) return /linkedin/.test(o) ? 'Anúncios do LinkedIn' : /google/.test(o) ? 'Anúncios do Google' : 'Anúncios da Meta';
  if (metCodigo(codigo)) return metCodigo(codigo);
  if (m === 'bio' || /link_?in_?bio/i.test(u?.utm_content || '')) return 'Link na bio';
  if (insta) return /^(dm|direct|outbound)$/.test(m) ? 'Direct do Instagram' : 'Stories e posts';
  if (/mail/.test(o)) return 'E-mail'; if (/whats/.test(o)) return 'WhatsApp'; if (/linkedin/.test(o) || /linkedin|lnkd/.test(ref)) return 'LinkedIn';
  if (/instagram|facebook/.test(ref) || fb || /^(fb|facebook)/.test(o)) return 'Instagram ou Facebook'; if (/google|bing/.test(ref + o)) return 'Busca na internet';
  return /psai-solucoes/.test(ref) || o === 'site' ? 'Site da PSAI' : 'Link direto';
}
const UTM = { instagram: 'Instagram', ig: 'Instagram', facebook: 'Facebook', fb: 'Facebook', linkedin: 'LinkedIn', google: 'Google', email: 'E-mail', site: 'Site da PSAI' };

// O segmento chega em texto livre (mais de 300 jeitos de escrever). Agrupa em famílias para dar para filtrar.
const SEGMENTOS = [
  ['Contabilidade', /contab|contad|auditoria|fiscal/], ['Imobiliárias', /imobili|corretora de imove|loteadora/],
  ['Marketing e comunicação', /marketing|publicidade|comunicacao|propaganda|agencia digital|performance|trafego|design|branding|midia/],
  ['Transporte e logística', /transport|logist|carga|frete|despach|aduan|armaz/], ['Construção e engenharia', /constru|engenharia|incorporad|obra|arquitet|reforma/],
  ['Saúde', /saude|clinic|odont|medic|hospital|laborat|exame|farmac|fisio|veterin|estetic/], ['Jurídico', /advoc|juridic|direito/],
  ['Educação', /educa|escola|ensino|curso|faculdade|idioma/], ['Tecnologia e internet', /software|tecnolog|\bti\b|saas|sistema|internet|telecom|dados|provedor|informatica/],
  ['Finanças e seguros', /financ|seguro|credito|cobranca|consorcio|banco|investiment/], ['Indústria', /industr|fabric|metal|usinag|manufatur/],
  ['Alimentação', /aliment|restaurante|bebida|padaria|food/], ['RH e terceirização', /recursos humanos|\brh\b|recrut|terceiriz|facilities|limpeza|seguranca|portaria/],
  ['Turismo e eventos', /turismo|hotel|viage|evento/], ['Comércio e distribuição', /comerc|varejo|loja|distribu|atacad|e-commerce|import|export|revenda|venda/],
];
export const familia = (s) => { if (!s) return 'Não informado'; const t = semAcento(s); return SEGMENTOS.find(([, r]) => r.test(t))?.[0] || 'Outros serviços'; };

const C_LEAD = 'id,codigo_lead,empresa,nome_contato,cargo,segmento,cidade,uf,tamanho_time,site,instagram,linkedin,whatsapp_publico,telefone_e164,email_publico,nota_dor,nota_fit,nota_momento,nota_alcance,nota_total,sdr,status,etapa,opt_out,aprovado_por_pedro,estrategia_abordagem,criado_em,motivo_perda,perdido_em,ultimo_contato_em,teste,formulario_slug,parcial,origem,origem_canal,origem_codigo,campaign_id,adset_id,ad_id,equipe,papel,horas_semana,trava,prazo,pontos,faixa,qualificado,primeiro_contato_em,ultima_msg_nossa_em,ultima_resposta_lead_em,diagnostico_para,diagnostico_marcado_em,faltas,reenvios,modalidade,canal_contato,em_espera_ate,retomar_em,valor_venda,venda_em,contrato_path,contrato_nome,contrato_em';
const C_TEMPO = 'lead_id,primeira_mensagem_em,primeira_resposta_em,min_ate_1o_contato,min_uteis_ate_1o_contato,lead_levou_min,nossa_resposta_media_min,nossa_resposta_media_util_min,enviadas,recebidas,ultima_interacao_em';
const C_REU = 'id,lead_id,situacao,inicio,fim,duracao_min,titulo,link_video,plataforma,origem,modalidade,convidado_nome,empresa,antecedencia_horas,motivo_remarcacao,lembrete_12h_em,confirmacao_1h_em,sdr,campaign_id,o_que_trouxe,marcada_em,ultima_marcacao_em,realizada_em,faltou_em,cancelada_em,briefing_respondido_em,confirmada_pelo_lead_em,vezes_remarcada,motivo_cancelamento,origem_codigo,teste,criado_em,uid,gravacao_url,transcricao_fonte';

// O nome do anúncio termina com o código do texto (_a1, _b2). O criativo é o nome sem esse código.
const semNome = (o, id) => `${o} sem nome, final ${String(id).slice(-4)}`;
// ==palavra== é só o destaque do formulário: não aparece no painel.
const limpo = (s) => (typeof s === 'string' ? s : s?.default || s?.['pt-BR'] || s?.pt || '').replace(/==/g, '').trim();
export const criativo = (a) => (a ? a.replace(/_[a-z]\d{1,2}$/i, '') : null);
export const formato = (c) => { const t = semAcento(c); return /carross?el|carousel/.test(t) ? 'Carrossel' : /reel|video/.test(t) ? 'Vídeo' : /stor(y|ies)/.test(t) ? 'Stories' : /estatic|imagem|foto/.test(t) ? 'Imagem' : TRACO; };

// Os avisos que existem de verdade para cada reunião: os automáticos da fila e os avulsos que um SDR programou.
// Só valem os do horário atual: ao remarcar, os do horário antigo ficam para trás.
const AVISOS = { agendou: 'Aviso de reunião marcada', agendou_sdr: 'Aviso de reunião marcada', lembrete_12h: '12 h antes', confirmacao_1h: '1 h antes' };
const NAO_SAI = { ja_confirmada_na_hora: 'já confirmada', ja_confirmada_na_conversa: 'já confirmada na conversa', marcou_em_cima_da_hora: 'marcou em cima da hora', fora_do_horario: 'fora do horário de envio' };
export function lembretes(r, fila, avulsos) {
  const t = (x) => new Date(x).getTime();
  return [...fila.filter((a) => AVISOS[a.tipo] && a.reuniao_inicio && t(a.reuniao_inicio) === t(r.inicio) && !(a.tipo === 'agendou_sdr' && a.situacao === 'cancelada')).map((a) => ({ t: AVISOS[a.tipo], lembra: !/^agendou/.test(a.tipo), em: a.enviada_em || a.enviar_em, sit: a.situacao === 'enviada' ? 'enviado' : /^(pendente|enviando|reservada)$/.test(a.situacao) ? 'programado' : a.situacao === 'cancelada' ? 'não vai sair' : 'não saiu', motivo: a.situacao === 'cancelada' ? NAO_SAI[a.motivo] || null : null })),
    ...avulsos.filter((a) => ['agendada', 'concluida'].includes(a.situacao)).map((a) => ({ t: 'Lembrete avulso', lembra: true, em: a.proxima, sit: a.situacao === 'agendada' ? 'programado' : 'enviado', motivo: null }))]
    .sort((a, b) => ((a.em || '') < (b.em || '') ? -1 : 1));
}

export const D = { pronto: false };
export async function carregar() {
  const [leads, tempos, funil, sessoes, respostas, formularios, versoes, reunioes, inter, catalogos, origens, invest, meta, sdrs, links, autos, ocorr, autoDias, avisos] = await Promise.all([
    tabela('psai_leads', C_LEAD, 'id'), tabela('psai_lead_tempos', C_TEMPO, 'lead_id'),
    tabela('funil_sessoes', 'sessao_id,slug,versao,versao_id,teste,criada_em,tela,tela_nome,tela_titulo,desfecho,concluida_em,deixou_whatsapp,origem_codigo,campaign_id,adset_id,ad_id,placement,dispositivo,utms', 'criada_em,sessao_id'),
    tabela('sessoes', 'id,lead_id,referrer,fbclid,atualizada_em,previa', 'id'), tabela('respostas', 'sessao_id,versao_id,dados,pontos,faixa,parcial,atualizado_em,concluido_em', 'sessao_id'),
    tabela('formularios', 'id,slug,tipo,teste,status,versao_publicada_id', 'id'), tabela('formulario_versoes', 'id,formulario_id,numero,definicao', 'id'),
    tabela('reunioes', C_REU, 'id'), tabela('interacoes', 'id,lead_id,direcao,canal,tipo,sdr,automatica,ocorrido_em,teste', 'id'),
    tabela('catalogos', 'tipo,codigo,texto,ordem', 'tipo,codigo', '&tipo=in.(motivo_perda,o_que_trouxe)'), tabela('origens', 'codigo,canal,descricao', 'codigo'),
    tabela('investimento', 'id,data,origem_codigo,campaign_id,campanha_nome,adset_id,conjunto_nome,ad_id,anuncio_nome,valor_brl,cliques,cliques_link,impressoes,alcance,video_3s', 'id'),
    tabela('meta_fila', 'id,event_name,situacao,criado_em,enviado_em,ultimo_status,teste,lead_id', 'id'), tabela('sdrs', 'sdr,nome', 'ordem'),
    tabela('links_uteis', 'id,grupo,nome,url,nota,ordem,interno,oculta_url', 'ordem,id', '&ativo=is.true'), tabela('automacoes', 'chave,nome,descricao,responsavel,origem,quando,situacao,proxima,reuniao_id', 'nome,chave'),
    tabela('automacao_ocorrencias', 'id,chave,em,ok,detalhe', 'id'), tabela('automacao_dias', 'chave,dia,ok,falha,ultima', 'dia,chave'),
    tabela('sdr_mensagens', 'id,reuniao_id,reuniao_inicio,tipo,enviar_em,situacao,motivo,enviada_em', 'id', '&reuniao_id=not.is.null'),
  ]);

  const por = (l, k) => new Map(l.map((x) => [x[k], x]));
  const tTempo = por(tempos, 'lead_id'), tSes = por(sessoes, 'id'), tResp = por(respostas, 'sessao_id'), tOrig = por(origens, 'codigo'), tSdr = por(sdrs, 'sdr');
  const reuPorLead = agrupa(reunioes, (r) => r.lead_id), intPorLead = agrupa(inter, (r) => r.lead_id);
  const doCatalogo = (t) => new Map(catalogos.filter((c) => c.tipo === t).map((c) => [c.codigo, c.texto])), motivo = doCatalogo('motivo_perda'), trouxe = doCatalogo('o_que_trouxe');
  const avisosDe = agrupa(avisos, (a) => a.reuniao_id), avulsosDe = agrupa(autos, (a) => a.reuniao_id);
  const nomeSdr = (s) => (s ? maiuscula((tSdr.get(s)?.nome || s).split(' ')[0]) : 'Sem SDR');

  const nomeCamp = new Map(invest.filter((i) => i.campaign_id && i.campanha_nome).map((i) => [i.campaign_id, i.campanha_nome]));
  for (const f of funil) if (f.campaign_id && f.utms?.utm_campaign && !nomeCamp.has(f.campaign_id)) nomeCamp.set(f.campaign_id, f.utms.utm_campaign);
  const campanha = (id) => (id ? nomeCamp.get(id) || semNome('Campanha', id) : null);
  const nomeAd = new Map(invest.filter((i) => i.ad_id && i.anuncio_nome).map((i) => [i.ad_id, i.anuncio_nome]));
  for (const f of funil) if (f.ad_id && f.utms?.utm_content && !nomeAd.has(f.ad_id)) nomeAd.set(f.ad_id, f.utms.utm_content);
  const anuncio = (id) => (id ? nomeAd.get(id) || semNome('Anúncio', id) : null);
  for (const i of invest) { i.valor_brl = Number(i.valor_brl) || 0; i.campanha = campanha(i.campaign_id) || i.campanha_nome || 'Sem nome'; i.anuncio = i.anuncio_nome || anuncio(i.ad_id); i.conjunto = i.conjunto_nome || null; i.criativo = criativo(i.anuncio); }
  const pago = (u) => /paid|cpc|ads|anuncio/i.test(u?.utm_medium || '');

  for (const i of inter) i.dia = dia(i.ocorrido_em);
  for (const r of reunioes) { r.dia = dia(r.marcada_em || r.criado_em); r.diaInicio = dia(r.inicio); r.sit = r.situacao === 'remarcada' ? 'marcada' : r.situacao === 'no_show' ? 'faltou' : r.situacao; }

  for (const l of leads) {
    const t = tTempo.get(l.id) || {}, rs = (reuPorLead.get(l.id) || []).sort((a, b) => (a.inicio < b.inicio ? 1 : -1)), is = intPorLead.get(l.id) || [];
    l.t = t; l.reunioes = rs; l.teste = !!l.teste;
    l.dia = dia(l.criado_em);
    l.perdido = ['perdido', 'nao_contatar'].includes(l.status) || !!l.motivo_perda;
    l.coluna = l.perdido ? 'Perdido' : ETAPAS.includes(l.etapa) ? l.etapa : 'Sem contato';
    const ativas = rs.filter((r) => r.sit !== 'cancelada');
    l.reuniao = ativas.find((r) => r.sit === 'marcada') || ativas[0] || null;
    l.falou = is.some((i) => i.direcao === 'recebida' && !i.automatica);
    let k = Math.max(0, ETAPAS.indexOf(l.etapa));
    if (t.primeira_mensagem_em || l.primeiro_contato_em) k = Math.max(k, 1);
    if (l.falou) k = Math.max(k, 2);
    if (ativas.length) k = Math.max(k, 3);
    if (ativas.some((r) => r.sit === 'realizada')) k = Math.max(k, 4);
    if (l.status === 'ganho') k = 6;
    l.nivel = k;
    l.ult = [t.ultima_interacao_em, l.ultimo_contato_em, l.ultima_resposta_lead_em].filter(Boolean).sort().at(-1) || null;
    l.vez = l.ultima_resposta_lead_em && (!l.ultima_msg_nossa_em || l.ultima_resposta_lead_em > l.ultima_msg_nossa_em) && l.falou && !l.perdido;
    l.nomeSdr = nomeSdr(l.sdr);
    l.familia = familia(l.segmento);
    l.formulario = l.origem === 'formulario_psai' || !!l.formulario_slug;
    l.origemNome = ORIGENS[l.origem] || (l.origem ? maiuscula(l.origem.replace(/_/g, ' ')) : 'Não informada');
    l.statusNome = STATUS[l.status] || maiuscula(String(l.status || '').replace(/_/g, ' '));
    l.motivoNome = l.motivo_perda ? motivo.get(l.motivo_perda) || l.motivo_perda : null;
    l.campanha = campanha(l.campaign_id);
    l.titulo = l.empresa || l.nome_contato || l.codigo_lead;
    l.fone = l.telefone_e164 || l.whatsapp_publico || null;
    l.busca = semAcento([l.codigo_lead, l.empresa, l.nome_contato, l.cargo, l.segmento, l.cidade, l.uf, l.email_publico, l.instagram, l.site].join(' '));
    l.digitos = String(l.fone || '').replace(/\D/g, '');
  }
  const tLead = por(leads, 'id');

  // Formulários: telas e perguntas de cada versão, para dar nome ao que foi respondido.
  const tVer = new Map();
  for (const v of versoes) {
    const perguntas = new Map(), telas = [];
    for (const p of v.definicao?.pages || []) {
      telas.push({ nome: p.name, titulo: limpo(p.title) || (p.name === 'capa' ? 'Capa' : maiuscula(p.name)) }); // ==palavra== é só o destaque do formulário
      const desce = (es) => { for (const e of es || []) { if (e.elements) desce(e.elements); else if (e.type !== 'html' && e.visible !== false && !/^(wpp|consentimento)/.test(e.name)) perguntas.set(e.name, { nome: e.name, titulo: limpo(e.title) || e.name, tipo: e.type, tela: p.name, opcoes: (e.choices || []).map((c) => (typeof c === 'object' ? { v: c.value, t: limpo(c.text) || c.value } : { v: c, t: c })) }); } };
      desce(p.elements);
    }
    tVer.set(v.id, { ...v, definicao: null, telas, perguntas });
  }
  for (const f of formularios) { f.nome = FORMS[f.slug] || maiuscula(f.slug.replace(/-/g, ' ')); f.ver = tVer.get(f.versao_publicada_id) || null; f.temCapa = f.ver?.telas[0]?.nome === 'capa'; }
  const tForm = por(formularios, 'slug');

  const fichas = [];
  for (const f of funil) {
    const s = tSes.get(f.sessao_id) || {}; if (s.previa) continue;
    const r = tResp.get(f.sessao_id) || {}, form = tForm.get(f.slug), ver = tVer.get(f.versao_id) || form?.ver, lead = tLead.get(s.lead_id) || null;
    const d = r.dados || {}, x = { id: f.sessao_id, slug: f.slug, form, ver, lead, dados: d, teste: !!f.teste || !!lead?.teste, dispositivo: f.dispositivo ? maiuscula(f.dispositivo) : 'Não informado' };
    x.inicio = f.criada_em; x.dia = dia(f.criada_em); x.fim = f.concluida_em || r.concluido_em || null;
    const telas = form?.ver?.telas || []; const k = telas.findIndex((t) => t.nome === f.tela_nome);
    x.nivel = k >= 0 ? k : Math.min(f.tela ?? 0, Math.max(0, telas.length - 1));
    x.parou = f.tela_titulo && f.tela_titulo !== f.tela_nome ? limpo(f.tela_titulo) : telas[x.nivel]?.titulo || 'Capa';
    const respondeu = Object.keys(d).some((q) => ver?.perguntas.has(q));
    x.comecou = x.nivel > 0 || !form?.temCapa || respondeu;
    const recente = Date.now() - new Date(s.atualizada_em || f.criada_em) < 15 * 6e4;
    x.sit = f.desfecho === 'concluiu' ? 'concluiu' : f.desfecho === 'saiu_fora_do_perfil' ? 'fora' : recente ? 'agora' : f.deixou_whatsapp ? 'parcial' : x.comecou ? 'abandonou' : 'abriu';
    if (x.sit === 'concluiu') x.nivel = telas.length;
    x.deixou = !!f.deixou_whatsapp; x.min = x.fim ? (new Date(x.fim) - new Date(x.inicio)) / 6e4 : null;
    x.faixa = r.faixa || null; x.pontos = r.pontos ?? null;
    x.campaign_id = f.campaign_id || null; x.ad_id = f.ad_id || null;
    // Quem passa pelo nosso site antes de abrir o formulário traz a etiqueta no endereço da página anterior.
    const vem = (() => { try { return new URL(s.referrer); } catch { return null; } })(), ref = vem ? vem.hostname.replace(/^www\./, '') : '', pv = vem?.searchParams;
    const et = f.utms?.utm_source ? f.utms : pv?.get('utm_source') ? Object.fromEntries([...pv].filter(([q]) => q.startsWith('utm_'))) : f.utms;
    x.campanha = campanha(f.campaign_id) || (pago(et) ? et.utm_campaign : null) || null;
    x.conjunto = x.campanha ? et?.utm_term || null : null;
    x.anuncio = anuncio(f.ad_id) || (/link_?in_?bio/i.test(et?.utm_content || '') ? null : et?.utm_content) || null; x.criativo = criativo(x.anuncio); x.pago = !!x.campanha;
    const u = String(et?.utm_source || '').toLowerCase(), fb = !!s.fbclid || !!pv?.has('fbclid');
    x.origem = x.campanha ? 'Anúncio da Meta' : f.origem_codigo ? tOrig.get(f.origem_codigo)?.descricao || f.origem_codigo : u ? UTM[u] || maiuscula(u) : /instagram/.test(ref) ? 'Instagram' : /facebook/.test(ref) || fb ? 'Facebook ou Instagram' : /psai-solucoes/.test(ref) ? 'Site da PSAI' : ref || 'Link direto';
    x.metodo = metodoVisita(et, f.origem_codigo, ref, fb, x.pago); x.ativo = et?.utm_medium === 'outbound';
    x.nome = lead?.nome_contato || d.lead_nome || d.lead_empresa || lead?.empresa || null;
    x.reuniao = lead?.reuniao || null;
    x.busca = semAcento([x.nome, lead?.empresa, d.lead_email, lead?.codigo_lead, ...Object.entries(d).filter(([q]) => !/^(wpp|consent)/.test(q)).map(([, v]) => (typeof v === 'object' ? JSON.stringify(v) : v))].join(' '));
    x.digitos = String(d.lead_whatsapp || lead?.fone || '').replace(/\D/g, '');
    fichas.push(x);
  }
  fichas.sort((a, b) => (a.inicio < b.inicio ? 1 : -1));
  const fichasPorLead = agrupa(fichas, (x) => x.lead?.id);
  for (const l of leads) {
    l.fichas = fichasPorLead.get(l.id) || [];
    const c = l.fichas.find((x) => x.campanha);
    if (!l.campanha && c) { l.campanha = c.campanha; l.campaign_id = c.campaign_id; }
    const a = l.fichas.find((x) => x.anuncio);
    l.anuncio = anuncio(l.ad_id) || a?.anuncio || null; l.criativo = criativo(l.anuncio); l.conjunto = c?.conjunto || null; l.pago = !!l.campanha;
    l.origemForm = l.formulario ? (l.campanha ? 'Anúncio da Meta' : l.fichas.at(-1)?.origem || tOrig.get(l.origem_codigo)?.descricao || 'Link direto') : null;
  }
  // Canal de cada lead: o do primeiro contato. Quem veio pelo formulário conta no dia em que deixou o contato; quem nós chamamos, no dia da primeira mensagem.
  for (const l of leads) {
    const p = (intPorLead.get(l.id) || []).filter((i) => !i.automatica).sort((a, b) => (a.ocorrido_em === b.ocorrido_em ? (a.direcao === 'enviada' ? -1 : 1) : a.ocorrido_em < b.ocorrido_em ? -1 : 1))[0], v = l.formulario ? l.fichas.at(-1) : null;
    if (l.formulario) { l.metodo = l.pago ? (/^Anúncios/.test(v?.metodo || '') ? v.metodo : 'Anúncios da Meta') : v?.metodo || metCodigo(l.origem_codigo) || 'Link direto'; l.ativo = !!v?.ativo; l.alcDia = l.dia; }
    else { l.alcDia = p?.dia || dia(l.t.primeira_mensagem_em || l.primeiro_contato_em); l.metodo = l.alcDia ? MET_CONVERSA[p?.canal || l.canal_contato] || 'Outro canal' : null; l.ativo = p?.direcao !== 'recebida'; }
  }
  const testes = new Set(leads.filter((l) => l.teste).map((l) => l.id));
  for (const i of inter) { i.lead = tLead.get(i.lead_id) || null; i.metodo = MET_CONVERSA[i.canal] || 'Outro canal'; i.teste = !!i.teste || testes.has(i.lead_id); i.nomeSdr = nomeSdr(i.sdr); }
  for (const r of reunioes) { r.teste = !!r.teste || testes.has(r.lead_id); r.lead = tLead.get(r.lead_id) || null; prepara(r); }
  function prepara(r) {
    const l = r.lead; r.estado = r.sit === 'marcada' && new Date(r.fim || r.inicio) < Date.now() - 36e5 ? 'semreg' : r.sit;
    r.nome = l?.titulo || r.empresa || r.convidado_nome || 'Sem identificação'; r.pessoa = l?.nome_contato || r.convidado_nome || null; r.nomeSdr = nomeSdr(r.sdr || l?.sdr);
    r.chegada = chegada(l); r.campanha = l?.campanha || campanha(r.campaign_id); r.criativo = l?.criativo || null; r.como = r.origem === 'formulario' ? 'Pelo próprio lead, no site' : r.origem === 'sdr' ? 'Na conversa com o responsável' : r.origem === 'link_direto' ? 'Link direto da agenda' : 'Outro jeito';
    // Quem marca sozinho pelo formulário já escolheu o horário: conta como confirmada, sem esperar resposta.
    r.conf = r.confirmada_pelo_lead_em ? 'Lead confirmou' : r.origem === 'formulario' ? 'Marcou pelo formulário' : 'Sem confirmação'; r.confirmada = r.conf !== 'Sem confirmação';
    r.trouxe = r.o_que_trouxe ? trouxe.get(r.o_que_trouxe) || r.o_que_trouxe : l?.pago ? `Anúncio${formato(r.criativo) !== TRACO ? `: ${formato(r.criativo).toLowerCase()}` : ''}` : 'Não informado';
    r.lembretes = lembretes(r, avisosDe.get(r.id) || [], avulsosDe.get(r.id) || []);
    r.busca = semAcento([r.nome, r.pessoa, r.empresa, l?.codigo_lead, l?.busca, r.titulo].join(' ')); r.digitos = l?.digitos || '';
  }
  for (const m of meta) { m.dia = dia(m.criado_em); m.lead = tLead.get(m.lead_id) || null; m.teste = !!m.teste || testes.has(m.lead_id); m.chegada = chegada(m.lead); }
  for (const l of links) { l.busca = semAcento([l.nome, l.grupo, l.nota].join(' ')); l.digitos = ''; }
  // As do banco rodam a cada minuto, então chegam somadas por dia; as dos agentes, uma a uma.
  const ocDe = agrupa(ocorr, (o) => o.chave), diasDeAuto = agrupa(autoDias, (o) => o.chave);
  for (const a of autos) {
    a.nome = String(a.nome || '').replace(/\s*\(webhook\)/i, '');
    a.quando = maiuscula(String(a.quando || '').trim()).replace(/(?<!\dh(?:\d\d)?|\d:\d\d) às (?=\d)/g, ', ').replace(/\s*\(xx:[^)]*\)/i, '').replace(/\bmin\b/g, 'minutos').replace(/, 24 ?h$/i, ', dia e noite');
    a.oc = [...(ocDe.get(a.chave) || []).map((o) => ({ em: o.em, dia: dia(o.em), n: 1, falha: o.ok ? 0 : 1, detalhe: o.detalhe, auto: a })), ...(diasDeAuto.get(a.chave) || []).map((o) => ({ em: o.ultima, dia: o.dia, n: Number(o.ok) + Number(o.falha), falha: Number(o.falha), detalhe: null, auto: a }))].sort((x, y) => (x.em < y.em ? 1 : -1));
    a.ultima = a.oc[0]?.em || null; a.sit = a.situacao === 'concluida' && a.oc[0]?.falha ? 'falhou' : a.situacao;
    a.busca = semAcento([a.nome, a.descricao, a.responsavel, a.quando].join(' ')); a.digitos = '';
  }

  for (const l of leads) l.valor_venda = l.valor_venda == null ? null : Number(l.valor_venda);
  Object.assign(D, { pronto: true, em: Date.now(), motivos: catalogos.filter((c) => c.tipo === 'motivo_perda').sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)), leads, tLead, fichas, formularios, reunioes, inter, invest, meta, links, autos, sdrs: sdrs.map((s) => ({ ...s, nome: nomeSdr(s.sdr) })), nomeSdr, campanha });
}

// Detalhes pesados (textos, conversa, histórico) só quando a ficha abre.
const guardadas = new Map();
export async function detalhe(id) {
  const g = guardadas.get(id); if (g && g.em === D.em) return g;
  const [[extra], conversa, linha, transc] = await Promise.all([
    tabela('psai_leads', 'id,obs,sinal,abordagem_sugerida,motivo_perda_detalhe,fonte', 'id', `&id=eq.${Number(id)}`),
    tabela('interacoes', 'id,direcao,canal,tipo,sdr,texto,automatica,ocorrido_em,espera_min', 'ocorrido_em,id', `&lead_id=eq.${Number(id)}`),
    tabela('linha_do_tempo', 'evento_id,tipo,ocorrido_em,etapa_antes,etapa_depois,status_antes,status_depois,motivo,canal,autor,fonte,detalhe', 'ocorrido_em,evento_id', `&lead_id=eq.${Number(id)}`),
    tabela('reunioes', 'id,transcricao', 'id', `&lead_id=eq.${Number(id)}&transcricao=not.is.null`),
  ]);
  const r = { em: D.em, extra: extra || {}, conversa, linha, transcricao: new Map(transc.map((t) => [t.id, t.transcricao])) }; guardadas.set(id, r); return r;
}
export const esquecer = () => { guardadas.clear(); for (const k of Object.keys(D)) delete D[k]; D.pronto = false; };
