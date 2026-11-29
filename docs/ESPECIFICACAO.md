# Especificação do RetroGames

O RetroGames é uma loja acadêmica de jogos usados. A entrega para três integrantes abrange catálogo, autenticação, administração, testes unitários e as histórias C01 a C08 do desafio.

## Arquitetura e estrutura

| Parte | Responsabilidade |
|---|---|
| `RetroGames.Model` | Entidades de persistência e constantes de catálogo, perfil e situação. |
| `RetroGames.Repository` | ADO.NET e MySqlConnector, SQL parametrizado e mapeamento de colunas. Uma tabela por consulta. |
| `RetroGames.Services` | Regras de negócio, transações, composição com LINQ e erros de negócio. |
| `RetroGames.WebApi.ApiModels` | Contratos de entrada e resposta. |
| `RetroGames.WebApi` | Controllers, validadores, filtros, autorização e tratamento de erros. |
| `RetroGames.WebApi.UnitTests` | xUnit v3 e Moq. Repositórios simulados e testes de validação de compras. |
| `retrogames.web` | React, React Router, Vite, Bootstrap e Axios. |
| `database` | Scripts numerados de banco, dados de exemplo, consultas e integridade. |

O navegador usa o proxy do Vite para chamar `/api`. O pipeline resolve autenticação e políticas, valida antiforgery para operações de escrita, aplica FluentValidation e chama o controller. O controller usa o Service, que usa os repositórios. Na volta, o controller monta o envelope e o middleware traduz os erros do Service.

## Banco de dados

| Tabela | Papel |
|---|---|
| `tb_plataforma` | Plataformas com nome único. Cada jogo referencia uma plataforma. |
| `tb_condicao_jogo` | Condições fixas para o catálogo. |
| `tb_genero` | Gêneros com nome único. |
| `tb_jogo` | Jogo, preço, estoque, situação de catálogo e referências. |
| `tb_jogo_genero` | Associação N:N com chave composta de jogo e gênero. |
| `tb_perfil` | Administrador (1) e Cliente (2). |
| `tb_usuario` | Nome, e-mail único, hash, atividade, data e perfil. |
| `tb_situacao_pedido` | Pendente (1), Pago (2), Enviado (3) e Cancelado (4). |
| `tb_pedido` | Data em UTC, valor total, cliente e situação. |
| `tb_item_pedido` | Pedido, jogo, quantidade e preço unitário pago. A combinação pedido + jogo é única. |

A migração `005_modulo_compras.sql` cria as três tabelas do desafio sobre a estrutura das aulas. As chaves estrangeiras preservam o histórico mesmo quando um jogo sai do catálogo. Inativar um jogo conserva os pedidos anteriores.

## Rotas e permissões

| Método e rota | Acesso e resultado |
|---|---|
| GET `/api/Autenticacao/csrf` | Público. Emite cookie associado à proteção CSRF. |
| POST `/api/Autenticacao/login` | Público. Autentica e emite cookie de sessão. |
| POST `/api/Autenticacao/cadastrar` | Público. Cria cliente ativo, inicia sessão e responde 201. |
| POST `/api/Autenticacao/logout` e GET `/api/Autenticacao/eu` | Usuário autenticado. Encerra ou consulta a sessão. |
| GET `/api/Jogo` e `/api/Jogo/{id}` | Público. Catálogo e detalhe. Inativos ficam disponíveis ao administrador. |
| POST `/api/Jogo`, PUT e DELETE `/api/Jogo/{id}` | Administrador. Inclusão, alteração e desativação. |
| GET `/api/Plataforma` e `/api/Plataforma/{id}` | Público. Listagem e detalhe. |
| POST `/api/Plataforma`, PUT e DELETE `/api/Plataforma/{id}` | Administrador. Manutenção. |
| GET `/api/Genero` e `/api/Genero/{id}` | Público. Listagem e detalhe. |
| POST `/api/Genero`, PUT e DELETE `/api/Genero/{id}` | Administrador. Manutenção. |
| GET `/api/CondicaoJogo` | Público. Condições de jogo. |
| POST `/api/Pedido` | Usuário autenticado. Finaliza a compra e responde 201. |
| GET `/api/Pedido/meus` | Usuário autenticado. Pedidos vinculados ao usuário da sessão. |
| GET `/api/Pedido/{id}` | Dono do pedido ou administrador. |
| GET `/api/Pedido?idSituacao=` e `/api/SituacaoPedido` | Administrador. Lista pedidos e opções de situação. |
| PUT `/api/Pedido/{id}/situacao` | Administrador. Atualiza para uma situação existente. |

O corpo de checkout é `{"itens":[{"idJogo":7,"quantidade":2}]}`. O corpo da alteração de situação é `{"idSituacao":2}`. Cada item devolvido contém nome do jogo, quantidade e preço unitário pago. O total do pedido é armazenado em precisão decimal.

### Regras do módulo de compras

- Apenas o cadastro expõe uma nova operação de escrita pública. O servidor sempre atribui perfil Cliente e gera o hash de senha. O cadastro inicia a sessão.
- O navegador armazena o carrinho por conta no `localStorage`. Preço exibido no carrinho é estimativo. O servidor obtém identidade da sessão, preço e estoque do banco.
- O carrinho deve ter ao menos um item e cada quantidade deve ficar entre 1 e 10. Quantidades repetidas são agrupadas por jogo e o limite por jogo continua valendo.
- O Service bloqueia as linhas de jogos com `SELECT ... FOR UPDATE`, em ordem de ID e dentro da transação. Valida atividade e estoque, calcula total, insere pedido e itens, baixa estoque e confirma. A falha em qualquer comando aborta a operação.
- Meus pedidos usa o ID da sessão e ordena por data decrescente com desempate pelo ID. O detalhe verifica proprietário ou perfil Administrador. O status inicial é Pendente.
- A mudança de situação registra o novo estado pedido pelo administrador. O desafio enumera quatro situações e não define restrições de transição nem estorno de estoque.
- Nomes únicos de plataforma e gênero são verificados no Service e garantidos por `UNIQUE`. A FK e a verificação do Service impedem excluir gênero vinculado.

