# Parecer de testes: Conduit (RealWorld)

**Data da execução:** 28 de dezembro de 2026
**Responsável:** Lucas Ricardo Casagrande, Analista de Qualidade
**Alvo:** [demo.realworld.show](https://demo.realworld.show) (interface em Angular) e `api.realworld.show`
**Ferramenta:** Playwright com TypeScript, no Chromium

## Conclusão

As funções principais funcionam: conta, artigos, comentários, favoritos, seguidores e feed passaram na tela e na API. O controle de acesso recusou todas as tentativas de alterar conteúdo de outra pessoa, e o HTML digitado não executou script. O Conduit é um projeto de demonstração. Se fosse um produto real, porém, **eu não recomendaria a publicação** antes de corrigir os defeitos de gravidade alta: duas contas criadas no mesmo segundo recebem o mesmo token, a edição da conta aceita o nome e o e-mail de outra pessoa, e salvar um artigo com título vazio o torna inacessível.

| Resultado | Testes |
|---|---|
| Comportamento correto | 110 |
| Apontam defeito | 24 |
| **Total** | **134** |

Os 24 testes que apontam defeito correspondem a 21 defeitos, porque D03, D08 e D19 têm dois testes cada. Na suíte eles contam como falha esperada: ela fica verde e avisa quando o problema for corrigido.

## Defeitos

| Nº | Defeito | Gravidade | Correção sugerida |
|---|---|---|---|
| D01 | A edição da conta aceita o nome de usuário de outra pessoa | Alta | Aplicar na edição a mesma regra do cadastro |
| D02 | A edição da conta aceita o e-mail de outra pessoa | Alta | Aplicar na edição a mesma regra do cadastro |
| D03 | Salvar um artigo com título vazio o deixa sem endereço: ele não abre, não edita e não apaga mais | Alta | Recusar título vazio também na edição |
| D21 | Contas criadas no mesmo segundo, a partir do mesmo IP, recebem o mesmo token, e uma passa a agir como a outra | Alta | Gerar o token com valor aleatório seguro |
| D04 | A API cria artigo com título só de espaços, também sem endereço | Média | Remover os espaços antes de validar |
| D07 | O mesmo e-mail em maiúsculas cria outra conta | Média | Normalizar o e-mail no cadastro e no login |
| D10 | Do perfil de outra pessoa, o link do próprio perfil muda o endereço, mas mantém o perfil anterior na tela | Média | Recarregar os dados quando o endereço mudar |
| D11 | Artigo inexistente mostra página em branco | Média | Exibir o erro que a API devolve |
| D12 | Perfil inexistente mostra página em branco | Média | Exibir o erro que a API devolve |
| D15 | Quando a API falha, a lista mostra "Loading articles..." para sempre | Média | Tratar o erro e oferecer nova tentativa |
| D16 | O comentário não pode ser apagado pelo teclado nem por leitor de tela | Média | Trocar o ícone por um botão com nome |
| D17 | A API aceita senha de um caractere | Média | Definir tamanho mínimo |
| D19 | Faltam os cabeçalhos `Strict-Transport-Security` e `Content-Security-Policy` | Média | Enviar os dois cabeçalhos |
| D20 | O site pode ser aberto dentro de outro, o que permite roubo de cliques | Média | Enviar `frame-ancestors` ou `X-Frame-Options` |
| D05 | O cadastro aceita nome só com espaços | Baixa | Remover os espaços antes de validar |
| D06 | O comentário só com espaços é publicado | Baixa | Remover os espaços antes de validar |
| D08 | A lista aceita limite e posição negativos e deixa artigos de fora | Baixa | Responder 422 |
| D09 | A API grava tag repetida e tag vazia | Baixa | Descartar as duas |
| D13 | Endereço desconhecido mostra página em branco | Baixa | Criar a página de "não encontrado" |
| D14 | Quem já entrou e abre `/login` vê página em branco | Baixa | Levar para a página inicial |
| D18 | A API libera qualquer origem e ainda permite credenciais | Baixa | Liberar só a origem do site |

A gravidade é a minha avaliação para o caso de um produto real. O D18 é baixo porque a sessão usa token no cabeçalho, e não cookie.

## Segurança: o que está correto

O site e a API levam para HTTPS. As dez operações testadas sem login responderam 401, e uma conta não alterou nem apagou o artigo e o comentário de outra. Entrar de novo invalida o token anterior, e sair apaga o token do navegador. Senha errada e e-mail desconhecido dão a mesma resposta, o que não revela quem tem conta. A senha não volta em nenhuma resposta da conta.

## Todos os testes executados

### API: conta

| Nº | Cenário | Resultado |
|---|---|---|
| API01 | Cadastra e consulta a própria conta | Correto |
| API02 | Recusa cadastro sem username | Correto |
| API02 | Recusa cadastro sem email | Correto |
| API02 | Recusa cadastro sem password | Correto |
| API03 | Recusa cadastro com e-mail mal formado | Correto |
| API04 | Recusa cadastro com username de outra conta | Correto |
| API04 | Recusa cadastro com email de outra conta | Correto |
| API05 | Entra com e-mail e senha corretos | Correto |
| API06 | Senha errada e e-mail desconhecido dão a mesma resposta | Correto |
| API07 | Altera os dados da conta e mantém o que não foi enviado | Correto |
| API08 | Recusa trocar o e-mail por um mal formado | Correto |
| API09 | Depois da troca de senha só a nova entra | Correto |
| API10 | Consulta o perfil público sem login | Correto |
| API11 | Perfil inexistente responde 404 | Correto |

### API: artigos

| Nº | Cenário | Resultado |
|---|---|---|
| API12 | Cria e consulta um artigo | Correto |
| API13 | Recusa artigo sem title | Correto |
| API13 | Recusa artigo sem description | Correto |
| API13 | Recusa artigo sem body | Correto |
| API14 | Recusa título longo demais | Correto |
| API15 | Títulos iguais recebem endereços diferentes | Correto |
| API16 | Alterar o título troca o endereço do artigo | Correto |
| API17 | Retira todas as tags do artigo | Correto |
| API18 | Apaga um artigo | Correto |
| API19 | Filtra por autor e por tag | Correto |
| API20 | Filtro sem resultado devolve lista vazia | Correto |
| API21 | As páginas não repetem artigos e somam o total | Correto |
| API22 | Recusa limite que não é número | Correto |
| API23 | A lista não traz o texto completo | Correto |
| API24 | A tag do artigo novo entra na lista de tags | Correto |

### API: comentários, favoritos e seguidores

| Nº | Cenário | Resultado |
|---|---|---|
| API25 | Comenta, e o visitante lê o comentário | Correto |
| API26 | Apagar um comentário mantém os outros | Correto |
| API27 | Recusa comentário vazio | Correto |
| API27 | Recusa comentário com mais de 3000 letras | Correto |
| API28 | Comentário só é apagado pelo artigo a que pertence | Correto |
| API29 | Favoritar duas vezes conta uma só | Correto |
| API30 | Filtra os artigos favoritos de uma pessoa | Correto |
| API31 | O feed traz só os artigos de quem a conta segue | Correto |
| API32 | Seguir ou favoritar o que não existe responde 404 | Correto |

### Conta

| Nº | Cenário | Resultado |
|---|---|---|
| CON01 | Cadastra uma conta e já entra nela | Correto |
| CON02 | Recusa cadastro com nome já usado | Correto |
| CON03 | E-mail mal formado não sai do navegador | Correto |
| CON04 | O botão de cadastro só libera com tudo preenchido | Correto |
| CON05 | Entra com e-mail e senha corretos | Correto |
| CON06 | Recusa senha incorreta | Correto |
| CON07 | A sessão continua depois de recarregar | Correto |
| CON08 | Sai da conta | Correto |
| CON09 | Altera a biografia, e o perfil e a API mostram a nova | Correto |
| CON10 | Troca a senha e entra com a nova | Correto |

### Artigos

| Nº | Cenário | Resultado |
|---|---|---|
| ART01 | Publica um artigo e confere na API | Correto |
| ART02 | Mostra o erro e mantém o texto quando falta o título | Correto |
| ART03 | Edita o próprio artigo | Correto |
| ART04 | Apaga o próprio artigo | Correto |
| ART05 | O editor não repete tag e permite retirar | Correto |
| ART06 | O texto em Markdown vira página formatada | Correto |
| ART07 | Artigo de outra pessoa não mostra editar nem apagar | Correto |

### Falhas da API simuladas

| Nº | Cenário | Resultado |
|---|---|---|
| FAL01 | Avisa que está carregando enquanto a API demora | Correto |
| FAL02 | Sem conexão, o login avisa e deixa tentar de novo | Correto |
| FAL03 | Erro 500 ao publicar não perde o texto | Correto |
| FAL04 | Com a API fora do ar a sessão é mantida e volta sozinha | Correto |
| FAL05 | Sessão vencida no meio do uso sai da conta | Correto |
| FAL06 | Clicar duas vezes em publicar cria um artigo só | Correto |

### Página inicial

| Nº | Cenário | Resultado |
|---|---|---|
| INI01 | O visitante vê os artigos e abre um deles | Correto |
| INI02 | Filtra por uma tag popular e volta para todos | Correto |
| INI03 | Divide a lista em páginas de 10 artigos | Correto |
| INI04 | O feed pessoal começa vazio e mostra quem a conta segue | Correto |
| INI05 | Favorita e desfavorita na lista | Correto |

### Comentários, favoritos e perfis

| Nº | Cenário | Resultado |
|---|---|---|
| SOC01 | Publica e apaga um comentário | Correto |
| SOC02 | Avisa quando o comentário está vazio | Correto |
| SOC03 | Só o autor vê a opção de apagar o comentário | Correto |
| SOC04 | O visitante lê os comentários e recebe convite para entrar | Correto |
| SOC05 | Favorita um artigo, que passa a aparecer no perfil | Correto |
| SOC06 | Segue e deixa de seguir pelo artigo | Correto |
| SOC07 | O próprio perfil mostra os artigos e o atalho de configurações | Correto |
| SOC08 | Visitante que tenta favoritar ou seguir vai para cadastro ou login | Correto |

### Segurança: controle de acesso

| Nº | Cenário | Resultado |
|---|---|---|
| SEG01 | GET /user exige login | Correto |
| SEG01 | PUT /user exige login | Correto |
| SEG01 | GET /articles/feed exige login | Correto |
| SEG01 | POST /articles exige login | Correto |
| SEG01 | PUT /articles/how-to-learn-javascript-efficiently exige login | Correto |
| SEG01 | DELETE /articles/how-to-learn-javascript-efficiently exige login | Correto |
| SEG01 | POST /articles/how-to-learn-javascript-efficiently/favorite exige login | Correto |
| SEG01 | POST /articles/how-to-learn-javascript-efficiently/comments exige login | Correto |
| SEG01 | DELETE /articles/how-to-learn-javascript-efficiently/comments/1 exige login | Correto |
| SEG01 | POST /profiles/johndoe/follow exige login | Correto |
| SEG02 | Recusa token inventado | Correto |
| SEG03 | Uma conta não altera nem apaga o que é de outra | Correto |
| SEG04 | O editor do artigo de outra pessoa volta para o início | Correto |
| SEG05 | Visitante que abre /settings vai para o login | Correto |
| SEG05 | Visitante que abre /editor vai para o login | Correto |
| SEG05 | Visitante que abre /editor/how-to-learn-javascript-efficiently vai para o login | Correto |
| SEG05 | Visitante que abre /?feed=following vai para o login | Correto |
| SEG06 | Entrar de novo invalida o token anterior | Correto |
| SEG07 | Sair apaga o token do navegador | Correto |

### Segurança: conteúdo digitado

| Nº | Cenário | Resultado |
|---|---|---|
| SEG08 | HTML no texto do artigo não executa script | Correto |
| SEG09 | Link javascript: no artigo é neutralizado | Correto |
| SEG10 | HTML no título, na tag e no comentário aparece como texto | Correto |
| SEG11 | HTML na biografia aparece como texto | Correto |

### Segurança: servidor

| Nº | Cenário | Resultado |
|---|---|---|
| SEG12 | https://demo.realworld.show/ força HTTPS | Correto |
| SEG12 | https://api.realworld.show/api/tags força HTTPS | Correto |
| SEG13 | O site impede que o navegador adivinhe o tipo do arquivo | Correto |
| SEG14 | A senha não volta em nenhuma resposta da conta | Correto |
| SEG15 | Corpo inválido responde 422 sem expor detalhes internos | Correto |

### Celular

| Nº | Cenário | Resultado |
|---|---|---|
| MOB01 | / cabe na largura da tela | Correto |
| MOB01 | /login cabe na largura da tela | Correto |
| MOB01 | /register cabe na largura da tela | Correto |
| MOB01 | /article/how-to-learn-javascript-efficiently cabe na largura da tela | Correto |
| MOB01 | /profile/johndoe cabe na largura da tela | Correto |
| MOB02 | /editor cabe na largura da tela | Correto |
| MOB02 | /settings cabe na largura da tela | Correto |
| MOB03 | Do login ao comentário no próprio artigo | Correto |

### Defeitos conhecidos

| Nº | Comportamento correto | O que acontece |
|---|---|---|
| D01 | A edição da conta recusa username de outra pessoa | O cadastro recusa a repetição, mas a edição aceita |
| D02 | A edição da conta recusa email de outra pessoa | O cadastro recusa a repetição, mas a edição aceita |
| D03 | A edição recusa título vazio | O artigo fica sem endereço: não abre, não edita e não apaga mais |
| D03 | Quem salva um artigo com título vazio recebe aviso | O artigo é salvo, some da tela e não abre mais |
| D04 | O cadastro de artigo recusa título só com espaços | O artigo é criado sem endereço |
| D05 | O cadastro recusa nome só com espaços | A conta é criada com nome em branco |
| D06 | Recusa comentário só com espaços | O comentário em branco é publicado |
| D07 | O mesmo e-mail em maiúsculas não cria outra conta | O e-mail em maiúsculas é tratado como outro |
| D08 | A lista recusa limit=-1 | A API responde 200 e deixa artigos de fora |
| D08 | A lista recusa offset=-1 | A API responde 200 e deixa artigos de fora |
| D09 | Tags repetidas ou vazias são descartadas | A API grava a tag repetida e a vazia |
| D10 | Do perfil de outra pessoa, o menu leva ao próprio perfil | O endereço muda, mas a tela continua com o perfil anterior |
| D11 | /article/nao-existe avisa que não foi encontrado | A API responde 404 com o motivo, mas a página fica em branco |
| D12 | /profile/nao-existe avisa que não foi encontrado | A API responde 404 com o motivo, mas a página fica em branco |
| D13 | Endereço desconhecido mostra uma página | A página fica em branco, só com menu e rodapé |
| D14 | Quem já entrou e abre /login vai para a página inicial | A página fica em branco, só com menu e rodapé |
| D15 | A lista avisa quando a API falha | A tela mostra "Loading articles..." para sempre |
| D16 | O comentário pode ser apagado pelo teclado | A lixeira é só um ícone com clique: não recebe foco nem tem nome para leitor de tela |
| D17 | O cadastro recusa senha de um caractere | A conta é criada com a senha "a" |
| D18 | A API libera só a origem do próprio site | A API repete qualquer origem e ainda permite credenciais |
| D19 | O site envia o cabeçalho content-security-policy | O cabeçalho não é enviado |
| D19 | O site envia o cabeçalho strict-transport-security | O cabeçalho não é enviado |
| D20 | O site não pode ser aberto dentro de outro | Sem X-Frame-Options nem frame-ancestors, outro site pode cobrir os botões e roubar cliques |
| D21 | Contas criadas no mesmo segundo recebem tokens diferentes | As duas contas recebem o mesmo token, e uma passa a agir como a outra |

## Limites desta avaliação

- **Segurança sem invasão:** os testes usam só contas criadas por eles mesmos. Não houve injeção de SQL, força bruta nem varredura. Este parecer não substitui um teste de invasão autorizado.
- **D21 em um só IP:** a repetição do token foi vista com cadastros da mesma máquina. Não foi verificado se acontece entre IPs diferentes.
- **Base isolada:** a demo separa os dados por conta cadastrada. O comportamento com muitas pessoas na mesma base não foi avaliado.
- **Falhas da API:** foram simuladas no navegador, sem afetar o servidor.
- **Não avaliados:** Firefox e Safari, acessibilidade completa, carga e desempenho.
- **Validade:** o resultado vale para o site como estava na data da execução.
