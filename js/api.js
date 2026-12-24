// Entrada e leitura no banco. A senha só vai para o servidor; aqui fica apenas a chave pública,
// que não lê nada sem uma conta liberada (as regras de acesso são do banco).
const URL_BASE = 'https://repzgpplmafjpgwslcao.supabase.co';
const CHAVE_PUBLICA = 'sb_publishable_xsiYQgEB4qfwIHfMgTV2RQ__Fn5heqs';
const DOMINIO = '@painel.psai.local';
const GUARDA = 'psai.painel.sessao';

let sessao = null;
let aoSair = () => {};
let renovando = null;
export const quandoSair = (f) => { aoSair = f; };

const cofres = () => { try { return [sessionStorage, localStorage]; } catch { return []; } };
function ler() {
  for (const c of cofres()) { try { const s = JSON.parse(c.getItem(GUARDA)); if (s?.refresh_token) return s; } catch { /* segue */ } }
  return null;
}
function guardar(s, lembrar) {
  sessao = s && { access_token: s.access_token, refresh_token: s.refresh_token, vence: Date.now() + s.expires_in * 1000, usuario: s.usuario, lembrar };
  for (const c of cofres()) { try { c.removeItem(GUARDA); } catch { /* segue */ } }
  if (!sessao) return;
  try { (lembrar ? localStorage : sessionStorage).setItem(GUARDA, JSON.stringify(sessao)); } catch { /* só na memória */ }
}

async function auth(caminho, corpo, token, metodo = 'POST') {
  const r = await fetch(`${URL_BASE}/auth/v1/${caminho}`, {
    method: metodo, cache: 'no-store',
    headers: { apikey: CHAVE_PUBLICA, 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(corpo ?? {}),
  });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error_code || 'auth'), { status: r.status });
  return j;
}

export async function entrar(usuario, senha, lembrar) {
  const u = usuario.trim().toLowerCase();
  const j = await auth('token?grant_type=password', { email: u.includes('@') ? u : u + DOMINIO, password: senha });
  guardar({ ...j, usuario: u }, lembrar);
}
// Primeiro acesso ou senha nova: o link de uso único vira uma entrada e, com ela, a senha é gravada.
let doLink = null;
export async function criarSenha(codigo, senha) {
  doLink ??= await auth('verify', { type: 'recovery', token_hash: codigo });
  await auth('user', { password: senha }, doLink.access_token, 'PUT');
  guardar({ ...doLink, usuario: (doLink.user?.email || '').replace(DOMINIO, '') }, false);
  doLink = null;
}
export async function sair() {
  const t = sessao?.access_token;
  guardar(null);
  // scope=local: a conta é dividida entre os sócios, então só este aparelho sai.
  if (t) await auth('logout?scope=local', {}, t).catch(() => {});
}
export const usuario = () => sessao?.usuario || '';

async function renovar() {
  renovando ??= (async () => {
    // Outra aba pode já ter renovado.
    const g = ler();
    if (g && sessao && g.refresh_token !== sessao.refresh_token && g.vence > Date.now() + 60e3) { sessao = g; return; }
    const j = await auth('token?grant_type=refresh_token', { refresh_token: sessao.refresh_token });
    guardar({ ...j, usuario: sessao.usuario }, sessao.lembrar);
  })().finally(() => { renovando = null; });
  return renovando;
}
export async function retomar() {
  sessao = ler();
  if (!sessao) return false;
  if (sessao.vence > Date.now() + 60e3) return true;
  try { await renovar(); return true; } catch (e) { if (e.status) { guardar(null); return false; } throw e; }
}

