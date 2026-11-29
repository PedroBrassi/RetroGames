import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obterMensagemErro } from '../../api/erros.js'
import { jogoApi } from '../../api/servicos.js'
import { Carregando, MensagemErro } from '../../components/MensagensEstado.jsx'
import DisponibilidadeJogo from '../../components/DisponibilidadeJogo.jsx'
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
  const quantidadeNoCarrinho = carrinho.itens.find(item => item.idJogo === jogo?.id)?.quantidade ?? 0

  return (
    <>
      <Link className="loja-voltar" to="/">← Voltar ao catálogo</Link>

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
          <header className="loja-detalhe-cabecalho">
            <div className="loja-metadados">
              <span className="loja-etiqueta loja-etiqueta--roxa">{jogo.nomePlataforma}</span>
              <span className="loja-texto-secundario">{jogo.anoLancamento}</span>
            </div>
            <h1>{jogo.nome}</h1>
          </header>

          <div className="loja-layout-compra loja-layout-detalhe">
            <aside className="loja-card loja-painel loja-resumo-compra loja-detalhe-compra" aria-label="Disponibilidade e compra">
              <div className="loja-preco-estoque">
                <strong className="loja-preco">{formatarPreco(jogo.preco)}</strong>
                <DisponibilidadeJogo estoque={jogo.estoque} />
              </div>

              {usuario?.perfil === 'Cliente' && (
                <div className="d-grid gap-2">
                  <button className="btn btn-primary" type="button"
                    disabled={!jogo.ativo || jogo.estoque < 1 || quantidadeNoCarrinho >= Math.min(10, jogo.estoque)}
                    onClick={() => carrinho.adicionar(jogo)}>Adicionar ao carrinho</button>
                  <Link className="btn btn-outline-primary" to="/carrinho">
                    Ver carrinho ({quantidadeNoCarrinho} deste jogo)
                  </Link>
                </div>
              )}
              {!usuario && jogo.estoque > 0 && <Link className="btn btn-primary" to="/login"
                state={{ voltar: '/jogos/' + id }}>Entre para comprar</Link>}
            </aside>

            <div className="loja-card loja-painel loja-detalhe-ficha">
              <h2 className="h5">Ficha técnica</h2>
              <dl className="loja-ficha">
                <dt>Plataforma</dt>
                <dd>{jogo.nomePlataforma}</dd>
                <dt>Condição</dt>
                <dd>{jogo.descricaoCondicaoJogo}</dd>
                <dt>Ano de lançamento</dt>
                <dd>{jogo.anoLancamento}</dd>
                {jogo.generos.length > 0 && (
                  <>
                    <dt>Gêneros</dt>
                    <dd>{jogo.generos.map((genero) => genero.nome).join(', ')}</dd>
                  </>
                )}
              </dl>

              {jogo.descricao?.trim() && (
                <section className="loja-detalhe-descricao" aria-labelledby="descricao-jogo">
                  <h2 id="descricao-jogo" className="h5">Sobre o jogo</h2>
                  <p className="mb-0">{jogo.descricao}</p>
                </section>
              )}
            </div>
          </div>
        </article>
      )}
    </>
  )
}
