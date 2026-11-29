using RetroGames.Model.Model;

namespace RetroGames.Services;

public sealed record SolicitarItemPedidoServiceModel(int IdJogo, int Quantidade);
public sealed record ItemPedidoDetalheServiceModel(ItemPedido Item, string NomeJogo);
public sealed record PedidoDetalheServiceModel(
    Pedido Pedido, string Situacao, IReadOnlyList<ItemPedidoDetalheServiceModel> Itens);
