# Galtherdara · Atlas da Plano Logos

Protótipo de um site para a guilda **Plano Logos**: o mapa de Galtherdara com zoom, os lugares com os textos da [wiki da guilda no Kanka](https://app.kanka.io/w/plano-logos), e um espaço onde cada personagem guarda anotações (com imagens) e desenha o caminho que percorreu. Tudo o que se anota aparece na hora para todos.

**É um protótipo**, feito para mostrar a ideia. Quem assumir o projeto pode partir daqui ou recomeçar.

## Como usar

- Arraste e dê zoom (roda do mouse ou pinça).
- Toque num losango dourado para ler sobre o lugar.
- Escolha **quem é você** no topo, e use **＋ Nota** e **✎ Trilha**.
- **Camadas** (no topo) mostra ou esconde lugares, anotações e trilhas; a aba **Personagens** abre o diário de cada um.
- A aba **Mundo** reúne organizações, história, conhecimento e raças da wiki.

Os personagens Liora Vennt, Brana Forjafunda e Tico Pé-Ligeiro são **exemplos fictícios** para a demonstração.

## Documentação

| Arquivo | O que tem |
|---|---|
| [docs/02-ARQUITETURA.md](docs/02-ARQUITETURA.md) | Tecnologia e organização do código |
| [docs/03-ARTE-IA.md](docs/03-ARTE-IA.md) | Como ampliar e detalhar a arte com IA |
| [docs/04-DADOS.md](docs/04-DADOS.md) | Formato dos arquivos de lugares |
| [docs/05-SUPABASE.md](docs/05-SUPABASE.md) | Banco de dados e segurança |
| [docs/08-MAPA-ATUAL.md](docs/08-MAPA-ATUAL.md) | Sobre a imagem do mapa |
| [docs/09-PROTOTIPO.md](docs/09-PROTOTIPO.md) | O que o protótipo faz e seus limites |
| [docs/10-KANKA.md](docs/10-KANKA.md) | O que veio da wiki do Kanka |

Feito com [Leaflet](https://leafletjs.com) e [Supabase](https://supabase.com). Textos e imagens dos lugares: wiki da guilda Plano Logos.
