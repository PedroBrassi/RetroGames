using RetroGames.Services;
using RetroGames.WebApi.ApiModels;

namespace RetroGames.WebApi.Mappers;

public static class PedidoMapper
{
    public static PedidoResponseApiModel ParaResponse(this PedidoDetalheServiceModel detalhe) =>
        new(detalhe.Pedido.Id, detalhe.Pedido.IdUsuario, detalhe.Pedido.Data,
            detalhe.Pedido.Total, detalhe.Pedido.IdSituacaoPedido, detalhe.Situacao,
            detalhe.Itens.Select(item => new ItemPedidoResponseApiModel(
                item.Item.IdJogo, item.NomeJogo, item.Item.Quantidade, item.Item.ValorUnitario)).ToArray());
}
