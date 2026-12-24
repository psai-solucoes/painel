import { entrar, criarSenha, sair, retomar, quandoSair, usuario } from './api.js';
import { D, carregar, esquecer } from './dados.js';
import { html, bruto, pinta, $, $$, hora, semAcento, quando, avisar, n } from './util.js';
import { esfera } from './esfera.js';
import { ic, tic, bola, vazio, LOGO, opcoes, combina, selo } from './pecas.js';
import { rosto } from './rostos.js';
import { est, lerEndereco, gravar, ir, periodo, passa, escolha, barra, menuPeriodo, menuFiltros, chaves } from './filtros.js';
import * as inicio from './telas/inicio.js';
import * as formularios from './telas/formularios.js';
import * as crm from './telas/crm.js';
import * as gerencial from './telas/gerencial.js';
import * as agenda from './telas/agenda.js';
import * as canais from './telas/canais.js';
import * as workflows from './telas/workflows.js';
import * as automacoes from './telas/automacoes.js';
import * as links from './telas/links.js';
import * as metas from './telas/metas.js';
import * as ficha from './ficha.js';
import * as acoes from './acoes.js';
import { polegares, chegar, parado, noite, degraus, abrirBlocos, fecharBlocos } from './movimento.js';

const TELAS = { inicio: ['Início', inicio, 'casa', []], metas: ['Metas 2027', metas, 'alvo', []], formularios: ['Formulários', formularios, 'form', ['preenchimentos', 'respostas', 'origens']], canais: ['Canais', canais, 'canal', []], crm: ['CRM de leads', crm, 'crm', ['tabela', 'dashboard']], agenda: ['Agendamentos', agenda, 'cal', ['tabela']], gerencial: ['Visão gerencial', gerencial, 'camp', ['campanhas', 'criativos', 'meta']], workflows: ['Workflows', workflows, 'fluxo', []], automacoes: ['Automações', automacoes, 'raio', []], links: ['Links', links, 'elo', []] };
const NAV = [
  ['', [['inicio', '', 'Início', 'casa'], ['metas', '', 'Metas 2027', 'alvo']]],
  ['Captação', [['formularios', '', 'Formulários', 'form'], ['canais', '', 'Canais', 'canal']]], ['Comercial', [['crm', '', 'CRM de leads', 'crm'], ['agenda', '', 'Agendamentos', 'cal']]],
  ['Visão gerencial', [['gerencial', 'campanhas', 'Campanhas', 'camp'], ['gerencial', 'criativos', 'Criativos', 'imagem'], ['gerencial', 'meta', 'Eventos da Meta', 'sinal']]],
  ['Operação', [['workflows', '', 'Workflows', 'fluxo'], ['automacoes', '', 'Automações', 'raio'], ['links', '', 'Links', 'elo']]],
];
const A_CADA = 5 * 6e4;
const conteudo = $('#conteudo'), lateral = $('#lateral');
let lendo = false, falhou = false;
const tela = () => TELAS[est.tela][1];

