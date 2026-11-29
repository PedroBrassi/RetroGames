using System.Transactions;
using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class PedidoServiceTests
{
    private readonly Mock<IPedidoRepository> _pedidos = new();
    private readonly Mock<IItemPedidoRepository> _itens = new();
    private readonly Mock<IJogoRepository> _jogos = new();
    private readonly Mock<ISituacaoPedidoRepository> _situacoes = new();
    private readonly PedidoService _servico;

    public PedidoServiceTests()
    {
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.Pedido).Returns(_pedidos.Object);
        repositorios.SetupGet(x => x.ItemPedido).Returns(_itens.Object);
        repositorios.SetupGet(x => x.Jogo).Returns(_jogos.Object);
        repositorios.SetupGet(x => x.SituacaoPedido).Returns(_situacoes.Object);
        _situacoes.Setup(x => x.ListarAsync()).ReturnsAsync(new[]
        {
            new SituacaoPedido { Id = 1, Descricao = "Pendente" },
            new SituacaoPedido { Id = 2, Descricao = "Pago" }
        });
        _servico = new PedidoService(repositorios.Object);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Finalizar_JogoAusenteOuInativo_Lanca110(bool existe)
    {
        _jogos.Setup(x => x.BuscarParaCompraAsync(7))
            .ReturnsAsync(existe ? new Jogo { Id = 7, Ativo = false } : null);

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            _servico.FinalizarAsync(9, new[] { new SolicitarItemPedidoServiceModel(7, 1) }));

        Assert.Equal(BusinessErrors.JOGO_INDISPONIVEL, erro.Erro);
        ConferirSemGravacao();
    }

    [Fact]
    public async Task Finalizar_SegundoJogoSemEstoque_Lanca111SemGravar()
    {
        _jogos.Setup(x => x.BuscarParaCompraAsync(7)).ReturnsAsync(new Jogo { Id = 7, Ativo = true, Estoque = 1 });
        _jogos.Setup(x => x.BuscarParaCompraAsync(8)).ReturnsAsync(new Jogo { Id = 8, Ativo = true, Estoque = 0 });

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.FinalizarAsync(9,
            new[] { new SolicitarItemPedidoServiceModel(7, 1), new SolicitarItemPedidoServiceModel(8, 1) }));

        Assert.Equal(BusinessErrors.ESTOQUE_INSUFICIENTE, erro.Erro);
        ConferirSemGravacao();
    }

    [Fact]
    public async Task Finalizar_ItensValidos_GravaPendenteComPrecoDoBancoEmUmaTransacao()
    {
        var transacoes = new List<string>();
        void RegistrarTransacao()
        {
            var transacao = Assert.IsAssignableFrom<Transaction>(Transaction.Current);
            transacoes.Add(transacao.TransactionInformation.LocalIdentifier);
        }

        _jogos.Setup(x => x.BuscarParaCompraAsync(7)).Callback(RegistrarTransacao)
            .ReturnsAsync(new Jogo { Id = 7, Nome = "Metroid", Ativo = true, Estoque = 3, Preco = 12.50m });
        _pedidos.Setup(x => x.InserirAsync(It.IsAny<Pedido>())).Callback(RegistrarTransacao).ReturnsAsync(5);
        _itens.Setup(x => x.InserirAsync(It.IsAny<ItemPedido>())).Callback(RegistrarTransacao).Returns(Task.CompletedTask);
        _jogos.Setup(x => x.BaixarEstoqueAsync(7, 3)).Callback(RegistrarTransacao).Returns(Task.CompletedTask);

        var resultado = await _servico.FinalizarAsync(9,
            new[] { new SolicitarItemPedidoServiceModel(7, 1), new SolicitarItemPedidoServiceModel(7, 2) });

        Assert.Equal(5, resultado.Pedido.Id);
        Assert.Equal(9, resultado.Pedido.IdUsuario);
        Assert.Equal("Pendente", resultado.Situacao);
        Assert.Equal(1, resultado.Pedido.IdSituacaoPedido);
        Assert.Equal(DateTimeKind.Utc, resultado.Pedido.Data.Kind);
        Assert.Equal(37.50m, resultado.Pedido.Total);
        Assert.Single(resultado.Itens);
        Assert.Equal(4, transacoes.Count);
        Assert.Single(transacoes.Distinct());
        _itens.Verify(x => x.InserirAsync(It.Is<ItemPedido>(i =>
            i.IdPedido == 5 && i.IdJogo == 7 && i.Quantidade == 3 && i.ValorUnitario == 12.50m)), Times.Once);
    }

    [Fact]
    public async Task Finalizar_FalhaAoGravarItem_AbortaTransacao()
    {
        var conclusao = new TaskCompletionSource<TransactionStatus>();
        _jogos.Setup(x => x.BuscarParaCompraAsync(7))
            .ReturnsAsync(new Jogo { Id = 7, Ativo = true, Estoque = 1 });
        _pedidos.Setup(x => x.InserirAsync(It.IsAny<Pedido>())).Callback(() =>
        {
            Transaction.Current!.TransactionCompleted += (_, args) =>
                conclusao.TrySetResult(args.Transaction!.TransactionInformation.Status);
        }).ReturnsAsync(5);
        _itens.Setup(x => x.InserirAsync(It.IsAny<ItemPedido>())).ThrowsAsync(new InvalidOperationException());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _servico.FinalizarAsync(9, new[] { new SolicitarItemPedidoServiceModel(7, 1) }));

        Assert.Equal(TransactionStatus.Aborted, await conclusao.Task.WaitAsync(TimeSpan.FromSeconds(2)));
        _jogos.Verify(x => x.BaixarEstoqueAsync(It.IsAny<int>(), It.IsAny<int>()), Times.Never);
    }

    [Fact]
    public async Task ListarMeus_FiltraPeloIdDaSessaoECompõeItens()
    {
        var pedido = PrepararPedido();
        _pedidos.Setup(x => x.ListarAsync(9, null)).ReturnsAsync(new[] { pedido });

        var detalhe = Assert.Single(await _servico.ListarMeusAsync(9));

        Assert.Equal("Metroid", Assert.Single(detalhe.Itens).NomeJogo);
        Assert.Equal("Pendente", detalhe.Situacao);
        _pedidos.Verify(x => x.ListarAsync(9, null), Times.Once);
    }

    [Theory]
    [InlineData(9, false, true)]
    [InlineData(8, true, true)]
    [InlineData(8, false, false)]
    public async Task BuscarPorId_RespeitaPropriedadeDoPedido(int idUsuario, bool admin, bool permitido)
    {
        PrepararPedido();

        if (permitido)
        {
            var detalhe = await _servico.BuscarPorIdAsync(5, idUsuario, admin);
            Assert.Equal(9, detalhe.Pedido.IdUsuario);
        }
        else
        {
            var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.BuscarPorIdAsync(5, idUsuario, admin));
            Assert.Equal(BusinessErrors.PEDIDO_DE_OUTRO_USUARIO, erro.Erro);
            _itens.Verify(x => x.ListarPorPedidosAsync(It.IsAny<IReadOnlyCollection<int>>()), Times.Never);
        }
    }

    [Fact]
    public async Task BuscarOuAlterar_PedidoInexistente_Lanca109()
    {
        var busca = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.BuscarPorIdAsync(5, 9, true));
        var alteracao = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.AlterarSituacaoAsync(5, 2));

        Assert.Equal(BusinessErrors.PEDIDO_NAO_ENCONTRADO, busca.Erro);
        Assert.Equal(BusinessErrors.PEDIDO_NAO_ENCONTRADO, alteracao.Erro);
    }

    [Fact]
    public async Task Listar_FiltroValido_UsaSituacaoSemRestringirUsuario()
    {
        _pedidos.Setup(x => x.ListarAsync(null, 2)).ReturnsAsync(Array.Empty<Pedido>());

        Assert.Empty(await _servico.ListarAsync(2));
        _pedidos.Verify(x => x.ListarAsync(null, 2), Times.Once);
    }

    [Fact]
    public async Task AlterarSituacao_ValidaSituacaoAntesDeGravar()
    {
        PrepararPedido();
        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.AlterarSituacaoAsync(5, 99));
        Assert.Equal(BusinessErrors.SITUACAO_NAO_ENCONTRADA, erro.Erro);
        _pedidos.Verify(x => x.AlterarSituacaoAsync(5, 99), Times.Never);

        await _servico.AlterarSituacaoAsync(5, 2);
        _pedidos.Verify(x => x.AlterarSituacaoAsync(5, 2), Times.Once);
    }

    private Pedido PrepararPedido()
    {
        var pedido = new Pedido { Id = 5, IdUsuario = 9, IdSituacaoPedido = 1 };
        _pedidos.Setup(x => x.BuscarPorIdAsync(5)).ReturnsAsync(pedido);
        _itens.Setup(x => x.ListarPorPedidosAsync(It.IsAny<IReadOnlyCollection<int>>()))
            .ReturnsAsync(new[] { new ItemPedido { IdPedido = 5, IdJogo = 7, Quantidade = 1, ValorUnitario = 8m } });
        _jogos.Setup(x => x.ListarAsync(1, 1, null, null, It.IsAny<IReadOnlyCollection<int>>(), true))
            .ReturnsAsync((new[] { new Jogo { Id = 7, Nome = "Metroid" } }, 1));
        return pedido;
    }

    private void ConferirSemGravacao()
    {
        _pedidos.Verify(x => x.InserirAsync(It.IsAny<Pedido>()), Times.Never);
        _itens.Verify(x => x.InserirAsync(It.IsAny<ItemPedido>()), Times.Never);
        _jogos.Verify(x => x.BaixarEstoqueAsync(It.IsAny<int>(), It.IsAny<int>()), Times.Never);
    }
}
