using MySqlConnector;
using RetroGames.Model.Model;

namespace RetroGames.Repository;

public sealed class PedidoRepository(RepositoryConfig config) : RepositoryBase(config), IPedidoRepository
{
    private const string Colunas = "co_seq_pedido, dt_pedido, vl_total, co_usuario, co_situacao_pedido";

    public async Task<int> InserirAsync(Pedido pedido)
    {
        const string sql = """
            INSERT INTO tb_pedido (dt_pedido, vl_total, co_usuario, co_situacao_pedido)
            VALUES (@data, @total, @usuario, @situacao)
            """;
        await using var conexao = await AbrirConexaoAsync();
        await using var comando = CriarComando(conexao, sql);
        AdicionarParametro(comando, "@data", pedido.Data);
        AdicionarParametro(comando, "@total", pedido.Total);
        AdicionarParametro(comando, "@usuario", pedido.IdUsuario);
        AdicionarParametro(comando, "@situacao", pedido.IdSituacaoPedido);
        await comando.ExecuteNonQueryAsync();
        return checked((int)comando.LastInsertedId);
    }

    public async Task<Pedido?> BuscarPorIdAsync(int id)
    {
        await using var conexao = await AbrirConexaoAsync();
        await using var comando = CriarComando(conexao, $"SELECT {Colunas} FROM tb_pedido WHERE co_seq_pedido = @id");
        AdicionarParametro(comando, "@id", id);
        await using var leitor = await comando.ExecuteReaderAsync();
        return await leitor.ReadAsync() ? Mapear(leitor) : null;
    }

    public async Task<IReadOnlyList<Pedido>> ListarAsync(int? idUsuario, int? idSituacao)
    {
        var sql = $"""
            SELECT {Colunas} FROM tb_pedido
            WHERE (@usuario IS NULL OR co_usuario = @usuario)
              AND (@situacao IS NULL OR co_situacao_pedido = @situacao)
            ORDER BY dt_pedido DESC, co_seq_pedido DESC
            """;
        await using var conexao = await AbrirConexaoAsync();
        await using var comando = CriarComando(conexao, sql);
        AdicionarParametro(comando, "@usuario", idUsuario);
        AdicionarParametro(comando, "@situacao", idSituacao);
        await using var leitor = await comando.ExecuteReaderAsync();

        var pedidos = new List<Pedido>();
        while (await leitor.ReadAsync())
            pedidos.Add(Mapear(leitor));

        return pedidos;
    }

    public async Task AlterarSituacaoAsync(int id, int idSituacao)
    {
        const string sql = "UPDATE tb_pedido SET co_situacao_pedido = @situacao WHERE co_seq_pedido = @id";
        await using var conexao = await AbrirConexaoAsync();
        await using var comando = CriarComando(conexao, sql);
        AdicionarParametro(comando, "@situacao", idSituacao);
        AdicionarParametro(comando, "@id", id);
        await comando.ExecuteNonQueryAsync();
    }

    private static Pedido Mapear(MySqlDataReader leitor) => new()
    {
        Id = leitor.GetInt32("co_seq_pedido"),
        Data = DateTime.SpecifyKind(leitor.GetDateTime("dt_pedido"), DateTimeKind.Utc),
        Total = leitor.GetDecimal("vl_total"),
        IdUsuario = leitor.GetInt32("co_usuario"),
        IdSituacaoPedido = leitor.GetInt32("co_situacao_pedido")
    };
}
