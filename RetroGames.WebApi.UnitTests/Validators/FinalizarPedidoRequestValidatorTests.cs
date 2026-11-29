using RetroGames.WebApi.ApiModels;
using RetroGames.WebApi.Validators;

namespace RetroGames.WebApi.UnitTests.Validators;

public sealed class FinalizarPedidoRequestValidatorTests
{
    private readonly FinalizarPedidoRequestValidator _validator = new();

    [Fact]
    public void CarrinhoVazio_EhInvalido()
    {
        Assert.False(_validator.Validate(new FinalizarPedidoRequestApiModel([])).IsValid);
    }

    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(10, true)]
    [InlineData(11, false)]
    public void Quantidade_ValidaOsLimites(int quantidade, bool valido)
    {
        Assert.Equal(valido, _validator.Validate(new FinalizarPedidoRequestApiModel([new(1, quantidade)])).IsValid);
    }

    [Fact]
    public void MesmoJogo_QuantidadesSomadasAcimaDoLimite_EhInvalido()
    {
        Assert.False(_validator.Validate(new FinalizarPedidoRequestApiModel([new(1, 6), new(1, 5)])).IsValid);
    }
}
