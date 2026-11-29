import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pedidoApi } from '../../api/servicos.js'
import { obterMensagemErro } from '../../api/erros.js'
import { MensagemErro } from '../../components/MensagensEstado.jsx'
import { formatarPreco } from '../../lib/formato.js'

export default function Carrinho({ carrinho, aoSessaoExpirada }) {
  const navegar = useNavigate()
  const [enviando, definirEnviando] = useState(false)
  const [mensagem, definirMensagem] = useState(null)
  const total = carrinho.itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0)

  async function finalizar() {
    if (enviando || carrinho.itens.length === 0) return
    definirEnviando(true)
    definirMensagem(null)
    try {
      const itens = carrinho.itens.map(({ idJogo, quantidade }) => ({ idJogo, quantidade }))
      const pedido = await pedidoApi.finalizar(itens)
      carrinho.limpar()
      navegar('/meus-pedidos/' + pedido.id, { replace: true, state: { compraConcluida: true } })
    } catch (erro) {
      if (erro.response?.status === 401) aoSessaoExpirada()
      else definirMensagem(obterMensagemErro(erro))
    } finally {
      definirEnviando(false)
    }
  }

  return (
    <section>
      <h1>Carrinho</h1>
      {mensagem && <MensagemErro mensagem={mensagem} />}
      {carrinho.itens.length === 0 ? (
        <p>Seu carrinho está vazio. <Link to="/">Explore o catálogo.</Link></p>
      ) : (
        <>
          <ul className="list-group mb-3">
            {carrinho.itens.map(item => (
              <li className="list-group-item d-grid d-md-flex align-items-md-center gap-3" key={item.idJogo}>
                <div className="me-auto">
                  <Link to={'/jogos/' + item.idJogo} className="fw-semibold">{item.nome}</Link>
                  <div>{formatarPreco(item.preco)} por unidade</div>
                </div>
                <label className="d-flex align-items-center gap-2">
                  Quantidade
                  <select className="form-select" aria-label={'Quantidade de ' + item.nome} value={item.quantidade}
                    disabled={enviando} onChange={evento => carrinho.alterar(item.idJogo, Number(evento.target.value))}>
                    {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                  </select>
                </label>
                <strong>{formatarPreco(item.preco * item.quantidade)}</strong>
                <button className="btn btn-outline-danger" type="button" disabled={enviando}
                  onClick={() => carrinho.remover(item.idJogo)}>Remover</button>
              </li>
            ))}
          </ul>
          <div className="d-flex flex-wrap gap-3 justify-content-between align-items-center">
            <div><strong>Total estimado {formatarPreco(total)}</strong><br /><small>O preço e o estoque são conferidos na finalização.</small></div>
            <button className="btn btn-primary" onClick={finalizar} disabled={enviando} type="button">
              {enviando ? 'Finalizando...' : 'Finalizar compra'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
