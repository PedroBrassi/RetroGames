using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class PlataformaServiceTests
{
    private readonly Mock<IPlataformaRepository> _plataformas = new();
    private readonly PlataformaService _servico;

    public PlataformaServiceTests()
    {
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.Plataforma).Returns(_plataformas.Object);
        _servico = new PlataformaService(repositorios.Object);
    }

    [Fact]
    public async Task Busca_de_plataforma_inexistente_retorna_erro_de_negocio()
    {
        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.BuscarPorIdAsync(9));
        Assert.Equal(BusinessErrors.PlataformaNaoEncontrada, erro.Erro);
    }

    [Fact]
    public async Task Cadastro_retorna_id_e_remove_espacos_do_nome()
    {
        var entrada = new Plataforma { Nome = "  Nintendo 64  " };
        _plataformas.Setup(x => x.InserirAsync(entrada)).ReturnsAsync(8);

        var plataforma = await _servico.InserirAsync(entrada);

        Assert.Equal(8, plataforma.Id);
        Assert.Equal("Nintendo 64", plataforma.Nome);
        _plataformas.Verify(x => x.ExisteComNomeAsync("Nintendo 64", null), Times.Once);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Bloqueia_nome_duplicado_no_cadastro_ou_edicao(bool alterar)
    {
        var entrada = new Plataforma { Id = 1, Nome = " NES " };
        _plataformas.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(entrada);
        _plataformas.Setup(x => x.ExisteComNomeAsync("NES", alterar ? 1 : null)).ReturnsAsync(true);

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => alterar
            ? _servico.AlterarAsync(entrada) : _servico.InserirAsync(entrada));

        Assert.Equal(BusinessErrors.PlataformaNomeDuplicado, erro.Erro);
        _plataformas.Verify(x => x.InserirAsync(It.IsAny<Plataforma>()), Times.Never);
        _plataformas.Verify(x => x.AlterarAsync(It.IsAny<Plataforma>()), Times.Never);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Traduz_colisao_na_gravacao_em_erro_de_nome_duplicado(bool alterar)
    {
        var entrada = new Plataforma { Id = 1, Nome = "NES" };
        var colisao = new RegistroDuplicadoException(new Exception());
        _plataformas.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(entrada);
        _plataformas.Setup(x => x.InserirAsync(entrada)).ThrowsAsync(colisao);
        _plataformas.Setup(x => x.AlterarAsync(entrada)).ThrowsAsync(colisao);

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => alterar
            ? _servico.AlterarAsync(entrada) : _servico.InserirAsync(entrada));

        Assert.Equal(BusinessErrors.PlataformaNomeDuplicado, erro.Erro);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Exclusao_so_grava_quando_nao_ha_jogos_vinculados(bool vinculada)
    {
        _plataformas.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(new Plataforma { Id = 1 });
        _plataformas.Setup(x => x.PossuiJogosAsync(1)).ReturnsAsync(vinculada);

        if (vinculada)
        {
            var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.ExcluirAsync(1));
            Assert.Equal(BusinessErrors.PlataformaPossuiJogos, erro.Erro);
        }
        else
        {
            await _servico.ExcluirAsync(1);
        }

        _plataformas.Verify(x => x.ExcluirAsync(1), vinculada ? Times.Never() : Times.Once());
    }

    [Fact]
    public async Task Alterar_MantemProprioNome_Grava()
    {
        var plataforma = new Plataforma { Id = 1, Nome = "NES" };
        _plataformas.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(plataforma);

        await _servico.AlterarAsync(plataforma);

        _plataformas.Verify(x => x.ExisteComNomeAsync("NES", 1), Times.Once);
        _plataformas.Verify(x => x.AlterarAsync(plataforma), Times.Once);
    }
}
