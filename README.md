# Testes automatizados do Conduit (RealWorld)

[![Testes](https://github.com/LucasRCasagrandeQA/conduit-playwright/actions/workflows/tests.yml/badge.svg)](https://github.com/LucasRCasagrandeQA/conduit-playwright/actions/workflows/tests.yml)

Suíte de interface e de API com **Playwright** e **TypeScript** para a [demo pública do Conduit](https://demo.realworld.show), a rede de artigos do projeto de código aberto [RealWorld](https://github.com/realworld-apps/realworld). Cobre conta, artigos, comentários, favoritos, seguidores, falhas simuladas da API, acessibilidade e segurança, no computador e no celular.

**[Leia o parecer de testes](docs/parecer-de-testes.md)**: conclusão, 35 defeitos com gravidade e correção sugerida, e a lista dos 208 testes.

## Cobertura

| Área | Casos | Arquivo |
|---|---|---|
| Conta: cadastro, login, saída e configurações | CON01 a CON14 | [account.spec.ts](tests/ui/account.spec.ts) |
| Artigos: publicação, edição, exclusão e Markdown | ART01 a ART10 | [articles.spec.ts](tests/ui/articles.spec.ts) |
| Página inicial: lista, tags, páginas e feed pessoal | INI01 a INI08 | [feed.spec.ts](tests/ui/feed.spec.ts) |
| Comentários, favoritos, seguidores e perfil | SOC01 a SOC10 | [social.spec.ts](tests/ui/social.spec.ts) |
| Falhas simuladas: API lenta, fora do ar ou com erro | FAL01 a FAL09 | [failures.spec.ts](tests/ui/failures.spec.ts) |
| API: conta e perfil | API01 a API11, API33 a API36 | [account.spec.ts](tests/api/account.spec.ts) |
| API: artigos, filtros e paginação | API12 a API24, API37 a API42 | [articles.spec.ts](tests/api/articles.spec.ts) |
| API: comentários, favoritos e seguidores | API25 a API32, API43 a API46 | [social.spec.ts](tests/api/social.spec.ts) |
| Segurança: controle de acesso e sessão | SEG01 a SEG07, SEG16 a SEG22 | [access.spec.ts](tests/security/access.spec.ts) |
| Segurança: conteúdo digitado | SEG08 a SEG11, SEG23 a SEG26 | [content.spec.ts](tests/security/content.spec.ts) |
| Segurança: servidor | SEG12 a SEG15, SEG27 a SEG30 | [server.spec.ts](tests/security/server.spec.ts) |
| Celular: largura das telas e fluxo principal | MOB01 a MOB03 | [mobile.spec.ts](tests/mobile/mobile.spec.ts) |
| Acessibilidade: regras WCAG e uso pelo teclado | ACE01 a ACE03 | [accessibility.spec.ts](tests/ui/accessibility.spec.ts) |
| Firefox e WebKit, o motor do Safari: fluxo principal | NAV01, NAV02 | [main-flow.spec.ts](tests/browsers/main-flow.spec.ts) |
| Defeitos conhecidos | D01 a D35 | [interface](tests/ui/known-defects.spec.ts), [API](tests/api/known-defects.spec.ts), [segurança](tests/security/known-defects.spec.ts), [acessibilidade](tests/ui/accessibility.spec.ts) e [celular](tests/mobile/mobile.spec.ts) |

Alguns casos rodam com mais de um dado, por isso há mais testes do que números.

## Como rodar

Requer Node 20 ou mais novo.

```bash
npm ci
npx playwright install chromium firefox webkit
npm test
```

| Comando | O que faz |
|---|---|
| `npm run test:ui` | só os testes de interface |
| `npm run test:api` | só os testes de API |
| `npm run test:security` | só os testes de segurança |
| `npm run test:mobile` | só os testes no perfil de celular |
| `npm run test:browsers` | só o fluxo principal, no Firefox e no WebKit |
| `npm run report` | abre o relatório HTML da última execução |
| `npm run typecheck` | confere os tipos |

No GitHub Actions a suíte roda a cada push, e o relatório HTML fica anexado à execução.

## Decisões técnicas

- **Base isolada por conta:** a demo cria uma base nova a cada cadastro. Cada teste cadastra a própria conta e não vê os dados dos outros, então não há limpeza.
- **Duas contas na mesma base:** cadastrar a segunda conta com o token da primeira põe as duas na mesma base. É assim que a suíte testa seguir, feed e acesso ao que é de outra pessoa.
- **Um worker só:** dois cadastros no mesmo segundo recebem o mesmo token (defeito D21). Em paralelo, um teste usaria a conta do outro.
- **Até duas novas tentativas:** pelo mesmo defeito, outro visitante da demo pode tomar a sessão de um teste. É raro, e a nova tentativa começa com outra conta.
- **Preparo pela API:** o que não é o alvo do teste é criado pela API, e a sessão entra direto no navegador. Só os testes de login passam pela tela de login.
- **Tela e API conferidas juntas:** depois de publicar, editar ou apagar pela tela, os testes principais confirmam o resultado na API.
- **Falhas simuladas:** a resposta da API é trocada no navegador com `page.route()`. A demo não recebe erro nem carga.
- **Sem espera fixa na tela:** os testes esperam o elemento ou a resposta. Só o cliente de API faz uma pausa, quando a demo responde 429 (excesso de chamadas).
- **Acessibilidade automática:** o axe confere as regras WCAG 2.1 A e AA em cada tela. As regras que já falham têm teste próprio de defeito, então uma falha nova aparece.
- **Defeitos conhecidos:** o teste descreve o comportamento correto e usa `test.fail()` só na verificação final. A suíte continua verde e avisa quando o defeito for corrigido.
- **Diagnóstico:** trace e captura de tela são guardados quando um teste falha.

O escopo e os caminhos avaliados estão no [desenho da suíte](docs/desenho.md).
