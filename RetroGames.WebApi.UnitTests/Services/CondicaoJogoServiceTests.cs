using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class CondicaoJogoServiceTests
{
    [Fact]
    public async Task Listar_RepositorioComCondicoes_RetornaCondicoes()
    {
        var esperadas = new[] { new CondicaoJogo { Id = 1, Descricao = "Novo" } };
        var condicoes = new Mock<ICondicaoJogoRepository>();
        condicoes.Setup(x => x.ListarAsync()).ReturnsAsync(esperadas);
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.CondicaoJogo).Returns(condicoes.Object);

        var obtidas = await new CondicaoJogoService(repositorios.Object).ListarAsync();

        Assert.Same(esperadas, obtidas);
    }
}
