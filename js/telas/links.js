// Links: todo endereço da PSAI num lugar só, pronto para copiar. A lista mora no banco; aqui não fica nenhum link.
import { D } from '../dados.js';
import { html, agrupa, plural, csv } from '../util.js';
import { cabeca, cartao, elos, vazio } from '../pecas.js';

export const semPeriodo = true, semTestes = true, semLeads = true;
export const facetas = [{ k: 'grupo', t: 'Grupo', v: (x) => x.grupo }, { k: 'uso', t: 'Uso', v: (x) => (x.interno ? 'Só a equipe' : 'Pode mandar para fora'), ordem: ['Pode mandar para fora', 'Só a equipe'] }];
export const busca = 'Buscar link';
export const topo = () => cabeca('Links', 'Todos os endereços da PSAI. Clique em Copiar e cole onde precisar.');
export const base = () => D.links;
const NOTAS = { 'Antes de contratar, por lugar': 'O formulário é o mesmo em todos. Use o link do lugar onde vai colar: é assim que a tela Canais sabe de onde a pessoa veio.', Ferramentas: 'Só para os sócios. A maioria pede usuário e senha.' };
export function corpo(l) {
  if (!l.length) return html`<section class="card">${vazio(D.links.length ? 'Nenhum link com esses filtros.' : 'Nenhum link cadastrado.')}</section>`;
  // Duas pilhas de altura parecida, na ordem de leitura: a primeira enche até a metade.
  const gs = [...agrupa(l, (x) => x.grupo)], peso = ([, x]) => x.length + 1.5, meio = gs.reduce((a, g) => a + peso(g), 0) / 2, pilhas = [[], []]; let soma = 0;
  for (const g of gs) { pilhas[soma && soma + peso(g) / 2 > meio ? 1 : 0].push(g); soma += peso(g); }
  return html`<div class="colunas">${pilhas.filter((p) => p.length).map((p) => html`<div>${p.map(([g, x]) => cartao(g, elos(x), { sub: plural(x.length, 'link', 'links'), nota: NOTAS[g] }))}</div>`)}</div>`;
}
export const planilha = (l) => csv('psai-links', [['Grupo', (x) => x.grupo], ['Nome', (x) => x.nome], ['Link', (x) => x.url], ['Observação', (x) => x.nota]], l);
