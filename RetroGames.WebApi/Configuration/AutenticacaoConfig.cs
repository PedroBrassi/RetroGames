using Microsoft.AspNetCore.Authentication.Cookies;
using RetroGames.WebApi.ApiModels;

namespace RetroGames.WebApi.Configuration;

public static class AutenticacaoConfig
{
    public static IServiceCollection AddAutenticacao(
        this IServiceCollection servicos, IHostEnvironment ambiente)
    {
        servicos
            .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
            .AddCookie(opcoes =>
            {
                opcoes.Cookie.Name = "retrogames.sessao";
                opcoes.Cookie.HttpOnly = true;
                opcoes.Cookie.SameSite = SameSiteMode.Strict;
                opcoes.Cookie.SecurePolicy = ambiente.IsDevelopment()
                    ? CookieSecurePolicy.SameAsRequest
                    : CookieSecurePolicy.Always;
                opcoes.ExpireTimeSpan = TimeSpan.FromHours(2);
                opcoes.SlidingExpiration = true;

                opcoes.Events.OnRedirectToLogin = contexto => ResponderAsync(
                    contexto.HttpContext,
                    StatusCodes.Status401Unauthorized,
                    ResponseCodes.NAO_AUTENTICADO,
                    "Usuário não autenticado.");

                opcoes.Events.OnRedirectToAccessDenied = contexto => ResponderAsync(
                    contexto.HttpContext,
                    StatusCodes.Status403Forbidden,
                    ResponseCodes.ACESSO_NEGADO,
                    "Acesso negado.");
            });

        return servicos;
    }

    private static Task ResponderAsync(
        HttpContext contexto, int status, int codigo, string mensagem)
    {
        contexto.Response.StatusCode = status;

        return contexto.Response.WriteAsJsonAsync(
            new RetroGamesResponseApiModel
            {
                ResponseCode = codigo,
                ErrorMessage = mensagem
            },
            cancellationToken: contexto.RequestAborted);
    }
}
