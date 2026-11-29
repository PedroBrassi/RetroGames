using RetroGames.Model.Model;
using RetroGames.Repository;

namespace RetroGames.Services;

public sealed class SituacaoPedidoService(IRepositorySet repositorios) : ISituacaoPedidoService
{
    public Task<IReadOnlyList<SituacaoPedido>> ListarAsync() => repositorios.SituacaoPedido.ListarAsync();
}