/* ── desenho ── */
const ligado = (k, aba) => est.tela === k && (k !== 'gerencial' || est.aba === aba);
// Na troca de tela o menu já está pronto: mudam só os endereços e o item aceso.
function menuLeve() {
  const l = $$('nav a', lateral); if (!l.length) return menu();
  NAV.flatMap((g) => g[1]).forEach(([k, aba], i) => { l[i].setAttribute('href', ir(k, aba)); ligado(k, aba) ? l[i].setAttribute('aria-current', 'page') : l[i].removeAttribute('aria-current'); });
}
function menu(depois) { // depois: a pílula é medida junto com a tela, numa conta só
  const item = ([k, aba, t, i]) => html`<a href="${ir(k, aba)}" ${ligado(k, aba) ? bruto('aria-current="page"') : ''} title="${t}">${ic(i)}<span>${t}</span></a>`, rolou = $('nav', lateral)?.scrollTop || 0;
  pinta(lateral, html`<div class="lat-m"><span class="lat-n">${LOGO}<small>Painel dos sócios</small></span><button type="button" class="ico-bt" data-acao="recolher" ${bruto(rotMenu())}>${ic('recolhe')}</button></div>
  <button type="button" class="lat-b" data-acao="buscar" title="Buscar">${ic('busca')}<span>Buscar lead</span><kbd>Ctrl K</kbd></button>
  <nav aria-label="Telas">${NAV.map(([g, l]) => html`${g ? html`<p>${g}</p>` : ''}${l.map(item)}`)}</nav>
  <div class="lat-p"><button type="button" class="lat-s" data-acao="atualizar" title="Atualizar agora">${ic('gira')}<span id="sinc">${sinc()}</span></button>${cores()}<div class="lat-u">${acoes.quem() ? rosto(acoes.quem()) : html`<i>PS</i>`}<span><b>${usuario()}</b><small><select class="lat-q" data-muda="autor" aria-label="Quem está usando o painel"><option value="">Quem é você?</option>${acoes.SOCIOS.map((s) => html`<option ${acoes.quem() === s ? bruto('selected') : ''}>${s}</option>`)}</select></small></span><button type="button" class="ico-bt" data-acao="sair" aria-label="Sair">${ic('sair')}</button></div></div>`); $('nav', lateral).scrollTop = rolou; $('nav [aria-current]', lateral)?.scrollIntoView({ block: 'nearest' }); if (!depois) polegares(lateral);
}
const encolhido = () => document.documentElement.hasAttribute('data-recolhido') && innerWidth > 900;
const rotMenu = () => { const t = innerWidth <= 900 ? 'Fechar menu' : `${encolhido() ? 'Abrir' : 'Encolher'} menu (Ctrl B)`; return `title="${t}" aria-label="${t}" aria-expanded="${!encolhido()}"`; };
// Claro ou escuro: os dois botões ficam à vista, no menu e na entrada.
const cores = () => html`<div class="cores" role="group" aria-label="Cor da página">${[['claro', 'Claro', 'sol'], ['escuro', 'Escuro', 'lua']].map(([k, t, i]) => html`<button type="button" data-acao="tema" data-v="${k}" title="Página ${k === 'claro' ? 'clara' : 'escura'}" aria-label="Página ${k === 'claro' ? 'clara' : 'escura'}" aria-pressed="${(document.documentElement.dataset.tema === 'escuro') === (k === 'escuro')}">${ic(i)}<span>${t}</span></button>`)}</div>`;
const sinc = () => (lendo ? 'Atualizando...' : falhou ? 'Sem conexão. Tentar de novo' : D.em ? `Atualizado às ${hora(D.em)}` : 'Aguardando');
const marcaSinc = () => { const s = $('#sinc'); if (s) { s.textContent = sinc(); s.parentElement.dataset.gira = lendo; } for (const b of $$('.bt-at')) { b.dataset.gira = lendo; b.disabled = lendo; const t = $('span', b); if (t) t.textContent = lendo ? 'Atualizando...' : 'Atualizar'; b.title = !lendo && D.em ? `Atualizado às ${hora(D.em)}. Clique para ler de novo.` : 'Ler os dados de novo agora'; } };

let linhasAgora = [];
function filtrar() { const t = tela(); return t.base().filter((x) => passa(x, t.facetas)); }
const facetasTela = () => (est.tela === 'gerencial' && est.aba === 'meta' ? [] : tela().facetas);
let montada = null;
const desmonta = () => { montada?.desmontar(); montada = null; fecharBlocos(); };
let miolo = 0;
function desenhar({ so } = {}) {
  cancelAnimationFrame(miolo); if (!D.pronto) return polegares(lateral);
  const t = tela();
  // O mapa cuida da própria tela: no recarregar, só os números mudam e o ponto em que o sócio está fica igual.
  if (t.montar) { if (so && montada === t) return t.renovar(); desmonta(); conteudo.dataset.tela = est.tela; conteudo.dataset.aba = 'inicio'; document.title = `${TELAS[est.tela][0]} · Painel PSAI`; montada = t; t.montar(conteudo); mostraAceso(); return polegares(lateral); }
  if (!so) fecharBlocos();
  if (so !== 'corpo') {
    if (!so) { conteudo.classList.add('chegando'); clearTimeout(desenhar.t); desenhar.t = setTimeout(solta, 1100); pinta(conteudo, html`<div id="topo"></div><div id="barra"></div><div id="corpo" class="corpo"></div>`); conteudo.dataset.tela = est.tela; conteudo.dataset.aba = est.aba || 'inicio'; document.title = `${t.nome?.() || TELAS[est.tela][0]} · Painel PSAI`; }
    pinta($('#topo'), t.topo());
    pinta($('#barra'), t.semBarra ? '' : barra(facetasTela(), { antes: t.antes?.() || '', busca: t.busca, semPeriodo: t.semPeriodo, semTestes: t.semTestes }));
  } else pinta($('#topo'), t.topo());
  // Trocou de tela: título e menu respondem na hora e o miolo entra no quadro seguinte, para o clique não travar.
  if (so || document.hidden) { preenche(t, so); if (!so) mostraAceso(); } else { polegares(document); mostraAceso(); miolo = requestAnimationFrame(() => { linhasAgora = filtrar(); const h = t.corpo(linhasAgora) ?? ''; miolo = requestAnimationFrame(() => preenche(t, undefined, h)); }); }
}
// Fim da entrada: o que ficou guardado fora da vista é montado aos poucos, alguns por quadro, para não travar de uma vez.
function solta() {
  const l = $$('.carta,.colunas .card,.rot-c,.rot-b,.rot-b~*', conteudo);
  const passo = () => { if (l.length && !l[0].isConnected) l.length = 0; l.splice(0, 14).forEach((e) => { e.style.contentVisibility = 'visible'; }); if (l.length) desenhar.t = setTimeout(passo, 16); else conteudo.classList.remove('chegando'); };
  passo();
}
// Em tela baixa o menu rola: o item aceso nunca fica escondido.
function mostraAceso() { const v = $('nav', lateral), a = $('[aria-current]', v); if (!a) return; const c = a.offsetTop, h = a.offsetHeight, s = v.scrollTop, H = v.clientHeight; if (c < s) v.scrollTop = c - 40; else if (c + h > s + H) v.scrollTop = c + h - H + 40; }
// Na troca de tela o texto da página é montado num quadro e entra no seguinte: nenhum dos dois segura o movimento.
function preenche(t, so, h) {
  if (h == null) { linhasAgora = filtrar(); h = t.corpo(linhasAgora); } pinta($('#corpo'), h);
  abrirBlocos(conteudo); polegares(so ? conteudo : $('#corpo')); if (!so) chegar(conteudo); // a tela só "chega" quando a pessoa troca de tela
  if (!suspenso.hidden && suspenso.classList.contains('lado-f')) pintaFiltros();
}
function esqueleto() { pinta(conteudo, html`<div class="lendo" role="status"><div class="esfera"></div><b>Lendo os dados...</b></div>`); esfera($('.esfera', conteudo)); }

