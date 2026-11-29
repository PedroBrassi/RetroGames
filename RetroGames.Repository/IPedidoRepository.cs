using RetroGames.Model.Model;

namespace RetroGames.Repository;

public interface IPedidoRepository
{
    Task<int> InserirAsync(Pedido pedido);
    Task<Pedido?> BuscarPorIdAsync(int id);
    Task<IReadOnlyList<Pedido>> ListarAsync(int? idUsuario, int? idSituacao);
    Task AlterarSituacaoAsync(int id, int idSituacao);
}
