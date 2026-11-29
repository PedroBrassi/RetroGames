import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { pedidoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'
import SituacaoPedido from '../../components/SituacaoPedido.jsx'
import { formatarPreco } from '../../lib/formato.js'

export default function PedidosAdmin({ aoSessaoExpirada }) {
  const [filtro, definirFiltro] = useState('')
  const [atualizacao, atualizar] = useState(0)
  const [resultado, definirResultado] = useState(null)
  const [gravando, definirGravando] = useState(null)
  const [mensagem, definirMensagem] = useState(null)

  useEffect(() => {
    const controle = new AbortController()
    Promise.all([pedidoApi.listar(filtro, controle.signal), pedidoApi.situacoes(controle.signal)])
      .then(([pedidos, situacoes]) => {
        if (!controle.signal.aborted) definirResultado({ filtro, atualizacao, pedidos, situacoes })
      }).catch(erro => {
        if (controle.signal.aborted) return
        if (erro.response?.status === 401) aoSessaoExpirada()
        definirResultado({ filtro, atualizacao, erro: obterMensagemErro(erro) })
      })
    return () => controle.abort()
  }, [filtro, atualizacao, aoSessaoExpirada])

  async function alterar(evento, pedido) {
    evento.preventDefault()
    if (gravando) return
    const idSituacao = Number(new FormData(evento.currentTarget).get('idSituacao'))
    if (idSituacao === pedido.idSituacao) return
    definirGravando(pedido.id)
    definirMensagem(null)
    try {
      await pedidoApi.alterarSituacao(pedido.id, idSituacao)
      definirMensagem({ texto: 'Situação atualizada.' })
      atualizar(valor => valor + 1)
    } catch (erro) {
      if (erro.response?.status === 401) aoSessaoExpirada()
      definirMensagem({ texto: obterMensagemErro(erro), erro: true })
    } finally {
      definirGravando(null)
    }
  }

  const atual = resultado?.filtro === filtro && resultado?.atualizacao === atualizacao ? resultado : null

  return (
    <section>
      <h1 className="loja-titulo-pagina">Pedidos</h1>
      <div className="loja-card loja-painel loja-filtros">
        <label className="form-label" htmlFor="filtro-situacao">Filtrar por situação</label>
      <select className="form-select w-auto" id="filtro-situacao" value={filtro}
        onChange={evento => definirFiltro(evento.target.value)}>
        <option value="">Todas</option>
        {resultado?.situacoes?.map(situacao => <option value={situacao.id} key={situacao.id}>{situacao.descricao}</option>)}
      </select>
      </div>
      {mensagem && (mensagem.erro ? <MensagemErro mensagem={mensagem.texto} /> : <p className="alert alert-success" role="status">{mensagem.texto}</p>)}
      {!atual && <Carregando />}
      {atual?.erro && <MensagemErro mensagem={atual.erro} aoTentarNovamente={() => atualizar(valor => valor + 1)} />}
      {atual?.pedidos?.length === 0 && <div className="loja-card loja-painel"><p className="mb-0">Nenhum pedido para esta situação.</p></div>}
      {atual?.pedidos?.length > 0 && (
        <div className="table-responsive loja-card loja-tabela-pedidos">
          <table className="table align-middle mb-0">
            <thead><tr><th scope="col">Pedido</th><th scope="col">Cliente</th><th scope="col">Total</th><th scope="col">Situação</th></tr></thead>
            <tbody>{atual.pedidos.map(pedido => (
              <tr key={pedido.id}>
                <td><Link className="loja-ano-tag fw-bold" to={'/admin/pedidos/' + pedido.id}>#{pedido.id}</Link></td>
                <td className="loja-ano-tag">#{pedido.idUsuario}</td><td className="loja-ano-tag fw-bold">{formatarPreco(pedido.total)}</td>
                <td>
                  <div className="mb-2"><SituacaoPedido id={pedido.idSituacao} descricao={pedido.situacao} /></div>
                  <form className="d-flex gap-2" onSubmit={evento => alterar(evento, pedido)}>
                    <select className="form-select w-auto" name="idSituacao" defaultValue={pedido.idSituacao}
                      aria-label={'Situação do pedido ' + pedido.id} disabled={!!gravando}>
                      {atual.situacoes.map(situacao => <option key={situacao.id} value={situacao.id}>{situacao.descricao}</option>)}
                    </select>
                    <button className="btn btn-outline-primary" disabled={!!gravando} type="submit">
                      {gravando === pedido.id ? 'Salvando...' : 'Salvar'}
                    </button>
                  </form>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}
