namespace RetroGames.WebApi.ApiModels;

public sealed record ItemPedidoResponseApiModel(
    int IdJogo, string NomeJogo, int Quantidade, decimal ValorUnitario);
public sealed record PedidoResponseApiModel(
    int Id, int IdUsuario, DateTime Data, decimal Total, int IdSituacao, string Situacao,
    IReadOnlyList<ItemPedidoResponseApiModel> Itens);
public sealed record AlterarSituacaoPedidoRequestApiModel(int IdSituacao);
public sealed record SituacaoPedidoResponseApiModel(int Id, string Descricao);
