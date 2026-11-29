using Microsoft.AspNetCore.Mvc.Core.Infrastructure;
using Microsoft.AspNetCore.Mvc.Filters;

namespace RetroGames.WebApi.Filters;

public sealed class RespostaAntiforgeryFilter : IAlwaysRunResultFilter
{
    public void OnResultExecuting(ResultExecutingContext contexto)
    {
        if (contexto.Result is IAntiforgeryValidationFailedResult)
        {
            contexto.Result = FluentValidationFilter.CriarResposta(
                new[] { (Campo: "csrf", Mensagem: "Token de segurança inválido ou expirado.") });
        }
    }

    public void OnResultExecuted(ResultExecutedContext contexto) { }
}
