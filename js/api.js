// Entrada e leitura no banco. A senha só vai para o servidor; aqui fica apenas a chave pública,
// que não lê nada sem uma conta liberada (as regras de acesso são do banco).
const URL_BASE = 'https://lqxnyfloljgzoagmytuq.supabase.co';
const CHAVE_PUBLICA = 'sb_publishable_YsoI0MAcxxvTbKSmn5TZvA_bGzL444Q';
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

async function auth(caminho, corpo, token) {
  const r = await fetch(`${URL_BASE}/auth/v1/${caminho}`, {
    method: 'POST', cache: 'no-store',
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

async function pedir(caminho, tentou) {
  if (!sessao) { aoSair(); throw new Error('sem sessão'); }
  if (sessao.vence < Date.now() + 60e3) {
    try { await renovar(); } catch (e) { if (e.status) { guardar(null); aoSair(); } throw e; }
  }
  const r = await fetch(`${URL_BASE}/rest/v1/${caminho}`, { cache: 'no-store', headers: { apikey: CHAVE_PUBLICA, authorization: `Bearer ${sessao.access_token}` } });
  if (r.status === 401 && !tentou) { sessao.vence = 0; return pedir(caminho, true); }
  if (r.status === 401) { guardar(null); aoSair(); }
  if (!r.ok) throw Object.assign(new Error('leitura ' + caminho.split('?')[0]), { status: r.status });
  return r.json();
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
