# RetroGames — Guia de estudos

Use este guia para revisar a implementação e treinar respostas para a prova ou apresentação. As prioridades abaixo foram escolhidas a partir dos roteiros da Aula 9, do desafio de compras e da arquitetura do curso.

## 1. O caminho de uma requisição

**Pergunta provável:** o que acontece quando se finaliza o carrinho?

O React lê os itens do carrinho e o Axios envia ID do jogo e quantidade ao `POST /api/Pedido`. O navegador envia o cookie de sessão e o cliente HTTP preenche o header antiforgery. A API verifica autenticação e valida os dados. O controller usa o usuário da sessão e chama `PedidoService.FinalizarAsync`. O Service consulta os jogos no MySQL, confere atividade e estoque, calcula o total, grava pedido e itens e baixa estoque na mesma transação. O controller devolve HTTP 201 com o envelope, o ID e o link de detalhe.

| Componente | Pergunta que ele responde |
|---|---|
| Controller | Qual requisição chegou e qual resposta HTTP enviar? |
| Validator | Os dados têm o formato, os limites e os campos esperados? |
| Service | A operação pode ocorrer de acordo com as regras? Como compor o resultado? |
| Repository | Qual SQL parametrizado executa a leitura ou a gravação? |
| Model | Como uma linha da tabela aparece no C#? |
| ApiModel | Qual é o contrato exposto para o navegador? |

**Exemplos para diferenciar.** Quantidade 11 é um erro de formato e recebe 400/3. Quantidade 2 quando só existe uma unidade é um conflito de negócio e recebe 409/111. Nomes das plataformas e dos gêneros vêm de consultas próprias. O Service usa LINQ para combinar os dados.

## 2. MySQL, integridade e transação

- Uma **PK** identifica a linha. Uma **FK** obriga a referência a existir. **UNIQUE** impede duplicidade, como e-mail e o par pedido + jogo.
- Jogo e gênero têm relação N:N representada por `tb_jogo_genero`. Usuário e pedido têm relação 1:N. Pedido e item têm relação 1:N. Cada item referencia um jogo.
- Use `@parametro` para informar valores. Na cláusula `IN`, o código gera nomes de parâmetros e passa os IDs separadamente.
- Use `decimal` para dinheiro. O valor unitário histórico fica em `tb_item_pedido`. O valor total fica em `tb_pedido`. Datas de pedido usam UTC.
- **Atomicidade:** pedido, itens e estoque são confirmados juntos. Sair do escopo sem `Complete()` aborta a transação. A opção `Enabled` mantém a transação ambiente entre chamadas com `await`.
- **Concorrência:** `SELECT ... FOR UPDATE` bloqueia a linha na transação. Se duas pessoas disputam a última unidade, a segunda verifica o estoque depois que a primeira confirma. Bloquear por ordem de ID ajuda a evitar bloqueios circulares.
- O Service valida todos os itens antes da primeira gravação. Testar duas compras disputando o mesmo estoque requer integração com MySQL. Um teste unitário com mock consegue verificar que os comandos recebem a transação ambiente e que uma falha aborta o escopo.

## 3. Autenticação, autorização e CSRF

| Conceito | Aplicação |
|---|---|
| Autenticação | O login verifica o hash da senha e cria a sessão por cookie. |
| Autorização por perfil | O backend exige a política Administrador para manutenção e gestão de pedidos. |
| Autorização por recurso | `PedidoService` compara o proprietário com a identidade da sessão. Administrador pode acessar qualquer pedido. |
| CSRF | A API exige token em `X-CSRF-TOKEN` para requisições que alteram estado. A SPA obtém o token em `GET /api/Autenticacao/csrf`. |
| `HttpOnly` | JavaScript não lê o cookie de sessão. O cookie auxiliar do antiforgery é legível pelo Axios. |
| `localStorage` | Guarda o carrinho por conta. Ele armazena dados de interface, e o servidor recalcula preço e estoque. |

Diferencie **401** (o servidor exige sessão), **403** (a sessão existe, mas a operação está proibida), **404** (recurso ausente), **409** (conflito, como estoque ou e-mail) e **400** (requisição inválida ou jogo indisponível na compra). Um cliente consultando pedido alheio recebe **403/113**. Ocultar o menu de administração é comportamento de interface. A API verifica a política e o Service verifica a propriedade quando necessário.

## 4. xUnit, Moq e as regras mais prováveis

