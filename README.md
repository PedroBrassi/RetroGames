# RetroGames

Loja acadêmica de jogos retrô usados, com catálogo público, contas de cliente, carrinho, pedidos e manutenção administrativa.

## Integrantes

| Nome | Matrícula |
|---|---|
| Aurélio Junior | `2024.2.08.008` |
| Pedro Brassi Luccas | `2022.2.08.009` |
| Wagner Donizete Gonçalves | `2019.1.08.047` |

## Funcionalidades

- **Catálogo:** busca, filtros por plataforma e gênero, paginação e detalhe de jogo.
- **Cliente:** cadastro com login automático, carrinho persistido no navegador, compra e histórico com detalhe.
- **Administração:** manutenção de jogos, plataformas e gêneros, listagem de pedidos com filtro e alteração de situação.
- **API:** sessão por cookie, autorização por perfil, antiforgery, FluentValidation e envelope de resposta.
- **Banco:** dez tabelas MySQL após a migração de compras. O exemplo inclui 20 jogos, seis plataformas e oito gêneros.
- **Testes:** xUnit v3 e Moq para os Services, com repositórios simulados. Inclui os cenários de compra, estoque e abortamento.

## Como rodar no Ubuntu ou WSL

Use Git, .NET SDK 10, Node.js 22.12+ ou 24 LTS, npm e MySQL 8. Rode os comandos na raiz do repositório, onde está `RetroGames.sln`.

### Banco

Em um banco novo, inicie o MySQL e execute os scripts na ordem abaixo.

```bash
sudo service mysql start
sudo mysql < database/001_criar_tabelas.sql &&
sudo mysql < database/002_inserir_dados_exemplo.sql &&
sudo mysql < database/005_modulo_compras.sql
```

Em um banco já usado nas aulas, aplique apenas `005_modulo_compras.sql`. Confira a estrutura e as opções de situação.

```bash
sudo mysql retrogames -e 'SHOW TABLES; SELECT * FROM tb_situacao_pedido ORDER BY co_situacao_pedido;'
```

### Configuração

Copie o modelo para `.env` se o arquivo ainda não existir.

```bash
cp -n .env.example .env
nano .env
git check-ignore .env
```

Preencha `ConnectionStrings__Default` com a conta local e configure `AdminInicial__Email` e `AdminInicial__Senha` quando ainda não houver administrador no banco. Caso use uma conta MySQL própria, execute os comandos abaixo dentro do cliente MySQL, substituindo o marcador pela senha local e usando a mesma conta e host no `.env`.

```sql
CREATE USER 'retrogames_dev'@'127.0.0.1' IDENTIFIED BY 'SUA_SENHA';
GRANT SELECT, INSERT, UPDATE, DELETE ON retrogames.* TO 'retrogames_dev'@'127.0.0.1';
```

### API e front-end

No primeiro terminal:

```bash
dotnet run --project RetroGames.WebApi --launch-profile http
```

No segundo terminal:

```bash
cd retrogames.web
npm ci
npm run dev -- --port 5173 --strictPort
```

Abra a loja no [Vite](http://localhost:5173) e consulte a API no [Swagger](http://localhost:5080/swagger). O Vite encaminha `/api` para a porta 5080.

### Testes e build

```bash
dotnet test RetroGames.sln
npm --prefix retrogames.web ci
npm --prefix retrogames.web run build
```

Os testes unitários podem rodar com o MySQL desligado. Para conferir a compra na loja, crie uma conta, abra um jogo em estoque, adicione-o ao carrinho e finalize. Em **Meus pedidos**, confira a situação, os itens e o preço pago. Entre como administrador para abrir **Pedidos** e **Gêneros**.

Para chamadas de escrita fora da loja, mantenha os cookies e obtenha o token em `GET /api/Autenticacao/csrf`. Envie o valor do cookie `XSRF-TOKEN` no header `X-CSRF-TOKEN`. Atualize-o após cadastro, login ou logout. A loja faz isso pelo Axios.

## Documentação

- [Especificação técnica, endpoints, tabelas e rastreabilidade](docs/ESPECIFICACAO.md)
- [Guia de estudos e simulado](docs/GUIA_DE_ESTUDOS.md)
- [Checklist de validação para a entrega](docs/README-VALIDACAO.md)
- [Documentação das aulas 1 a 8](docs/RetroGames-Aulas-01-a-08.md)
