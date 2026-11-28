# 05 · Supabase

Projeto **galtherdara** (plano grátis). Estrutura completa em `tools/supabase/schema.sql`.

| Tabela | O que guarda | Quem escreve |
|---|---|---|
| `galtherdara_kanka` | cópia do conteúdo público da wiki do Kanka | ninguém pelo site (só leitura) |
| `galtherdara_notas` | anotações dos personagens (texto, posição, até 4 imagens) | funções `galtherdara_nota_criar/editar` |
| `galtherdara_trilhas` | trilhas desenhadas | funções `galtherdara_trilha_criar/editar` |

- Visitantes só **leem** as tabelas. Toda escrita passa por funções do banco, que validam tamanho, cor, posição e de onde vêm as imagens.
- Quem cria uma anotação ou trilha recebe um "token" guardado no navegador; só esse token edita ou apaga (o banco guarda apenas o hash).
- Imagens: bucket público `galtherdara`, pasta `notas/`, até 2 MB, só JPEG/WebP/PNG. Visitantes enviam, ninguém apaga pelo site.
- Tempo real (Supabase Realtime) nas tabelas de notas e trilhas.
- Projetos grátis **pausam após 7 dias sem uso**; basta abrir o painel do Supabase e reativar.

Limites do protótipo: não há login, então qualquer pessoa com o link escreve com o nome que quiser. Um site definitivo deveria usar contas (Supabase Auth ou login pelo Discord).