| HTTP | Código | Cenário |
|---|---|---|
| 400 | 3 | Corpo inválido ou antiforgery rejeitado. |
| 401 | 4 | Sessão exigida. |
| 403 | 5 | Política de administrador exige o perfil correspondente. |
| 401 | 6 | Credenciais inválidas. |
| 404 | 100 | Plataforma inexistente. |
| 409 | 101 / 102 | Nome de plataforma repetido / plataforma vinculada a jogos. |
| 404 | 103 / 104 / 105 | Jogo, condição ou gênero inexistente. |
| 409 | 106 | E-mail já cadastrado. |
| 409 | 107 / 108 | Gênero com nome repetido / gênero vinculado a jogos. |
| 404 | 109 | Pedido inexistente. |
| 400 | 110 | Jogo inexistente ou inativo durante a compra. |
| 409 | 111 | Estoque insuficiente. |
| 404 | 112 | Situação de pedido inexistente. |
| 403 | 113 | Pedido de outro usuário. |

A sessão usa cookie HttpOnly, SameSite Strict e expiração deslizante de duas horas, com Secure por HTTPS fora do desenvolvimento. O cookie legível `XSRF-TOKEN` transporta somente o token antiforgery, enviado no header `X-CSRF-TOKEN`. O token é renovado após mudança de sessão. Senhas e connection strings ficam fora do código versionado. Valores recebidos entram em SQL por parâmetros.

## Rastreabilidade

| História | Caminho na interface e API | Código e teste |
|---|---|---|
| C01 · Como visitante, quero criar uma conta para comprar. | `/cadastro` → `POST /api/Autenticacao/cadastrar` | `AutenticacaoService` e `AutenticacaoServiceTests`, criação, hash e duplicidade 106. |
| C02 · Como cliente, quero navegar pelas funções de compra. | Login, layout, carrinho e pedidos. | `Layout`, `AreaCliente`, `AreaAdministrativa`. Verificar menu com visitante, cliente e admin. |
| C03 · Como cliente, quero montar o carrinho antes de pagar. | `/jogos/:id` e `/carrinho`. | `useCarrinho` e `Carrinho`. Verificar persistência após recarga, quantidade, remoção e jogo esgotado. |
| C04 · Como cliente, quero finalizar a compra. | `POST /api/Pedido`. | `PedidoServiceTests`, `FinalizarPedidoRequestValidatorTests`, débito de estoque, total, rollback, 110 e 111. |
| C05 · Como cliente, quero acompanhar minhas compras. | `/meus-pedidos` e `GET /api/Pedido/meus`. | `PedidoServiceTests`, filtro pelo usuário e composição de itens. |
| C06 · Como cliente ou administrador, quero consultar um pedido autorizado. | Detalhe do pedido e `GET /api/Pedido/{id}`. | `PedidoServiceTests`, acesso do dono e do admin, códigos 109 e 113. |
| C07 · Como administrador, quero gerir pedidos e suas situações. | `/admin/pedidos`, `GET /api/Pedido`, `GET /api/SituacaoPedido` e `PUT .../situacao`. | `PedidoServiceTests` e `SituacaoPedidoServiceTests`, filtro, nova situação e códigos 109 e 112. |
| C08 · Como administrador, quero manter os gêneros do catálogo. | `/admin/generos` e `/api/Genero`. | `GeneroServiceTests`, inclusão, alteração, exclusão e códigos 107 e 108. |

## Conferência de entrega

1. Rode os testes e o build do front-end pelos comandos do README.
2. Em dois navegadores ou perfis separados, crie um cliente e entre em uma sessão administrativa.
3. No cliente, adicione um jogo em estoque, confirme persistência ao recarregar, conclua a compra e abra o pedido. Confira o estoque e o preço histórico.
4. Reproduza uma tentativa de compra acima do estoque pelo fluxo normal. Confira que o estoque e as tabelas de pedidos ficaram com os valores anteriores.
5. No admin, filtre pedidos por situação, faça uma alteração e confira o resultado na visão do cliente. Crie, edite e exclua um gênero de teste. Tente excluir um gênero associado a jogos.
6. Verifique o menu e as telas em 360 e 1366 px, via teclado e com os estados de carregamento, vazio e erro.

## Sprint e apresentação

Objetivo sugerido para o quadro do grupo — permitir que clientes comprem e acompanhem jogos e que administradores gerenciem pedidos e gêneros. O quadro deve registrar C01 a C08, critérios, responsáveis, datas, andamento e revisão. Os commits devem mencionar as histórias quando aplicável. Confirme as contribuições reais com os integrantes e o acesso do professor ao repositório e ao quadro.

O documento do desafio informa entrega em 29/11 e apresentação em 01/12. Na demonstração, mostrem uma compra em celular e computador, o quadro planejado versus entregue, a regra de estoque com seu teste e pelo menos cinco heurísticas de Nielsen. Exemplos no código incluem mensagens de carregamento, linguagem monetária em reais, remoção de item, confirmação de exclusão, limite de quantidade e detalhes de validação.
