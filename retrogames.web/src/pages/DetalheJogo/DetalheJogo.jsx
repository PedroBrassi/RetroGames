import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obterMensagemErro } from '../../api/erros.js'
import { jogoApi } from '../../api/servicos.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'
import { formatarPreco } from '../../lib/formato.js'

function lerId(valor) {
  if (!valor || !/^\d+$/.test(valor)) return null

  const id = Number(valor)
  return id > 0 && id <= 2147483647 ? id : null
}

export default function DetalheJogo({ usuario, carrinho }) {
  const { id: idDaRota } = useParams()
  const id = lerId(idDaRota)
  const [tentativa, definirTentativa] = useState(0)
  const [resultado, definirResultado] = useState(null)

  useEffect(() => {
    if (id === null) return

    const controle = new AbortController()

    jogoApi.buscarPorId(id, controle.signal).then((jogo) => {
      if (!controle.signal.aborted) definirResultado({ id, tentativa, jogo })
    }).catch((erro) => {
      if (!controle.signal.aborted) {
        definirResultado({
          id,
          tentativa,
          mensagem: obterMensagemErro(erro),
          podeTentarNovamente: erro.response?.status !== 404,
        })
      }
    })

    return () => controle.abort()
  }, [id, tentativa])

  const atual = resultado?.id === id && resultado.tentativa === tentativa ? resultado : null
  const jogo = atual?.jogo

  return (
    <>
      <Link className="d-inline-block mb-3" to="/">Voltar ao catálogo</Link>

      {id === null && <MensagemErro mensagem="Jogo não encontrado." />}
      {id !== null && !atual && <Carregando mensagem="Carregando detalhes do jogo..." />}
      {atual?.mensagem && (
        <MensagemErro
          mensagem={atual.mensagem}
          aoTentarNovamente={atual.podeTentarNovamente ? () => definirTentativa((valor) => valor + 1) : undefined}
        />
      )}
      {jogo && (
        <article>
          <h1>{jogo.nome}</h1>
          <p className="fs-4 fw-bold mb-1">{formatarPreco(jogo.preco)}</p>
          <p className="mb-4">
            {jogo.estoque === 0 ? 'Esgotado' : jogo.estoque + ' em estoque'}
          </p>

          {usuario?.perfil === 'Cliente' && (
            <div className="d-flex flex-wrap gap-2 mb-4">
              <button className="btn btn-primary" type="button"
                disabled={!jogo.ativo || jogo.estoque < 1 || (carrinho.itens.find(item => item.idJogo === jogo.id)?.quantidade ?? 0) >= Math.min(10, jogo.estoque)}
                onClick={() => carrinho.adicionar(jogo)}>Adicionar ao carrinho</button>
              <Link className="btn btn-outline-primary" to="/carrinho">
                Ver carrinho ({carrinho.itens.find(item => item.idJogo === jogo.id)?.quantidade ?? 0} deste jogo)
              </Link>
            </div>
          )}
          {!usuario && jogo.estoque > 0 && <Link className="btn btn-primary mb-4" to="/login"
            state={{ voltar: '/jogos/' + id }}>Entre para comprar</Link>}

          <dl className="row">
            <dt className="col-sm-3">Plataforma</dt>
            <dd className="col-sm-9">{jogo.nomePlataforma}</dd>
            <dt className="col-sm-3">Condição</dt>
            <dd className="col-sm-9">{jogo.descricaoCondicaoJogo}</dd>
            <dt className="col-sm-3">Ano de lançamento</dt>
            <dd className="col-sm-9">{jogo.anoLancamento}</dd>
            {jogo.generos.length > 0 && (
              <>
                <dt className="col-sm-3">Gêneros</dt>
                <dd className="col-sm-9">{jogo.generos.map((genero) => genero.nome).join(', ')}</dd>
              </>
            )}
          </dl>

          {jogo.descricao?.trim() && (
            <section aria-label="Descrição">
              <h2 className="h5">Descrição</h2>
              <p>{jogo.descricao}</p>
            </section>
          )}
        </article>
      )}
    </>
  )
}
