using Microsoft.AspNetCore.Identity;
using Moq;
using RetroGames.Model.Constantes;
using RetroGames.Model.Model;
using RetroGames.Repository;
using RetroGames.Services;

namespace RetroGames.WebApi.UnitTests.Services;

public sealed class AutenticacaoServiceTests
{
    private readonly Mock<IUsuarioRepository> _usuarios = new();
    private readonly Mock<IPasswordHasher<Usuario>> _senhas = new();
    private readonly AutenticacaoService _servico;

    public AutenticacaoServiceTests()
    {
        var repositorios = new Mock<IRepositorySet>();
        repositorios.SetupGet(x => x.Usuario).Returns(_usuarios.Object);
        _servico = new AutenticacaoService(repositorios.Object, _senhas.Object);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Login_recusa_usuario_ausente_ou_inativo(bool existe)
    {
        _usuarios.Setup(x => x.BuscarPorEmailAsync("cliente@example.test"))
            .ReturnsAsync(existe ? new Usuario { Ativo = false } : null);

        Assert.Null(await _servico.AutenticarAsync(" cliente@example.test ", "entrada"));
        _senhas.Verify(x => x.VerifyHashedPassword(It.IsAny<Usuario>(), It.IsAny<string>(),
            It.IsAny<string>()), Times.Never);
    }

    [Theory]
    [InlineData(PasswordVerificationResult.Failed, false)]
    [InlineData(PasswordVerificationResult.Success, true)]
    [InlineData(PasswordVerificationResult.SuccessRehashNeeded, true)]
    public async Task Login_depende_da_verificacao_do_hash(PasswordVerificationResult resultado, bool aceito)
    {
        var usuario = new Usuario { Ativo = true, SenhaHash = "hash-falso" };
        _usuarios.Setup(x => x.BuscarPorEmailAsync("cliente@example.test")).ReturnsAsync(usuario);
        _senhas.Setup(x => x.VerifyHashedPassword(usuario, "hash-falso", "entrada")).Returns(resultado);

        Assert.Equal(aceito ? usuario : null, await _servico.AutenticarAsync("cliente@example.test", "entrada"));
    }

    [Fact]
    public async Task Administrador_existente_dispensa_configuracao_e_insercao()
    {
        _usuarios.Setup(x => x.ExisteAdministradorAsync()).ReturnsAsync(true);
        await _servico.GarantirAdministradorInicialAsync(null, null);
        _usuarios.Verify(x => x.InserirAsync(It.IsAny<Usuario>()), Times.Never);
    }

    [Theory]
    [InlineData(null, "entrada")]
    [InlineData("admin@example.test", null)]
    [InlineData("admin@example.test", "SUA_SENHA")]
    public async Task Exige_configuracao_valida_ao_criar_primeiro_administrador(string? email, string? senha)
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _servico.GarantirAdministradorInicialAsync(email, senha));
        _usuarios.Verify(x => x.InserirAsync(It.IsAny<Usuario>()), Times.Never);
    }

    [Fact]
    public async Task Administrador_inicial_persiste_hash_e_perfil_correto()
    {
        _senhas.Setup(x => x.HashPassword(It.IsAny<Usuario>(), "entrada")).Returns("hash-falso");

        await _servico.GarantirAdministradorInicialAsync(" admin@example.test ", "entrada");

        _usuarios.Verify(x => x.InserirAsync(It.Is<Usuario>(u => u.Email == "admin@example.test"
            && u.Ativo && u.IdPerfil == PerfilIds.Administrador && u.SenhaHash == "hash-falso")), Times.Once);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Trata_colisao_na_criacao_concorrente(bool administradorCriado)
    {
        _usuarios.SetupSequence(x => x.ExisteAdministradorAsync())
            .ReturnsAsync(false).ReturnsAsync(administradorCriado);
        _usuarios.Setup(x => x.InserirAsync(It.IsAny<Usuario>()))
            .ThrowsAsync(new RegistroDuplicadoException(new Exception()));

        var tarefa = _servico.GarantirAdministradorInicialAsync("admin@example.test", "entrada");
        if (administradorCriado)
            await tarefa;
        else
            await Assert.ThrowsAsync<InvalidOperationException>(() => tarefa);
    }

    [Fact]
    public async Task CadastrarCliente_EmailLivre_GravaHashEPerfilCliente()
    {
        _senhas.Setup(x => x.HashPassword(It.IsAny<Usuario>(), "entrada")).Returns("hash-falso");
        _usuarios.Setup(x => x.InserirAsync(It.IsAny<Usuario>())).ReturnsAsync(8);

        var cliente = await _servico.CadastrarClienteAsync(" Pessoa ", " pessoa@example.test ", "entrada");

        Assert.Equal(8, cliente.Id);
        Assert.Equal("Pessoa", cliente.Nome);
        Assert.Equal("pessoa@example.test", cliente.Email);
        Assert.Equal("hash-falso", cliente.SenhaHash);
        Assert.Equal(PerfilIds.Cliente, cliente.IdPerfil);
        Assert.True(cliente.Ativo);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task CadastrarCliente_EmailDuplicado_Lanca106(bool duranteGravacao)
    {
        if (duranteGravacao)
            _usuarios.Setup(x => x.InserirAsync(It.IsAny<Usuario>()))
                .ThrowsAsync(new RegistroDuplicadoException(new Exception()));
        else
            _usuarios.Setup(x => x.BuscarPorEmailAsync("pessoa@example.test")).ReturnsAsync(new Usuario());

        var erro = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            _servico.CadastrarClienteAsync("Pessoa", "pessoa@example.test", "entrada"));

        Assert.Equal(BusinessErrors.EMAIL_JA_CADASTRADO, erro.Erro);
        _usuarios.Verify(x => x.InserirAsync(It.IsAny<Usuario>()), duranteGravacao ? Times.Once() : Times.Never());
    }
}
