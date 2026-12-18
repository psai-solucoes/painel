// As contas das campanhas e a régua dos sinais. Os cortes ficam só aqui, para mudar num lugar só.
import { pct, mediana, html, n, TRACO } from './util.js';

// Referências provisórias: a PSAI ainda não tem histórico próprio. Custo não tem corte: compara com o período anterior.
// Frações de 0 a 100. "bom" é dentro da régua; entre bom e limite é atenção; depois do limite é gargalo.
export const REGUA = {
  capa: { bom: 80, limite: 85, base: 30 }, pagina: { bom: 20, limite: 35, base: 10 }, conclusao: { bom: 50, limite: 30, base: 10 },
  perfil: { bom: 50, limite: 30, base: 10 }, comparecimento: { bom: 70, limite: 50, base: 4 }, contato: { bom: 15, limite: 60, base: 3 }, custo: { bom: 5, limite: 20 },
};
// Devolve o tom e o quanto passou do corte (para achar o pior).
export function julga(v, r, base, maiorMelhor) {
  if (v == null || (r.base && base < r.base)) return { tom: 'neutro', grav: 0 };
  const bom = maiorMelhor ? v >= r.bom : v <= r.bom, ruim = maiorMelhor ? v < r.limite : v > r.limite;
  return { tom: bom ? 'bom' : ruim ? 'ruim' : 'alerta', grav: ruim ? Math.abs(v - r.limite) / (maiorMelhor ? r.limite : 100 - r.limite || 1) : 0 };
}

export const ehLead = (x) => 'codigo_lead' in x;
export function soma(xs, inv) {
  const l = xs.filter(ehLead), f = xs.filter((x) => !ehLead(x)), c = (g) => l.filter(g).length, s = (k) => inv.reduce((a, i) => a + (i[k] || 0), 0);
  const r = { gasto: s('valor_brl'), imp: s('impressoes'), alc: s('alcance'), cli: inv.reduce((a, i) => a + (i.cliques_link ?? i.cliques ?? 0), 0), v3: s('video_3s'), visitas: f.length, comecou: f.filter((x) => x.comecou).length, leads: l.length, parcial: c((x) => x.parcial), qual: c((x) => x.qualificado), quente: c((x) => x.faixa === 'quente'), falou: c((x) => x.nivel >= 2), diag: c((x) => x.nivel >= 3), feitos: c((x) => x.nivel >= 4), faltou: c((x) => x.faltas > 0 || x.reunioes.some((y) => y.sit === 'faltou')), proposta: c((x) => x.nivel >= 5), venda: c((x) => x.nivel >= 6), perdido: c((x) => x.perdido) };
  r.completo = r.leads - r.parcial;
  // O gasto só comprou quem veio de anúncio: lead orgânico não entra na divisão, senão o custo parece menor.
  const g = r.gasto, q = (h) => c((x) => x.pago && h(x)), d = (v) => (g && v ? g / v : null); r.pagos = q(() => true); r.diagPagos = q((x) => x.nivel >= 3);
  return Object.assign(r, { cpl: d(r.pagos), cpp: d(q((x) => !x.parcial)), cpq: d(q((x) => x.qualificado)), cpd: d(r.diagPagos), cpf: d(q((x) => x.nivel >= 4)), cpv: d(q((x) => x.nivel >= 6)), cpc: d(r.cli), cpm: g && r.imp ? (g / r.imp) * 1000 : null, contato: mediana(l.map((x) => x.t.min_uteis_ate_1o_contato)), comContato: c((x) => x.t.min_uteis_ate_1o_contato != null) });
}
// Página a página: quantos chegaram e quantos pararam nela. Quem é de fora do perfil sai por regra, não por desistência.
export function evasao(fichas, form) {
  // Só entram as visitas com as telas na mesma ordem da versão atual (em 18/12 o contato passou para a 1ª tela do anti-curioso).
  const telas = form?.ver?.telas || [], ordem = (v) => v?.telas?.map((t) => t.nome).join('|'), atual = ordem(form?.ver);
  const anda = fichas.filter((x) => x.sit !== 'agora' && (!x.ver || ordem(x.ver) === atual));
  return telas.map((t, i) => { const ch = anda.filter((x) => x.nivel >= i), p = ch.filter((x) => x.nivel === i && !['concluiu', 'fora'].includes(x.sit)).length; return { i, titulo: t.titulo, capa: i === 0 && !!form.temCapa, chegaram: ch.length, pararam: p, queda: pct(p, ch.length) }; });
}
export const fatos = (l) => html`<dl class="fatos">${l.filter(Boolean).map(([k, v, d]) => html`<div><dt>${k}</dt><dd>${typeof v === 'number' ? n(v) : v ?? TRACO}</dd>${d || ''}</div>`)}</dl>`;
