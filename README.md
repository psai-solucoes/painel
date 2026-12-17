# Painel PSAI

Painel interno dos sócios, só de leitura: início com o que precisa de atenção, formulários, canais, CRM de leads, agendamentos, visão gerencial das campanhas, mapa da operação (Workflows), automações e links.

- Página estática, sem etapa de montagem: o que está na branch `main` é o que vai ao ar.
- A entrada é conferida pelo Supabase. Sem entrar, o banco não devolve nenhum dado.
- A chave em `js/api.js` é a chave pública do projeto, feita para ficar no navegador. Senhas e chaves de serviço nunca entram aqui.
- Para ver no computador: `python3 -m http.server` nesta pasta.

## Onde fica cada coisa

| Arquivo | O que faz |
| --- | --- |
| `js/api.js` | entrada, sessão e leitura das tabelas |
| `js/dados.js` | carrega e prepara os dados |
| `js/contas.js` | contas de conversão, evasão e custo |
| `js/filtros.js` | períodos, filtros e endereço da tela |
| `js/telas/workflows.js` e `css/workflows.css` | desenham o mapa da operação. Os textos, as posições e os números do mapa ficam no banco e só chegam depois da entrada: **nunca** coloque texto do mapa aqui, este repositório é público. Os números mudam por aviso do banco (`ouvir`, em `js/api.js`) |
| `js/telas/` | uma tela por arquivo. Cada uma mostra o essencial e guarda o resto em "Ver mais detalhes" |
