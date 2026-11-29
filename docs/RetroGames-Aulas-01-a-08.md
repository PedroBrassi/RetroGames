# RetroGames — Documentação das aulas 1 a 8

Guia de estudo e de manutenção do RetroGames, com exemplos executáveis e referências ao [commit de entrega `bbbab5b`](https://github.com/PedroBrassi/RetroGames/commit/bbbab5b). A divisão segue os roteiros das aulas. Para a Aula 5, a referência é o slide **API — Parte 2** e o código publicado.

## Mapa da aplicação

| Camada | Responsabilidade |
|---|---|
| React | Exibe o catálogo, navega entre páginas e envia ações do usuário. |
| Controller e API Models | Recebem HTTP, validam o formato e traduzem as entradas e saídas. |
| Service | Aplica regras de negócio, compõe resultados e coordena transações. |
| Repository | Executa SQL parametrizado e mapeia registros para modelos. |
| MySQL | Persiste dados e aplica as restrições do esquema. |

Na leitura do catálogo, o fluxo é **React → Axios → Controller → Service → Repository → MySQL**. A resposta volta pela mesma cadeia, com o resultado de negócio convertido em JSON pela API.

## Aula 1 — Ambiente, banco de dados e modelos

**Objetivo.** Preparar o ambiente, montar a solução .NET, criar o esquema do catálogo e relacionar o banco aos modelos C#.

- A solução `RetroGames.sln` reúne Model, Repository, Services, WebApi.ApiModels, WebApi e WebApi.UnitTests. O front-end fica em `retrogames.web`.
- O esquema inicial tem sete tabelas para perfis, usuários, plataformas, jogos, condições, gêneros e vínculos jogo–gênero. A tabela `tb_jogo_genero` representa a relação muitos para muitos.
- A chave primária identifica um registro. A chave estrangeira garante que o registro relacionado exista. As restrições de unicidade evitam, por exemplo, nomes duplicados de plataformas.
- Os scripts `001` e `002` criam e populam o banco. `003` consulta o catálogo e `004` demonstra restrições de integridade. A migração `005` pertence ao módulo de compras posterior.

**Para conferir.** Em uma instalação nova de teste, siga o README e execute `SHOW TABLES;` e `SELECT COUNT(*) FROM tb_jogo;`. A carga de exemplo inclui 20 jogos.

**Onde ler.** [README](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/README.md), [scripts SQL](https://github.com/PedroBrassi/RetroGames/tree/bbbab5bac6934afb38b0435f12f8947142c1fdbc/database) e [modelos](https://github.com/PedroBrassi/RetroGames/tree/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Model/Model).

## Aula 2 — Repository

**Objetivo.** Isolar o acesso ao MySQL em classes responsáveis por executar SQL e transformar resultados em objetos.

- O `RepositoryBase` concentra abertura de conexão, criação de comandos, parâmetros e tratamento de erro de duplicidade. `RepositoryConfig` recebe a configuração de conexão.
- Os repositórios abrem conexões e liberam comandos e leitores com `await using`. Os valores externos entram por parâmetros como `@id` e `@busca`.
- `PlataformaRepository` faz leitura e gravação. `JogoRepository` usa filtros, contagem, `LIMIT` e `OFFSET`. Os repositórios de condição, gênero e vínculo dão suporte à composição do catálogo.
- `IRepositorySet` permite ao Service acessar as interfaces de repositório. Essa separação viabiliza substituir o banco por mocks nos testes.

**Para conferir.** Compare a consulta de contagem e a consulta paginada em `JogoRepository`. As duas aplicam o mesmo filtro, mas só a segunda limita os registros devolvidos.

**Onde ler.** [RepositoryBase](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Repository/RepositoryBase.cs), [JogoRepository](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Repository/JogoRepository.cs) e [IRepositorySet](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Repository/IRepositorySet.cs).

## Aula 3 — Service

**Objetivo.** Aplicar regras da loja e preparar os dados que a API vai expor.

- `PlataformaService` normaliza o nome, verifica duplicidade e recusa exclusão de plataforma associada a jogos. Na alteração, manter o próprio nome é válido.
- `JogoService` verifica plataforma, condição e gêneros informados na gravação. Na leitura, compõe os detalhes do jogo com dados dos repositórios. No filtro por gênero, resolve os IDs dos jogos a partir dos vínculos.
- A gravação do jogo e dos seus vínculos de gênero usa `TransactionScope`. Se a operação falhar antes de concluir a transação, as alterações dessa transação não são confirmadas.
- Quando uma regra falha, o Service usa `BusinessRuleException` com um erro de `BusinessErrors`. O middleware decide como apresentar esse erro em HTTP.

**Para conferir.** Localize em `PlataformaService` o tratamento de duplicidade e compare com o cenário de exclusão vinculada. Em `JogoService`, siga a sequência de atualização do jogo e dos vínculos.

**Onde ler.** [PlataformaService](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Services/PlataformaService.cs), [JogoService](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Services/JogoService.cs) e [BusinessErrors](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.Services/BusinessErrors.cs).

## Aula 4 — API, parte 1. Leitura do catálogo

**Objetivo.** Iniciar a API, registrar dependências e disponibilizar o catálogo em HTTP.

- `Program.cs` configura a aplicação. `InjecaoDependenciaConfig` registra repositórios e serviços. O Swagger ajuda a explorar os endpoints em desenvolvimento.
- O controller coordena a requisição. API Models e mapeadores definem os campos expostos. As respostas usam o envelope com `responseCode`, `data` quando aplicável e `errorMessage` em caso de erro.
- A leitura pública inclui plataformas, gêneros, condições e jogos. `GET /api/Jogo` recebe filtros e paginação pela query string. `GET /api/Jogo/{id}` consulta um jogo específico.
- `GlobalExceptionHandler` converte erros de negócio em respostas da API e trata falhas inesperadas de forma genérica.

**Para conferir.** Com a API rodando na porta 5080, abra [Swagger](http://localhost:5080/swagger) ou execute:

```bash
curl -i 'http://localhost:5080/api/Jogo?busca=Mario&pagina=1&tamanhoPagina=5'
curl -i 'http://localhost:5080/api/Jogo/2147483647'
```

A primeira resposta deve retornar HTTP 200 com uma página. A segunda deve retornar HTTP 404, código 103, se o ID não existir.

**Onde ler.** [Program.cs](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Program.cs), [controllers](https://github.com/PedroBrassi/RetroGames/tree/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Controllers) e [tratamento global de erros](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Middlewares/GlobalExceptionHandler.cs).

## Aula 5 — API, parte 2. Gravação e validação

**Objetivo.** Completar a API com a manutenção de jogos e plataformas.

| Operação | Método | Resultado esperado |
|---|---|---|
| Criar plataforma ou jogo | `POST /api/Plataforma` ou `POST /api/Jogo` | HTTP 201 e referência ao recurso criado. |
| Alterar | `PUT /api/Plataforma/{id}` ou `PUT /api/Jogo/{id}` | HTTP 200 com o recurso atualizado. |
| Remover | `DELETE /api/Plataforma/{id}` ou `DELETE /api/Jogo/{id}` | HTTP 200. Plataforma sem vínculos pode ser removida. Jogo é desativado. |

A validação de entrada confere campos, formatos e limites. Regras como duplicidade de nome, vínculo com jogos e existência das referências são verificadas no Service. Entrada inválida retorna **HTTP 400**, código **3**. Nome de plataforma repetido retorna **409/101**. Plataforma associada a jogos retorna **409/102**.

**Para conferir.** No sistema atual, entre como administrador de testes e use as telas administrativas da Aula 8 para criar, editar e remover registros descartáveis. Ao testar diretamente pela API, siga o fluxo de cookie e antiforgery do README.

**Onde ler.** [Validadores](https://github.com/PedroBrassi/RetroGames/tree/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Validators), [PlataformaController](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Controllers/PlataformaController.cs) e [JogoController](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Controllers/JogoController.cs).

## Aula 6 — Autenticação e administração na API

**Objetivo.** Identificar o usuário, manter a sessão e autorizar operações de acordo com o perfil.

- As senhas são armazenadas como hash. A conta inicial de administrador é configurada por variáveis do ambiente. O README explica o uso de `.env.example`.
- `POST /api/Autenticacao/login` abre a sessão. `GET /api/Autenticacao/eu` consulta a identidade atual. `POST /api/Autenticacao/logout` encerra a sessão.
- A sessão usa cookie **HttpOnly**. A API aplica a política de administrador nas rotas de manutenção. Usuário sem sessão recebe **401/4**, perfil sem acesso recebe **403/5** e credenciais inválidas retornam **401/6**.
- Nas operações de escrita, `GET /api/Autenticacao/csrf` disponibiliza o token auxiliar `XSRF-TOKEN`. O front-end envia o valor no cabeçalho `X-CSRF-TOKEN`. O token é renovado após mudança de sessão.
- O catálogo público exibe apenas jogos ativos. A administração pode solicitar a inclusão dos inativos na listagem.

**Para conferir.** Veja o comportamento em três sessões: visitante, cliente e administrador. Compare a leitura pública do catálogo com uma ação administrativa.

**Onde ler.** [AutenticacaoController](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Controllers/AutenticacaoController.cs), [AutenticacaoConfig](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Configuration/AutenticacaoConfig.cs) e [AutorizacaoConfig](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/RetroGames.WebApi/Configuration/AutorizacaoConfig.cs).

## Aula 7 — Front-end do catálogo

**Objetivo.** Publicar uma SPA com React, Vite e React Router que consome a API.

- `api.js` configura o Axios e `servicos.js` organiza as chamadas por recurso. Em desenvolvimento, o Vite atende na porta 5173 e encaminha `/api` para a API na porta 5080.
- A página `/` exibe cards, filtros e paginação. Nome, plataforma, gênero e página são lidos da URL. Alterar um filtro redefine a paginação.
- `/jogos/:id` carrega o detalhe do jogo. Os componentes tratam carregamento, falha, resultado vazio e jogo inexistente.
- As telas reaproveitam componentes para apresentar preço, estoque, estados da consulta e navegação.

**Para conferir.** Com API e front-end em execução, use os filtros no [catálogo](http://localhost:5173/), avance de página e recarregue. Abra um jogo válido e depois um ID inexistente para comparar os estados.

**Onde ler.** [Catálogo](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/src/pages/Catalogo/Catalogo.jsx), [DetalheJogo](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/src/pages/DetalheJogo/DetalheJogo.jsx) e [configuração do Vite](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/vite.config.js).

## Aula 8 — Login e administração no front-end

**Objetivo.** Integrar a sessão ao React, proteger a navegação e oferecer telas de manutenção administrativa.

- Na inicialização, `App.jsx` consulta `/api/Autenticacao/eu` para recuperar o usuário da sessão. O menu em `Layout.jsx` muda conforme o perfil.
- `AreaAdministrativa.jsx` controla a navegação em `/admin`. A proteção efetiva das operações administrativas fica na API.
- `/admin/plataformas` oferece listagem, inclusão, alteração e exclusão com confirmação. A interface apresenta os conflitos devolvidos pela API.
- `/admin/jogos` inclui ativos e inativos. O formulário de manutenção carrega plataformas, condições e gêneros, e a lista permite desativar jogos.

**Para conferir.** Abra `/admin` sem sessão e depois com uma conta de cliente. Em uma sessão de administrador de testes, confira as telas de plataformas e jogos e valide criação, atualização e desativação em registros descartáveis.

**Onde ler.** [App.jsx](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/src/App.jsx), [Área administrativa](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/src/components/AreaAdministrativa.jsx) e [Telas administrativas](https://github.com/PedroBrassi/RetroGames/tree/bbbab5bac6934afb38b0435f12f8947142c1fdbc/retrogames.web/src/pages/Admin).

## Revisão para apresentação

- **Qual é a diferença entre Repository e Service?** O Repository lê e grava dados. O Service aplica regras e decide quais operações executar e como compor os resultados.
- **Por que usar transação em jogos e vínculos?** Para que a gravação do jogo e de suas associações tenha um resultado consistente.
- **Qual é a diferença entre 401 e 403?** O primeiro indica falta de autenticação válida. O segundo indica que a identidade reconhecida não tem a autorização exigida.
- **O que acontece se alguém chamar a API sem passar pelas telas do React?** A API aplica as mesmas regras de validação, autenticação e autorização.
- **Por que os filtros ficam na URL?** Para que o estado da busca possa ser recuperado ao recarregar e reaproveitado ao compartilhar o endereço.

Para continuar, consulte o [guia de estudos](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/docs/GUIA_DE_ESTUDOS.md), a [especificação técnica](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/docs/ESPECIFICACAO.md) e o [checklist da entrega](https://github.com/PedroBrassi/RetroGames/blob/bbbab5bac6934afb38b0435f12f8947142c1fdbc/docs/README-VALIDACAO.md).
