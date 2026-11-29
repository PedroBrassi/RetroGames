using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class GeneroServiceTests
{
    private readonly Mock<IGeneroRepository> _generos = new();
    private readonly Mock<IJogoGeneroRepository> _vinculos = new();
    private readonly GeneroService _servico;

    public GeneroServiceTests()
    {
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.Genero).Returns(_generos.Object);
        repositorios.SetupGet(x => x.JogoGenero).Returns(_vinculos.Object);
        _servico = new GeneroService(repositorios.Object);
    }

    [Fact]
    public async Task Listar_RepositorioComGeneros_RetornaGeneros()
    {
        var esperados = new[] { new Genero { Id = 1, Nome = "Ação" } };
        _generos.Setup(x => x.ListarAsync()).ReturnsAsync(esperados);

        Assert.Same(esperados, await _servico.ListarAsync());
    }

    [Fact]
    public async Task Inserir_NomeLivre_RetornaIdENomeNormalizado()
    {
        var genero = new Genero { Nome = " Ação " };
        _generos.Setup(x => x.InserirAsync(genero)).ReturnsAsync(5);

        await _servico.InserirAsync(genero);

        Assert.Equal(5, genero.Id);
        Assert.Equal("Ação", genero.Nome);
    }

    [Fact]
    public async Task Alterar_MantemProprioNome_Grava()
    {
        var genero = new Genero { Id = 1, Nome = "Ação" };
        _generos.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(genero);

        await _servico.AlterarAsync(genero);

        _generos.Verify(x => x.ExisteComNomeAsync("Ação", 1), Times.Once);
        _generos.Verify(x => x.AlterarAsync(genero), Times.Once);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Inserir_NomeDuplicado_Lanca107(bool duranteGravacao)
    {
        if (duranteGravacao)
            _generos.Setup(x => x.InserirAsync(It.IsAny<Genero>())).ThrowsAsync(new RegistroDuplicadoException(new Exception()));
        else
            _generos.Setup(x => x.ExisteComNomeAsync("Ação", null)).ReturnsAsync(true);

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            _servico.InserirAsync(new Genero { Nome = "Ação" }));

        Assert.Equal(BusinessErrors.GENERO_NOME_DUPLICADO, erro.Erro);
        _generos.Verify(x => x.InserirAsync(It.IsAny<Genero>()), duranteGravacao ? Times.Once() : Times.Never());
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task Excluir_ValidaVinculosComJogos(bool possuiVinculo, bool vinculoConcorrente)
    {
        _generos.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(new Genero { Id = 1 });
        _vinculos.Setup(x => x.PossuiJogosAsync(1)).ReturnsAsync(possuiVinculo);
        if (vinculoConcorrente)
            _generos.Setup(x => x.ExcluirAsync(1)).ThrowsAsync(new GeneroReferenciadoException(new Exception()));

        if (possuiVinculo || vinculoConcorrente)
        {
            var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.ExcluirAsync(1));
            Assert.Equal(BusinessErrors.GENERO_POSSUI_JOGOS, erro.Erro);
        }
        else
        {
            await _servico.ExcluirAsync(1);
        }

        _generos.Verify(x => x.ExcluirAsync(1), possuiVinculo ? Times.Never() : Times.Once());
    }
}
