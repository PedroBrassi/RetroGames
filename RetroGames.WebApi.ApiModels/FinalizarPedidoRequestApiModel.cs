namespace RetroGames.WebApi.ApiModels;

public sealed record SolicitarItemPedidoRequestApiModel(int IdJogo, int Quantidade);
public sealed record FinalizarPedidoRequestApiModel(IReadOnlyList<SolicitarItemPedidoRequestApiModel> Itens);
