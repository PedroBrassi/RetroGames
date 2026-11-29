namespace RetroGames.Repository;

public sealed class RepositorySet : IRepositorySet
{
    public RepositorySet(
        IPlataformaRepository plataforma,
        IJogoRepository jogo,
        IJogoGeneroRepository jogoGenero,
        IGeneroRepository genero,
        ICondicaoJogoRepository condicaoJogo,
        IUsuarioRepository usuario,
        IPedidoRepository pedido, IItemPedidoRepository itemPedido, ISituacaoPedidoRepository situacaoPedido)
    {
        Plataforma = plataforma;
        Jogo = jogo;
        JogoGenero = jogoGenero;
        Genero = genero;
        CondicaoJogo = condicaoJogo;
        Usuario = usuario;
        Pedido = pedido;
        ItemPedido = itemPedido;
        SituacaoPedido = situacaoPedido;
    }

    public IPlataformaRepository Plataforma { get; }
    public IJogoRepository Jogo { get; }
    public IJogoGeneroRepository JogoGenero { get; }
    public IGeneroRepository Genero { get; }
    public ICondicaoJogoRepository CondicaoJogo { get; }
    public IUsuarioRepository Usuario { get; }

    public IPedidoRepository Pedido { get; }
    public IItemPedidoRepository ItemPedido { get; }
    public ISituacaoPedidoRepository SituacaoPedido { get; }
}
