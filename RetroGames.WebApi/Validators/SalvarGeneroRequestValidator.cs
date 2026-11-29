using FluentValidation;
using RetroGames.WebApi.ApiModels;

namespace RetroGames.WebApi.Validators;

public sealed class SalvarGeneroRequestValidator : AbstractValidator<SalvarGeneroRequestApiModel>
{
    public SalvarGeneroRequestValidator()
    {
        RuleFor(x => x.Nome).NotEmpty().MaximumLength(50);
    }
}
