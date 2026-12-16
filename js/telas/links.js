// Links: todo endereço da PSAI num lugar só, pronto para copiar. A lista mora no banco; aqui não fica nenhum link.
import { D } from '../dados.js';
import { html, agrupa, plural, csv } from '../util.js';
import { cabeca, cartao, elos, vazio } from '../pecas.js';

export const semPeriodo = true, semTestes = true, semLeads = true;
export const facetas = [{ k: 'grupo', t: 'Grupo', v: (x) => x.grupo }, { k: 'uso', t: 'Uso', v: (x) => (x.interno ? 'Só a equipe' : 'Pode mandar para fora'), ordem: ['Pode mandar para fora', 'Só a equipe'] }];
export const busca = 'Buscar link';
export const topo = () => cabeca('Links', 'Todos os endereços da PSAI. Clique em Copiar e cole onde precisar.');
export const base = () => D.links;
const NOTAS = { 'Antes de contratar, por lugar': 'É o mesmo formulário. Cada link marca de onde a pessoa veio, e é assim que a tela Canais conta certo. Use sempre o do lugar em que vai colar.', Ferramentas: 'Só para os sócios. A maioria pede login.' };
export function corpo(l) {
  if (!l.length) return html`<section class="card">${vazio(D.links.length ? 'Nenhum link com esses filtros.' : 'Nenhum link cadastrado.')}</section>`;
  return html`<div class="colunas">${[...agrupa(l, (x) => x.grupo)].map(([g, x]) => cartao(g, elos(x), { sub: plural(x.length, 'link', 'links'), nota: NOTAS[g] }))}</div>`;
}
export const planilha = (l) => csv('psai-links', [['Grupo', (x) => x.grupo], ['Nome', (x) => x.nome], ['Link', (x) => x.url], ['Observação', (x) => x.nota]], l);
