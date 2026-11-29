using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RetroGames.Services;
using RetroGames.WebApi.ApiModels;
using RetroGames.WebApi.Configuration;

namespace RetroGames.WebApi.Controllers;

[ApiController]
[Authorize(Policy = Politicas.Administrador)]
[Route("api/[controller]")]
public sealed class SituacaoPedidoController(ISituacaoPedidoService servico) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<RetroGamesResponseApiModel<SituacaoPedidoResponseApiModel[]>>> Listar()
    {
        var situacoes = await servico.ListarAsync();
        return Ok(new RetroGamesResponseApiModel<SituacaoPedidoResponseApiModel[]>
        {
            Data = situacoes.Select(x => new SituacaoPedidoResponseApiModel(x.Id, x.Descricao)).ToArray()
        });
    }
}
