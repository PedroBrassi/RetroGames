using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RetroGames.Services;
using RetroGames.WebApi.ApiModels;
using RetroGames.WebApi.Extensions;

namespace RetroGames.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AutenticacaoController : ControllerBase
{
    private readonly IAutenticacaoService _servico;

    public AutenticacaoController(IAutenticacaoService servico)
    {
        _servico = servico;
    }

    [AllowAnonymous]
    [HttpGet("csrf")]
    public ActionResult<RetroGamesResponseApiModel> Csrf([FromServices] IAntiforgery antiforgery)
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken!, new CookieOptions
        {
            HttpOnly = false,
            SameSite = SameSiteMode.Strict,
            Secure = Request.IsHttps,
            Path = "/"
        });
        return Ok(new RetroGamesResponseApiModel());
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>>>
        Login([FromBody] LoginRequestApiModel request)
    {
        var usuario = await _servico.AutenticarAsync(request.Email, request.Senha);
        if (usuario is null)
        {
            return Unauthorized(new RetroGamesResponseApiModel
            {
                ResponseCode = ResponseCodes.CREDENCIAIS_INVALIDAS,
                ErrorMessage = "E-mail ou senha inválidos."
            });
        }

        var dados = usuario.ParaResponseLogado();
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            dados.ParaClaimsPrincipal());
        Response.Cookies.Delete("XSRF-TOKEN", new CookieOptions { Path = "/" });

        return Ok(new RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = dados
        });
    }

    [HttpPost("logout")]
    public async Task<ActionResult<RetroGamesResponseApiModel>> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        Response.Cookies.Delete("XSRF-TOKEN", new CookieOptions { Path = "/" });

        return Ok(new RetroGamesResponseApiModel
        {
            ResponseCode = ResponseCodes.SUCESSO
        });
    }

    [HttpGet("eu")]
    public ActionResult<RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>> Eu()
    {
        var id = User.ObterIdUsuario();
        var nome = User.FindFirst(ClaimTypes.Name)?.Value;
        var email = User.FindFirst(ClaimTypes.Email)?.Value;
        var perfil = User.FindFirst(ClaimTypes.Role)?.Value;

        if (id is null || nome is null || email is null || perfil is null)
        {
            return Challenge();
        }

        return Ok(new RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = new UsuarioLogadoResponseApiModel(id.Value, nome, email, perfil)
        });
    }

    [AllowAnonymous]
    [HttpPost("cadastrar")]
    public async Task<ActionResult<RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>>>
        CadastrarCliente([FromBody] CadastrarClienteRequestApiModel request)
    {
        var cliente = await _servico.CadastrarClienteAsync(request.Nome, request.Email, request.Senha);
        var dados = cliente.ParaResponseLogado();
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme, dados.ParaClaimsPrincipal());
        Response.Cookies.Delete("XSRF-TOKEN", new CookieOptions { Path = "/" });
        return StatusCode(StatusCodes.Status201Created, new RetroGamesResponseApiModel<UsuarioLogadoResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = dados
        });
    }
}