async function emDia() {
  if (!sessao) { aoSair(); throw new Error('sem sessão'); }
  if (sessao.vence < Date.now() + 60e3) {
    try { await renovar(); } catch (e) { if (e.status) { guardar(null); aoSair(); } throw e; }
  }
  return sessao.access_token;
}
export async function pedir(caminho, tentou) {
  await emDia();
  const r = await fetch(`${URL_BASE}/rest/v1/${caminho}`, { cache: 'no-store', headers: { apikey: CHAVE_PUBLICA, authorization: `Bearer ${sessao.access_token}` } });
  if (r.status === 401 && !tentou) { sessao.vence = 0; return pedir(caminho, true); }
  if (r.status === 401) { guardar(null); aoSair(); }
  if (!r.ok) throw Object.assign(new Error('leitura ' + caminho.split('?')[0]), { status: r.status });
  return r.json();
}
// Gravar só passa por funções fechadas do banco, que conferem a conta e anotam quem fez. A tela não escreve em tabela nenhuma.
async function manda(caminho, corpo, tipo, tentou) {
  await emDia();
  const r = await fetch(`${URL_BASE}/${caminho}`, { method: 'POST', cache: 'no-store', headers: { apikey: CHAVE_PUBLICA, authorization: `Bearer ${sessao.access_token}`, 'content-type': tipo }, body: corpo });
  if (r.status === 401 && !tentou) { sessao.vence = 0; return manda(caminho, corpo, tipo, true); }
  if (r.status === 401) { guardar(null); aoSair(); }
  const j = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(j?.message || j?.error || 'gravacao'), { status: r.status, codigo: j?.message || j?.error || '' });
  return j;
}
export const rpc = (nome, args) => manda(`rest/v1/rpc/${nome}`, JSON.stringify(args || {}), 'application/json');
const trecho = (c) => c.split('/').map(encodeURIComponent).join('/');
// Contratos: pasta fechada do banco; só conta de sócio envia e baixa.
export const enviarArquivo = (caminho, arquivo) => manda(`storage/v1/object/contratos/${trecho(caminho)}`, arquivo, arquivo.type || 'application/octet-stream');
export async function baixarArquivo(caminho) {
  await emDia();
  const r = await fetch(`${URL_BASE}/storage/v1/object/authenticated/contratos/${trecho(caminho)}`, { cache: 'no-store', headers: { apikey: CHAVE_PUBLICA, authorization: `Bearer ${sessao.access_token}` } });
  if (!r.ok) throw Object.assign(new Error('arquivo'), { status: r.status });
  return r.blob();
}

// O servidor devolve até 1.000 linhas por vez: pede em páginas até acabar.
export async function tabela(nome, campos, ordem, extra = '') {
  const tudo = []; const passo = 1000;
  for (let i = 0; ; i += passo) {
    const p = await pedir(`${nome}?select=${campos}&order=${ordem}&limit=${passo}&offset=${i}${extra}`);
    tudo.push(...p);
    if (p.length < passo) return tudo;
  }
}

// Aviso de mudança, por evento: o banco diz só "mudou", sem nenhum dado, e a tela lê de novo com a sessão do sócio.
// aoMudar roda a cada aviso e a cada ligação (o que mudou com a linha caída não se perde). Devolve a função que desliga.
export function ouvir(assunto, aoMudar, aoEstado) {
  const topico = `realtime:${assunto}`;
  let ws = null, fim = false, vez = 0, ref = 0, pulso, volta, token, entrou = false;
  const manda = (event, payload = {}, topic = topico) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: '1' })); };
  const cai = () => {
    clearInterval(pulso); clearTimeout(volta); const w = ws; ws = null; entrou = false;
    if (w) { w.onopen = w.onmessage = w.onclose = null; w.close(); }
    if (!fim) { aoEstado(false); volta = setTimeout(liga, Math.min(60e3, 2000 * 2 ** vez++)); }
  };
  async function liga() {
    try { token = await emDia(); } catch { return sessao && cai(); }
    if (fim) return;
    ws = new WebSocket(`${URL_BASE.replace('https', 'wss')}/realtime/v1/websocket?apikey=${CHAVE_PUBLICA}&vsn=1.0.0`);
    let vivo = true;
    ws.onopen = () => manda('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: true }, access_token: token });
    ws.onclose = cai;
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data); vivo = true;
      if (m.topic !== topico) return;
      if (m.event === 'phx_reply' && !entrou) { if (m.payload.status !== 'ok') return cai(); entrou = true; vez = 0; aoEstado(true); aoMudar(); }
      else if (m.event === 'broadcast') aoMudar();
      else if (m.event === 'phx_error' || m.event === 'phx_close') cai();
    };
    pulso = setInterval(async () => {
      if (!vivo || !entrou) return cai();
      vivo = false; manda('heartbeat', {}, 'phoenix');
      try { const t = await emDia(); if (t !== token) { token = t; manda('access_token', { access_token: t }); } } catch { /* a próxima leitura resolve */ }
    }, 25e3);
  }
  liga();
  return () => { fim = true; cai(); };
}
