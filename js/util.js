// Texto, datas, números e HTML seguro. Tudo que vem do banco passa por html`` e sai escapado.
class Bruto { constructor(s) { this.s = s; } toString() { return this.s; } }
const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => E[c]);
const junta = (v) => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(junta).join('') : v instanceof Bruto ? v.s : esc(v);
export const html = (p, ...v) => new Bruto(p.reduce((a, t, i) => a + t + (i < v.length ? (typeof v[i] === 'boolean' && t.endsWith('="') ? v[i] : junta(v[i])) : ''), ''));
export const bruto = (s) => new Bruto(s);
export const pinta = (el, h) => { el.innerHTML = junta(h); };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const TRACO = '–';
const NI = new Intl.NumberFormat('pt-BR');
export const n = (v) => v == null || Number.isNaN(v) ? TRACO : NI.format(Math.round(v));
export const pct = (a, b) => (b ? (a / b) * 100 : null);
export const pt = (v) => v == null ? TRACO : `${NI.format(v > 0 && v < 10 ? Math.round(v * 10) / 10 : Math.round(v))}%`;
export const brl = (v) => v == null ? TRACO : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 1000 ? 0 : 2 }).format(v);
// Valor de uma venda: mostra os centavos quando tem.
export const reais = (v) => v == null ? TRACO : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 }).format(v);
export const plural = (q, um, varios) => `${n(q)} ${q === 1 ? um : varios}`;
export const mediana = (l) => { const a = l.filter((x) => x != null && x >= 0).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
export function dur(min) {
  if (min == null) return TRACO;
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} s`;
  if (min < 60) return `${Math.round(min)} min`;
  if (min < 1440) { const h = Math.floor(min / 60), m = Math.round(min % 60); return m && h < 10 ? `${h} h ${m} min` : `${h} h`; }
  return plural(Math.round(min / 1440), 'dia', 'dias');
}

// Datas sempre no horário de Brasília, em qualquer computador.
const FUSO = 'America/Sao_Paulo';
const fD = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' });
const fDA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric' });
const fH = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
const fISO = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dia = (t) => (t ? fISO.format(new Date(t)) : null);
export const hoje = () => dia(Date.now());
export const somaDias = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10);
export const difDias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
export const dm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export const semana = (d) => new Date(d + 'T12:00:00Z').getUTCDay();
export const hora = (t) => fH.format(new Date(t)).replace(':', 'h');
export const quando = (t) => (t ? `${fD.format(new Date(t))} · ${hora(t)}` : TRACO);
export const data = (t) => (t ? fDA.format(new Date(t)) : TRACO);
export const horaNum = (t) => Number(fH.format(new Date(t)).slice(0, 2));
export function faz(t) {
  if (!t) return TRACO;
  const m = (Date.now() - new Date(t)) / 6e4;
  if (m < 0) return quando(t);
  if (m < 1) return 'agora';
  if (m < 60) return `${Math.floor(m)} min`;
  if (m < 1440) return `${Math.floor(m / 60)} h`;
  return plural(Math.floor(m / 1440), 'dia', 'dias');
}

export const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const maiuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const conta = (l, f) => { const m = new Map(); for (const x of l) for (const k of [f(x)].flat()) if (k != null) m.set(k, (m.get(k) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
export const agrupa = (l, f) => { const m = new Map(); for (const x of l) { const k = f(x); if (k == null) continue; m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return m; };
export const link = (u) => { if (!u) return null; try { const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : null; } catch { return null; } };

export function csv(nome, colunas, linhas) {
  const cel = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const t = '﻿' + [colunas.map((c) => cel(c[0])).join(';'), ...linhas.map((l) => colunas.map((c) => cel(c[1](l))).join(';'))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nome}-${hoje()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}
let relogio;
// bt (opcional): um botão no aviso, como o Desfazer. Com botão, o aviso fica mais tempo.
// Com a ficha aberta, o resto da página não aceita clique: o aviso entra na ficha e sobe por cima (popover).
let caixa = null;
function poe(a) { if (!a.showPopover) return; if (a.matches(':popover-open')) a.hidePopover(); const casa = [...document.querySelectorAll('dialog[open]')].filter((d) => d.matches(':modal')).pop() || document.body; if (a.parentNode !== casa) casa.append(a); a.showPopover(); }
export function avisar(t, bt) { const a = (caixa ||= $('#aviso')), mau = /^(Não|Sem|Escolha|Falt)/.test(t), i = bruto(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${mau ? 'M12 7v6M12 16.500v.1' : 'm7.500 12.500 3 3 6-6.500'}"/></svg>`); a.dataset.tom = mau ? 'ruim' : 'bom'; pinta(a, bt ? html`${i}<span>${t}</span><button type="button" data-acao="${bt.acao}" data-id="${bt.id}">${bt.t}</button>` : html`${i}<span>${t}</span>`); a.hidden = false; poe(a); clearTimeout(relogio); relogio = setTimeout(() => { a.hidden = true; if (a.matches?.(':popover-open')) a.hidePopover(); }, bt ? 10e3 : 3500); }
// A ficha redesenha tudo por dentro: devolve o aviso que estava aberto nela.
export function reporAviso() { if (caixa && !caixa.hidden && !caixa.isConnected) poe(caixa); }
