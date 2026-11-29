using RetroGames.Model.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RetroGames.Services;
using RetroGames.WebApi.ApiModels;
using RetroGames.WebApi.Configuration;
using RetroGames.WebApi.Mappers;

namespace RetroGames.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class GeneroController : ControllerBase
{
    private readonly IGeneroService _servico;

    public GeneroController(IGeneroService servico)
    {
        _servico = servico;
    }

    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<RetroGamesResponseApiModel<ListarGeneroResponseApiModel[]>>>
        Listar()
    {
        var plataformas = await _servico.ListarAsync();

        return Ok(new RetroGamesResponseApiModel<ListarGeneroResponseApiModel[]>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = plataformas.Select(plataforma => plataforma.ParaResponse()).ToArray()
        });
    }

    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<RetroGamesResponseApiModel<ListarGeneroResponseApiModel>>>
        ListarPorId(int id)
    {
        var plataforma = await _servico.BuscarPorIdAsync(id);

        return Ok(new RetroGamesResponseApiModel<ListarGeneroResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = plataforma.ParaResponse()
        });
    }

    [Authorize(Policy = Politicas.Administrador)]
    [HttpPost]
    public async Task<ActionResult<RetroGamesResponseApiModel<ListarGeneroResponseApiModel>>>
        Inserir([FromBody] SalvarGeneroRequestApiModel request)
    {
        var criada = await _servico.InserirAsync(new Genero { Nome = request.Nome });

        var resposta = new RetroGamesResponseApiModel<ListarGeneroResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = criada.ParaResponse()
        };

        return CreatedAtAction(nameof(ListarPorId), new { id = criada.Id }, resposta);
    }

    [Authorize(Policy = Politicas.Administrador)]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<RetroGamesResponseApiModel<ListarGeneroResponseApiModel>>>
        Alterar(int id, [FromBody] SalvarGeneroRequestApiModel request)
    {
        await _servico.AlterarAsync(new Genero { Id = id, Nome = request.Nome });
        var alterada = await _servico.BuscarPorIdAsync(id);

        return Ok(new RetroGamesResponseApiModel<ListarGeneroResponseApiModel>
        {
            ResponseCode = ResponseCodes.SUCESSO,
            Data = alterada.ParaResponse()
        });
    }

    [Authorize(Policy = Politicas.Administrador)]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<RetroGamesResponseApiModel>> Excluir(int id)
    {
        await _servico.ExcluirAsync(id);

        return Ok(new RetroGamesResponseApiModel
        {
            ResponseCode = ResponseCodes.SUCESSO
        });
    }
}