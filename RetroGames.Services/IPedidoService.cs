namespace RetroGames.Services;

public interface IPedidoService
{
    Task<PedidoDetalheServiceModel> FinalizarAsync(int idUsuario, IReadOnlyList<SolicitarItemPedidoServiceModel> itens);
    Task<IReadOnlyList<PedidoDetalheServiceModel>> ListarMeusAsync(int idUsuario);
    Task<PedidoDetalheServiceModel> BuscarPorIdAsync(int id, int idUsuario, bool administrador);
    Task<IReadOnlyList<PedidoDetalheServiceModel>> ListarAsync(int? idSituacao);
    Task AlterarSituacaoAsync(int id, int idSituacao);
}
