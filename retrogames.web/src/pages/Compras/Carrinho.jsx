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
      <h1 className="loja-titulo-pagina">Carrinho</h1>
      {carrinho.itens.length === 0 ? (
        <div className="loja-card loja-painel">
          <p className="mb-3">Seu carrinho está vazio.</p>
          <Link className="btn btn-outline-primary" to="/">Explorar catálogo</Link>
        </div>
      ) : (
        <div className="loja-layout-compra">
          <ul className="loja-card loja-itens-carrinho">
            {carrinho.itens.map(item => (
              <li className="loja-item-carrinho" key={item.idJogo}>
                <div className="loja-item-carrinho__jogo">
                  <Link to={'/jogos/' + item.idJogo} className="loja-item-carrinho__titulo">{item.nome}</Link>
                  <div className="loja-texto-secundario">{formatarPreco(item.preco)} por unidade</div>
                </div>
                <label className="loja-item-carrinho__quantidade">
                  Quantidade
                  <select className="form-select" aria-label={'Quantidade de ' + item.nome} value={item.quantidade}
                    disabled={enviando} onChange={evento => carrinho.alterar(item.idJogo, Number(evento.target.value))}>
                    {Array.from({ length: 10 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                  </select>
                </label>
                <div className="loja-item-carrinho__subtotal">
                  <span>Subtotal</span>
                  <strong>{formatarPreco(item.preco * item.quantidade)}</strong>
                </div>
                <button className="btn btn-outline-danger loja-item-carrinho__remover" type="button" disabled={enviando}
                  aria-label={'Remover ' + item.nome} onClick={() => carrinho.remover(item.idJogo)}>Remover</button>
              </li>
            ))}
          </ul>
          <aside className="loja-card loja-painel loja-resumo-compra" aria-label="Resumo da compra">
            <div className="loja-resumo-compra__valor">
              <span>Total estimado</span>
              <strong className="loja-preco">{formatarPreco(total)}</strong>
            </div>
            <p className="loja-texto-secundario mb-0">O preço e o estoque são conferidos na finalização.</p>
            {mensagem && <MensagemErro mensagem={mensagem} />}
            <button className="btn btn-primary w-100" onClick={finalizar} disabled={enviando} type="button">
              {enviando ? 'Finalizando...' : 'Finalizar compra'}
            </button>
          </aside>
        </div>
      )}
    </section>
  )
}
