using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RetroGames.Model.Constantes;
using RetroGames.Services;
using RetroGames.WebApi.ApiModels;
using RetroGames.WebApi.Configuration;
using RetroGames.WebApi.Extensions;
using RetroGames.WebApi.Mappers;

namespace RetroGames.WebApi.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class PedidoController(IPedidoService servico) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<RetroGamesResponseApiModel<PedidoResponseApiModel>>> Finalizar(
        [FromBody] FinalizarPedidoRequestApiModel request)
    {
        if (User.ObterIdUsuario() is not int idUsuario) return Challenge();
        var itens = request.Itens.Select(item =>
            new SolicitarItemPedidoServiceModel(item.IdJogo, item.Quantidade)).ToArray();
        var pedido = await servico.FinalizarAsync(idUsuario, itens);
        return CreatedAtAction(nameof(Detalhar), new { id = pedido.Pedido.Id },
            new RetroGamesResponseApiModel<PedidoResponseApiModel> { Data = pedido.ParaResponse() });
    }

    [HttpGet("meus")]
    public async Task<ActionResult<RetroGamesResponseApiModel<PedidoResponseApiModel[]>>> ListarMeus()
    {
        if (User.ObterIdUsuario() is not int idUsuario) return Challenge();
        var pedidos = await servico.ListarMeusAsync(idUsuario);
        return Ok(new RetroGamesResponseApiModel<PedidoResponseApiModel[]>
        {
            Data = pedidos.Select(pedido => pedido.ParaResponse()).ToArray()
        });
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RetroGamesResponseApiModel<PedidoResponseApiModel>>> Detalhar(int id)
    {
        if (User.ObterIdUsuario() is not int idUsuario) return Challenge();
        var pedido = await servico.BuscarPorIdAsync(id, idUsuario, User.IsInRole(Perfis.Administrador));
        return Ok(new RetroGamesResponseApiModel<PedidoResponseApiModel> { Data = pedido.ParaResponse() });
    }

    [Authorize(Policy = Politicas.Administrador)]
    [HttpGet]
    public async Task<ActionResult<RetroGamesResponseApiModel<PedidoResponseApiModel[]>>> Listar(
        [FromQuery] int? idSituacao)
    {
        var pedidos = await servico.ListarAsync(idSituacao);
        return Ok(new RetroGamesResponseApiModel<PedidoResponseApiModel[]>
        {
            Data = pedidos.Select(pedido => pedido.ParaResponse()).ToArray()
        });
    }

    [Authorize(Policy = Politicas.Administrador)]
    [HttpPut("{id:int}/situacao")]
    public async Task<ActionResult<RetroGamesResponseApiModel>> AlterarSituacao(
        int id, [FromBody] AlterarSituacaoPedidoRequestApiModel request)
    {
        await servico.AlterarSituacaoAsync(id, request.IdSituacao);
        return Ok(new RetroGamesResponseApiModel());
    }
}
