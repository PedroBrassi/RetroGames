import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { pedidoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'
import { formatarPreco } from '../../lib/formato.js'

const dataPedido = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function ResumoPedido({ pedido }) {
  return (
    <>
      <p className="mb-2">
        <strong>{pedido.situacao}</strong>{' · '}
        <time dateTime={pedido.data}>{dataPedido.format(new Date(pedido.data))}</time>
      </p>
      <ul className="mb-2">
        {pedido.itens.map(item => (
          <li key={item.idJogo}>{item.nomeJogo} · {item.quantidade} × {formatarPreco(item.valorUnitario)}</li>
        ))}
      </ul>
      <strong>Total {formatarPreco(pedido.total)}</strong>
    </>
  )
}

export default function Pedidos({ aoSessaoExpirada, administrador = false }) {
  const { id } = useParams()
  const { state } = useLocation()
  const [resultado, definirResultado] = useState(null)
  const [tentativa, definirTentativa] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    const carregar = id ? pedidoApi.detalhar(id, controle.signal) : pedidoApi.meus(controle.signal)
    carregar.then(dados => {
      if (!controle.signal.aborted)
        definirResultado({ id, tentativa, pedidos: id ? [dados] : dados })
    }).catch(erro => {
      if (controle.signal.aborted) return
      if (erro.response?.status === 401) aoSessaoExpirada()
      definirResultado({ id, tentativa, mensagem: obterMensagemErro(erro) })
    })
    return () => controle.abort()
  }, [aoSessaoExpirada, id, tentativa])

  const atual = resultado?.id === id && resultado?.tentativa === tentativa ? resultado : null
  return (
    <section>
      {id && <Link to={administrador ? '/admin/pedidos' : '/meus-pedidos'}>Voltar aos pedidos</Link>}
      <h1>{id ? 'Detalhe do pedido' : 'Meus pedidos'}</h1>
      {state?.compraConcluida && <p className="alert alert-success" role="status">Compra concluída.</p>}
      {!atual && <Carregando />}
      {atual?.mensagem && <MensagemErro mensagem={atual.mensagem}
        aoTentarNovamente={() => definirTentativa(valor => valor + 1)} />}
      {atual?.pedidos?.length === 0 && <p>Você ainda não tem pedidos. <Link to="/">Veja o catálogo.</Link></p>}
      <div className="row g-3">
        {atual?.pedidos?.map(pedido => (
          <article className={id ? 'col-12' : 'col-12 col-md-6 col-lg-4'} key={pedido.id}>
            <div className="card h-100 p-3">
              <h2 className="h4">{id ? 'Pedido #' + pedido.id : (
                <Link to={'/meus-pedidos/' + pedido.id}>Pedido #{pedido.id}</Link>
              )}</h2>
              <ResumoPedido pedido={pedido} />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
