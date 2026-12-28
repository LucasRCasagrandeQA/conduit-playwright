# Desenho da suíte

**Objetivo:** mostrar, em portfólio, automação de uma aplicação web moderna, com interface em Angular e API separada.

**Alvo:** a [demo pública do Conduit](https://demo.realworld.show) e a API dela, `https://api.realworld.show/api`.

## Regras

- Cada teste cria a própria conta e os próprios dados.
- Os testes usam os autores que já vêm na demo só para ler, seguir, favoritar e comentar dentro da base isolada do teste.
- Só entra como defeito o que foi reproduzido por um teste.
- Falhas da API são simuladas no navegador.
- A suíte completa roda no Chromium. No Firefox e no WebKit roda só o fluxo principal.
- Fora do escopo: carga e invasão.

## Caminhos avaliados

| Caminho | Decisão |
|---|---|
| Repositório próprio, contra a demo oficial | **Escolhido**: quem visita reconhece o sistema e pode rodar sem instalar nada |
| Conduit rodando localmente | Permite paralelismo, porém exige manter servidor e banco |
| Conduit de um curso de Playwright | O projeto pareceria exercício de aula |

O RealWorld publica uma [suíte Playwright oficial](https://github.com/realworld-apps/realworld/tree/main/specs/e2e), feita para validar implementações do Conduit. Esta foi escrita do zero, com outro objetivo: avaliar a demo e dar um parecer.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/api-client.ts` | Preparo e consulta de dados pela API |
| `src/data.ts` | Contas e artigos de teste |
| `src/fixtures.ts` | Conta, artigo, sessão e páginas prontas para o teste |
| `src/pages` | Page Objects |
| `tests/ui`, `tests/api`, `tests/security`, `tests/mobile` | Testes, um projeto do Playwright para cada pasta |
| `tests/browsers` | Fluxo principal, nos projetos `firefox` e `webkit` |
