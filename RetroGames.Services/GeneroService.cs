using RetroGames.Model.Model;
using RetroGames.Repository;

namespace RetroGames.Services;

public sealed class GeneroService : IGeneroService
{
    private readonly IRepositorySet _repositorios;

    public GeneroService(IRepositorySet repositorios)
    {
        _repositorios = repositorios;
    }

    public Task<IReadOnlyList<Genero>> ListarAsync()
    {
        return _repositorios.Genero.ListarAsync();
    }

    public async Task<Genero> BuscarPorIdAsync(int id)
    {
        var plataforma = await _repositorios.Genero.BuscarPorIdAsync(id);
        return plataforma
            ?? throw new BusinessRuleException(BusinessErrors.GeneroNaoEncontrado);
    }

    public async Task<Genero> InserirAsync(Genero plataforma)
    {
        plataforma.Nome = plataforma.Nome.Trim();
        await ConferirNomeDisponivelAsync(plataforma.Nome);

        try
        {
            plataforma.Id = await _repositorios.Genero.InserirAsync(plataforma);
            return plataforma;
        }
        catch (RegistroDuplicadoException)
        {
            throw new BusinessRuleException(BusinessErrors.GENERO_NOME_DUPLICADO);
        }
    }

    public async Task AlterarAsync(Genero plataforma)
    {
        await BuscarPorIdAsync(plataforma.Id);
        plataforma.Nome = plataforma.Nome.Trim();
        await ConferirNomeDisponivelAsync(plataforma.Nome, plataforma.Id);

        try
        {
            await _repositorios.Genero.AlterarAsync(plataforma);
        }
        catch (RegistroDuplicadoException)
        {
            throw new BusinessRuleException(BusinessErrors.GENERO_NOME_DUPLICADO);
        }
    }

    public async Task ExcluirAsync(int id)
    {
        await BuscarPorIdAsync(id);

        if (await _repositorios.JogoGenero.PossuiJogosAsync(id))
        {
            throw new BusinessRuleException(BusinessErrors.GENERO_POSSUI_JOGOS);
        }

        try
        {
            await _repositorios.Genero.ExcluirAsync(id);
        }
        catch (GeneroReferenciadoException)
        {
            throw new BusinessRuleException(BusinessErrors.GENERO_POSSUI_JOGOS);
        }
    }

    private async Task ConferirNomeDisponivelAsync(string nome, int? idIgnorar = null)
    {
        if (await _repositorios.Genero.ExisteComNomeAsync(nome, idIgnorar))
        {
            throw new BusinessRuleException(BusinessErrors.GENERO_NOME_DUPLICADO);
        }
    }
}
