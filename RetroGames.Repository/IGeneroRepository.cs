using RetroGames.Model.Model;

namespace RetroGames.Repository;

public interface IGeneroRepository
{
    Task<IReadOnlyList<Genero>> ListarAsync();

    Task<Genero?> BuscarPorIdAsync(int id);
    Task<bool> ExisteComNomeAsync(string nome, int? idIgnorar);
    Task<int> InserirAsync(Genero genero);
    Task AlterarAsync(Genero genero);
    Task ExcluirAsync(int id);
}
