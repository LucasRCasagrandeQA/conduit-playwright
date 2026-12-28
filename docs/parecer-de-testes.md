# Parecer de testes: Conduit (RealWorld)

**Data da execução:** 28 de dezembro de 2026
**Responsável:** Lucas Ricardo Casagrande, Analista de Qualidade
**Alvo:** [demo.realworld.show](https://demo.realworld.show) (interface em Angular) e `api.realworld.show`
**Ferramenta:** Playwright com TypeScript e axe. Suíte completa no Chromium e fluxo principal no Firefox e no WebKit

## Conclusão

As funções principais funcionam: conta, artigos, comentários, favoritos, seguidores e feed passaram na tela e na API, e o fluxo principal passou também no Firefox e no WebKit. O controle de acesso recusou a troca e a exclusão de artigos de outra pessoa, e o HTML digitado não executou script. O Conduit é um projeto de demonstração. Se fosse um produto real, porém, **eu não recomendaria a publicação** antes de corrigir os defeitos de gravidade alta: duas contas criadas no mesmo segundo recebem o mesmo token, a edição da conta aceita o nome e o e-mail de outra pessoa, a troca de senha e de e-mail não pede a senha atual, e salvar um artigo com título vazio o torna inacessível. A acessibilidade também precisa de correção: contraste, idioma da página e nome das fotos falham em várias telas.

| Resultado | Testes |
|---|---|
| Comportamento correto | 167 |
| Apontam defeito | 41 |
| **Total** | **208** |

Os 41 testes que apontam defeito correspondem a 35 defeitos, porque D03, D08, D19, D22, D30 e D32 têm dois testes cada. Na suíte eles contam como falha esperada: ela fica verde e avisa quando o problema for corrigido.

## Defeitos

| Nº | Defeito | Gravidade | Correção sugerida |
|---|---|---|---|
| D01 | A edição da conta aceita o nome de usuário de outra pessoa | Alta | Aplicar na edição a mesma regra do cadastro |
| D02 | A edição da conta aceita o e-mail de outra pessoa | Alta | Aplicar na edição a mesma regra do cadastro |
| D03 | Salvar um artigo com título vazio o deixa sem endereço: ele não abre, não edita e não apaga mais | Alta | Recusar título vazio também na edição |
| D21 | Contas criadas no mesmo segundo recebem o mesmo token, e uma passa a agir como a outra, inclusive entre visitantes diferentes | Alta | Gerar o token com valor aleatório seguro |
| D32 | A troca de senha e a de e-mail não pedem a senha atual: uma sessão aberta basta para tomar a conta | Alta | Exigir a senha atual nas duas trocas |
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
| D22 | A edição de artigo aceita texto e descrição vazios, que o cadastro recusa | Média | Aplicar na edição a mesma regra do cadastro |
| D23 | No celular, título longo sem espaços não quebra a linha, e a página passa a rolar para o lado | Média | Permitir a quebra com `overflow-wrap` |
| D25 | O cadastro aceita barra no nome, mas o perfil dessa pessoa fica em branco | Média | Recusar os símbolos que o endereço não suporta |
| D27 | Menu, datas e botões têm contraste menor que o mínimo da WCAG | Média | Escurecer os textos |
| D28 | As fotos dos autores e os links em volta delas não têm nome para leitor de tela | Média | Usar o nome do autor como texto alternativo |
| D30 | O cadastro aceita o nome de outra pessoa com espaço no fim ou caractere invisível, o que permite se passar por ela | Média | Normalizar o nome antes de comparar |
| D31 | Sair da conta não invalida o token no servidor | Média | Encerrar a sessão também na API |
| D35 | Perfil ou tag com ponto no nome responde 404 ao abrir pelo endereço ou recarregar | Média | Devolver a página do site em qualquer rota sem arquivo |
| D05 | O cadastro aceita nome só com espaços | Baixa | Remover os espaços antes de validar |
| D06 | O comentário só com espaços é publicado | Baixa | Remover os espaços antes de validar |
| D08 | A lista aceita limite e posição negativos e deixa artigos de fora | Baixa | Responder 422 |
| D09 | A API grava tag repetida e tag vazia | Baixa | Descartar as duas |
| D13 | Endereço desconhecido mostra página em branco | Baixa | Criar a página de "não encontrado" |
| D14 | Quem já entrou e abre `/login` vê página em branco | Baixa | Levar para a página inicial |
| D18 | A API libera qualquer origem e ainda permite credenciais | Baixa | Liberar só a origem do site |
| D24 | Quando a API falha ao apagar o artigo, nada avisa a pessoa | Baixa | Exibir o erro |
| D26 | A página não informa o idioma | Baixa | Incluir `lang` no HTML |
| D29 | A aba do navegador mostra só "Conduit" em todas as telas | Baixa | Usar o título de cada tela |
| D33 | A resposta com os dados da conta não envia `Cache-Control` | Baixa | Enviar `no-store` |
| D34 | A API não envia `X-Content-Type-Options` | Baixa | Enviar `nosniff` |

A gravidade é a minha avaliação para o caso de um produto real. O D18 é baixo porque a sessão usa token no cabeçalho, e não cookie.

## Segurança: o que está correto

O site e a API levam para HTTPS. As dez operações testadas sem login responderam 401, e uma conta não alterou nem apagou o artigo de outra, nem o comentário de outra em artigo alheio. Entrar de novo invalida o token anterior, e sair apaga o token do navegador. Senha errada e e-mail desconhecido dão a mesma resposta, o que não revela quem tem conta. A senha não volta em nenhuma resposta da conta.

Na segunda rodada, de cenários de abuso, também passaram:

- **Dados forjados:** a API ignora autor, data, endereço e contagem de favoritos enviados pela conta.
- **Token:** cortado, sem o prefixo, no endereço ou em cookie, ele é recusado. Adulterado no navegador, é apagado.
- **Conteúdo:** formulário, moldura e estilo dentro do artigo são retirados. Imagem de outro site não recebe o token nem o endereço do artigo.
- **Sessão no mesmo navegador:** depois de sair, voltar não mostra os dados, e quem entra em seguida não vê a conta anterior.
- **Senha:** vai só no corpo do pedido e só para a API. O login recusa valores que não são texto.

## Ponto a confirmar

**O dono do artigo consegue apagar o comentário de outra pessoa pela API, mas a tela não oferece essa opção.** A especificação do RealWorld não diz se isso é moderação permitida. Por isso não conta como defeito e não tem teste na suíte. Quem define o produto precisa decidir: se for permitido, falta o botão na tela; se não for, falta a recusa na API.

## Todos os testes executados

### API: conta

| Nº | Cenário | Resultado |
|---|---|---|
| API02 | Recusa cadastro sem username | Correto |
| API02 | Recusa cadastro sem email | Correto |
| API02 | Recusa cadastro sem password | Correto |
| API03 | Recusa cadastro com e-mail mal formado | Correto |
| API10 | Consulta o perfil público sem login | Correto |
| API11 | Perfil inexistente responde 404 | Correto |
| API36 | Rota desconhecida responde 404 e método não aceito responde 405 | Correto |
| API01 | Cadastra e consulta a própria conta | Correto |
| API04 | Recusa cadastro com username de outra conta | Correto |
| API04 | Recusa cadastro com email de outra conta | Correto |
| API05 | Entra com e-mail e senha corretos | Correto |
| API06 | Senha errada e e-mail desconhecido dão a mesma resposta | Correto |
| API07 | Altera os dados da conta e mantém o que não foi enviado | Correto |
| API08 | Recusa trocar o e-mail por um mal formado | Correto |
| API09 | Depois da troca de senha só a nova entra | Correto |
| API33 | Trocar o nome leva junto o perfil e os artigos | Correto |
| API34 | Recusa username longo demais | Correto |
| API34 | Recusa bio longo demais | Correto |
| API35 | Apagar a biografia deixa o campo sem valor | Correto |

### API: artigos

| Nº | Cenário | Resultado |
|---|---|---|
| API20 | Filtro sem resultado devolve lista vazia | Correto |
| API22 | Recusa limite que não é número | Correto |
| API23 | A lista não traz o texto completo | Correto |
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
| API21 | As páginas não repetem artigos e somam o total | Correto |
| API24 | A tag do artigo novo entra na lista de tags | Correto |
| API37 | Editar só o texto mantém o endereço e a data de criação | Correto |
| API38 | Os artigos mais recentes vêm primeiro | Correto |
| API39 | Aceita título no tamanho máximo | Correto |
| API40 | Combina os filtros de autor e de tag | Correto |
| API41 | Guarda e filtra texto com aspas, acento e símbolos | Correto |
| API42 | Apagar o artigo remove os comentários e o favorito | Correto |

### Acessibilidade

| Nº | Cenário | Resultado |
|---|---|---|
| ACE01 | / não tem falha WCAG além das conhecidas | Correto |
| ACE01 | /login não tem falha WCAG além das conhecidas | Correto |
| ACE01 | /register não tem falha WCAG além das conhecidas | Correto |
| ACE01 | /article/how-to-learn-javascript-efficiently não tem falha WCAG além das conhecidas | Correto |
| ACE01 | /profile/johndoe não tem falha WCAG além das conhecidas | Correto |
| ACE02 | /editor não tem falha WCAG além das conhecidas | Correto |
| ACE02 | /settings não tem falha WCAG além das conhecidas | Correto |
| ACE03 | Entra na conta usando só o teclado | Correto |

### Conta

| Nº | Cenário | Resultado |
|---|---|---|
| CON02 | Recusa cadastro com nome já usado | Correto |
| CON03 | E-mail mal formado não sai do navegador | Correto |
| CON04 | O botão de cadastro só libera com tudo preenchido | Correto |
| CON11 | Alterna entre login e cadastro | Correto |
| CON01 | Cadastra uma conta e já entra nela | Correto |
| CON05 | Entra com e-mail e senha corretos | Correto |
| CON06 | Recusa senha incorreta | Correto |
| CON07 | A sessão continua depois de recarregar | Correto |
| CON08 | Sai da conta | Correto |
| CON09 | Altera a biografia, e o perfil e a API mostram a nova | Correto |
| CON10 | Troca a senha e entra com a nova | Correto |
| CON12 | Entra com a tecla Enter | Correto |
| CON13 | Troca o nome e a foto, e o menu acompanha | Correto |
| CON14 | Mostra o erro quando o novo e-mail é mal formado | Correto |

### Falhas da API simuladas

| Nº | Cenário | Resultado |
|---|---|---|
| FAL01 | Avisa que está carregando enquanto a API demora | Correto |
| FAL09 | Sem a lista de tags, os artigos continuam aparecendo | Correto |
| FAL02 | Sem conexão, o login avisa e deixa tentar de novo | Correto |
| FAL03 | Erro 500 ao publicar não perde o texto | Correto |
| FAL04 | Com a API fora do ar a sessão é mantida e volta sozinha | Correto |
| FAL05 | Sessão vencida no meio do uso sai da conta | Correto |
| FAL06 | Clicar duas vezes em publicar cria um artigo só | Correto |
| FAL07 | Erro ao comentar não perde o texto | Correto |
| FAL08 | Erro ao favoritar não muda a contagem | Correto |

### Página inicial

| Nº | Cenário | Resultado |
|---|---|---|
| INI01 | O visitante vê os artigos e abre um deles | Correto |
| INI02 | Filtra por uma tag popular e volta para todos | Correto |
| INI06 | O nome do autor abre o perfil dele | Correto |
| INI03 | Divide a lista em páginas de 10 artigos | Correto |
| INI04 | O feed pessoal começa vazio e mostra quem a conta segue | Correto |
| INI05 | Favorita e desfavorita na lista | Correto |
| INI07 | Voltar do artigo mantém a página da lista | Correto |
| INI08 | Tag com símbolos filtra a lista | Correto |

### Comentários, favoritos e perfis

| Nº | Cenário | Resultado |
|---|---|---|
| SOC04 | O visitante lê os comentários e recebe convite para entrar | Correto |
| SOC08 | Visitante que tenta favoritar ou seguir vai para cadastro ou login | Correto |
| SOC01 | Publica e apaga um comentário | Correto |
| SOC02 | Avisa quando o comentário está vazio | Correto |
| SOC03 | Só o autor vê a opção de apagar o comentário | Correto |
| SOC05 | Favorita um artigo, que passa a aparecer no perfil | Correto |
| SOC06 | Segue e deixa de seguir pelo artigo | Correto |
| SOC07 | O próprio perfil mostra os artigos e o atalho de configurações | Correto |
| SOC09 | Desfavoritar pelo perfil tira o artigo da aba | Correto |
| SOC10 | O comentário mais recente fica no topo, também depois de recarregar | Correto |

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
| SEG05 | Visitante que abre /settings vai para o login | Correto |
| SEG05 | Visitante que abre /editor vai para o login | Correto |
| SEG05 | Visitante que abre /editor/how-to-learn-javascript-efficiently vai para o login | Correto |
| SEG05 | Visitante que abre /?feed=following vai para o login | Correto |
| SEG03 | Uma conta não altera nem apaga o que é de outra | Correto |
| SEG04 | O editor do artigo de outra pessoa volta para o início | Correto |
| SEG06 | Entrar de novo invalida o token anterior | Correto |
| SEG07 | Sair apaga o token do navegador | Correto |
| SEG16 | Quem não é autor nem dono do artigo não apaga o comentário | Correto |
| SEG17 | Campos que a conta não controla são ignorados | Correto |
| SEG18 | O token só vale inteiro e no cabeçalho certo | Correto |
| SEG19 | Um GET não vira exclusão por cabeçalho ou parâmetro | Correto |
| SEG20 | Token adulterado no navegador é apagado | Correto |
| SEG21 | Depois de sair, voltar não mostra os dados da conta | Correto |
| SEG22 | Quem entra depois no mesmo navegador não vê a conta anterior | Correto |

### Segurança: conteúdo digitado

| Nº | Cenário | Resultado |
|---|---|---|
| SEG26 | HTML no endereço da tag aparece como texto | Correto |
| SEG08 | HTML no texto do artigo não executa script | Correto |
| SEG09 | Link javascript: no artigo é neutralizado | Correto |
| SEG10 | HTML no título, na tag e no comentário aparece como texto | Correto |
| SEG11 | HTML na biografia aparece como texto | Correto |
| SEG23 | Formulário, moldura e estilo no artigo são retirados | Correto |
| SEG24 | Imagem de outro site não recebe o token nem o endereço do artigo | Correto |
| SEG25 | Endereço javascript: na foto do perfil não executa | Correto |

### Segurança: servidor

| Nº | Cenário | Resultado |
|---|---|---|
| SEG12 | https://demo.realworld.show/ força HTTPS | Correto |
| SEG12 | https://api.realworld.show/api/tags força HTTPS | Correto |
| SEG13 | O site impede que o navegador adivinhe o tipo do arquivo | Correto |
| SEG15 | Corpo inválido responde 422 sem expor detalhes internos | Correto |
| SEG30 | As respostas não mostram versão do servidor nem criam cookie | Correto |
| SEG14 | A senha não volta em nenhuma resposta da conta | Correto |
| SEG27 | A senha é enviada só no corpo e para a própria API | Correto |
| SEG28 | A tela de configurações não traz a senha preenchida | Correto |
| SEG29 | O login recusa campos que não são texto | Correto |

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

### Outros navegadores

| Nº | Cenário | Resultado |
|---|---|---|
| NAV01 | O visitante abre um artigo e filtra por tag (Firefox) | Correto |
| NAV01 | O visitante abre um artigo e filtra por tag (WebKit) | Correto |
| NAV02 | Cadastra, publica, comenta e sai (Firefox) | Correto |
| NAV02 | Cadastra, publica, comenta e sai (WebKit) | Correto |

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
| API43 | Favoritos de duas contas somam, e cada uma vê o próprio | Correto |
| API44 | Divide o feed pessoal em páginas | Correto |
| API45 | Deixar de seguir quem não é seguido não dá erro | Correto |
| API46 | O comentário guarda acento, emoji e quebra de linha | Correto |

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
| ART08 | Trocar o título e as tags leva ao novo endereço | Correto |
| ART09 | A tag digitada sem Enter também é publicada | Correto |
| ART10 | Artigo com acento no endereço abre direto | Correto |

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
| D22 | A edição recusa body vazio | O cadastro recusa o campo vazio, mas a edição aceita |
| D22 | A edição recusa description vazio | O cadastro recusa o campo vazio, mas a edição aceita |
| D23 | Título longo sem espaços cabe na tela | O título não quebra a linha, e a página inteira passa a rolar para o lado |
| D24 | Avisa quando não consegue apagar o artigo | Nada aparece, e o botão fica com aparência de desativado |
| D25 | Abre o perfil de quem tem barra no nome | O cadastro aceita o nome, mas o perfil fica em branco |
| D26 | A página informa o idioma | Falta o atributo lang: o leitor de tela pode usar a pronúncia errada |
| D27 | O texto tem contraste suficiente | Menu, datas e botões têm texto claro demais sobre o fundo |
| D28 | As fotos dos autores têm texto alternativo | A foto e o link em volta dela não têm nome |
| D29 | O título da aba identifica o artigo aberto | A aba mostra só "Conduit" em todas as telas |
| D30 | O cadastro recusa nome igual ao de outra pessoa com caractere invisível | A conta é criada e aparece na tela com o mesmo nome da original |
| D30 | O cadastro recusa nome igual ao de outra pessoa com espaço no fim | A conta é criada e aparece na tela com o mesmo nome da original |
| D31 | Sair da conta invalida o token no servidor | A tela só apaga o token do navegador: quem tiver uma cópia continua dentro da conta |
| D32 | Trocar a senha exige a senha atual | A troca é aceita só com o token: uma sessão aberta basta para tomar a conta |
| D32 | Trocar o e-mail exige a senha atual | A troca é aceita só com o token: uma sessão aberta basta para tomar a conta |
| D33 | Os dados da conta não ficam em cache | A resposta com e-mail e token não envia Cache-Control |
| D34 | A API envia o cabeçalho X-Content-Type-Options | O site envia, mas a API não |
| D35 | O perfil de quem tem ponto no nome abre pelo endereço | O servidor procura um arquivo com esse nome e responde 404. O mesmo vale para tags, como node.js |

## Limites desta avaliação

- **Segurança sem invasão:** os testes usam só contas criadas por eles mesmos. Não houve tentativa de injeção de SQL, força bruta, adivinhação de token nem varredura. Por isso, o limite de tentativas de login não foi avaliado. Este parecer não substitui um teste de invasão autorizado.
- **D21 entre visitantes:** o teste reproduz o defeito com duas contas próprias. Entre visitantes diferentes, ele foi observado por acaso: SEG08 falhou uma vez, e o registro mostra o token do teste respondendo por contas que a suíte não criou. Nenhum dado dessas contas foi publicado.
- **SEG19:** falhou em duas execuções com o mesmo sintoma, o artigo sumir logo depois de criado, e passou nas outras. Para descartar uma exclusão real, a mesma chamada foi repetida 27 vezes à parte, sem nenhuma falha.
- **Novas tentativas:** por causa do D21, a suíte repete até duas vezes um teste que falha.
- **Base isolada:** a demo separa os dados por conta cadastrada. O comportamento com muitas pessoas na mesma base não foi avaliado.
- **Falhas da API:** foram simuladas no navegador, sem afetar o servidor.
- **Acessibilidade:** o axe encontra só parte dos problemas. Não houve teste com leitor de tela nem com pessoas.
- **Navegadores:** no Firefox e no WebKit rodou só o fluxo principal. O WebKit é o motor do Safari, não o Safari em si.
- **Não avaliados:** carga e desempenho.
- **Validade:** o resultado vale para o site como estava na data da execução.
