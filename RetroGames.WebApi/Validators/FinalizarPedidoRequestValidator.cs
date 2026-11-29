using FluentValidation;
using RetroGames.WebApi.ApiModels;

namespace RetroGames.WebApi.Validators;

public sealed class FinalizarPedidoRequestValidator : AbstractValidator<FinalizarPedidoRequestApiModel>
{
    public FinalizarPedidoRequestValidator()
    {
        RuleFor(pedido => pedido.Itens).Cascade(CascadeMode.Stop).NotEmpty()
            .Must(itens => itens.All(item => item is not null))
            .WithMessage("Todos os itens devem ser preenchidos.")
            .Must(itens => itens.GroupBy(item => item.IdJogo)
                .All(grupo => grupo.Sum(item => (long)item.Quantidade) <= 10))
            .WithMessage("A quantidade total de cada jogo deve ser de 1 a 10.");

        RuleForEach(pedido => pedido.Itens).ChildRules(item =>
        {
            item.RuleFor(x => x.IdJogo).GreaterThan(0);
            item.RuleFor(x => x.Quantidade).InclusiveBetween(1, 10);
        });
    }
}
