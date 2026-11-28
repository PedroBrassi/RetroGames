using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Cookies;
using RetroGames.Model.Constantes;
using RetroGames.Model.Model;
using RetroGames.WebApi.ApiModels;

namespace RetroGames.WebApi.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static UsuarioLogadoResponseApiModel ParaResponseLogado(this Usuario usuario)
    {
        var perfil = usuario.IdPerfil switch
        {
            PerfilIds.Administrador => Perfis.Administrador,
            PerfilIds.Cliente => Perfis.Cliente,
            _ => throw new InvalidOperationException("Perfil de usuário não reconhecido.")
        };

        return new UsuarioLogadoResponseApiModel(
            usuario.Id, usuario.Nome, usuario.Email, perfil);
    }

    public static ClaimsPrincipal ParaClaimsPrincipal(this UsuarioLogadoResponseApiModel usuario)
    {
        Claim[] claims =
        [
            new(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new(ClaimTypes.Name, usuario.Nome),
            new(ClaimTypes.Email, usuario.Email),
            new(ClaimTypes.Role, usuario.Perfil)
        ];

        return new ClaimsPrincipal(new ClaimsIdentity(
            claims, CookieAuthenticationDefaults.AuthenticationScheme));
    }

    public static int? ObterIdUsuario(this ClaimsPrincipal principal)
    {
        var id = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(id, out var resultado) ? resultado : null;
    }
}