- **Arrange:** configure os mocks e monte os dados. **Act:** execute a ação. **Assert:** confira resultado, erro ou interações.
- `[Fact]` indica um cenário fixo. `[Theory]` roda o mesmo comportamento com valores diferentes.
- `Setup` configura uma chamada. `ReturnsAsync` devolve um resultado. `ThrowsAsync` simula uma exceção. `Verify(..., Times.Never)` prova que o Service não pediu uma gravação nesse cenário.
- `IRepositorySet` entrega dependências por interface. Os testes instanciam os Services com mocks; por isso a suíte não precisa de MySQL, senha nem API em execução.
- Compare o erro do catálogo (`BusinessErrors`) e o código. Texto é um detalhe que pode ser revisado sem mudar a regra.
- Prepare casos válidos e inválidos. Um Service que recusa tudo passaria por uma suíte que só verifica falhas.

**Casos para explicar com o código aberto**

| Caso | Arranjo | Prova |
|---|---|---|
| Plataforma duplicada | Mock indica que o nome existe. | Erro 101 e ausência de inserção. |
| Gênero vinculado | Mock de jogo-gênero retorna vínculo. | Erro 108 e ausência de exclusão. |
| Inativo no catálogo | Mesmo jogo para visitante e admin. | Visitante recebe 103, admin pode consultar. |
| Compra válida | Banco simulado com três unidades e preço R$ 12,50. | Compra de três totaliza R$ 37,50, nasce Pendente e usa uma transação. |
| Estoque insuficiente | Segundo jogo do pedido tem estoque zero. | Erro 111, nenhum pedido, item ou débito solicitado. |
| Falha durante gravação | Mock lança exceção ao inserir item. | Evento da transação registra abortamento. |
| Pedido de outra conta | Mock devolve pedido de outro usuário. | Erro 113 e nenhum carregamento dos itens. |

## 5. Front-end, HTTP e usabilidade

- React Router conecta URLs a telas. Rotas de carrinho e pedidos guardam o destino para voltar após login. O menu depende do estado de sessão e do perfil.
- Axios centraliza a URL, as credenciais e o antiforgery. O Vite usa proxy no ambiente de desenvolvimento. AbortController limita resultados obsoletos quando o usuário muda de tela ou filtro.
- Bootstrap oferece grid e classes responsivas. Em 360 px, prefira uma coluna e controle de menu compacto. Em 1366 px, listas podem usar várias colunas. Tabela administrativa larga usa `table-responsive`.
- Exemplos de heurísticas de Nielsen para apontar na apresentação: botão Finalizando para visibilidade, reais e datas brasileiras para correspondência, Remover para controle, padrão de botões para consistência, quantidade limitada para prevenção, seletor com as opções de situação para reconhecimento e mensagem clara no erro de estoque para diagnóstico.

## 6. Simulado com respostas

1. **O front-end manda um preço mais baixo. Que valor entra no pedido?** O preço lido do banco dentro da transação. O contrato de checkout recebe jogo e quantidade.
2. **O preço do jogo mudou depois da compra. O que aparece no pedido?** O valor unitário armazenado no item no momento da compra.
3. **Por que checar nome duplicado e manter UNIQUE?** A checagem gera uma resposta amigável. A restrição resolve a corrida se duas requisições gravarem o mesmo nome.
4. **Quantidade formalmente válida excede o estoque. Onde validar?** No Service, porque depende de dados do banco. A resposta é 409/111.
5. **Todo 403 significa usuário deslogado?** Não. A ausência de sessão produz 401. O perfil ou a propriedade insuficiente produz 403.
6. **Por que não pôr SQL no Controller?** Mantém regras, persistência e HTTP testáveis de forma isolada.
7. **Para que testar um caminho de sucesso?** Para demonstrar que o comportamento válido é aceito, com resultado e interações corretos.
8. **Por que a falha em um item não deve deixar saldo parcial?** A compra é uma unidade de negócio. O rollback preserva a consistência entre pedido, itens e estoque.
9. **Se o admin ver o pedido de outro cliente, qual condição permite isso?** Ele tem a política Administrador e o Service considera esse perfil na verificação de propriedade.
10. **O que usar para demonstrar rastreabilidade?** Escolha C04 e ligue a história do quadro à tela, contrato HTTP, Service, tabelas e teste.

Para revisar em meia hora, leia as seções 1 a 4, responda o simulado sem consultar o texto e ensaie uma compra com um caso válido e um caso de estoque insuficiente.
