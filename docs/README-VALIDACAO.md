# Validação final do RetroGames

A Aula 9 e as histórias C01 a C08 estão implementadas. Este checklist registra os testes confirmados e as verificações que o grupo ainda precisa fazer no ambiente de entrega.

## Já confirmado no WSL

- [x] `dotnet test RetroGames.sln` passou com 65 testes, zero falhas e um aviso `xUnit1051`.
- [x] `npm --prefix retrogames.web run build` gerou o build de produção.
- [x] A migração `database/005_modulo_compras.sql` rodou e a API iniciou.

Os resultados acima foram registrados antes da correção em `Program.cs`. A validação da versão de entrega está registrada na seção seguinte.

## Validação da versão de entrega

A partir da raiz do repositório:

```bash
dotnet test RetroGames.sln &&
npm --prefix retrogames.web ci &&
npm --prefix retrogames.web run build
```

- [x] No commit [`bbbab5b`](https://github.com/PedroBrassi/RetroGames/commit/bbbab5b), `dotnet test RetroGames.sln` passou com 65 testes, zero falhas e zero ignorados. `npm --prefix retrogames.web run build` concluiu com Vite 8.3.8.
- [x] A loja e a API foram usadas na validação local com MySQL de C04 e C06. O fluxo de preparação do banco e inicialização está no [README principal](../README.md).

## Cliente e checkout

| História | O que fazer | Resultado esperado |
|---|---|---|
| C01 | Criar conta com um e-mail de teste e tentar cadastrar o mesmo endereço novamente. | No primeiro cadastro, a sessão começa e o menu de cliente aparece. O endereço repetido é recusado com 409 e código 106. |
| C02 | Sair da conta, abrir `/carrinho` diretamente e entrar novamente. | A loja pede login e volta ao carrinho. Visitante e cliente não veem o menu de administração. |
| C03 | Adicionar um jogo em estoque, mudar a quantidade, recarregar e remover o item. Abrir também um jogo esgotado. | O carrinho conserva os itens após a recarga, recalcula o total e permite remover. O detalhe de jogo esgotado bloqueia a adição. |
| C04 e C05 | Anotar o estoque, comprar uma unidade e abrir **Meus pedidos**. | Um novo pedido **Pendente** aparece com jogo, quantidade, preço pago e total. O estoque baixa uma unidade. |
| C04 | Com um jogo que ainda tenha de 1 a 9 unidades, pedir uma unidade acima do estoque. | A API responde 409 com código 111. Nenhum pedido novo aparece e o estoque permanece igual ao valor de antes da tentativa. |
| C06 | Abrir o detalhe do pedido como dono. Em outra conta de cliente, abrir o mesmo endereço de detalhe. | O dono vê data, situação, itens e total. A outra conta recebe acesso negado, com 403 e código 113. |

- [x] [C04 — Checkout](https://github.com/PedroBrassi/RetroGames/issues/4) e [C06 — Detalhe do pedido](https://github.com/PedroBrassi/RetroGames/issues/6) concluídas, com evidências de API, interface e testes.
- [x] C01 e C02 concluídas, conforme confirmação de Pedro na revisão da sprint.
- [x] [C03 — Carrinho](https://github.com/PedroBrassi/RetroGames/issues/3#issuecomment-7265059369) e [C05 — Meus pedidos](https://github.com/PedroBrassi/RetroGames/issues/5#issuecomment-7264818892) concluídas, com validação registrada por Wagner.

## Administração, regressão e apresentação

| O que fazer | Resultado esperado |
|---|---|
| **C07** · Em **Administração → Pedidos**, filtrar os pendentes e mudar um pedido de teste para **Pago**. | O filtro lista a situação escolhida. O cliente vê **Pago** ao recarregar seu pedido. |
| **C08** · Criar um gênero temporário, editar o nome, tentar criar outro com o mesmo nome e excluir o temporário. Tentar excluir também um gênero vinculado a jogos. | Criação, edição e exclusão do temporário funcionam. Nome duplicado retorna 409 e código 107. Exclusão de gênero vinculado retorna 409 e código 108. |
| **Aula 8** · Confirmar com o usuário administrador que as telas de plataformas e jogos abrem e que ainda é possível atualizar um registro de teste. | As operações administrativas continuam funcionando após a alteração do antiforgery. |
| **Responsividade** · Conferir menu, carrinho, detalhe e tabela de pedidos em **360 px** e **1366 px**. | O menu abre e fecha, os controles ficam acessíveis e a tabela permite rolagem horizontal quando necessário. |

- [x] C07 concluída, conforme confirmação de Pedro na revisão da sprint.
- [x] [C08 — Gêneros](https://github.com/PedroBrassi/RetroGames/issues/8#issuecomment-7264783141) concluída, com validação registrada por Wagner.
- [x] A prévia estática do catálogo com três jogos de exemplo foi conferida no Edge em 360 px e 1366 px. Os cards e o campo de busca couberam nas duas larguras. A checagem de layout usou as fontes de fallback.
- [x] Na loja com a API ativa, Pedro confirmou a manutenção de uma plataforma e de um jogo de teste pela interface administrativa da Aula 8.
- [ ] Na loja com a API ativa, conferir menu, carrinho, detalhe e tabela de pedidos em 360 px e 1366 px, incluindo a navegação pelo catálogo.
- [ ] Quadro da sprint atualizado e acesso do professor ao quadro e ao GitHub conferido.

Registrem no quadro o cenário, o resultado e o commit testado. Se houver falha, anotem a rota, o status HTTP e o código da resposta. Usem contas de teste e ocultem senhas e cookies das capturas.