async function atualizar(quieto) {
  if (lendo) return; lendo = true; marcaSinc(); if (!D.pronto) esqueleto();
  try { await carregar(); falhou = false; lendo = false; if (!$('#menu').hidden) return marcaSinc(); const r = [scrollX, scrollY], q = $('.quadro'), qx = q ? [q.scrollLeft, ...$$('.col-l').map((c) => c.scrollTop)] : null; const foco = document.activeElement?.id === 'q'; desenhar({ so: foco ? 'corpo' : D.desenhou ? 'tudo' : undefined }); D.desenhou = true; if (qx && $('.quadro')) { $('.quadro').scrollLeft = qx[0]; $$('.col-l').forEach((c, i) => { c.scrollTop = qx[i + 1] || 0; }); } scrollTo(...r); if (!quieto) avisar('Dados atualizados'); }
  catch (e) { lendo = false; if (e.message === 'sem sessão' || !usuario()) return; falhou = true; if (!D.pronto) pinta(conteudo, html`<div class="vazio alto" role="alert">${tic(e.status === 403 ? 'olho' : 'alerta', 'alerta')}<b>${e.status === 403 ? 'Sem acesso' : 'Não deu para ler os dados'}</b><p>${e.status === 403 ? 'Esta conta não tem acesso ao painel.' : 'Confira a internet e tente de novo.'}</p><button type="button" class="bt" data-acao="atualizar">Tentar de novo</button></div>`); else avisar('Sem conexão. Mostrando os últimos dados lidos.'); }
  finally { lendo = false; marcaSinc(); }
}

