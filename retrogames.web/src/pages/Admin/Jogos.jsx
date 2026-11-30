import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { obterMensagemErro } from '../../api/erros.js'
import { jogoApi } from '../../api/servicos.js'
import { Carregando, EstadoVazio, MensagemErro } from '../../components/MensagensEstado.jsx'
import Paginacao from '../../components/Paginacao.jsx'
import { formatarPreco } from '../../lib/formato.js'

export default function Jogos({ aoSessaoExpirada }) {
  const { state } = useLocation()
  const [pagina, definirPagina] = useState(1)
  const [busca, definirBusca] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  const [lista, definirLista] = useState({ dados: null, erro: null })
  const [confirmacao, definirConfirmacao] = useState(null)
  const [desativando, definirDesativando] = useState(false)
  const [erroGravacao, definirErroGravacao] = useState(null)
  const [aviso, definirAviso] = useState(state?.aviso ?? null)

  useEffect(() => {
    const controle = new AbortController()
    definirLista({ dados: null, erro: null })

    // A API filtra e pagina a lista, incluindo os jogos inativos.
    jogoApi.listar({ busca: busca || undefined, pagina, tamanhoPagina: 12, incluirInativos: true }, controle.signal)
      .then((dados) => {
        if (!controle.signal.aborted) definirLista({ dados, erro: null })
      })
      .catch((erro) => {
        if (!controle.signal.aborted) definirLista({ dados: null, erro: obterMensagemErro(erro) })
      })

    return () => controle.abort()
  }, [busca, pagina, tentativa])

  function pesquisar(evento) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    definirBusca(String(campos.get('busca') ?? '').trim())
    // Uma busca pode ter menos páginas que a lista anterior.
    definirPagina(1)
  }

  function atualizarLista() {
    definirTentativa((valor) => valor + 1)
  }

  async function desativar() {
    if (!confirmacao || desativando) return

    definirDesativando(true)
    definirErroGravacao(null)
    definirAviso(null)
    try {
      await jogoApi.desativar(confirmacao.id)
      definirConfirmacao(null)
      definirAviso('Jogo desativado.')
      atualizarLista()
    } catch (erro) {
      definirConfirmacao(null)
      if (erro.response?.status === 401) aoSessaoExpirada()
      else definirErroGravacao(obterMensagemErro(erro))
    } finally {
      definirDesativando(false)
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h1 className="mb-0">Jogos</h1>
        <Link className="btn btn-primary" to="/admin/jogos/novo">Novo jogo</Link>
      </div>

      <form className="loja-card loja-painel loja-filtros" onSubmit={pesquisar} role="search"
        aria-label="Buscar jogos na administração">
        <label className="form-label" htmlFor="busca-jogo-admin">Buscar por nome</label>
        <div className="d-flex gap-2">
          <input id="busca-jogo-admin" name="busca" className="form-control" type="search"
            placeholder="Nome do jogo" />
          <button className="btn btn-primary flex-shrink-0 text-nowrap" type="submit">Buscar</button>
        </div>
      </form>

      {aviso && <p className="alert alert-success" role="status">{aviso}</p>}
      {erroGravacao && <MensagemErro mensagem={erroGravacao} />}
      {confirmacao && (
        <div className="alert alert-warning">
          <p>Desativar <strong>{confirmacao.nome}</strong>? Ele deixará de aparecer no catálogo público.</p>
          <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-danger" type="button" onClick={desativar} disabled={desativando}>
              {desativando ? 'Desativando...' : 'Confirmar desativação'}
            </button>
            <button className="btn btn-outline-secondary" type="button"
              onClick={() => definirConfirmacao(null)} disabled={desativando}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {lista.erro && <MensagemErro mensagem={lista.erro} aoTentarNovamente={atualizarLista} />}
      {!lista.dados && !lista.erro && <Carregando mensagem="Carregando jogos..." />}
      {lista.dados?.itens.length === 0 && (
        <EstadoVazio mensagem={busca ? 'Nenhum jogo encontrado para esta busca.' : 'Nenhum jogo cadastrado.'} />
      )}
      {lista.dados?.itens.length > 0 && (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Plataforma</th>
                <th scope="col">Preço</th>
                <th scope="col">Estoque</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.dados.itens.map((jogo) => (
                <tr key={jogo.id}>
                  <th scope="row">{jogo.nome}</th>
                  <td>{jogo.nomePlataforma}</td>
                  <td>{formatarPreco(jogo.preco)}</td>
                  <td>{jogo.estoque}</td>
                  <td>{jogo.ativo ? 'Ativo' : 'Inativo'}</td>
                  <td>
                    <div className="d-flex flex-wrap gap-2">
                      <Link className="btn btn-sm btn-outline-primary"
                        to={'/admin/jogos/' + jogo.id + '/editar'} aria-label={'Editar ' + jogo.nome}>
                        Editar
                      </Link>
                      {jogo.ativo && (
                        <button type="button" className="btn btn-sm btn-outline-danger"
                          aria-label={'Desativar ' + jogo.nome} disabled={desativando}
                          onClick={() => definirConfirmacao(jogo)}>
                          Desativar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lista.dados && (
        <Paginacao pagina={lista.dados.pagina} totalPaginas={lista.dados.totalPaginas}
          aoMudarPagina={definirPagina} />
      )}
    </>
  )
}
