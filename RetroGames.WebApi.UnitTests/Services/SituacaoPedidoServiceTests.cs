using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class SituacaoPedidoServiceTests
{
    [Fact]
    public async Task Listar_TabelaDeSituacoes_RetornaOpcoes()
    {
        var dados = new[] { new SituacaoPedido { Id = 1, Descricao = "Pendente" } };
        var situacoes = new Mock<ISituacaoPedidoRepository>();
        situacoes.Setup(x => x.ListarAsync()).ReturnsAsync(dados);
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.SituacaoPedido).Returns(situacoes.Object);
        Assert.Same(dados, await new SituacaoPedidoService(repositorios.Object).ListarAsync());
    }
}
