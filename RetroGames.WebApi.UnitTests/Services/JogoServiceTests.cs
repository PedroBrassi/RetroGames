using System.Transactions;
using Moq;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class JogoServiceTests
{
    private readonly Mock<IJogoRepository> _jogos = new();
    private readonly Mock<IJogoGeneroRepository> _vinculos = new();
    private readonly Mock<IPlataformaRepository> _plataformas = new();
    private readonly Mock<ICondicaoJogoRepository> _condicoes = new();
    private readonly Mock<IGeneroRepository> _generos = new();
    private readonly Mock<IUsuarioAtualService> _usuario = new();
    private readonly JogoService _servico;
    private readonly Jogo _jogo = new() { Id = 7, Nome = " Metroid ", IdPlataforma = 1, IdCondicaoJogo = 2 };

    public JogoServiceTests()
    {
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.Jogo).Returns(_jogos.Object);
        repositorios.SetupGet(x => x.JogoGenero).Returns(_vinculos.Object);
        repositorios.SetupGet(x => x.Plataforma).Returns(_plataformas.Object);
        repositorios.SetupGet(x => x.CondicaoJogo).Returns(_condicoes.Object);
        repositorios.SetupGet(x => x.Genero).Returns(_generos.Object);
        var plataforma = new Plataforma { Id = 1, Nome = "NES" };
        _plataformas.Setup(x => x.BuscarPorIdAsync(1)).ReturnsAsync(plataforma);
        _plataformas.Setup(x => x.ListarAsync()).ReturnsAsync(new[] { plataforma });
        _condicoes.Setup(x => x.ListarAsync()).ReturnsAsync(new[] { new CondicaoJogo { Id = 2, Descricao = "Usado" } });
        _generos.Setup(x => x.ListarAsync()).ReturnsAsync(new[]
        {
            new Genero { Id = 3, Nome = "Plataforma" },
            new Genero { Id = 4, Nome = "Ação" }
        });
        _vinculos.Setup(x => x.ListarPorJogosAsync(It.IsAny<IReadOnlyCollection<int>>()))
            .ReturnsAsync(new[] { new JogoGenero { IdJogo = 7, IdGenero = 3 }, new JogoGenero { IdJogo = 7, IdGenero = 4 } });
        _servico = new JogoService(repositorios.Object, _usuario.Object);
    }

    [Theory]
    [InlineData(false, true, false)]
    [InlineData(true, false, false)]
    [InlineData(true, true, true)]
    public async Task Listagem_aplica_filtro_de_genero_e_papel_para_inativos(bool admin, bool solicitou, bool incluir)
    {
        _usuario.SetupGet(x => x.EhAdministrador).Returns(admin);
        _vinculos.Setup(x => x.ListarTodosAsync()).ReturnsAsync(new[]
        {
            new JogoGenero { IdJogo = 7, IdGenero = 3 },
            new JogoGenero { IdJogo = 8, IdGenero = 4 }
        });
        _jogos.Setup(x => x.ListarAsync(2, 5, "Metroid", 1, It.IsAny<IReadOnlyCollection<int>>(), incluir))
            .ReturnsAsync((Array.Empty<Jogo>(), 6));

        var resultado = await _servico.ListarAsync(2, 5, "Metroid", 1, 3, solicitou);

        Assert.Empty(resultado.Itens);
        Assert.Equal(6, resultado.Total);
        _jogos.Verify(x => x.ListarAsync(2, 5, "Metroid", 1,
            It.Is<IReadOnlyCollection<int>>(ids => ids.SequenceEqual(new[] { 7 })), incluir), Times.Once);
    }

    [Fact]
    public async Task Jogo_inexistente_retorna_erro_de_negocio()
    {
        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.BuscarPorIdAsync(99));
        Assert.Equal(BusinessErrors.JogoNaoEncontrado, erro.Erro);
    }

    [Fact]
    public async Task Jogo_inativo_fica_oculto_ao_publico_e_aparece_ao_admin_com_generos_ordenados()
    {
        _jogos.Setup(x => x.BuscarPorIdAsync(7)).ReturnsAsync(_jogo);
        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.BuscarPorIdAsync(7));
        Assert.Equal(BusinessErrors.JogoNaoEncontrado, erro.Erro);

        _usuario.SetupGet(x => x.EhAdministrador).Returns(true);
        var detalhe = await _servico.BuscarPorIdAsync(7);
        Assert.Equal(new[] { "Ação", "Plataforma" }, detalhe.Generos.Select(x => x.Nome));
    }

    [Theory]
    [InlineData(9, 2, 3, 100)]
    [InlineData(1, 9, 3, 104)]
    [InlineData(1, 2, 9, 105)]
    [InlineData(1, 2, 0, 105)]
    public async Task Cadastro_recusa_referencias_invalidas_sem_gravar(int plataforma, int condicao, int genero, int codigo)
    {
        _jogo.IdPlataforma = plataforma;
        _jogo.IdCondicaoJogo = condicao;
        var generos = genero == 0 ? Array.Empty<int>() : new[] { genero };

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.InserirAsync(_jogo, generos));

        Assert.Equal(codigo, erro.Erro.Codigo);
        _jogos.Verify(x => x.InserirAsync(It.IsAny<Jogo>()), Times.Never);
    }

    [Fact]
    public async Task Cadastro_ativa_jogo_e_grava_vinculos_distintos_na_mesma_transacao()
    {
        _jogos.Setup(x => x.InserirAsync(_jogo)).Callback(() => Assert.NotNull(Transaction.Current)).ReturnsAsync(7);
        _jogos.Setup(x => x.BuscarPorIdAsync(7)).ReturnsAsync(_jogo);
        _vinculos.Setup(x => x.InserirAsync(7, It.IsAny<IReadOnlyCollection<int>>()))
            .Callback(() => Assert.NotNull(Transaction.Current)).Returns(Task.CompletedTask);

        await _servico.InserirAsync(_jogo, new[] { 3, 3 });

        Assert.Equal("Metroid", _jogo.Nome);
        Assert.True(_jogo.Ativo);
        _vinculos.Verify(x => x.InserirAsync(7,
            It.Is<IReadOnlyCollection<int>>(ids => ids.SequenceEqual(new[] { 3 }))), Times.Once);
    }

    [Fact]
    public async Task Edicao_substitui_vinculos_na_ordem_e_preserva_flag_ativo()
    {
        _jogos.Setup(x => x.BuscarPorIdAsync(7)).ReturnsAsync(_jogo);
        var etapas = new List<string>();
        _jogos.Setup(x => x.AlterarAsync(_jogo)).Returns(() => Registrar("alterar"));
        _vinculos.Setup(x => x.RemoverPorJogoAsync(7)).Returns(() => Registrar("remover"));
        _vinculos.Setup(x => x.InserirAsync(7, It.IsAny<IReadOnlyCollection<int>>())).Returns(() => Registrar("inserir"));

        await _servico.AlterarAsync(_jogo, new[] { 3 });

        Assert.False(_jogo.Ativo);
        Assert.Equal(new[] { "alterar", "remover", "inserir" }, etapas);

        Task Registrar(string etapa)
        {
            Assert.NotNull(Transaction.Current);
            etapas.Add(etapa);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task Desativacao_exige_jogo_existente()
    {
        await Assert.ThrowsAsync<BusinessRuleException>(() => _servico.DesativarAsync(7));
        _jogos.Verify(x => x.DesativarAsync(7), Times.Never);

        _jogos.Setup(x => x.BuscarPorIdAsync(7)).ReturnsAsync(_jogo);
        await _servico.DesativarAsync(7);
        _jogos.Verify(x => x.DesativarAsync(7), Times.Once);
    }

    [Fact]
    public async Task Listar_SemFiltroDeGenero_CompoePlataformaECondicao()
    {
        _jogos.Setup(x => x.ListarAsync(1, 10, null, null, null, false))
            .ReturnsAsync((new[] { _jogo }, 1));

        var resultado = await _servico.ListarAsync(1, 10);
        var item = Assert.Single(resultado.Itens);

        Assert.Equal("NES", item.NomePlataforma);
        Assert.Equal("Usado", item.DescricaoCondicaoJogo);
        _vinculos.Verify(x => x.ListarTodosAsync(), Times.Never);
    }
}