/* ── entrada ── */
const entrada = $('#entrada');
function moldura(form, passos) {
  cena?.fecha(); entrada.classList.remove('sai');
  pinta(entrada, html`<div class="entrada"><header class="ent-topo">${LOGO}${cores()}</header><div class="ent-texto">${form}</div>
  <div class="ent-palco" aria-hidden="true"><div class="ent-cena"><img src="img/degraus.webp" width="746" height="900" alt=""></div><div class="ent-cartao"><ol>${passos.map((t, i) => html`<li><i>${i + 1}</i>${t}</li>`)}</ol></div></div></div>`);
  if (!entrada.open) entrada.showModal(); polegares(entrada, true); cena = degraus($('.ent-cena', entrada)); passoEntrada(0);
}
let cena = null;
function passoEntrada(k) { cena?.vai(Math.min(k, 2)); $$('.ent-cartao li', entrada).forEach((l, i) => { l.className = i < k ? 'feito' : i === k ? 'agora' : ''; }); }
const campoEnt = (nome, rotulo, extra, senha) => html`<div class="campo"><input id="e-${nome}" name="${nome}" placeholder=" " ${bruto(extra)} required><label for="e-${nome}">${rotulo}</label>${senha ? html`<button type="button" class="ico-bt" data-acao="ver-senha" aria-label="Mostrar a senha" aria-pressed="false">${ic('olho')}</button>` : ''}</div>`;
// O erro fica preso ao campo e some quando a pessoa volta a digitar. Sem campo, é um recado geral, acima do botão.
function erroCampo(f, nome, t) {
  limpaErro(f); const i = nome && f[nome], p = document.createElement('p'); p.className = i ? 'campo-erro' : 'ent-recado'; p.setAttribute('role', 'alert'); p.id = 'e-erro'; p.textContent = t;
  if (!i) return $('button.bt', f).before(p);
  const c = i.closest('.campo'); c.classList.add('erro'); i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'e-erro'); c.after(p); i.focus(); i.select();
  if (!parado()) c.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 380);
}
function limpaErro(f) { $('#e-erro', f)?.remove(); $$('.campo.erro', f).forEach((c) => { c.classList.remove('erro'); const i = $('input', c); i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }); }
const espera1 = (b, sim, t) => { b.disabled = sim; b.classList.toggle('ocupado', sim); $('span', b).textContent = t; };
// Entrou: os dados já começam a vir por trás, a bolinha pula e a entrada se abre.
function saiEntrada() {
  delete document.body.dataset.fora; passoEntrada(3); cena?.pula(); abrirPainel();
  const fecha = () => { if (document.body.dataset.fora) return; entrada.close(); entrada.classList.remove('sai'); cena?.fecha(); cena = null; pinta(entrada, ''); };
  if (parado()) return fecha(); setTimeout(() => { if (!document.body.dataset.fora) entrada.classList.add('sai'); }, 420); setTimeout(fecha, 860);
}
function pedirEntrada(msg) {
  for (const d of $$('dialog[open]')) if (d !== entrada) d.close();
  fecharMenu(); desmonta(); workflows.esquecer(); pinta(conteudo, ''); pinta(lateral, ''); document.body.dataset.fora = '1'; esquecer();
  moldura(html`<h1 id="entrada-t"><span>Painel PSAI</span></h1><p class="ent-sub">Área dos sócios. Entre para ver os leads e as campanhas.</p>${msg ? html`<p class="ent-recado" role="alert">${msg}</p>` : ''}
  <form id="f-entrar" class="ent-form" method="dialog" novalidate>${campoEnt('usuario', 'Usuário', 'autocomplete="username" autocapitalize="none" spellcheck="false" autofocus')}${campoEnt('senha', 'Senha', 'type="password" autocomplete="current-password"', true)}
  <label class="chave"><input type="checkbox" name="lembrar"><i></i>Continuar conectado neste aparelho</label><button class="bt"><span>Entrar</span>${ic('seta')}</button></form>`, ['Usuário', 'Senha', 'Painel']);
  $('[name=usuario]', entrada).focus();
}
entrada.addEventListener('cancel', (e) => e.preventDefault());
entrada.addEventListener('focusin', (e) => { const l = $$('.campo input', entrada), i = l.indexOf(e.target); if (i >= 0) passoEntrada(i); });
entrada.addEventListener('close', () => { if (document.body.dataset.fora) entrada.showModal(); });
async function tentarEntrar(f) {
  const b = $('button.bt', f); if (b.disabled) return;
  if (!f.usuario.value.trim()) return erroCampo(f, 'usuario', 'Escreva o seu usuário.'); if (!f.senha.value) return erroCampo(f, 'senha', 'Escreva a sua senha.');
  limpaErro(f); $('.ent-texto>.ent-recado', entrada)?.remove(); espera1(b, true, 'Entrando...');
  try { await entrar(f.usuario.value, f.senha.value, f.lembrar.checked); f.senha.value = ''; saiEntrada(); }
  catch (e) { espera1(b, false, 'Entrar'); erroCampo(f, e.status === 400 ? 'senha' : '', e.status === 400 ? 'Usuário ou senha não conferem.' : e.status === 429 ? 'Muitas tentativas. Espere um minuto e tente de novo.' : 'Não deu para entrar agora. Confira a internet.'); }
}
// Link de uso único (#senha=...): a pessoa cria a própria senha. O código sai do endereço na hora.
function pedirSenha(codigo) {
  document.body.dataset.fora = '1';
  const nova = 'type="password" autocomplete="new-password" minlength="10" maxlength="72"';
  moldura(html`<h1 id="entrada-t"><span>Crie a sua senha</span></h1><p class="ent-sub">Use pelo menos 10 caracteres, com letras e números. O link vale uma vez só.</p>
  <form id="f-senha" class="ent-form" method="dialog" novalidate>${campoEnt('senha', 'Senha nova', nova, true)}${campoEnt('senha2', 'Repita a senha', nova, true)}<button class="bt"><span>Salvar e entrar</span>${ic('seta')}</button></form>`, ['Senha nova', 'Repita', 'Painel']);
  $('#f-senha').dataset.codigo = codigo; $('[name=senha]', entrada).focus();
}
async function salvarSenha(f) {
  const b = $('button.bt', f), s = f.senha.value; if (b.disabled) return;
  if (s.length < 10 || !/\p{L}/u.test(s) || !/\d/.test(s)) return erroCampo(f, 'senha', 'Use pelo menos 10 caracteres, com letras e números.');
  if (s !== f.senha2.value) return erroCampo(f, 'senha2', 'As duas senhas estão diferentes.');
  limpaErro(f); espera1(b, true, 'Salvando...');
  try { await criarSenha(f.dataset.codigo, s); f.reset(); saiEntrada(); }
  catch (e) { espera1(b, false, 'Salvar e entrar'); erroCampo(f, e.status === 422 ? 'senha' : '', e.message === 'otp_expired' || e.status === 403 ? 'Este link não vale mais. Peça outro.' : e.status === 422 ? 'Escolha outra senha: esta é fraca ou já foi usada.' : e.status === 429 ? 'Muitas tentativas. Espere um minuto e tente de novo.' : 'Não deu para salvar agora. Confira a internet.'); }
}
quandoSair(() => pedirEntrada('Sua entrada venceu. Entre de novo.'));
function abrirPainel() { rota(true); atualizar(true); }
// Depois de gravar uma ação: lê tudo de novo (esperando uma leitura que já esteja em curso) e a ficha aberta acompanha.
acoes.ligar({ menu: () => menu(), async recarregar() { while (lendo) await new Promise((r) => setTimeout(r, 150)); await atualizar(true); ficha.renovar(); } });

