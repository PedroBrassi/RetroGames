using System.Transactions;
using RetroGames.Model.Constantes;
using RetroGames.Model.Model;
using RetroGames.Repository;

namespace RetroGames.Services;

public sealed class PedidoService(IRepositorySet repositorios) : IPedidoService
{
    public async Task<PedidoDetalheServiceModel> FinalizarAsync(
        int idUsuario, IReadOnlyList<SolicitarItemPedidoServiceModel> solicitados)
    {
        var agrupados = solicitados.GroupBy(item => item.IdJogo)
            .Select(grupo => new SolicitarItemPedidoServiceModel(grupo.Key, grupo.Sum(item => item.Quantidade)))
            .OrderBy(item => item.IdJogo)
            .ToArray();

        var pedido = new Pedido
        {
            IdUsuario = idUsuario,
            IdSituacaoPedido = SituacaoPedidoIds.Pendente,
            Data = DateTime.UtcNow
        };
        var itens = new List<ItemPedidoDetalheServiceModel>();
        var opcoes = new TransactionOptions
        {
            IsolationLevel = IsolationLevel.ReadCommitted,
            Timeout = TransactionManager.DefaultTimeout
        };

        using (var transacao = new TransactionScope(TransactionScopeOption.Required,
                   opcoes, TransactionScopeAsyncFlowOption.Enabled))
        {
            // Ordem estável de bloqueio quando duas compras contêm os mesmos jogos.
            foreach (var solicitado in agrupados)
            {
                var jogo = await repositorios.Jogo.BuscarParaCompraAsync(solicitado.IdJogo);
                if (jogo is null || !jogo.Ativo)
                    throw new BusinessRuleException(BusinessErrors.JOGO_INDISPONIVEL);
                if (jogo.Estoque < solicitado.Quantidade)
                    throw new BusinessRuleException(BusinessErrors.ESTOQUE_INSUFICIENTE);

                var item = new ItemPedido
                {
                    IdJogo = jogo.Id,
                    Quantidade = solicitado.Quantidade,
                    ValorUnitario = jogo.Preco
                };
                itens.Add(new ItemPedidoDetalheServiceModel(item, jogo.Nome));
            }

            pedido.Total = itens.Sum(detalhe => detalhe.Item.Quantidade * detalhe.Item.ValorUnitario);
            pedido.Id = await repositorios.Pedido.InserirAsync(pedido);
            foreach (var detalhe in itens)
            {
                var item = detalhe.Item;
                item.IdPedido = pedido.Id;
                await repositorios.ItemPedido.InserirAsync(item);
                await repositorios.Jogo.BaixarEstoqueAsync(item.IdJogo, item.Quantidade);
            }

            transacao.Complete();
        }

        return new PedidoDetalheServiceModel(pedido, "Pendente", itens);
    }

    public async Task<IReadOnlyList<PedidoDetalheServiceModel>> ListarMeusAsync(int idUsuario) =>
        await MontarDetalhesAsync(await repositorios.Pedido.ListarAsync(idUsuario, null));

    public async Task<IReadOnlyList<PedidoDetalheServiceModel>> ListarAsync(int? idSituacao)
    {
        if (idSituacao.HasValue)
            await ConferirSituacaoAsync(idSituacao.Value);

        return await MontarDetalhesAsync(await repositorios.Pedido.ListarAsync(null, idSituacao));
    }

    public async Task<PedidoDetalheServiceModel> BuscarPorIdAsync(int id, int idUsuario, bool administrador)
    {
        var pedido = await ObterPedidoAsync(id);
        if (!administrador && pedido.IdUsuario != idUsuario)
            throw new BusinessRuleException(BusinessErrors.PEDIDO_DE_OUTRO_USUARIO);

        var detalhes = await MontarDetalhesAsync(new[] { pedido });
        return detalhes[0];
    }

    public async Task AlterarSituacaoAsync(int id, int idSituacao)
    {
        await ObterPedidoAsync(id);
        await ConferirSituacaoAsync(idSituacao);
        await repositorios.Pedido.AlterarSituacaoAsync(id, idSituacao);
    }

    private async Task<Pedido> ObterPedidoAsync(int id) =>
        await repositorios.Pedido.BuscarPorIdAsync(id)
        ?? throw new BusinessRuleException(BusinessErrors.PEDIDO_NAO_ENCONTRADO);

    private async Task ConferirSituacaoAsync(int idSituacao)
    {
        var situacoes = await repositorios.SituacaoPedido.ListarAsync();
        if (!situacoes.Any(situacao => situacao.Id == idSituacao))
            throw new BusinessRuleException(BusinessErrors.SITUACAO_NAO_ENCONTRADA);
    }

    private async Task<IReadOnlyList<PedidoDetalheServiceModel>> MontarDetalhesAsync(IReadOnlyList<Pedido> pedidos)
    {
        if (pedidos.Count == 0)
            return Array.Empty<PedidoDetalheServiceModel>();

        var itens = await repositorios.ItemPedido.ListarPorPedidosAsync(pedidos.Select(pedido => pedido.Id).ToArray());
        var idsJogos = itens.Select(item => item.IdJogo).Distinct().ToArray();
        var (jogos, _) = await repositorios.Jogo.ListarAsync(1, Math.Max(1, idsJogos.Length),
            idsJogos: idsJogos, incluirInativos: true);
        var nomesJogos = jogos.ToDictionary(jogo => jogo.Id, jogo => jogo.Nome);
        var situacoes = (await repositorios.SituacaoPedido.ListarAsync())
            .ToDictionary(situacao => situacao.Id, situacao => situacao.Descricao);
        var itensPorPedido = itens.ToLookup(item => item.IdPedido);

        return pedidos.Select(pedido => new PedidoDetalheServiceModel(
            pedido,
            situacoes[pedido.IdSituacaoPedido],
            itensPorPedido[pedido.Id].Select(item =>
                new ItemPedidoDetalheServiceModel(item, nomesJogos[item.IdJogo])).ToArray())).ToArray();
    }
}