/* ── rotas ── */
function rota(primeira) {
  const antes = est.tela; lerEndereco(); if (!TELAS[est.tela]) { est.tela = 'inicio'; est.aba = ''; gravar(); }
  // A aba Anti-curioso saiu em 17/12 (fazia o mesmo que Formulários): endereço antigo vai para Formulários.
  if (est.tela === 'gerencial' && est.aba === 'anti-curioso') { est.tela = 'formularios'; est.aba = ''; gravar(); }
  // Origens mudou para dentro de Formulários em 17/12.
  if (est.tela === 'gerencial' && est.aba === 'origens') { est.tela = 'formularios'; gravar(); }
  if (est.aba && !TELAS[est.tela][3].includes(est.aba)) { est.aba = ''; gravar(); }
  // Visão geral oculta por enquanto (pedido dos sócios em 17/12): quem cair nela vai para Campanhas.
  if (est.tela === 'gerencial' && !est.aba && !gerencial.GERAL) { est.aba = 'campanhas'; gravar(); }
  if (document.body.dataset.fora) return; if (antes !== est.tela) { est.mais = {}; desmonta(); }
  document.body.classList.remove('menu-aberto'); $('#veu').hidden = true; fecharMenu(); if (!primeira) scrollTo(0, 0); menuLeve(); desenhar(); if (!primeira) { if (D.pronto) conteudo.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => rota());

/* ── menu suspenso ── */
const suspenso = document.createElement('div'); suspenso.id = 'menu'; suspenso.className = 'suspenso'; suspenso.hidden = true; suspenso.setAttribute('role', 'dialog'); document.body.append(suspenso); let dono = null;
function abrirMenu(bt, corpo, rot) {
  const sel = '[data-acao="periodo"]'; if (!suspenso.hidden && dono === sel) return fecharMenu(true);
  dono = sel; suspenso.classList.remove('lado-f'); pinta(suspenso, corpo); suspenso.setAttribute('aria-label', rot); suspenso.hidden = false; polegares(suspenso, true); const r = bt.getBoundingClientRect(), w = suspenso.offsetWidth, h = suspenso.offsetHeight;
  if (innerWidth > 640) { suspenso.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`; suspenso.style.top = `${r.bottom + 8 + h > innerHeight && r.top > h ? r.top - h - 8 : Math.max(12, Math.min(r.bottom + 8, innerHeight - h - 12))}px`; } else suspenso.removeAttribute('style');
  (suspenso.querySelector('[aria-pressed=true]') || suspenso.querySelector('input,button') || suspenso).focus({ preventScroll: true });
}
function fecharMenu(volta) { if (suspenso.hidden) return; suspenso.hidden = true; if (volta) $(dono)?.focus(); }
const grupos = () => { const t = tela(), fs = facetasTela(), base = t.base(); return fs.map((f) => [f, opcoes(base.filter((x) => passa(x, fs, f.k)), f, f.ordem)]); };
// O painel de filtros fica aberto enquanto a pessoa escolhe; a tela atrás já muda junto.
function pintaFiltros() {
  const a = document.activeElement, foco = suspenso.contains(a) ? (a.dataset.muda === 'faceta' ? `input[data-k="${a.dataset.k}"][value="${CSS.escape(a.value)}"]` : a.dataset.muda ? `[data-muda=${a.dataset.muda}]` : a.dataset.acao ? `footer [data-acao=${a.dataset.acao}]` : null) : null;
  const g = $('.m-gs', suspenso), y = g?.scrollTop || 0, aberto = $('details[open]', suspenso)?.dataset.g, acha = $('details[open] [data-acha]', suspenso)?.value, yl = $('details[open] .m-lis', suspenso)?.scrollTop || 0;
  pinta(suspenso, menuFiltros(grupos(), { aberto, total: linhasAgora.length, semTestes: tela().semTestes })); $('.m-gs', suspenso).scrollTop = y;
  const c = $('details[open] [data-acha]', suspenso); if (c && acha) { c.value = acha; achaOpcao(c); } const li = $('details[open] .m-lis', suspenso); if (li) li.scrollTop = yl; if (foco) $(foco, suspenso)?.focus({ preventScroll: true });
}
function abrirFiltros() {
  dono = '[data-acao="filtros"]'; suspenso.removeAttribute('style'); suspenso.classList.add('lado-f'); suspenso.setAttribute('aria-label', 'Filtros'); pinta(suspenso, ''); suspenso.hidden = false; pintaFiltros();
  const l = facetasTela(), k = (l.find((f) => escolha(f.k).length) || l[0])?.k, d = k && $(`details[data-g="${k}"]`, suspenso); if (d) d.open = true; $('summary', suspenso)?.focus({ preventScroll: true });
}
const achaOpcao = (c) => { const q = semAcento(c.value); $$('label', c.closest('.m-fac')).forEach((l) => { l.hidden = !semAcento(l.querySelector('span').textContent).includes(q); }); };

/* ── busca rápida ── */
const paleta = $('#busca');
function abrirBusca() { if (!D.pronto) return; pinta(paleta, html`<label>${ic('busca')}<input type="search" id="bq" placeholder="Nome, empresa, código ou telefone" autocomplete="off" aria-label="Buscar lead"><kbd>Esc</kbd></label><div id="br"></div>`); achar(''); if (!paleta.open) paleta.showModal(); $('#bq').focus(); }
function achar(q) {
  const ls = q.trim() ? D.leads.filter((l) => !l.teste && combina(l, q)) : [], ts = NAV.flatMap((g) => g[1]).filter((t) => semAcento(t[2]).includes(semAcento(q.trim())));
  const tl = ts.length ? html`<h3>Telas</h3>${ts.map(([k, aba, t, i]) => html`<a href="${ir(k, aba)}" data-acao="fechar-busca">${tic(i, 'neutro')}<span>${t}</span></a>`)}` : '', ll = ls.length ? html`<h3>Leads<em>${n(ls.length)}</em></h3>${ls.slice(0, 12).map((l) => html`<button type="button" class="br-l" data-acao="abrir" data-tipo="lead" data-id="${l.id}">${bola(l.titulo)}<span><b>${l.titulo}</b><small>${[l.nome_contato !== l.titulo && l.nome_contato, l.codigo_lead].filter(Boolean).join(' · ')}</small></span>${selo(l.coluna)}</button>`)}${ls.length > 12 ? html`<p>Aparecem os 12 primeiros. Escreva mais para achar os outros ${n(ls.length - 12)}.</p>` : ''}` : '';
  pinta($('#br'), ts.length || ls.length ? html`${q.trim().length > 1 ? ll : ''}${tl}${q.trim().length > 1 ? '' : ll}` : vazio(`Nada encontrado para "${q.trim()}"`, 'Tente outro nome, empresa, código ou telefone.', 'busca'));
}

/* ── ações ── */
const muda = (k, v) => { v == null || v === '' ? est.q.delete(k) : est.q.set(k, v); zeraPag(); gravar(); };
const zeraPag = () => { for (const t of Object.values(est.tabs || {})) t.pag = 0; };
const ACOES = {
  menu() { document.body.classList.add('menu-aberto'); $('#veu').hidden = false; $('#lateral a')?.focus(); }, 'fechar-menu'() { document.body.classList.remove('menu-aberto'); $('#veu').hidden = true; },
  recolher() { if (innerWidth <= 900) return ACOES['fechar-menu'](); const r = document.documentElement.toggleAttribute('data-recolhido'); const b = $('[data-acao=recolher]', lateral), t = `${r ? 'Abrir' : 'Encolher'} menu (Ctrl B)`; if (b) { b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', !r); } polegares(document, true); try { localStorage.setItem('psai.menu', r ? '1' : ''); } catch { /* segue */ } },
  tema(b) { const t = b.dataset.v; document.documentElement.dataset.tema = t; $('meta[name=theme-color]').content = t === 'claro' ? '#f1f3f9' : '#0c0e14'; try { localStorage.setItem('psai.tema', t); } catch { /* segue */ } for (const x of $$('[data-acao=tema]')) x.setAttribute('aria-pressed', x.dataset.v === t); $$('.cores').forEach((c) => polegares(c)); noite(); },
  async sair() { await sair(); pedirEntrada(); }, atualizar: () => atualizar(), buscar: abrirBusca, 'fechar-busca'() { paleta.close(); },
  periodo: (b) => abrirMenu(b, menuPeriodo(), 'Período'), filtros() { !suspenso.hidden && suspenso.classList.contains('lado-f') ? fecharMenu(true) : abrirFiltros(); }, 'fechar-filtros'() { fecharMenu(true); },
  tirar(b) { const k = b.dataset.f, s = escolha(k).filter((x) => x !== b.dataset.v); est.q.delete(k); for (const x of s) est.q.append(k, x); zeraPag(); gravar(); desenhar({ so: 'tudo' }); $('.fichas button, [data-acao=filtros]')?.focus(); },
  atalho(b) { const [p, d, a] = chaves(); est.q.delete(d); est.q.delete(a); muda(p, b.dataset.k); fecharMenu(); desenhar({ so: 'tudo' }); $('[data-acao=periodo]').focus(); },
  filtrar(b) { const k = b.dataset.f, v = b.dataset.v, s = escolha(k); est.q.delete(k); if (v && !(s.length === 1 && s[0] === v)) est.q.append(k, v); zeraPag(); gravar(); const x = b.closest('.rot-quem')?.scrollLeft; desenhar({ so: 'tudo' }); if (x != null && $('.rot-quem')) { $('.rot-quem').scrollLeft = x; $(`.rot-quem [data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true }); } },
  param(b) { muda(b.dataset.k, b.dataset.v); desenhar({ so: 'tudo' }); $(`[data-acao=param][data-v="${CSS.escape(b.dataset.v)}"]`)?.focus(); },
  dia(b) { const d = b.dataset.v, [p, i, f] = chaves(), ja = est.q.get(p) === 'livre' && est.q.get(i) === d && est.q.get(f) === d; est.q.set('m', d.slice(0, 7)); if (ja) { est.q.delete(i); est.q.delete(f); muda(p, null); } else { est.q.set(i, d); est.q.set(f, d); muda(p, 'livre'); } desenhar({ so: 'tudo' }); $(`[data-acao=dia][data-v="${d}"]`)?.focus(); },
  limpar() { for (const f of tela().facetas) est.q.delete(f.k); est.q.delete('testes'); muda('q', null); desenhar({ so: 'tudo' }); if (suspenso.hidden) $('#q')?.focus(); },
  // Tabela larga: abre e fecha as colunas de detalhe.
  colunas(b) { const t = ((est.tabs ??= {})[b.dataset.tab] ??= {}); t.tudo = !t.tudo; corpoMantem(); $(`[data-acao=colunas][data-tab="${b.dataset.tab}"]`)?.focus({ preventScroll: true }); },
  ordenar(b) { const t = ((est.tabs ??= {})[b.dataset.tab] ??= {}), at = b.closest('th').getAttribute('aria-sort'); t.desc = at ? at === 'ascending' : b.closest('th').classList.contains('num'); t.ord = b.dataset.k; t.pag = 0; corpoMantem(); $(`.tab[data-tab="${b.dataset.tab}"] [data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true }); },
  pagina(b) { ((est.tabs ??= {})[b.dataset.tab] ??= {}).pag = Number(b.dataset.p); desenhar({ so: 'corpo' }); $(`.tab[data-tab="${b.dataset.tab}"]`)?.closest('.card').scrollIntoView({ block: 'start' }); },
  mais(b) { const c = b.dataset.c; est.mais = { ...est.mais, [c]: (est.mais?.[c] || 30) + 30 }; corpoMantem(); }, abrir(b) { if (paleta.open) paleta.close(); ficha.abrir(b.dataset.tipo, b.dataset.id); },
  // Linha que leva para outra visão (ex.: clicar numa campanha abre a visão geral dela).
  ir(b) { location.hash = b.dataset.href; scrollTo(0, 0); },
  ac: (b) => acoes.clique(b), desfazer: (b) => acoes.desfazer(b.dataset.id),
  'fechar-ficha'() { $('#ficha').close(); }, 'aba-ficha': (b) => ficha.trocar(b.dataset.k), async copiar(b) { try { await navigator.clipboard.writeText(b.dataset.v); avisar('Copiado'); } catch { avisar('Não deu para copiar neste navegador'); } },
  csv() { if (tela().planilha(linhasAgora) !== false) avisar(tela().semLeads ? 'Planilha baixada' : 'Planilha baixada. Ela tem dados de leads, cuide dela.'); }, 'ver-senha'(b) { const i = $('input', b.parentElement), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.setAttribute('aria-pressed', v); },
};
function corpoMantem() { const y = scrollY, q = $('.quadro'), p = q && [q.scrollLeft, ...$$('.col-l').map((c) => c.scrollTop)], r = $$('.rola').map((x) => x.scrollLeft); desenhar({ so: 'corpo' }); if (p) { $('.quadro').scrollLeft = p[0]; $$('.col-l').forEach((c, i) => { c.scrollTop = p[i + 1]; }); } $$('.rola').forEach((x, i) => { x.scrollLeft = r[i] || 0; }); scrollTo(0, y); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-acao]');
  if (!suspenso.hidden && !suspenso.contains(e.target) && !b?.matches('[data-acao=filtros],[data-acao=periodo]')) fecharMenu();
  if (b && !(b.tagName === 'TR' && getSelection()?.toString())) ACOES[b.dataset.acao]?.(b);
  else if (e.target.matches?.('dialog') && e.target !== entrada) e.target.close();
});
document.addEventListener('change', (e) => {
  const m = e.target.dataset?.muda; if (m === 'autor') acoes.definirQuem(e.target.value); if (m === 'ticket') { metas.definirTicket(e.target.value); desenhar({ so: 'corpo' }); } if (m === 'testes') { muda('testes', e.target.checked ? '1' : null); desenhar({ so: 'tudo' }); }
  if (m === 'faceta') { const k = e.target.dataset.k, v = e.target.value, s = escolha(k).filter((x) => x !== v); est.q.delete(k); for (const x of [...s, ...(e.target.checked ? [v] : [])]) est.q.append(k, x); zeraPag(); gravar(); desenhar({ so: 'tudo' }); }
});
// Guarda o que a pessoa abriu, porque a tela se redesenha sozinha a cada 5 minutos.
document.addEventListener('toggle', (e) => { const k = e.target.dataset?.dobra; if (k) (est.abertos ??= {})[k] = e.target.open; }, true);
let espera;
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { clearTimeout(espera); espera = setTimeout(() => { muda('q', e.target.value.trim()); desenhar({ so: 'corpo' }); }, 160); }
  if (e.target.closest('.ent-form')) limpaErro(e.target.form);
  if (e.target.id === 'bq') achar(e.target.value);
  if (e.target.matches('[data-acha]')) achaOpcao(e.target);
});
document.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; if (f.id === 'f-entrar') tentarEntrar(f); if (f.id === 'f-senha') salvarSenha(f); if (f.dataset.form === 'ac') acoes.enviar(f); if (f.dataset.form === 'livre') { const [p, d, a] = chaves(); est.q.set(d, f.de.value); est.q.set(a, f.ate.value); muda(p, 'livre'); fecharMenu(); desenhar({ so: 'tudo' }); $('[data-acao=periodo]').focus(); } });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.body.dataset.fora) { e.preventDefault(); paleta.open ? paleta.close() : abrirBusca(); }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && !document.body.dataset.fora && innerWidth > 900) { e.preventDefault(); ACOES.recolher(); }
  if (e.key === 'Escape' && paleta.open) { e.preventDefault(); return paleta.close(); }
  if (e.key === 'Escape') { if (!suspenso.hidden) { e.preventDefault(); fecharMenu(true); } else if (document.body.classList.contains('menu-aberto')) ACOES['fechar-menu'](); }
  if (e.key === 'Enter' && e.target.matches?.('tr[data-acao]')) ACOES[e.target.dataset.acao]?.(e.target);
  if (paleta.open && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) { const l = $$('#br a, #br button'), i = l.indexOf(document.activeElement); if (e.key === 'Enter' && i < 0) { e.preventDefault(); l[0]?.click(); } if (e.key !== 'Enter') { e.preventDefault(); (l[i + (e.key === 'ArrowDown' ? 1 : -1)] || $('#bq')).focus(); } }
});
const dica = $('#dica');
document.addEventListener('pointerover', (e) => { const a = e.target.closest?.('[data-dica]'); if (!a) { dica.hidden = true; return; } dica.textContent = a.dataset.dica; dica.hidden = false; const r = a.getBoundingClientRect(), w = dica.offsetWidth; dica.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8))}px`; dica.style.top = `${Math.max(8, r.top - dica.offsetHeight - 8)}px`; });
addEventListener('scroll', () => { dica.hidden = true; if (!suspenso.hidden && innerWidth > 640 && !suspenso.classList.contains('lado-f')) fecharMenu(); }, { passive: true });
setInterval(() => { if (!document.hidden && usuario() && D.pronto) atualizar(true); }, A_CADA);
document.addEventListener('visibilitychange', () => { if (!document.hidden && usuario() && D.pronto && Date.now() - D.em > A_CADA) atualizar(true); });

/* ── início ── */
const linkSenha = /^#senha=([\w-]{20,200})$/.exec(location.hash)?.[1];
if (linkSenha) { history.replaceState(null, '', location.pathname); pedirSenha(linkSenha); }
else retomar().then((ok) => (ok ? abrirPainel() : pedirEntrada()), () => pedirEntrada('Não deu para conferir sua entrada. Veja a internet.'));
